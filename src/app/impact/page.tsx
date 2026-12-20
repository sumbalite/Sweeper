"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import clsx from "clsx";
import {
  BadgeCheck,
  Car,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Flame,
  Leaf,
  Printer,
  Recycle,
  Repeat,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useData } from "@/data/store";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader, ProgressBar, Spinner } from "@/components/ui/Misc";
import { SpotMap } from "@/components/map/SpotMapLazy";
import { buildCsv, computeImpact, hotspotAction, hotspots } from "@/lib/impact";
import { STATUS_DOT, WASTE_META } from "@/lib/waste";
import { WASTE_TYPES } from "@/lib/types";
import { CityReport } from "@/components/impact/CityReport";

const round1 = (n: number) => Math.round(n * 10) / 10;

export default function ImpactPage() {
  const t = useTranslations();
  const format = useFormatter();
  const locale = useLocale();
  const { ready, data } = useData();
  const m = useMemo(() => (data ? computeImpact(data) : null), [data]);

  if (!ready || !m || !data) {
    return (
      <div className="grid h-64 place-items-center">
        <Spinner />
      </div>
    );
  }

  const maxWeek = Math.max(...m.weekly.map((w) => w.kg), 1);
  const typeEntries = WASTE_TYPES.map((w) => [w, m.byType[w]] as const)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  const typeTotal = typeEntries.reduce((s, [, v]) => s + v, 0) || 1;
  const hot = hotspots(data.spots);
  const totalSpotsSafe = Math.max(m.totalSpots, 1);

  const exportCsv = () => {
    const blob = new Blob([buildCsv(data.spots, data.cleanups)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sweepr-hotspots.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="impact-screen">
      <PageHeader title={t("impact.title")} subtitle={t("impact.subtitle")} />

      <div className="space-y-4 px-4">
        {/* 1. Hero Impact Card */}
        <Card className="animate-pop space-y-4 border-primary/30 bg-primary-soft">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                {t("impact.totalKg")}
              </p>
              <p className="mt-1 text-4xl font-extrabold tracking-tight text-fg">
                {t("units.kg", { value: round1(m.totalKg) })}
              </p>
            </div>
            <Badge tone="success">
              <BadgeCheck className="size-3.5" aria-hidden />
              {t("impact.verifiedCount", { count: m.cleanups })}
            </Badge>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-fg">
              <span>{t("impact.goalLabel")}</span>
              <span>
                {t("impact.goalProgress", {
                  current: round1(m.totalKg),
                  goal: m.goalKg,
                  pct: Math.round(m.goalProgress * 100),
                })}
              </span>
            </div>
            <ProgressBar value={m.goalProgress} className="bg-surface/80" />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <div className="rounded-md bg-surface/90 p-2.5 text-center shadow-sm">
              <Leaf className="mx-auto size-4 text-success" aria-hidden />
              <p className="mt-1 text-base font-bold text-fg">
                {t("units.kg", { value: round1(m.co2SavedKg) })}
              </p>
              <p className="text-[11px] leading-tight text-muted">{t("impact.co2Saved")}</p>
            </div>
            <div className="rounded-md bg-surface/90 p-2.5 text-center shadow-sm">
              <Car className="mx-auto size-4 text-info" aria-hidden />
              <p className="mt-1 text-base font-bold text-fg">
                {t("impact.km", { value: m.carKmEq })}
              </p>
              <p className="text-[11px] leading-tight text-muted">{t("impact.carOffset")}</p>
            </div>
            <div className="rounded-md bg-surface/90 p-2.5 text-center shadow-sm">
              <Users className="mx-auto size-4 text-warning" aria-hidden />
              <p className="mt-1 text-base font-bold text-fg">{m.volunteers}</p>
              <p className="text-[11px] leading-tight text-muted">{t("impact.volunteers")}</p>
            </div>
          </div>
        </Card>

        {/* 2. Neighborhood Status Pipeline */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-fg">{t("impact.pipelineTitle")}</h2>
            <span className="text-xs text-muted">
              {t("impact.pendingEstimate", { kg: round1(m.pendingKg) })}
            </span>
          </div>
          <div className="flex h-3 overflow-hidden rounded-full bg-surface-alt">
            <div
              className="bg-status-cleaned transition-all"
              style={{ width: `${(m.cleanedSpots / totalSpotsSafe) * 100}%` }}
            />
            <div
              className="bg-status-scheduled transition-all"
              style={{ width: `${(m.scheduledSpots / totalSpotsSafe) * 100}%` }}
            />
            <div
              className="bg-status-open transition-all"
              style={{ width: `${(m.openSpots / totalSpotsSafe) * 100}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-surface-alt p-2">
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
                <span className={clsx("size-2 rounded-full", STATUS_DOT.open)} />
                {t("status.open")}
              </p>
              <p className="mt-0.5 text-lg font-bold text-fg">{m.openSpots}</p>
            </div>
            <div className="rounded-md bg-surface-alt p-2">
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
                <span className={clsx("size-2 rounded-full", STATUS_DOT.scheduled)} />
                {t("status.scheduled")}
              </p>
              <p className="mt-0.5 text-lg font-bold text-fg">{m.scheduledSpots}</p>
            </div>
            <div className="rounded-md bg-surface-alt p-2">
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
                <span className={clsx("size-2 rounded-full", STATUS_DOT.cleaned)} />
                {t("status.cleaned")}
              </p>
              <p className="mt-0.5 text-lg font-bold text-fg">{m.cleanedSpots}</p>
            </div>
          </div>
        </Card>

        {/* 3. Recycling Diversion & Material Composition */}
        <Card className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-bold text-fg">
                <Recycle className="size-5 text-success" aria-hidden />
                {t("impact.byType")}
              </h2>
              <p className="text-xs text-muted">
                {t("impact.diversionSummary", {
                  recyclable: round1(m.recyclableKg),
                  other: round1(m.nonRecyclableKg),
                })}
              </p>
            </div>
            <Badge tone="success">
              {t("impact.recycledPct", { pct: Math.round(m.recyclablePct * 100) })}
            </Badge>
          </div>

          <div className="flex h-3.5 overflow-hidden rounded-full bg-surface-alt">
            {typeEntries.map(([w, kg]) => (
              <div
                key={w}
                className={clsx("h-full", WASTE_META[w].bg)}
                style={{ width: `${(kg / typeTotal) * 100}%` }}
              />
            ))}
          </div>

          <ul className="space-y-2">
            {typeEntries.map(([w, kg]) => {
              const pct = Math.round((kg / typeTotal) * 100);
              return (
                <li key={w} className="flex items-center gap-2 text-sm">
                  <span className={clsx("size-3 shrink-0 rounded-full", WASTE_META[w].bg)} />
                  <span className="font-medium text-fg">{t(`waste.${w}`)}</span>
                  {WASTE_META[w].recyclable && (
                    <Recycle className="size-3.5 text-success" aria-label={t("scan.recyclable")} />
                  )}
                  <span className="ml-auto text-xs text-muted">{pct}%</span>
                  <span className="w-16 text-right font-semibold text-fg">
                    {t("units.kg", { value: round1(kg) })}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* 4. Weekly Collection Trend */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-fg">
              <Scale className="size-4 text-primary" aria-hidden />
              {t("impact.weekly")}
            </h2>
            <span className="text-xs text-muted">{t("impact.last6Weeks")}</span>
          </div>
          <div className="flex h-36 items-end gap-2 border-b border-border/60 pb-2">
            {m.weekly.map((w, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[11px] font-semibold text-fg">
                  {w.kg > 0 ? round1(w.kg) : ""}
                </span>
                <div
                  className={clsx(
                    "w-full rounded-t-md transition-all",
                    w.kg > 0 ? "bg-primary" : "bg-surface-alt",
                  )}
                  style={{ height: `${Math.max(6, (w.kg / maxWeek) * 100)}%` }}
                />
                <span className="text-[10px] text-muted">
                  {format.dateTime(new Date(w.start), { day: "numeric", month: "short" })}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* 5. Recurrence Heat Map */}
        <Card className="space-y-3 overflow-hidden p-0">
          <div className="flex items-center justify-between px-4 pt-4">
            <h2 className="flex items-center gap-2 font-bold text-fg">
              <Flame className="size-5 text-danger" aria-hidden />
              {t("impact.heat")}
            </h2>
            <Badge tone={m.recurrenceRate > 0.3 ? "danger" : "warning"}>
              <Repeat className="size-3" aria-hidden />
              {t("impact.recurrenceRate", { pct: Math.round(m.recurrenceRate * 100) })}
            </Badge>
          </div>
          <div className="h-56 overflow-hidden">
            <SpotMap spots={data.spots} heat />
          </div>
          <p className="px-4 pb-4 text-xs text-muted">{t("impact.heatHint")}</p>
        </Card>

        {/* 6. Actionable Priority Hotspots */}
        <Card className="space-y-3">
          <div>
            <h2 className="font-bold text-fg">{t("impact.topHotspots")}</h2>
            <p className="text-xs text-muted">{t("impact.topHotspotsHint")}</p>
          </div>
          <ol className="space-y-2">
            {hot.map((s, i) => {
              const action = hotspotAction(s);
              return (
                <li key={s.id}>
                  <Link
                    href={`/spot/${s.id}`}
                    className="flex items-center gap-3 rounded-md border border-border/60 bg-bg p-2.5 transition hover:bg-surface-alt"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-danger-soft text-xs font-bold text-danger">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-fg">{s.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge tone={action === "permanentBin" || action === "hazardPickup" ? "danger" : "warning"}>
                          {t(`impact.actions.${action}`)}
                        </Badge>
                        <span className="text-xs text-muted">
                          {s.recurrences > 0
                            ? t("impact.times", { count: s.recurrences })
                            : t("units.kg", { value: s.estKg })}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ol>
        </Card>

        {/* 7. Recent Verified Cleanups */}
        {m.recentCleanups.length > 0 && (
          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-bold text-fg">
              <Sparkles className="size-4 text-primary" aria-hidden />
              {t("impact.recentCleanups")}
            </h2>
            <ul className="space-y-2">
              {m.recentCleanups.map((c) => {
                const spot = data.spots.find((s) => s.id === c.spotId);
                return (
                  <li key={c.id}>
                    <Link
                      href={`/events/${c.eventId}`}
                      className="flex items-center justify-between gap-2 rounded-md bg-surface-alt p-2.5 text-sm transition hover:opacity-90"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-fg">{spot?.title ?? c.spotId}</p>
                        <p className="text-xs text-muted">
                          {format.dateTime(new Date(c.createdAt), { dateStyle: "medium" })} ·{" "}
                          {t("impact.recycledPct", { pct: Math.round(c.recyclableRatio * 100) })}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-bold text-fg">{t("units.kg", { value: round1(c.collectedKg) })}</p>
                        <p className="text-[11px] font-semibold text-success">
                          {t("cleanup.verified", { pct: Math.round(c.confidence * 100) })}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {/* 8. Verification Methodology & Open Data Export */}
        <Card className="space-y-3 border-border bg-surface">
          <div className="flex items-center gap-2 font-bold text-fg">
            <ShieldCheck className="size-5 text-primary" aria-hidden />
            {t("impact.measureTitle")}
          </div>
          <p className="text-sm text-muted">{t("impact.measureText")}</p>
          <div className="grid grid-cols-1 gap-2 pt-1 print:hidden">
            <Button full variant="primary" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden />
              {t("impact.printPdf")}
            </Button>
            <Button full variant="secondary" onClick={exportCsv}>
              <FileSpreadsheet className="size-4" aria-hidden />
              {t("impact.export")}
              <Download className="ml-auto size-4 opacity-70" aria-hidden />
            </Button>
          </div>
        </Card>
      </div>
      </div>
      <CityReport data={data} metrics={m} locale={locale} />
    </div>
  );
}
