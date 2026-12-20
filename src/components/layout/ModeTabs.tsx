"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import clsx from "clsx";

/** Switch between reporting a waste spot and scanning a single item. */
export function ModeTabs() {
  const t = useTranslations("report");
  const path = usePathname();
  const tabs = [
    { href: "/report", label: t("tabSpot") },
    { href: "/scan", label: t("tabScan") },
  ];
  return (
    <div className="mx-4 mb-3 flex rounded-full bg-surface-alt p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={clsx(
            "flex h-9 flex-1 items-center justify-center rounded-full text-sm font-semibold transition",
            path === tab.href ? "bg-surface text-fg shadow-sm" : "text-muted",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
