import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

/** Returns a browser Supabase client when env vars are configured, otherwise null. */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key) : null;
  return client;
}

/** Uploads a data URL to the public "photos" bucket if available; falls back to the data URL. */
export async function uploadPhoto(path: string, dataUrl: string): Promise<string> {
  const sb = getSupabase();
  if (!sb || !dataUrl.startsWith("data:image/")) return dataUrl;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const { error } = await sb.storage.from("photos").upload(path, blob, {
      contentType: blob.type || "image/jpeg",
      upsert: true,
    });
    if (error) return dataUrl;
    return sb.storage.from("photos").getPublicUrl(path).data.publicUrl;
  } catch {
    return dataUrl;
  }
}
