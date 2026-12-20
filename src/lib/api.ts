import type { CleanupAnalysis, ItemAnalysis, SpotAnalysis } from "./types";

export type AiResponse<T> = { data: T; source: "ai" | "fallback"; provider?: string };

async function post<T>(payload: unknown): Promise<AiResponse<T>> {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "analyze_failed");
  }
  return res.json();
}

export function aiErrorKey(err: unknown): "report.aiQuota" | "report.aiUnavailable" | "report.analyzeFailed" {
  const code = err instanceof Error ? err.message : "";
  if (code === "ai_quota") return "report.aiQuota";
  if (code === "ai_unavailable") return "report.aiUnavailable";
  return "report.analyzeFailed";
}

export const analyzeSpotPhoto = (image: string) => post<SpotAnalysis>({ kind: "spot", image });
export const verifyCleanupPhotos = (before: string, after: string, expectedKg?: number) =>
  post<CleanupAnalysis>({ kind: "cleanup", before, after, expectedKg });

export const analyzeItemPhoto = (image: string) => post<ItemAnalysis>({ kind: "item", image });

