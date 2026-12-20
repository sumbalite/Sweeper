"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { Leaf } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { SEVERITY_STYLE, STATUS_STYLE, WASTE_META } from "@/lib/waste";
import type { Severity, SpotStatus, WasteType } from "@/lib/types";

export function WasteBadge({ type }: { type: WasteType }) {
  const t = useTranslations("waste");
  const m = WASTE_META[type];
  return (
    <Badge className="bg-surface-alt text-fg">
      <span className={clsx("size-2.5 rounded-full", m.bg)} />
      {t(type)}
    </Badge>
  );
}

export function WasteBadges({ types }: { types: WasteType[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {types.map((w) => (
        <WasteBadge key={w} type={w} />
      ))}
    </div>
  );
}

export function StatusBadge({ status }: { status: SpotStatus }) {
  const t = useTranslations("status");
  const s = STATUS_STYLE[status];
  return <Badge className={clsx(s.bg, s.text)}>{t(status)}</Badge>;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const t = useTranslations("severity");
  const s = SEVERITY_STYLE[severity];
  return <Badge className={clsx(s.bg, s.text)}>{t(severity)}</Badge>;
}

export function Photo({
  src,
  alt,
  className,
  fit = "cover",
}: {
  src: string;
  alt: string;
  className?: string;
  fit?: "cover" | "contain";
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed)
    return (
      <div className={clsx("grid place-items-center bg-primary-soft text-primary", className)}>
        <Leaf className="size-8" aria-hidden />
      </div>
    );
  return (
    // data URLs / static files: plain img keeps things simple and avoids image optimizer config
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={clsx(fit === "contain" ? "bg-surface-alt object-contain" : "object-cover", className)}
    />
  );
}
