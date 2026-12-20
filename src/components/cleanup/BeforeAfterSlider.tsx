"use client";

import { useState, type PointerEvent } from "react";
import { useTranslations } from "next-intl";
import { MoveHorizontal } from "lucide-react";

/** Interactive before/after comparison slider for verified cleanups. */
export function BeforeAfterSlider({ before, after }: { before: string; after: string }) {
  const t = useTranslations("cleanup");
  const [pos, setPos] = useState(50);
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width) setPos(Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)));
  };

  if (!before || !after) return null;

  return (
    <div className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-lg border border-border bg-surface-alt">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={t("after")} className="absolute inset-0 size-full object-cover" />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt={t("before")} className="size-full object-cover" />
      </div>

      <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-overlay px-2.5 py-0.5 text-xs font-semibold text-primary-fg">
        {t("before")}
      </span>
      <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-overlay px-2.5 py-0.5 text-xs font-semibold text-primary-fg">
        {t("after")}
      </span>

      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 bg-surface shadow-md"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-surface bg-primary text-primary-fg shadow-md">
          <MoveHorizontal className="size-4" aria-hidden />
        </span>
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label={t("compare")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
        }}
        onKeyDown={(event) => {
          const delta = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -5
            : event.key === "ArrowRight" || event.key === "ArrowUp" ? 5 : 0;
          if (delta || event.key === "Home" || event.key === "End") {
            event.preventDefault();
            setPos(p => event.key === "Home" ? 0 : event.key === "End" ? 100 : Math.max(0, Math.min(100, p + delta)));
          }
        }}
        className="absolute inset-0 z-10 touch-none cursor-ew-resize focus-visible:outline-2 focus-visible:outline-primary"
      />
    </div>
  );
}
