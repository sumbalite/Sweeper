"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { Globe2, HelpCircle, LocateFixed, MapPin, Scale, Search, X } from "lucide-react";
import { useData } from "@/data/store";
import { SpotMap } from "@/components/map/SpotMapLazy";
import { ButtonLink } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Misc";
import { Photo, SeverityBadge, StatusBadge, WasteBadges } from "@/components/spot/parts";
import { BeforeAfterSlider } from "@/components/cleanup/BeforeAfterSlider";
import { getSpotComparison } from "@/lib/spotComparison";
import { BrandMark } from "@/components/layout/BrandMark";
import { useGeolocation } from "@/lib/geo";
import { Welcome } from "@/components/layout/Welcome";
import { STATUS_DOT } from "@/lib/waste";
import type { SpotStatus } from "@/lib/types";

const FILTERS: (SpotStatus | "all")[] = ["all", "open", "scheduled", "cleaned"];

type PlaceResult = { id: string; label: string; lat: number; lng: number };

export default function MapScreen() {
  const t = useTranslations();
  const { ready, data } = useData();
  const [filter, setFilter] = useState<SpotStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const geo = useGeolocation();
  const [user, setUser] = useState<{ lat: number; lng: number } | null>(null);
  const [flyTo, setFlyTo] = useState<{ lat: number; lng: number } | null>(null);

  const spots = useMemo(
    () => (data?.spots ?? []).filter((s) => filter === "all" || s.status === filter),
    [data, filter],
  );
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return (data?.spots ?? []).filter((s) => s.title.toLowerCase().includes(q)).slice(0, 4);
  }, [data, query]);
  const selected = data?.spots.find((s) => s.id === selectedId) ?? null;
  const comparison = selected ? getSpotComparison(selected, data?.cleanups ?? []) : undefined;

  // Global place search via OpenStreetMap Nominatim (debounced)
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlaces([]);
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`,
          { signal: ctrl.signal, headers: { Accept: "application/json" } },
        );
        if (!res.ok) return;
        const rows = (await res.json()) as { place_id: number; display_name: string; lat: string; lon: string }[];
        setPlaces(
          rows.map((r) => ({
            id: String(r.place_id),
            label: r.display_name.split(",").slice(0, 2).join(", "),
            lat: Number(r.lat),
            lng: Number(r.lon),
          })),
        );
      } catch {
        /* aborted or offline */
      }
    }, 380);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query]);

  const locate = async () => {
    const p = await geo.request();
    if (p) {
      setUser(p);
      setFlyTo({ ...p });
    }
  };

  if (!ready) {
    return (
      <div className="grid h-[calc(100dvh-var(--nav-h))] place-items-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100dvh-var(--nav-h))]">
      <Welcome forceOpen={guideOpen} onClose={() => setGuideOpen(false)} />
      <SpotMap
        spots={spots}
        selectedId={selectedId}
        onSelect={(id) => {
          setSelectedId(id);
          const s = data?.spots.find((x) => x.id === id);
          if (s) setFlyTo({ lat: s.lat, lng: s.lng });
        }}
        onClear={() => setSelectedId(null)}
        user={user}
        flyTo={flyTo}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] space-y-2 p-3">
        <div className="pointer-events-auto relative flex items-center gap-2">
          <div className="flex h-12 flex-1 items-center gap-2 rounded-full bg-surface px-4 shadow-md ring-1 ring-border/60">
            <BrandMark className="size-8 rounded-md" />
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("map.searchPlaceholder")}
              className="w-full bg-transparent text-sm text-fg placeholder:text-muted focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                aria-label={t("map.clearSearch")}
                className="grid size-7 place-items-center rounded-full text-muted hover:bg-surface-alt"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => setGuideOpen(true)}
            aria-label={t("map.guide")}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-surface text-fg shadow-md ring-1 ring-border/60 transition active:scale-95"
          >
            <HelpCircle className="size-5 text-primary" aria-hidden />
          </button>

          {query.trim().length > 0 && (
            <div className="animate-pop absolute inset-x-0 top-14 overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
              {matches.length === 0 && places.length === 0 ? (
                <p className="px-4 py-3 text-sm text-muted">{t("map.noResults")}</p>
              ) : (
                <ul>
                  {matches.map((s) => (
                    <li key={s.id}>
                      <button
                        onClick={() => {
                          setSelectedId(s.id);
                          setFlyTo({ lat: s.lat, lng: s.lng });
                          setFilter("all");
                          setQuery("");
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-surface-alt"
                      >
                        <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                        <span className="flex-1 truncate font-medium text-fg">{s.title}</span>
                        <span className={clsx("size-2.5 rounded-full", STATUS_DOT[s.status])} />
                      </button>
                    </li>
                  ))}
                  {places.map((p) => (
                    <li key={p.id}>
                      <button
                        onClick={() => {
                          setSelectedId(null);
                          setFlyTo({ lat: p.lat, lng: p.lng });
                          setQuery("");
                        }}
                        className="flex w-full items-center gap-3 border-t border-border/50 px-4 py-2.5 text-left text-sm hover:bg-surface-alt"
                      >
                        <Globe2 className="size-4 shrink-0 text-muted" aria-hidden />
                        <span className="flex-1 truncate text-fg">{p.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="no-scrollbar pointer-events-auto flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx(
                "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold shadow-sm transition",
                filter === f ? "bg-primary text-primary-fg" : "bg-surface text-fg ring-1 ring-border/50",
              )}
            >
              {f !== "all" && (
                <span
                  className={clsx(
                    "size-2 rounded-full",
                    filter === f ? "bg-primary-fg" : STATUS_DOT[f],
                  )}
                />
              )}
              {f === "all" ? t("map.filterAll") : t(`status.${f}`)}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={locate}
        aria-label={t("map.locate")}
        className={clsx(
          "absolute right-3 z-[500] flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold text-primary shadow-md ring-1 ring-border/60 transition active:scale-95",
          selected ? "bottom-46" : "bottom-4",
        )}
      >
        {geo.state.status === "loading" ? <Spinner className="size-4" /> : <LocateFixed className="size-4" aria-hidden />}
        <span>{t("map.myLocation")}</span>
      </button>

      {selected && (
        <div className="animate-pop absolute inset-x-3 bottom-3 z-[500] max-h-[75%] overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-lg">
          {comparison && (
            <div className="mb-3">
              <BeforeAfterSlider key={selected.id} before={comparison.beforePhoto} after={comparison.afterPhoto} />
            </div>
          )}
          <div className="flex gap-3">
            {!comparison && <Photo src={selected.photo} alt={selected.title} className="size-20 shrink-0 rounded-md" />}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="truncate font-bold text-fg">{selected.title}</h2>
                <StatusBadge status={selected.status} />
              </div>
              <WasteBadges types={selected.wasteTypes} />
              <div className="flex items-center gap-2 text-sm text-muted">
                <Scale className="size-4" aria-hidden />
                {t("units.kg", { value: selected.estKg })}
                <SeverityBadge severity={selected.severity} />
              </div>
            </div>
          </div>
          <ButtonLink href={`/spot/${selected.id}`} full className="mt-3">
            {t("map.viewSpot")}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
