"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import QRCode from "qrcode";
import { Recycle, Smartphone, Sparkles } from "lucide-react";
import { APP } from "@/config/app";
import { Card } from "@/components/ui/Card";
import { STATUS_DOT } from "@/lib/waste";
import clsx from "clsx";
import { BrandMark } from "./BrandMark";

/** Companion info & QR panel shown next to the mobile frame on wide desktop screens. */
export function DesktopShowcase() {
  const t = useTranslations();
  const [qr, setQr] = useState("");

  useEffect(() => {
    const url = window.location.origin;
    QRCode.toDataURL(url, { width: 160, margin: 1 }).then(setQr).catch(() => {});
  }, []);

  return (
    <aside className="sticky top-0 flex min-h-dvh w-80 flex-col justify-center gap-4 py-8 print:hidden">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
          <Recycle className="size-3.5" aria-hidden />
          {t("desktop.badge")}
        </div>
        <div className="flex items-center gap-3">
          <BrandMark className="size-14" />
          <h2 className="text-3xl font-bold text-fg">{APP.name}</h2>
        </div>
        <p className="text-sm text-muted">{t("app.description")}</p>
      </div>

      <Card className="space-y-2.5">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
          <Sparkles className="size-3.5 text-accent" aria-hidden />
          {t("welcome.slides.pinsTitle")}
        </p>
        <ul className="space-y-2 text-sm">
          {(["open", "scheduled", "cleaned"] as const).map((st) => (
            <li key={st} className="flex items-center gap-2.5">
              <span className={clsx("size-3 shrink-0 rounded-full", STATUS_DOT[st])} />
              <span className="font-medium text-fg">{t(`status.${st}`)}</span>
            </li>
          ))}
        </ul>
      </Card>

      {qr && (
        <Card className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={t("desktop.qrAlt")} className="size-20 shrink-0 rounded-md border border-border" />
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-sm font-bold text-fg">
              <Smartphone className="size-4 text-primary" aria-hidden />
              {t("desktop.tryPhone")}
            </p>
            <p className="text-xs text-muted">{t("desktop.tryPhoneHint")}</p>
          </div>
        </Card>
      )}
    </aside>
  );
}
