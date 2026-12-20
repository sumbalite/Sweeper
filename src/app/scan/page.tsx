"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { Lightbulb, Recycle, ScanLine, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader, Spinner } from "@/components/ui/Misc";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { ModeTabs } from "@/components/layout/ModeTabs";
import { WasteBadge } from "@/components/spot/parts";
import { aiErrorKey, analyzeItemPhoto } from "@/lib/api";
import { extractDroppedImage, fileToResizedDataUrl, useImagePaste } from "@/lib/image";
import { BIN_STYLE } from "@/lib/waste";
import type { ItemAnalysis } from "@/lib/types";

type Step = "capture" | "analyzing" | "result";

export default function ScanPage() {
  const t = useTranslations();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState<Step>("capture");
  const [photo, setPhoto] = useState("");
  const [item, setItem] = useState<ItemAnalysis | null>(null);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    try {
      const url = await fileToResizedDataUrl(file, 800);
      setPhoto(url);
      setStep("analyzing");
      const res = await analyzeItemPhoto(url);
      if (!res.data.isItem) {
        setError(res.data.tip || t("scan.notItem"));
        setStep("capture");
        return;
      }
      setItem(res.data);
      setFallback(res.source === "fallback");
      setStep("result");
    } catch (e) {
      setError(t(aiErrorKey(e)));
      setStep("capture");
    }
  };

  useImagePaste(step === "capture" && !pickerOpen, (f) => void onFile(f));

  const reset = () => {
    setStep("capture");
    setItem(null);
    setPhoto("");
  };

  return (
    <div className="pb-14">
      <PageHeader title={t("scan.title")} subtitle={t("scan.subtitle")} />
      <ModeTabs />

      <PhotoPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(f) => void onFile(f)}
        onPasteEmpty={() => setError(t("report.pasteEmpty"))}
      />

      {step === "capture" && (
        <div className="animate-pop space-y-4 px-4">
          <button
            onClick={() => setPickerOpen(true)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = extractDroppedImage(e);
              if (f) void onFile(f);
            }}
            className={clsx(
              "flex h-64 w-full flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed text-primary transition active:scale-[0.99]",
              dragging ? "border-accent bg-warning-soft" : "border-primary bg-primary-soft",
            )}
          >
            <ScanLine className="size-12" aria-hidden />
            <span className="text-lg font-bold">{t("scan.button")}</span>
            <span className="px-8 text-center text-sm text-muted">{t("scan.hint")}</span>
          </button>
          {error && <Card className="border-danger bg-danger-soft text-sm text-fg">{error}</Card>}
        </div>
      )}

      {step === "analyzing" && (
        <div className="animate-pop space-y-4 px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className="max-h-64 w-full rounded-lg bg-surface-alt object-contain" />
          <div className="flex items-center justify-center gap-3 text-fg">
            <Spinner />
            <span className="font-semibold">{t("scan.analyzing")}</span>
          </div>
        </div>
      )}

      {step === "result" && item && (
        <div className="animate-pop space-y-4 px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className="max-h-56 w-full rounded-lg bg-surface-alt object-contain" />

          <Card
            className={clsx(
              "space-y-3 border-2",
              item.recyclable ? "border-success bg-success-soft" : "border-danger bg-danger-soft",
            )}
          >
            <div className="flex items-center gap-3">
              <span
                className={clsx(
                  "grid size-12 place-items-center rounded-full text-primary-fg",
                  item.recyclable ? "bg-success" : "bg-danger",
                )}
              >
                {item.recyclable ? <Recycle className="size-6" aria-hidden /> : <X className="size-6" aria-hidden />}
              </span>
              <div>
                <p className="text-xl font-bold text-fg">
                  {item.recyclable ? t("scan.recyclable") : t("scan.notRecyclable")}
                </p>
                {item.name && <p className="text-sm text-muted">{item.name}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <WasteBadge type={item.material} />
              <span className="flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-fg">
                <span className={clsx("size-3 rounded-sm", BIN_STYLE[item.bin])} />
                {t(`disposal.bin.${item.bin}`)}
              </span>
            </div>
          </Card>

          {item.tip && (
            <Card className="flex gap-3 text-sm text-fg">
              <Lightbulb className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
              {item.tip}
            </Card>
          )}
          {fallback && (
            <p className="flex items-start gap-2 rounded-md bg-warning-soft p-2 text-xs text-fg">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              {t("report.fallbackNote")}
            </p>
          )}

          <Button full size="lg" onClick={reset}>
            {t("scan.again")}
          </Button>
        </div>
      )}
    </div>
  );
}
