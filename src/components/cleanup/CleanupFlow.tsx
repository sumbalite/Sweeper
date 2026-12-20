"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Camera, Sparkles } from "lucide-react";
import { POINTS, actions } from "@/data/store";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { toast } from "@/components/ui/Toast";
import { CleanupResult } from "./CleanupResult";
import { aiErrorKey, verifyCleanupPhotos } from "@/lib/api";
import { extractDroppedImage, fileToResizedDataUrl, useImagePaste } from "@/lib/image";
import type { CleanupAnalysis, CleanupEvent, Spot } from "@/lib/types";

function PhotoSlot({
  label,
  value,
  onPick,
}: {
  label: string;
  value: string;
  onPick: (f: File) => void;
}) {
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  return (
    <div className="space-y-1.5">
      <p className="text-center text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = extractDroppedImage(e);
          if (f) onPick(f);
        }}
        className={`grid aspect-square w-full place-items-center overflow-hidden rounded-lg border-2 border-dashed text-muted transition active:scale-[0.98] ${
          dragging ? "border-primary bg-primary-soft" : "border-border bg-surface-alt"
        }`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={label} className="size-full bg-surface-alt object-contain" />
        ) : (
          <Camera className="size-8" aria-hidden />
        )}
      </button>
      <PhotoPicker open={open} onClose={() => setOpen(false)} onPick={onPick} />
    </div>
  );
}

const isUsablePhoto = (src: string) => src.startsWith("data:image/") || src.startsWith("https://");

export function CleanupFlow({ event, spot }: { event: CleanupEvent; spot: Spot }) {
  const t = useTranslations();
  const [before, setBefore] = useState(() => (isUsablePhoto(spot.photo) ? spot.photo : ""));
  const [after, setAfter] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CleanupAnalysis | null>(null);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ctrl+V fills the first empty slot (before first, then after).
  useImagePaste(!busy, async (f) => {
    const url = await fileToResizedDataUrl(f);
    if (!before) setBefore(url);
    else {
      setAfter(url);
      setResult(null);
    }
  });

  const verify = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await verifyCleanupPhotos(before, after, spot.estKg);
      setResult(res.data);
      setFallback(res.source === "fallback");
      if (res.data.cleaned) {
        await actions.completeCleanup({
          eventId: event.id,
          beforePhoto: before,
          afterPhoto: after,
          analysis: res.data,
        });
        toast.show(
          t("toast.cleaned", {
            points: POINTS.cleanup + Math.round(res.data.collectedKg * POINTS.perKg),
          }),
          "accent",
        );
      }
    } catch (e) {
      setError(t(aiErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="font-bold text-fg">{t("cleanup.title")}</h3>
        <p className="text-sm text-muted">{t("cleanup.subtitle")}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <PhotoSlot
          label={t("cleanup.before")}
          value={before}
          onPick={async (f) => setBefore(await fileToResizedDataUrl(f))}
        />
        <PhotoSlot
          label={t("cleanup.after")}
          value={after}
          onPick={async (f) => {
            setAfter(await fileToResizedDataUrl(f));
            setResult(null);
          }}
        />
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {result && fallback && <p className="rounded-md bg-warning-soft p-2 text-xs text-fg">{t("report.fallbackNote")}</p>}
      {result && <CleanupResult r={{ ...result, beforePhoto: before, afterPhoto: after }} />}
      {(!result || !result.cleaned) && (
        <Button full size="lg" loading={busy} disabled={!before || !after} onClick={verify}>
          <Sparkles className="size-5" />
          {result ? t("cleanup.retry") : t("cleanup.verify")}
        </Button>
      )}
    </Card>
  );
}
