import { useEffect } from "react";

/** Reads a File and returns a downscaled JPEG data URL (keeps uploads small and AI calls fast). */
export async function fileToResizedDataUrl(file: File, maxSize = 1024, quality = 0.72): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unsupported");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

export type ClipboardResult =
  | { ok: true; file: File }
  | { ok: false; reason: "denied" | "empty" };

/** Reads an image from the system clipboard (when user clicks a "Paste photo" button). */
export async function readClipboardImage(): Promise<ClipboardResult> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.read) {
    return { ok: false, reason: "denied" };
  }
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const imgType = item.types.find((t) => t.startsWith("image/"));
      if (imgType) {
        const blob = await item.getType(imgType);
        return { ok: true, file: new File([blob], "pasted.png", { type: imgType }) };
      }
      if (item.types.includes("text/html")) {
        const html = await (await item.getType("text/html")).text();
        const m = html.match(/<img[^>]+src=["'](data:image\/[^"']+)["']/i);
        if (m?.[1]) {
          const blob = await (await fetch(m[1])).blob();
          return { ok: true, file: new File([blob], "pasted.png", { type: blob.type || "image/png" }) };
        }
      }
    }
    return { ok: false, reason: "empty" };
  } catch (e) {
    const name = (e as Error)?.name ?? "";
    if (name === "NotAllowedError" || name === "SecurityError") {
      return { ok: false, reason: "denied" };
    }
    return { ok: false, reason: "empty" };
  }
}

/** Extracts the first image File from a DragEvent (drag-and-drop). */
export function extractDroppedImage(e: React.DragEvent): File | null {
  const files = e.dataTransfer?.files;
  if (files) {
    for (const f of Array.from(files)) {
      if (f.type.startsWith("image/")) return f;
    }
  }
  const items = e.dataTransfer?.items;
  if (items) {
    for (const item of Array.from(items)) {
      if (item.kind === "file" && item.type.startsWith("image/")) {
        const f = item.getAsFile();
        if (f) return f;
      }
    }
  }
  return null;
}

/** Listens for Ctrl+V / Cmd+V / Win+V image paste events while `enabled` is true. */
export function useImagePaste(enabled: boolean, onFile: (file: File) => void) {
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length > 0) {
        const img = Array.from(files).find((f) => f.type.startsWith("image/"));
        if (img) {
          e.preventDefault();
          onFile(img);
          return;
        }
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            onFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", handler);
    return () => window.removeEventListener("paste", handler);
  }, [enabled, onFile]);
}
