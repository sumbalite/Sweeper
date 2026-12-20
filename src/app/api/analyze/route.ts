import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { analyzeItem, analyzeSpot, verifyCleanup } from "@/server/ai";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/i18n/config";

export const maxDuration = 60;

const imageInput = z
  .string()
  .max(3_500_000)
  .refine(
    (v) => /^data:image\/(jpeg|png|webp);base64,/.test(v) || /^https:\/\/.+/.test(v),
    "invalid_image",
  );
const body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("spot"), image: imageInput }),
  z.object({ kind: z.literal("item"), image: imageInput }),
  z.object({
    kind: z.literal("cleanup"),
    before: imageInput,
    after: imageInput,
    expectedKg: z.number().min(0).max(5000).optional(),
  }),
]);

async function toPart(src: string) {
  if (src.startsWith("data:image/")) {
    const [head, base64] = src.split(",");
    return { mime: head.slice(5, head.indexOf(";")), base64 };
  }
  const res = await fetch(src);
  if (!res.ok) throw new Error("image_fetch_failed");
  const ct = res.headers.get("content-type") || "image/jpeg";
  const mime = ct.split(";")[0].trim();
  const buf = Buffer.from(await res.arrayBuffer());
  return { mime, base64: buf.toString("base64") };
}

export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request" }, { status: 400 });

  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(c) ? c : DEFAULT_LOCALE;
  const b = parsed.data;

  try {
    if (b.kind === "item") return NextResponse.json(await analyzeItem(await toPart(b.image), locale));
    if (b.kind === "spot") return NextResponse.json(await analyzeSpot(await toPart(b.image), locale));
    const [beforePart, afterPart] = await Promise.all([toPart(b.before), toPart(b.after)]);
    return NextResponse.json(await verifyCleanup(beforePart, afterPart, locale, b.expectedKg));
  } catch (e) {
    const msg = (e as Error).message;
    if (msg === "image_fetch_failed") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    const code = msg === "ai_quota" ? "ai_quota" : "ai_unavailable";
    return NextResponse.json({ error: code }, { status: code === "ai_quota" ? 429 : 503 });
  }
}

