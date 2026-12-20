"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { BarChart3, CalendarDays, Camera, Map, User } from "lucide-react";

const tabs = [
  { href: "/", key: "map", Icon: Map },
  { href: "/events", key: "events", Icon: CalendarDays },
  { href: "/report", key: "report", Icon: Camera, primary: true },
  { href: "/impact", key: "impact", Icon: BarChart3 },
  { href: "/profile", key: "profile", Icon: User },
] as const;

export function BottomNav() {
  const t = useTranslations("nav");
  const path = usePathname();
  return (
    <nav
      aria-label={t("label")}
      className="sticky bottom-0 z-[1000] w-full border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur print:hidden"
    >
      <ul className="flex h-nav items-center justify-around px-2">
        {tabs.map(({ href, key, Icon, ...rest }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          const primary = "primary" in rest;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-w-touch flex-col items-center gap-0.5 rounded-md px-3 py-1 text-xs font-medium transition",
                  primary
                    ? "-mt-6 size-14 justify-center rounded-full bg-primary text-primary-fg shadow-md hover:bg-primary-hover"
                    : active
                      ? "text-primary"
                      : "text-muted hover:text-fg",
                )}
              >
                <Icon className={primary ? "size-6" : "size-5"} aria-hidden />
                {!primary && t(key)}
                {primary && <span className="sr-only">{t(key)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
