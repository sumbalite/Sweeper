import { z } from "zod";
import { WASTE_TYPES } from "@/lib/types";

const wasteEnum = z.enum(WASTE_TYPES as [string, ...string[]]);
const binEnum = z.enum(["blue", "green", "yellow", "gray", "brown", "red"]);

export const spotAnalysisSchema = z.object({
  isWaste: z.boolean(),
  wasteTypes: z.array(wasteEnum).max(5),
  severity: z.enum(["low", "medium", "high"]),
  estKg: z.number().min(0).max(5000),
  neededItems: z.array(z.string()).max(8),
  disposal: z.array(z.object({ type: wasteEnum, bin: binEnum })).max(8),
  note: z.string().max(400),
});

export const cleanupAnalysisSchema = z.object({
  cleaned: z.boolean(),
  confidence: z.number().min(0).max(1),
  collectedKg: z.number().min(0).max(5000),
  breakdown: z.record(z.string(), z.number().min(0)),
  note: z.string().max(400),
});

const TYPES = WASTE_TYPES.join(", ");

export const spotPrompt = (language: string) => `You are a waste-analysis assistant for a community cleanup app.
Look at the photo and respond with ONLY a JSON object (no markdown) with these keys:
- isWaste (boolean): true ONLY if the photo clearly shows litter, trash pile, or illegal waste dumping. If it is a clean indoor room, selfie, furniture, or normal household objects (like an empty bucket or bag), return false.
- wasteTypes (array, 0-5 items from: ${TYPES}): include only materials supported by clearly visible objects. Do not infer plastic from color or assume every bottle is plastic. Use mixed for unidentifiable debris. Do not infer hazardous waste from containers alone.
- severity ("low" | "medium" | "high"): low = a few items, medium = a heap, high = large area or dumping.
- estKg (number): conservative visual estimate of visible waste in kilograms. Account for scale and avoid extrapolating beyond the frame.
- neededItems (array from: gloves, bags, grabber, sorting_bins, broom, rake, wheelbarrow, water, sanitizer, first_aid, vest, sunscreen): what volunteers should bring.
- disposal (array of {type, bin}): for each waste type, bin color: blue=plastic/metal, green=glass, yellow=paper, gray=metal, brown=organic, red=hazardous.
- note (string): one short sentence in ${language} describing what you see.
Always return valid JSON.`;

export const cleanupPrompt = (language: string, expectedKg?: number) => `You verify a community cleanup. Image 1 is BEFORE, image 2 is AFTER, same place.
${expectedKg && expectedKg > 0 ? `The initial AI report estimated the waste in Image 1 at roughly ${expectedKg} kg. Keep your collectedKg consistent with that initial estimate (around 85%–100% of ${expectedKg} kg if fully cleaned, or proportionally less if partially cleaned; never exceed ${(expectedKg * 1.1).toFixed(1)} kg).` : ""}
Respond with ONLY a JSON object (no markdown):
- cleaned (boolean): true if image 2 is clearly much cleaner and appears to be the same location as image 1.
- confidence (number 0-1).
- collectedKg (number): estimated kilograms of waste removed (must match the sum of breakdown values).
- breakdown (object): kg per waste type for the removed waste. Keys only from: ${TYPES}.
- note (string): one short sentence in ${language} explaining the verdict.
Always return valid JSON.`;

export const LANGUAGE_NAMES: Record<string, string> = { en: "English", tr: "Turkish" };

export const itemAnalysisSchema = z.object({
  isItem: z.boolean(),
  name: z.string().max(80),
  material: wasteEnum,
  recyclable: z.boolean(),
  bin: binEnum,
  tip: z.string().max(240),
});

export const itemPrompt = (language: string) => `You help people recycle correctly. Look at the photo of ONE item and respond with ONLY a JSON object (no markdown):
- isItem (boolean): true if there is a clear everyday item/packaging in the photo.
- name (string): short name of the item in ${language}.
- material (one of: ${TYPES}): main material.
- recyclable (boolean): true if it can normally be recycled in curbside recycling.
- bin (one of: blue, green, yellow, gray, brown, red): blue=plastic, green=glass, yellow=paper, gray=metal/textile, brown=organic/general, red=hazardous.
- tip (string): one short practical tip in ${language} (e.g. rinse it, remove the cap, take to a drop-off point).
Always return valid JSON.`;
