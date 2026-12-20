"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";

/** Modal displaying a scannable QR code for the current event URL. */
export function QrModal({
  open,
  onClose,
  url,
  title,
}: {
  open: boolean;
  onClose: () => void;
  url: string;
  title: string;
}) {
  const t = useTranslations("events");
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    if (!open || !url) return;
    let active = true;
    QRCode.toDataURL(url, { width: 240, margin: 2 }).then((img) => {
      if (active) setDataUrl(img);
    });
    return () => {
      active = false;
    };
  }, [open, url]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("qrTitle")}
      onClick={onClose}
      className="fixed inset-0 z-[2000] grid place-items-center bg-overlay p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-pop w-full max-w-xs space-y-4 rounded-lg border border-border bg-surface p-5 text-center shadow-lg"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-fg">{t("qrTitle")}</h3>
          <button
            onClick={onClose}
            aria-label={t("qrClose")}
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-alt"
          >
            <X className="size-5" />
          </button>
        </div>
        <p className="truncate text-sm text-muted">{title}</p>
        {dataUrl && (
          <div className="mx-auto inline-block overflow-hidden rounded-md border border-border bg-surface p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dataUrl} alt={t("qrTitle")} className="size-52" />
          </div>
        )}
        <p className="text-xs text-muted">{t("qrHint")}</p>
        <Button full variant="secondary" onClick={onClose}>
          {t("qrClose")}
        </Button>
      </div>
    </div>
  );
}
