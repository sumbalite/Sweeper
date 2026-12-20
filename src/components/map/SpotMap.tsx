"use client";

import { useEffect } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl } from "maplibre-gl";
import { Circle, MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import clsx from "clsx";
import { APP } from "@/config/app";
import { STATUS_TOKEN } from "@/lib/waste";
import { colorVar } from "@/theme/tokens";
import type { Spot } from "@/lib/types";

import { loadMapStyle } from "./mapStyle";

type LatLng = { lat: number; lng: number };

let stylePromise: Promise<unknown> | null = null;
const getStyle = () => (stylePromise ??= loadMapStyle().catch((e) => {
  stylePromise = null;
  throw e;
}));

function BaseLayer() {
  const map = useMap();
  useEffect(() => {
    // Full origin URL ensures the worker loads on subpaths (/impact, /report) and LAN IPs.
    setWorkerUrl(new URL("/maplibre-gl-worker.mjs", window.location.origin).href);
    let layer: L.Layer | null = null;
    let fallback: L.TileLayer | null = null;
    let cancelled = false;
    const addFallback = () => {
      if (cancelled || fallback) return;
      fallback = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      });
      fallback.addTo(map);
    };
    getStyle()
      .then((style) => {
        if (cancelled) return;
        try {
          layer = maplibreGL({
            style: style as object,
            // 2x keeps desktop sharp without exhausting mobile GPU memory on 3x screens.
            pixelRatio: 2,
            antialias: false,
            maxTileCacheSize: 20,
            attribution:
              '&copy; <a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          });
          layer.addTo(map);
          const glMap = (layer as unknown as { getMaplibreMap?: () => { on: (e: string, cb: () => void) => void } })
            .getMaplibreMap?.();
          glMap?.on("webglcontextlost", () => {
            if (layer) map.removeLayer(layer);
            layer = null;
            addFallback();
          });
        } catch {
          addFallback();
        }
      })
      .catch(addFallback);
    return () => {
      cancelled = true;
      if (layer) map.removeLayer(layer);
      if (fallback) map.removeLayer(fallback);
    };
  }, [map]);
  return null;
}

/** Clean Google-Maps-style teardrop pin colored via theme tokens. */
function spotIcon(spot: Spot, selected: boolean) {
  const fill = colorVar(STATUS_TOKEN[spot.status]);
  const surface = colorVar("surface");
  const w = selected ? 38 : 30;
  const h = selected ? 48 : 38;
  const html = renderToStaticMarkup(
    <svg
      width={w}
      height={h}
      viewBox="0 0 32 40"
      className="drop-shadow-md transition-transform"
      aria-hidden
    >
      <path
        d="M16 1C8.3 1 2 7.3 2 15c0 10.5 14 23.5 14 23.5S30 25.5 30 15C30 7.3 23.7 1 16 1Z"
        fill={fill}
        stroke={surface}
        strokeWidth="2.5"
      />
      {spot.status === "cleaned" ? (
        <path
          d="M11 15.5l3.2 3.2 6.8-6.8"
          fill="none"
          stroke={surface}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx="16" cy="14.5" r={selected ? 5.2 : 4.5} fill={surface} />
      )}
    </svg>,
  );
  return L.divIcon({ html, className: "", iconSize: [w, h], iconAnchor: [w / 2, h] });
}

const userIcon = L.divIcon({
  html: renderToStaticMarkup(
    <div className="relative grid size-5 place-items-center">
      <span className="absolute inset-0 animate-ping rounded-full bg-info/40" />
      <span className="size-4 rounded-full border-[3px] border-surface bg-info shadow-md" />
    </div>,
  ),
  className: "",
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const pickIcon = L.divIcon({
  html: renderToStaticMarkup(
    <svg width="36" height="44" viewBox="0 0 32 40" className="drop-shadow-lg" aria-hidden>
      <path
        d="M16 1C8.3 1 2 7.3 2 15c0 10.5 14 23.5 14 23.5S30 25.5 30 15C30 7.3 23.7 1 16 1Z"
        fill={colorVar("accent")}
        stroke={colorVar("surface")}
        strokeWidth="2.5"
      />
      <circle cx="16" cy="14.5" r="4.5" fill={colorVar("surface")} />
    </svg>,
  ),
  className: "",
  iconSize: [36, 44],
  iconAnchor: [18, 44],
});

function Recenter({ target }: { target?: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 15), { duration: 0.55 });
  }, [target, map]);
  return null;
}

function Picker({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function Deselect({ onClear }: { onClear: () => void }) {
  useMapEvents({ click: onClear });
  return null;
}

export type SpotMapProps = {
  spots: Spot[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onClear?: () => void;
  user?: LatLng | null;
  flyTo?: LatLng | null;
  pick?: LatLng | null;
  onPick?: (p: LatLng) => void;
  /** heat mode draws recurrence/weight circles instead of pins */
  heat?: boolean;
  className?: string;
};

export default function SpotMap({
  spots,
  selectedId,
  onSelect,
  onClear,
  user,
  flyTo,
  pick,
  onPick,
  heat,
  className,
}: SpotMapProps) {
  return (
    <MapContainer
      center={[APP.defaultCenter.lat, APP.defaultCenter.lng]}
      zoom={APP.defaultZoom}
      zoomControl={false}
      attributionControl={false}
      maxZoom={19}
      className={clsx("size-full", className)}
    >
      <BaseLayer />
      {heat
        ? spots.map((s) => (
            <Circle
              key={s.id}
              center={[s.lat, s.lng]}
              radius={80 + (s.recurrences * 120 + s.estKg * 8)}
              pathOptions={{
                color: colorVar("statusOpen"),
                fillColor: colorVar("statusOpen"),
                fillOpacity: 0.12 + Math.min(0.5, s.recurrences * 0.2),
                weight: 1,
              }}
            />
          ))
        : spots.map((s) => (
            <Marker
              key={s.id}
              position={[s.lat, s.lng]}
              icon={spotIcon(s, s.id === selectedId)}
              zIndexOffset={s.id === selectedId ? 500 : 0}
              eventHandlers={{ click: () => onSelect?.(s.id) }}
            />
          ))}
      {user && <Marker position={[user.lat, user.lng]} icon={userIcon} interactive={false} />}
      {pick && <Marker position={[pick.lat, pick.lng]} icon={pickIcon} interactive={false} />}
      {onPick && <Picker onPick={onPick} />}
      {onClear && <Deselect onClear={onClear} />}
      <Recenter target={flyTo} />
    </MapContainer>
  );
}

