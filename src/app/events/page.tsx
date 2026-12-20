"use client";

import Link from "next/link";
import { useTranslations, useFormatter } from "next-intl";
import { useState } from "react";
import clsx from "clsx";
import { CalendarDays, MapPin, Plus, Users } from "lucide-react";
import { useData } from "@/data/store";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, PageHeader, Spinner } from "@/components/ui/Misc";
import { Photo } from "@/components/spot/parts";

export default function EventsPage() {
  const t = useTranslations();
  const format = useFormatter();
  const { ready, data } = useData();
  const [tab, setTab] = useState<"upcoming" | "done">("upcoming");
  const [now] = useState(() => Date.now());

  if (!ready) return <div className="grid h-64 place-items-center"><Spinner /></div>;

  const isLive = (startsAt: string, cleanupId: string | null) => {
    if (cleanupId) return false;
    const start = +new Date(startsAt);
    return now >= start && now <= start + 3 * 3600_000;
  };

  const list = data!.events
    .filter((e) => (tab === "done" ? !!e.cleanupId : !e.cleanupId))
    .sort((a, b) => {
      if (tab === "done") return +new Date(b.startsAt) - +new Date(a.startsAt);
      const aLive = isLive(a.startsAt, a.cleanupId) ? 1 : 0;
      const bLive = isLive(b.startsAt, b.cleanupId) ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;
      return +new Date(a.startsAt) - +new Date(b.startsAt);
    });

  return (
    <div className="pb-6">
      <PageHeader
        title={t("events.title")}
        subtitle={t("events.subtitle")}
        right={
          <ButtonLink href="/events/new" size="sm">
            <Plus className="size-4" aria-hidden />
            {t("events.create")}
          </ButtonLink>
        }
      />
      <div className="flex gap-2 px-4 pb-3">
        {(["upcoming", "done"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={clsx(
              "h-9 rounded-full px-4 text-sm font-semibold transition",
              tab === k ? "bg-primary text-primary-fg" : "bg-surface text-fg border border-border",
            )}
          >
            {t(`events.tab.${k}`)}
          </button>
        ))}
      </div>

      <div className="space-y-3 px-4">
        {list.length === 0 && <EmptyState title={t("events.empty")} text={t("events.emptyHint")} />}
        {list.map((e) => {
          const spot = data!.spots.find((s) => s.id === e.spotId);
          const joined = e.participants.some((p) => p.userId === data!.profile.id);
          const live = isLive(e.startsAt, e.cleanupId);
          return (
            <Link key={e.id} href={`/events/${e.id}`} className="block">
              <Card className={clsx("animate-pop flex gap-3 hover:bg-surface-alt", live && "border-primary")}>
                <Photo src={spot?.photo ?? ""} alt="" className="size-20 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate font-bold text-fg">{spot?.title}</h2>
                    <div className="flex shrink-0 items-center gap-1">
                      {live && (
                        <Badge tone="danger">
                          <span className="size-2 animate-pulse rounded-full bg-danger" />
                          {t("events.happeningNow")}
                        </Badge>
                      )}
                      {joined && <Badge tone="primary">{t("events.joined")}</Badge>}
                    </div>
                  </div>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <CalendarDays className="size-4" aria-hidden />
                    {format.dateTime(new Date(e.startsAt), { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <Users className="size-4" aria-hidden />
                    {t("events.going", { count: e.participants.length, max: e.maxPeople })}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <MapPin className="size-3.5" aria-hidden />
                    {t("units.kg", { value: spot?.estKg ?? 0 })}
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

