"use client";

import { useTranslations, useFormatter } from "next-intl";
import type { DataState } from "@/data/seed";
import { computeImpact, hotspotAction, hotspots } from "@/lib/impact";
import { WASTE_TYPES } from "@/lib/types";

export function CityReport({ data, metrics: m, locale }: {
  data: DataState;
  metrics: ReturnType<typeof computeImpact>;
  locale: string;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const number = (n: number) => format.number(n, { maximumFractionDigits: 1 });
  const materials = WASTE_TYPES.filter(w => m.byType[w] > 0).sort((a, b) => m.byType[b] - m.byType[a]);
  return (
    <article className="city-report">
      <header>
        <p>Sweepr · {t("cityReport.brief")}</p>
        <h1>{t("cityReport.title")}</h1>
        <p>{format.dateTime(new Date(), { dateStyle: "long" })} · {locale.toUpperCase()}</p>
      </header>
      <section>
        <h2>{t("cityReport.summary")}</h2>
        <p>{t("cityReport.summaryText", { kg: number(m.totalKg), count: m.cleanups, volunteers: m.volunteers })}</p>
        <div className="report-metrics">
          <div><strong>{number(m.totalKg)} kg</strong><span>{t("impact.totalKg")}</span></div>
          <div><strong>{number(m.recyclablePct * 100)}%</strong><span>{t("cityReport.diversion")}</span></div>
          <div><strong>{number(m.co2SavedKg)} kg</strong><span>{t("impact.co2Saved")}</span></div>
          <div><strong>{m.volunteers}</strong><span>{t("impact.volunteers")}</span></div>
        </div>
      </section>
      <section>
        <h2>{t("impact.pipelineTitle")}</h2>
        <table><tbody>
          {(["open", "scheduled", "cleaned"] as const).map((s, i) =>
            <tr key={s}><th>{t(`status.${s}`)}</th><td>{[m.openSpots, m.scheduledSpots, m.cleanedSpots][i]}</td></tr>)}
        </tbody></table>
        <p>{t("impact.pendingEstimate", { kg: number(m.pendingKg) })}</p>
      </section>
      <section>
        <h2>{t("impact.byType")}</h2>
        {materials.length ? <table><tbody>{materials.map(w =>
          <tr key={w}><th>{t(`waste.${w}`)}</th><td>{number(m.byType[w])} kg</td></tr>
        )}</tbody></table> : <p>{t("cityReport.noData")}</p>}
      </section>
      <section>
        <h2>{t("impact.topHotspots")}</h2>
        {hotspots(data.spots).length ? <table><thead><tr>
          <th>{t("cityReport.location")}</th><th>{t("cityReport.action")}</th>
        </tr></thead><tbody>{hotspots(data.spots).map(s =>
          <tr key={s.id}><td>{s.title}<small>{s.lat}, {s.lng}</small></td>
          <td>{t(`impact.actions.${hotspotAction(s)}`)}</td></tr>
        )}</tbody></table> : <p>{t("cityReport.noData")}</p>}
      </section>
      <section>
        <h2>{t("cityReport.method")}</h2>
        <p>{t("cityReport.methodText")}</p>
      </section>
      <footer>Sweepr · {t("cityReport.brief")}</footer>
    </article>
  );
}
