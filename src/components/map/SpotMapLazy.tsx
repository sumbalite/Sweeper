"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui/Misc";

/** Leaflet touches `window`, so it must be client-only. */
export const SpotMap = dynamic(() => import("./SpotMap"), {
  ssr: false,
  loading: () => (
    <div className="grid size-full place-items-center bg-surface-alt">
      <Spinner />
    </div>
  ),
});
