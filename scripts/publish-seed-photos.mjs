import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";

// Run with node --env-file=.env.local scripts/publish-seed-photos.mjs
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("Supabase configuration is missing");
const db = createClient(url, key, { auth: { persistSession: false } });
const urls = new Map();
for (const name of [...Array.from({ length: 9 }, (_, i) => `s${i + 1}`), "s4-after", "s7-after", "s9-after"]) {
  const file = await readFile(new URL(`../public/seed/${name}.jpg`, import.meta.url));
  const path = `seed/${name}.jpg`;
  const { error } = await db.storage.from("photos").upload(path, file, { contentType: "image/jpeg", upsert: true });
  if (error) throw new Error(`Upload ${name}: ${error.message}`);
  urls.set(name, db.storage.from("photos").getPublicUrl(path).data.publicUrl);
}
for (let i = 1; i <= 9; i++) {
  const { data, error } = await db.from("spots").select("photo_url").eq("id", `s${i}`).maybeSingle();
  if (error) throw error;
  if (data && (!data.photo_url || data.photo_url === `/seed/s${i}.jpg`)) {
    const result = await db.from("spots").update({ photo_url: urls.get(`s${i}`) })
      .eq("id", `s${i}`).eq("photo_url", data.photo_url ?? "");
    if (result.error) throw result.error;
  }
}
for (const [id, spot] of [["c1", "s4"], ["c2", "s7"], ["c3", "s9"]]) {
  const { data, error } = await db.from("cleanups").select("before_photo,after_photo").eq("id", id).maybeSingle();
  if (error) throw error;
  if (data && !data.before_photo && !data.after_photo) {
    const result = await db.from("cleanups").update({ before_photo: urls.get(spot), after_photo: urls.get(`${spot}-after`) }).eq("id", id);
    if (result.error) throw result.error;
  }
}
console.log("Seed photos published and existing empty photo references updated.");
