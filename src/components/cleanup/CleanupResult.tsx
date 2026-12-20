"use client";

import { useTranslations } from "next-intl";
import clsx from "clsx";
import { BadgeCheck, Recycle, Scale, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Stat } from "@/components/ui/Misc";
import { BeforeAfterSlider } from "./BeforeAfterSlider";
import { WASTE_META } from "@/lib/waste";
import type { Cleanup, CleanupAnalysis, WasteType } from "@/lib/types";

type R = Pick<Cleanup, "verified" | "confidence" | "collectedKg" | "breakdown" | "recyclableRatio"> & {
  beforePhoto?: string;
  afterPhoto?: string;
  note?: string;
};

export function CleanupResult({ r }: { r: R | CleanupAnalysis & { verified?: boolean } }) {
  const t = useTranslations();
  const verified = "verified" in r && r.verified !== undefined ? r.verified : (r as CleanupAnalysis).cleaned;
  const entries = (Object.entries(r.breakdown) as [WasteType, number][]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, v]) => v), 1);
  return (
    <Card className="animate-pop space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-fg">{t("cleanup.result")}</h3>
        {verified ? (
          <Badge tone="success">
            <BadgeCheck className="size-3.5" aria-hidden />
            {t("cleanup.verified", { pct: Math.round(r.confidence * 100) })}
          </Badge>
        ) : (
          <Badge tone="danger">
            <ShieldAlert className="size-3.5" aria-hidden />
            {t("cleanup.notVerified")}
          </Badge>
        )}
      </div>
      {"note" in r && r.note && <p className="text-sm text-muted">{r.note}</p>}
      {"beforePhoto" in r && "afterPhoto" in r && r.beforePhoto && r.afterPhoto && (
        <BeforeAfterSlider before={r.beforePhoto} after={r.afterPhoto} />
      )}
      <div className="grid grid-cols-2 gap-3">
        <Stat label={t("cleanup.collected")} value={t("units.kg", { value: r.collectedKg })} icon={<Scale className="size-4" />} />
        <Stat
          label={t("cleanup.recyclable")}
          value={`${Math.round(r.recyclableRatio * 100)}%`}
          icon={<Recycle className="size-4" />}
          tone="success"
        />
      </div>
      <ul className="space-y-2">
        {entries.map(([w, kg]) => (
          <li key={w} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="font-medium text-fg">{t(`waste.${w}`)}</span>
              <span className="text-muted">{t("units.kg", { value: kg })}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-alt">
              <div
                className={clsx("h-full rounded-full", WASTE_META[w].bg)}
                style={{ width: `${(kg / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
