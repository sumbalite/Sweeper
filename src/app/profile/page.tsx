"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import clsx from "clsx";
import { Award, Crown, Moon, Sun, Trophy } from "lucide-react";
import { APP } from "@/config/app";
import { actions, useData } from "@/data/store";
import { LEADERBOARD_SEED } from "@/data/seed";
import { LOCALES, type LocaleCode } from "@/i18n/config";
import { persistLocale } from "@/i18n/client";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Input";
import { PageHeader, ProgressBar, Spinner } from "@/components/ui/Misc";
import { useTheme } from "@/theme/ThemeProvider";
import { BADGE_IDS, earnedBadges, levelOf } from "@/lib/badges";

export default function ProfilePage() {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const { ready, data, storageMode } = useData();
  const [name, setName] = useState<string | null>(null);

  if (!ready || !data) return <div className="grid h-64 place-items-center"><Spinner /></div>;

  const { level, progress } = levelOf(data.profile.points);
  const badges = earnedBadges(data);
  const shownName = name ?? data.profile.name;
  const liveRows = (data.leaderboard ?? []).filter((p) => p.id !== data.profile.id);
  const seedRows = LEADERBOARD_SEED.filter(
    (s) => !liveRows.some((r) => r.name.toLowerCase() === s.name.toLowerCase()),
  ).map((p) => ({ id: "seed-" + p.name, ...p }));
  const board = [
    ...liveRows.map((p) => ({ ...p, me: false })),
    ...seedRows.map((p) => ({ ...p, me: false })),
    { id: data.profile.id, name: shownName || t("common.guest"), points: data.profile.points, me: true },
  ]
    .sort((a, b) => b.points - a.points)
    .slice(0, 8);

  const setLocale = (code: LocaleCode) => {
    persistLocale(code);
    router.refresh();
  };

  return (
    <div className="space-y-4 pb-8">
      <PageHeader title={t("profile.title")} />
      <div className="space-y-4 px-4">
        <Card className="animate-pop space-y-3">
          <div className="flex items-center gap-3">
            <span className="grid size-14 place-items-center rounded-full bg-primary text-2xl font-bold text-primary-fg">
              {(shownName || t("common.guest")).charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold text-fg">{shownName || t("common.guest")}</p>
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <Trophy className="size-4 text-accent" aria-hidden />
                {t("profile.levelPoints", { level, points: data.profile.points })}
              </p>
            </div>
          </div>
          <ProgressBar value={progress} />
          <Field label={t("profile.nameLabel")}>
            <Input
              value={shownName}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => name !== null && actions.setName(name.trim())}
              placeholder={t("profile.namePlaceholder")}
              maxLength={30}
            />
          </Field>
        </Card>

        <Card className="space-y-3">
          <h2 className="flex items-center gap-2 font-bold text-fg">
            <Award className="size-5 text-accent" aria-hidden />
            {t("profile.badges")}
          </h2>
          <ul className="grid grid-cols-1 gap-2">
            {BADGE_IDS.map((b) => (
              <li
                key={b}
                className={clsx(
                  "flex items-center gap-3 rounded-md border p-2.5 transition",
                  badges[b] ? "border-primary bg-primary-soft" : "border-border opacity-60",
                )}
              >
                <span
                  className={clsx(
                    "grid size-9 place-items-center rounded-full",
                    badges[b] ? "bg-primary text-primary-fg" : "bg-surface-alt text-muted",
                  )}
                >
                  <Award className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold text-fg">{t(`badges.${b}.title`)}</p>
                  <p className="text-xs text-muted">{t(`badges.${b}.desc`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h2 className="flex items-center gap-2 font-bold text-fg">
            <Crown className="size-5 text-accent" aria-hidden />
            {t("profile.leaderboard")}
          </h2>
          <ol className="space-y-1.5">
            {board.map((p, i) => (
              <li
                key={p.name + i}
                className={clsx(
                  "flex items-center gap-3 rounded-md px-2 py-2 text-sm",
                  p.me && "bg-primary-soft font-semibold",
                )}
              >
                <span className="grid size-6 place-items-center rounded-full bg-surface-alt text-xs font-bold text-fg">
                  {i + 1}
                </span>
                <span className="flex-1 truncate text-fg">{p.me ? `${p.name} (${t("common.you")})` : p.name}</span>
                <span className="text-muted">{t("profile.pts", { points: p.points })}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-fg">{t("profile.settings")}</h2>
            <Badge tone={storageMode === "supabase" ? "success" : "neutral"}>
              {storageMode === "supabase" ? t("profile.syncLive") : t("profile.syncLocal")}
            </Badge>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-fg">{t("profile.language")}</p>
            <div className="flex gap-2">
              {LOCALES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLocale(l.code)}
                  aria-pressed={locale === l.code}
                  className={clsx(
                    "h-touch flex-1 rounded-md border text-sm font-semibold transition",
                    locale === l.code ? "border-primary bg-primary-soft text-fg" : "border-border bg-surface text-muted",
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <Button full variant="secondary" onClick={toggle}>
            {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
            {theme === "dark" ? t("profile.lightMode") : t("profile.darkMode")}
          </Button>
        </Card>

        <p className="text-center text-xs text-muted">{t("app.footer", { name: APP.name })}</p>
      </div>
    </div>
  );
}
