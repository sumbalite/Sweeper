"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Camera, ClipboardPaste, Image as ImageIcon, X } from "lucide-react";
import { extractDroppedImage, readClipboardImage, useImagePaste } from "@/lib/image";

/**
 * Clean bottom-sheet photo source picker (Camera / Gallery / Paste / Drag & Drop).
 * Also accepts Ctrl+V / Win+V and drag-and-drop while open.
 */
export function PhotoPicker({
  open,
  onClose,
  onPick,
  onPasteEmpty,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (file: File) => void;
  onPasteEmpty?: () => void;
}) {
  const t = useTranslations("picker");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);

  const handleClose = () => {
    setPasteHint(null);
    onClose();
  };

  const handleFile = (file?: File | null) => {
    if (!file) return;
    setPasteHint(null);
    onClose();
    onPick(file);
  };

  useImagePaste(open, (f) => handleFile(f));

  return (
    <>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("title")}
          onClick={handleClose}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleFile(extractDroppedImage(e));
          }}
          className="fixed inset-0 z-[2000] grid place-items-end justify-items-center bg-overlay"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop w-full max-w-app space-y-2 rounded-t-lg bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-lg"
          >
            <div className="flex items-center justify-between pb-1">
              <h3 className="font-bold text-fg">{t("title")}</h3>
              <button
                type="button"
                onClick={handleClose}
                aria-label={t("cancel")}
                className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-alt"
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>

            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="flex h-13 w-full items-center gap-3 rounded-md bg-surface-alt px-4 text-left font-semibold text-fg transition active:scale-[0.99]"
            >
              <span className="grid size-9 place-items-center rounded-full bg-primary-soft text-primary">
                <Camera className="size-5" aria-hidden />
              </span>
              {t("camera")}
            </button>

            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="flex h-13 w-full items-center gap-3 rounded-md bg-surface-alt px-4 text-left font-semibold text-fg transition active:scale-[0.99]"
            >
              <span className="grid size-9 place-items-center rounded-full bg-info-soft text-info">
                <ImageIcon className="size-5" aria-hidden />
              </span>
              {t("gallery")}
            </button>

            <button
              type="button"
              onClick={async () => {
                setPasteHint(null);
                const res = await readClipboardImage();
                if (res.ok) {
                  handleFile(res.file);
                } else if (res.reason === "denied") {
                  setPasteHint(t("pasteDenied"));
                } else {
                  setPasteHint(t("pasteEmpty"));
                  onPasteEmpty?.();
                }
              }}
              className="flex h-13 w-full items-center gap-3 rounded-md bg-surface-alt px-4 text-left font-semibold text-fg transition active:scale-[0.99]"
            >
              <span className="grid size-9 place-items-center rounded-full bg-warning-soft text-warning">
                <ClipboardPaste className="size-5" aria-hidden />
              </span>
              {t("paste")}
            </button>

            {pasteHint && (
              <p className="rounded-md bg-warning-soft px-3 py-2 text-xs font-medium text-fg">
                {pasteHint}
              </p>
            )}
            <p className="pt-1 text-center text-xs text-muted">{t("dropHint")}</p>
          </div>
        </div>
      )}
    </>
  );
}
