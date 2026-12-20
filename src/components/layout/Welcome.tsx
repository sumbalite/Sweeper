"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Camera,
  MapPin,
  ScanLine,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { APP } from "@/config/app";
import { Button } from "@/components/ui/Button";
import { colorVar } from "@/theme/tokens";
import { BrandMark } from "./BrandMark";

const KEY = "sweepr-welcome-v2";

function PinGlyph({ color, checked }: { color: string; checked?: boolean }) {
  return (
    <svg width="28" height="36" viewBox="0 0 32 40" className="shrink-0 drop-shadow-sm" aria-hidden>
      <path
        d="M16 1C8.3 1 2 7.3 2 15c0 10.5 14 23.5 14 23.5S30 25.5 30 15C30 7.3 23.7 1 16 1Z"
        fill={color}
        stroke={colorVar("surface")}
        strokeWidth="2.5"
      />
      {checked ? (
        <path
          d="M11 15.5l3.2 3.2 6.8-6.8"
          fill="none"
          stroke={colorVar("surface")}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx="16" cy="14.5" r="4.5" fill={colorVar("surface")} />
      )}
    </svg>
  );
}

/** Multi-step visual onboarding & map legend modal. */
export function Welcome({
  forceOpen,
  onClose,
}: {
  forceOpen?: boolean;
  onClose?: () => void;
}) {
  const t = useTranslations("welcome");
  const [open, setOpen] = useState(false);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!localStorage.getItem(KEY)) setOpen(true);
    } catch {}
  }, []);

  const visible = forceOpen || open;
  if (!visible) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setOpen(false);
    setSlide(0);
    onClose?.();
  };

  const total = 4;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("title", { name: APP.name })}
      className="fixed inset-0 z-[2000] grid place-items-end justify-items-center bg-overlay"
    >
      <div className="animate-pop mx-auto w-full max-w-app space-y-5 rounded-t-lg bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden>
            {Array.from({ length: total }).map((_, i) => (
              <span
                key={i}
                className={clsx(
                  "h-1.5 rounded-full transition-all",
                  i === slide ? "w-6 bg-primary" : "w-1.5 bg-border",
                )}
              />
            ))}
          </div>
          <button
            onClick={close}
            aria-label={t("skip")}
            className="flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-muted hover:bg-surface-alt"
          >
            {t("skip")}
            <X className="size-3.5" aria-hidden />
          </button>
        </div>

        {slide === 0 && (
          <div className="animate-pop space-y-4">
            <div className="grid h-28 place-items-center rounded-lg bg-primary-soft text-primary">
              <div className="flex items-center gap-4">
                <span className="grid size-14 place-items-center rounded-full bg-surface shadow-sm">
                  <Camera className="size-7 text-primary" aria-hidden />
                </span>
                <ArrowRight className="size-5 text-muted" aria-hidden />
                <span className="grid size-14 place-items-center rounded-full bg-surface shadow-sm">
                  <Sparkles className="size-7 text-accent" aria-hidden />
                </span>
                <ArrowRight className="size-5 text-muted" aria-hidden />
                <span className="grid size-14 place-items-center rounded-full bg-surface shadow-sm">
                  <BrandMark className="size-12" />
                </span>
              </div>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold text-fg">{t("title", { name: APP.name })}</h2>
              <p className="text-sm text-muted">{t("subtitle")}</p>
            </div>
            <p className="rounded-md bg-surface-alt p-3 text-sm text-fg">{t("slides.introNote")}</p>
          </div>
        )}

        {slide === 1 && (
          <div className="animate-pop space-y-4">
            <div>
              <h2 className="text-xl font-bold text-fg">{t("slides.pinsTitle")}</h2>
              <p className="text-sm text-muted">{t("slides.pinsSubtitle")}</p>
            </div>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 rounded-md border border-border bg-bg p-3">
                <PinGlyph color={colorVar("statusOpen")} />
                <div>
                  <p className="font-bold text-status-open">{t("slides.pinOpenTitle")}</p>
                  <p className="text-xs text-muted">{t("slides.pinOpenText")}</p>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-md border border-border bg-bg p-3">
                <PinGlyph color={colorVar("statusScheduled")} />
                <div>
                  <p className="font-bold text-status-scheduled">{t("slides.pinScheduledTitle")}</p>
                  <p className="text-xs text-muted">{t("slides.pinScheduledText")}</p>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-md border border-border bg-bg p-3">
                <PinGlyph color={colorVar("statusCleaned")} checked />
                <div>
                  <p className="font-bold text-status-cleaned">{t("slides.pinCleanedTitle")}</p>
                  <p className="text-xs text-muted">{t("slides.pinCleanedText")}</p>
                </div>
              </li>
            </ul>
          </div>
        )}

        {slide === 2 && (
          <div className="animate-pop space-y-4">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-fg shadow-sm">
                <Camera className="size-5" aria-hidden />
              </span>
              <div>
                <h2 className="text-xl font-bold text-fg">{t("slides.cameraTitle")}</h2>
                <p className="text-xs text-muted">{t("slides.cameraSubtitle")}</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-md border border-border bg-bg p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                  <MapPin className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-bold text-fg">{t("slides.modeReportTitle")}</p>
                  <p className="text-xs text-muted">{t("slides.modeReportText")}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-md border border-border bg-bg p-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-info-soft text-info">
                  <ScanLine className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-bold text-fg">{t("slides.modeScanTitle")}</p>
                  <p className="text-xs text-muted">{t("slides.modeScanText")}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {slide === 3 && (
          <div className="animate-pop space-y-4">
            <div>
              <h2 className="text-xl font-bold text-fg">{t("slides.impactTitle")}</h2>
              <p className="text-sm text-muted">{t("slides.impactSubtitle")}</p>
            </div>
            <ol className="space-y-2.5">
              <li className="flex items-center gap-3 rounded-md bg-surface-alt p-3">
                <Users className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="text-sm text-fg">{t("slides.impactStep1")}</span>
              </li>
              <li className="flex items-center gap-3 rounded-md bg-surface-alt p-3">
                <BadgeCheck className="size-5 shrink-0 text-success" aria-hidden />
                <span className="text-sm text-fg">{t("slides.impactStep2")}</span>
              </li>
              <li className="flex items-center gap-3 rounded-md bg-surface-alt p-3">
                <BarChart3 className="size-5 shrink-0 text-info" aria-hidden />
                <span className="text-sm text-fg">{t("slides.impactStep3")}</span>
              </li>
            </ol>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          {slide > 0 && (
            <Button variant="secondary" onClick={() => setSlide((s) => s - 1)}>
              <ArrowLeft className="size-4" />
              {t("back")}
            </Button>
          )}
          {slide < total - 1 ? (
            <Button full onClick={() => setSlide((s) => s + 1)}>
              {t("next")}
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button full size="lg" onClick={close}>
              {t("start")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
