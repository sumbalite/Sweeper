import "server-only";
import { recyclableRatio } from "@/lib/waste";
import type { CleanupAnalysis, ItemAnalysis, SpotAnalysis, WasteType } from "@/lib/types";
import { WASTE_TYPES } from "@/lib/types";
import { getProviders, type ImagePart } from "./providers";
import {
  LANGUAGE_NAMES,
  cleanupAnalysisSchema,
  cleanupPrompt,
  itemAnalysisSchema,
  itemPrompt,
  spotAnalysisSchema,
  spotPrompt,
} from "./schemas";

export type AiResult<T> = { data: T; source: "ai" | "fallback"; provider?: string };

function extractJson(text: string): unknown {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  return JSON.parse(start >= 0 ? cleaned.slice(start, end + 1) : cleaned);
}

type RunOut<T> = { data: T; provider: string } | { error: "ai_quota" | "ai_unavailable" };

async function run<T>(
  prompt: string,
  images: ImagePart[],
  parse: (raw: unknown) => T,
): Promise<RunOut<T> | null> {
  const providers = getProviders();
  if (providers.length === 0) return null;
  let sawQuota = false;
  for (const p of providers) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const text = await p.generate(prompt, images);
        return { data: parse(extractJson(text)), provider: p.name };
      } catch (e) {
        const msg = (e as Error).message ?? "";
        console.warn(`[ai] ${p.name} attempt ${attempt + 1} failed:`, msg);
        if (/\b429\b|RESOURCE_EXHAUSTED|quota/i.test(msg)) sawQuota = true;
        if (attempt === 0) await new Promise((r) => setTimeout(r, 700));
      }
    }
  }
  return { error: sawQuota ? "ai_quota" : "ai_unavailable" };
}

export async function analyzeSpot(image: ImagePart, locale: string): Promise<AiResult<SpotAnalysis>> {
  const lang = LANGUAGE_NAMES[locale] ?? "English";
  const out = await run(spotPrompt(lang), [image], (raw) => {
    const r = spotAnalysisSchema.parse(raw);
    return { ...r, wasteTypes: r.wasteTypes as WasteType[], disposal: r.disposal as SpotAnalysis["disposal"] };
  });
  if (out && "data" in out) return { data: out.data, source: "ai", provider: out.provider };
  if (out && "error" in out) throw new Error(out.error);
  throw new Error("ai_unavailable");
}

export async function verifyCleanup(
  before: ImagePart,
  after: ImagePart,
  locale: string,
  expectedKg?: number,
): Promise<AiResult<CleanupAnalysis>> {
  const lang = LANGUAGE_NAMES[locale] ?? "English";
  const out = await run(cleanupPrompt(lang, expectedKg), [before, after], (raw) => {
    const r = cleanupAnalysisSchema.parse(raw);
    const breakdown: Partial<Record<WasteType, number>> = {};
    for (const [k, v] of Object.entries(r.breakdown)) {
      if ((WASTE_TYPES as string[]).includes(k) && v > 0) breakdown[k as WasteType] = v;
    }
    let collectedKg = r.collectedKg;
    // Clamp against wild overshoot vs the spot's initial estimate
    if (expectedKg && expectedKg > 0 && collectedKg > expectedKg * 1.1) {
      const factor = expectedKg / collectedKg;
      collectedKg = Math.round(expectedKg * 10) / 10;
      for (const k of Object.keys(breakdown) as WasteType[]) {
        breakdown[k] = Math.round((breakdown[k] ?? 0) * factor * 10) / 10;
      }
    }
    // Keep breakdown sum aligned with collectedKg when breakdown is non-empty
    const sum = Object.values(breakdown).reduce((s, v) => s + (v ?? 0), 0);
    if (sum > 0 && collectedKg > 0 && Math.abs(sum - collectedKg) / collectedKg > 0.15) {
      const factor = collectedKg / sum;
      for (const k of Object.keys(breakdown) as WasteType[]) {
        breakdown[k] = Math.round((breakdown[k] ?? 0) * factor * 10) / 10;
      }
    }
    return {
      cleaned: r.cleaned,
      confidence: r.confidence,
      collectedKg: Math.round(collectedKg * 10) / 10,
      breakdown,
      recyclableRatio: recyclableRatio(breakdown),
      note: r.note,
    };
  });
  if (out && "data" in out) return { data: out.data, source: "ai", provider: out.provider };
  if (out && "error" in out) throw new Error(out.error);
  throw new Error("ai_unavailable");
}

export async function analyzeItem(image: ImagePart, locale: string): Promise<AiResult<ItemAnalysis>> {
  const lang = LANGUAGE_NAMES[locale] ?? "English";
  const out = await run(itemPrompt(lang), [image], (raw) => {
    const r = itemAnalysisSchema.parse(raw);
    return { ...r, material: r.material as WasteType, bin: r.bin as ItemAnalysis["bin"] };
  });
  if (out && "data" in out) return { data: out.data, source: "ai", provider: out.provider };
  if (out && "error" in out) throw new Error(out.error);
  throw new Error("ai_unavailable");
}
