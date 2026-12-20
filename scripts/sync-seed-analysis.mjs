import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("Missing Supabase configuration");
const db = createClient(url, key, { auth: { persistSession: false } });
const results = JSON.parse(await readFile(new URL("../src/data/seed-analysis.json", import.meta.url), "utf8"));
const isSeed = value => typeof value === "string" &&
  (value.startsWith("/seed/") || value.startsWith(`${url}/storage/v1/object/public/photos/seed/`));
for (const [id, result] of Object.entries(results.spots)) {
  const { data: row, error } = await db.from("spots").select("photo_url").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!row || !isSeed(row.photo_url)) { console.log(`Skipped ${id}`); continue; }
  const a = result.data;
  const update = await db.from("spots").update({
    waste_types: a.wasteTypes, severity: a.severity, est_kg: a.estKg,
  }).eq("id", id).eq("photo_url", row.photo_url);
  if (update.error) throw update.error;
  console.log(`Updated ${id}`);
}
for (const [id, spot] of [["c1", "s4"], ["c2", "s7"], ["c3", "s9"]]) {
  const { data: row, error } = await db.from("cleanups").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!row || row.spot_id !== spot ||
      !(isSeed(row.before_photo) || row.before_photo === "") ||
      !(isSeed(row.after_photo) || row.after_photo === "")) continue;
  const a = results.cleanups[spot].data;
  const publicPhoto = name => db.storage.from("photos").getPublicUrl(`seed/${name}.jpg`).data.publicUrl;
  const patch = {
    verified: a.cleaned, confidence: a.confidence, collected_kg: a.collectedKg,
    breakdown: a.breakdown, recyclable_ratio: a.recyclableRatio,
    before_photo: publicPhoto(spot), after_photo: publicPhoto(`${spot}-after`),
  };
  const update = await db.from("cleanups").update(patch)
    .eq("id", id).eq("before_photo", row.before_photo).eq("after_photo", row.after_photo).select("id");
  if (update.error) throw update.error;
  if (!update.data?.length) {
    throw new Error(`Cannot update ${id}. Check the cleanups UPDATE policy or use a service role key.`);
  }
  console.log(`Updated ${id}`);
}
