"use client";

import { useCallback, useState } from "react";

export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export type GeoState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; lat: number; lng: number }
  | { status: "error" };

export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: "idle" });
  const request = useCallback(
    () =>
      new Promise<{ lat: number; lng: number } | null>((resolve) => {
        if (!("geolocation" in navigator)) {
          setState({ status: "error" });
          return resolve(null);
        }
        setState({ status: "loading" });
        navigator.geolocation.getCurrentPosition(
          (p) => {
            const v = { lat: p.coords.latitude, lng: p.coords.longitude };
            setState({ status: "ok", ...v });
            resolve(v);
          },
          () => {
            setState({ status: "error" });
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 8000 },
        );
      }),
    [],
  );
  return { state, request };
}
