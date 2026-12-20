import type { DataState } from "@/data/seed";

export type BadgeId = "firstReport" | "organizer" | "volunteer" | "heavyLifter" | "sorter";

export const BADGE_IDS: BadgeId[] = ["firstReport", "organizer", "volunteer", "heavyLifter", "sorter"];

export function earnedBadges(data: DataState): Record<BadgeId, boolean> {
  const me = data.profile.id;
  const mineCleanups = data.cleanups.filter((c) =>
    data.events.some((e) => e.id === c.eventId && e.participants.some((p) => p.userId === me && p.checkedInAt)),
  );
  const kg = mineCleanups.reduce((s, c) => s + c.collectedKg, 0);
  return {
    firstReport: data.spots.some((s) => s.reporterId === me),
    organizer: data.events.some((e) => e.organizerId === me),
    volunteer: data.events.some((e) => e.participants.some((p) => p.userId === me && p.checkedInAt)),
    heavyLifter: kg >= 20,
    sorter: mineCleanups.some((c) => c.recyclableRatio >= 0.7),
  };
}

export const LEVEL_STEP = 100;
export const levelOf = (points: number) => ({
  level: Math.floor(points / LEVEL_STEP) + 1,
  progress: (points % LEVEL_STEP) / LEVEL_STEP,
});
