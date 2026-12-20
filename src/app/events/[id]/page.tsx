"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import clsx from "clsx";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  LogIn,
  MapPin,
  MessageSquare,
  Navigation,
  Pencil,
  QrCode,
  Send,
  Share2,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { APP } from "@/config/app";
import { POINTS, actions, useData } from "@/data/store";
import { toast } from "@/components/ui/Toast";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { QrModal } from "@/components/events/QrModal";
import { EmptyState, Spinner } from "@/components/ui/Misc";
import { Photo, StatusBadge, WasteBadges } from "@/components/spot/parts";
import { CleanupFlow } from "@/components/cleanup/CleanupFlow";
import { CleanupResult } from "@/components/cleanup/CleanupResult";
import { distanceMeters, useGeolocation } from "@/lib/geo";
import { NEEDED_ITEMS } from "@/lib/waste";

const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "1";
const CHECKIN_WINDOW_MS = 60 * 60_000; // ±1 hour around event start

const toLocalInput = (isoStr: string) => {
  const d = new Date(isoStr);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function EventPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations();
  const format = useFormatter();
  const router = useRouter();
  const { ready, data } = useData();
  const geo = useGeolocation();
  const [checkMsg, setCheckMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [note, setNote] = useState("");
  const [now] = useState(() => Date.now());

  // Organizer edit state
  const [editing, setEditing] = useState(false);
  const [editWhen, setEditWhen] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editItems, setEditItems] = useState<string[]>([]);
  const [editMax, setEditMax] = useState(10);
  const [savingEdit, setSavingEdit] = useState(false);

  if (!ready) return <div className="grid h-64 place-items-center"><Spinner /></div>;
  const ev = data!.events.find((e) => e.id === id);
  const spot = ev && data!.spots.find((s) => s.id === ev.spotId);
  if (!ev || !spot)
    return (
      <EmptyState
        title={t("events.notFound")}
        action={<ButtonLink href="/events">{t("events.title")}</ButtonLink>}
      />
    );

  const me = data!.profile.id;
  const isOrganizer = ev.organizerId === me;
  const mine = ev.participants.find((p) => p.userId === me);
  const full = ev.participants.length >= ev.maxPeople;
  const cleanup = data!.cleanups.find((c) => c.id === ev.cleanupId);
  const checkedInCount = ev.participants.filter((p) => p.checkedInAt).length;
  const withinWindow = Math.abs(now - +new Date(ev.startsAt)) <= CHECKIN_WINDOW_MS;
  const happeningNow =
    !ev.cleanupId && now >= +new Date(ev.startsAt) && now <= +new Date(ev.startsAt) + 3 * 3600_000;

  const share = async () => {
    const url = window.location.href;
    const text = t("events.shareText", {
      title: spot.title,
      when: format.dateTime(new Date(ev.startsAt), { dateStyle: "medium", timeStyle: "short" }),
    });
    if (navigator.share) {
      try {
        await navigator.share({ title: spot.title, text, url });
        return;
      } catch {
        /* cancelled: fall back to copying */
      }
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const doCheckIn = async () => {
    setCheckMsg(null);
    if (!withinWindow) {
      setCheckMsg(t("events.checkin.outsideWindow"));
      return;
    }
    const p = await geo.request();
    if (!p) {
      setCheckMsg(t("events.checkin.noGps"));
      return;
    }
    const d = distanceMeters(p, spot);
    if (d > APP.checkInRadiusM) {
      setCheckMsg(t("events.checkin.tooFar", { distance: Math.round(d), radius: APP.checkInRadiusM }));
      return;
    }
    await actions.checkIn(ev.id);
    toast.show(t("toast.checkedIn", { points: POINTS.checkIn }));
  };

  const startEditing = () => {
    setEditWhen(toLocalInput(ev.startsAt));
    setEditDesc(ev.description);
    setEditItems([...ev.neededItems]);
    setEditMax(ev.maxPeople);
    setEditing(true);
  };

  const saveEdit = async () => {
    setSavingEdit(true);
    const nextIso = new Date(editWhen).toISOString();
    const changed: string[] = [];
    if (toLocalInput(ev.startsAt) !== editWhen) changed.push(t("events.new.when"));
    if (ev.description.trim() !== editDesc.trim()) changed.push(t("events.new.description"));
    if (ev.neededItems.slice().sort().join(",") !== editItems.slice().sort().join(",")) {
      changed.push(t("events.bring"));
    }
    if (ev.maxPeople !== editMax) changed.push(t("events.new.max"));

    const notice =
      changed.length > 0 ? t("events.edit.changeNotice", { fields: changed.join(", ") }) : undefined;

    await actions.updateEvent(
      ev.id,
      {
        startsAt: nextIso,
        description: editDesc.trim(),
        neededItems: editItems,
        maxPeople: Math.max(ev.participants.length, editMax),
      },
      notice,
    );
    setSavingEdit(false);
    setEditing(false);
    toast.show(t("events.edit.saved"), "info");
  };

  const handleCancelEvent = async () => {
    if (!confirm(t("events.edit.cancelConfirm"))) return;
    await actions.cancelEvent(ev.id);
    toast.show(t("events.edit.cancelled"), "info");
    router.replace("/events");
  };

  return (
    <div className="animate-pop space-y-4 pb-8">
      <div className="relative">
        <Photo src={spot.photo} alt={spot.title} fit="contain" className="h-52 w-full" />
        <button
          onClick={() => router.back()}
          aria-label={t("common.back")}
          className="absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-surface/90 text-fg shadow-md"
        >
          <ArrowLeft className="size-5" />
        </button>
      </div>

      <div className="space-y-4 px-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-fg">{spot.title}</h1>
          <p className="flex items-center gap-2 text-fg">
            <CalendarDays className="size-5 text-primary" aria-hidden />
            {format.dateTime(new Date(ev.startsAt), { dateStyle: "full", timeStyle: "short" })}
          </p>
          <p className="text-sm text-muted">{t("events.organizedBy", { name: ev.organizerName || t("common.guest") })}</p>
          <div className="flex flex-wrap items-center gap-2">
            {happeningNow && (
              <Badge tone="danger">
                <span className="size-2 animate-pulse rounded-full bg-danger" />
                {t("events.happeningNow")}
              </Badge>
            )}
            <StatusBadge status={spot.status} />
            <WasteBadges types={spot.wasteTypes} />
          </div>
          {ev.description && <p className="text-fg">{ev.description}</p>}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href={`/spot/${spot.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              <MapPin className="size-4" aria-hidden />
              {t("events.viewSpot")}
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setQrOpen(true)} aria-label={t("events.qrTitle")}>
                <QrCode className="size-4" />
              </Button>
              <Button size="sm" variant="secondary" onClick={share}>
                {copied ? <Check className="size-4" /> : <Share2 className="size-4" />}
                {copied ? t("events.linkCopied") : t("events.share")}
              </Button>
            </div>
          </div>
        </div>

        {isOrganizer && !ev.cleanupId && !editing && (
          <div className="flex gap-2">
            <Button full size="sm" variant="secondary" onClick={startEditing}>
              <Pencil className="size-4" aria-hidden />
              {t("events.edit.button")}
            </Button>
            <Button size="sm" variant="danger" onClick={handleCancelEvent}>
              <Trash2 className="size-4" aria-hidden />
              {t("events.edit.cancelEvent")}
            </Button>
          </div>
        )}

        {editing && (
          <Card className="animate-pop space-y-3 border-primary">
            <h3 className="font-bold text-fg">{t("events.edit.title")}</h3>
            <Field label={t("events.new.when")}>
              <Input type="datetime-local" value={editWhen} onChange={(e) => setEditWhen(e.target.value)} />
            </Field>
            <Field label={t("events.new.description")}>
              <Textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} maxLength={280} />
            </Field>
            <div className="space-y-2">
              <p className="text-sm font-semibold text-fg">{t("events.bring")}</p>
              <div className="flex flex-wrap gap-2">
                {NEEDED_ITEMS.map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      setEditItems((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]))
                    }
                    className={clsx(
                      "h-9 rounded-full border px-3 text-sm font-medium transition",
                      editItems.includes(i)
                        ? "border-primary bg-primary-soft text-fg"
                        : "border-border bg-surface text-muted",
                    )}
                  >
                    {t(`items.${i}`)}
                  </button>
                ))}
              </div>
            </div>
            <Field label={t("events.new.max")}>
              <Input
                type="number"
                min={Math.max(2, ev.participants.length)}
                max={200}
                value={editMax}
                onChange={(e) => setEditMax(Math.max(2, Number(e.target.value) || 2))}
              />
            </Field>
            <p className="text-xs text-muted">{t("events.edit.notifyHint")}</p>
            <div className="flex gap-2">
              <Button full loading={savingEdit} onClick={saveEdit}>
                {t("events.edit.save")}
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                {t("spot.cancel")}
              </Button>
            </div>
          </Card>
        )}

        <Card className="space-y-2">
          <h3 className="font-bold text-fg">{t("events.bring")}</h3>
          <div className="flex flex-wrap gap-2">
            {ev.neededItems.map((i) => (
              <Badge key={i} tone="info">{t(`items.${i}`)}</Badge>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-fg">{t("events.participants")}</h3>
            <span className="text-sm text-muted">
              {t("events.going", { count: ev.participants.length, max: ev.maxPeople })}
            </span>
          </div>
          <ul className="flex flex-wrap gap-2">
            {ev.participants.map((p) => (
              <li key={p.userId} className="flex items-center gap-1.5 rounded-full bg-surface-alt py-1 pl-1 pr-3 text-sm text-fg">
                <span className="grid size-7 place-items-center rounded-full bg-primary text-xs font-bold text-primary-fg">
                  {(p.name || t("common.guest")).charAt(0).toUpperCase()}
                </span>
                {p.userId === me ? t("common.you") : p.name || t("common.guest")}
                {p.checkedInAt && <UserCheck className="size-4 text-success" aria-label={t("events.checkedIn")} />}
              </li>
            ))}
          </ul>
          {checkedInCount > 0 && (
            <p className="text-xs text-muted">{t("events.checkedInCount", { count: checkedInCount })}</p>
          )}
        </Card>

        {!ev.cleanupId && (
          <div className="space-y-2">
            {!mine ? (
              <Button
                full
                size="lg"
                disabled={full}
                onClick={async () => {
                  await actions.join(ev.id);
                  toast.show(t("toast.joined", { points: POINTS.join }));
                }}
              >
                <UserPlus className="size-5" />
                {full ? t("events.full") : t("events.join")}
              </Button>
            ) : (
              <>
                {!mine.checkedInAt ? (
                  <>
                    <Button full size="lg" loading={geo.state.status === "loading"} onClick={doCheckIn}>
                      <Navigation className="size-5" />
                      {t("events.checkin.button")}
                    </Button>
                    {!withinWindow && (
                      <p className="flex items-center gap-1.5 text-xs text-muted">
                        <Clock className="size-3.5 shrink-0" aria-hidden />
                        {t("events.checkin.windowHint")}
                      </p>
                    )}
                  </>
                ) : (
                  <Card className="flex items-center gap-2 border-success bg-success-soft text-fg">
                    <LogIn className="size-5 text-success" aria-hidden />
                    {t("events.checkin.done")}
                  </Card>
                )}
                {checkMsg && <p className="text-sm text-danger">{checkMsg}</p>}
                {DEMO && !mine.checkedInAt && (
                  <Button
                    full
                    variant="secondary"
                    onClick={async () => {
                      await actions.checkIn(ev.id);
                      toast.show(t("toast.checkedIn", { points: POINTS.checkIn }));
                    }}
                  >
                    {t("events.checkin.demo")}
                  </Button>
                )}
                {!mine.checkedInAt && (
                  <Button full variant="ghost" onClick={() => actions.leave(ev.id)}>
                    <UserMinus className="size-5" />
                    {t("events.leave")}
                  </Button>
                )}
              </>
            )}
          </div>
        )}

        {mine?.checkedInAt && !ev.cleanupId && <CleanupFlow event={ev} spot={spot} />}
        {cleanup && <CleanupResult r={cleanup} />}

        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 font-bold text-fg">
            <MessageSquare className="size-5 text-primary" aria-hidden />
            {t("events.chat.title")}
          </h3>
          {(ev.comments ?? []).length === 0 ? (
            <p className="text-sm text-muted">{t("events.chat.empty")}</p>
          ) : (
            <ul className="space-y-2.5">
              {(ev.comments ?? []).map((c) => (
                <li key={c.id} className="rounded-md bg-surface-alt p-2.5 text-sm">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span className="font-semibold text-fg">
                      {c.userId === me ? t("common.you") : c.name || t("common.guest")}
                    </span>
                    <span>{format.relativeTime(new Date(c.createdAt))}</span>
                  </div>
                  <p className="mt-1 text-fg">{c.body}</p>
                </li>
              ))}
            </ul>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!note.trim()) return;
              await actions.addComment(ev.id, note);
              setNote("");
            }}
            className="flex gap-2"
          >
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("events.chat.placeholder")}
              maxLength={240}
            />
            <Button type="submit" disabled={!note.trim()} aria-label={t("events.chat.send")}>
              <Send className="size-4" />
            </Button>
          </form>
        </Card>
      </div>

      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        url={typeof window !== "undefined" ? window.location.href : ""}
        title={spot.title}
      />
    </div>
  );
}
