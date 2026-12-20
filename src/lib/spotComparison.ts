import type { Cleanup, Spot } from "./types";

export function getSpotComparison(spot: Spot, cleanups: Cleanup[]) {
  if (spot.status !== "cleaned") return undefined;
  // Bundled demo pairs also work with older browser caches and offline.
  if (["s4", "s7", "s9"].includes(spot.id) &&
      (spot.photo === `/seed/${spot.id}.jpg` || spot.photo.includes(`/photos/seed/${spot.id}.jpg`))) {
    return { beforePhoto: `/seed/${spot.id}.jpg`, afterPhoto: `/seed/${spot.id}-after.jpg` };
  }
  return cleanups.filter(c => c.spotId === spot.id && c.verified && c.beforePhoto && c.afterPhoto)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
}
