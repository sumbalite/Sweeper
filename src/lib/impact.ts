import { WASTE_TYPES, type Cleanup, type Spot, type WasteType } from "./types";
import type { DataState } from "@/data/seed";

/** Estimated CO2e avoided (kg) per kg of material diverted to recycling/proper disposal. */
const CO2_PER_KG: Record<WasteType, number> = {
  plastic: 1.5,
  glass: 0.3,
  paper: 0.9,
  metal: 4.0,
  organic: 0.4,
  hazardous: 1.0,
  textile: 3.0,
  mixed: 0.2,
};

export function computeImpact(data: DataState) {
  const verified = data.cleanups.filter((c) => c.verified);
  const totalKg = verified.reduce((s, c) => s + c.collectedKg, 0);
  const recyclableKg = verified.reduce((s, c) => s + c.collectedKg * c.recyclableRatio, 0);
  const byType = Object.fromEntries(WASTE_TYPES.map((w) => [w, 0])) as Record<WasteType, number>;
  verified.forEach((c) => {
    (Object.entries(c.breakdown) as [WasteType, number][]).forEach(([w, kg]) => (byType[w] += kg));
  });
  const volunteers = new Set<string>();
  const checkIns = data.events.reduce(
    (n, e) =>
      n +
      e.participants.filter((p) => {
        if (p.checkedInAt) volunteers.add(p.userId);
        return !!p.checkedInAt;
      }).length,
    0,
  );
  const cleanedSpots = data.spots.filter((s) => s.status === "cleaned").length;
  const recurring = data.spots.filter((s) => s.recurrences > 0).length;
  const cleanedEver = data.spots.filter((s) => s.status === "cleaned" || s.recurrences > 0).length;

  // last 6 weeks, oldest first
  const week = 7 * 86_400_000;
  const now = Date.now();
  const weekly = Array.from({ length: 6 }, (_, i) => {
    const start = now - (5 - i + 1) * week;
    const end = start + week;
    const kg = verified
      .filter((c) => {
        const t = +new Date(c.createdAt);
        return t >= start && t < end;
      })
      .reduce((s, c) => s + c.collectedKg, 0);
    return { start, kg };
  });

  const co2SavedKg = (Object.entries(byType) as [WasteType, number][]).reduce(
    (s, [w, kg]) => s + kg * CO2_PER_KG[w],
    0,
  );
  const bottlesEq = Math.round(byType.plastic / 0.025 || 0);
  // Avg passenger car emits ~0.12 kg CO2 per km
  const carKmEq = Math.round(co2SavedKg / 0.12);
  const openSpots = data.spots.filter((s) => s.status === "open");
  const scheduledSpots = data.spots.filter((s) => s.status === "scheduled");
  const pendingKg = openSpots.reduce((s, p) => s + p.estKg, 0);
  const goalKg = Math.max(50, Math.ceil((totalKg + 15) / 25) * 25);

  return {
    totalKg,
    recyclableKg,
    nonRecyclableKg: Math.max(0, totalKg - recyclableKg),
    recyclablePct: totalKg ? recyclableKg / totalKg : 0,
    co2SavedKg,
    bottlesEq,
    carKmEq,
    goalKg,
    goalProgress: Math.min(1, totalKg / goalKg),
    byType,
    checkIns,
    volunteers: volunteers.size,
    totalSpots: data.spots.length,
    cleanedSpots,
    scheduledSpots: scheduledSpots.length,
    openSpots: openSpots.length,
    pendingKg,
    recurring,
    recurrenceRate: cleanedEver ? recurring / cleanedEver : 0,
    weekly,
    cleanups: verified.length,
    recentCleanups: [...verified]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 4),
  };
}

export type ActionHint = "permanentBin" | "hazardPickup" | "prioritySweep" | "communitySweep";

export function hotspotAction(s: Spot): ActionHint {
  if (s.recurrences > 0) return "permanentBin";
  if (s.wasteTypes.includes("hazardous")) return "hazardPickup";
  if (s.estKg >= 15) return "prioritySweep";
  return "communitySweep";
}

export function hotspots(spots: Spot[]) {
  return [...spots]
    .filter((s) => s.recurrences > 0 || s.status === "open")
    .sort((a, b) => b.recurrences * 20 + b.estKg - (a.recurrences * 20 + a.estKg))
    .slice(0, 5);
}

const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

export function buildCsv(spots: Spot[], cleanups: Cleanup[]) {
  const header = [
    "id",
    "title",
    "lat",
    "lng",
    "status",
    "waste_types",
    "severity",
    "est_kg",
    "recurrences",
    "collected_kg",
    "reported_at",
  ];
  const rows = spots.map((s) => {
    const kg = cleanups.filter((c) => c.spotId === s.id && c.verified).reduce((n, c) => n + c.collectedKg, 0);
    return [
      s.id,
      s.title,
      s.lat,
      s.lng,
      s.status,
      s.wasteTypes.join("|"),
      s.severity,
      s.estKg,
      s.recurrences,
      kg,
      s.createdAt,
    ]
      .map(esc)
      .join(",");
  });
  return [header.join(","), ...rows].join("\n");
}
