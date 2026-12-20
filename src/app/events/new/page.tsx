"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { POINTS, actions, useData } from "@/data/store";
import { toast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { EmptyState, PageHeader, Spinner } from "@/components/ui/Misc";
import { NEEDED_ITEMS } from "@/lib/waste";
import type { Spot } from "@/lib/types";

/** Value for <input type="datetime-local"> in local time. */
const toLocalInput = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function suggestItems(spot?: Spot): string[] {
  const items = new Set<string>(["gloves", "bags"]);
  if (!spot) return [...items];
  if (spot.wasteTypes.length > 1) items.add("sorting_bins");
  if (spot.estKg > 15) items.add("wheelbarrow");
  if (spot.wasteTypes.includes("hazardous") || spot.wasteTypes.includes("glass")) items.add("grabber");
  return [...items];
}

function Form() {
  const t = useTranslations();
  const router = useRouter();
  const params = useSearchParams();
  const { ready, data } = useData();
  const openSpots = useMemo(() => (data?.spots ?? []).filter((s) => s.status === "open"), [data]);
  const [spotId, setSpotId] = useState(params.get("spot") ?? "");
  const [when, setWhen] = useState(() => {
    const d = new Date(Date.now() + 86_400_000);
    d.setHours(10, 0, 0, 0);
    return toLocalInput(d);
  });
  const [desc, setDesc] = useState("");
  const [items, setItems] = useState<string[] | null>(null);
  const [max, setMax] = useState(10);
  const [saving, setSaving] = useState(false);

  if (!ready) return <div className="grid h-64 place-items-center"><Spinner /></div>;

  const spot = data!.spots.find((s) => s.id === spotId);
  const chosenItems = items ?? suggestItems(spot);
  const toggle = (i: string) =>
    setItems(chosenItems.includes(i) ? chosenItems.filter((x) => x !== i) : [...chosenItems, i]);

  if (openSpots.length === 0 && !spot)
    return <EmptyState title={t("events.noOpenSpots")} />;

  const submit = async () => {
    if (!spot) return;
    setSaving(true);
    const ev = await actions.createEvent({
      spotId: spot.id,
      startsAt: new Date(when).toISOString(),
      description: desc.trim(),
      neededItems: chosenItems,
      maxPeople: max,
    });
    toast.show(t("toast.eventCreated", { points: POINTS.organize }));
    router.replace(`/events/${ev.id}`);
  };

  return (
    <div className="animate-pop space-y-4 px-4 pb-8">
      <Field label={t("events.new.spot")}>
        <select
          value={spotId}
          onChange={(e) => {
            setSpotId(e.target.value);
            setItems(null);
          }}
          className="h-touch w-full rounded-md border border-border bg-surface px-3 text-base text-fg focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">{t("events.new.chooseSpot")}</option>
          {(spot && spot.status !== "open" ? [spot, ...openSpots] : openSpots).map((s) => (
            <option key={s.id} value={s.id}>
              {s.title} · {t("units.kg", { value: s.estKg })}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t("events.new.when")}>
        <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </Field>

      <Field label={t("events.new.description")}>
        <Textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder={t("events.new.descriptionPlaceholder")}
          maxLength={280}
        />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-fg">{t("events.new.items")}</p>
        {spot && <p className="text-xs text-muted">{t("events.new.itemsHint")}</p>}
        <div className="flex flex-wrap gap-2">
          {NEEDED_ITEMS.map((i) => (
            <button
              key={i}
              onClick={() => toggle(i)}
              aria-pressed={chosenItems.includes(i)}
              className={clsx(
                "h-9 rounded-full border px-3 text-sm font-medium transition",
                chosenItems.includes(i)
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
          min={2}
          max={200}
          value={max}
          onChange={(e) => setMax(Math.max(2, Number(e.target.value) || 2))}
        />
      </Field>

      <Button full size="lg" loading={saving} disabled={!spot || !when} onClick={submit}>
        {t("events.new.submit")}
      </Button>
    </div>
  );
}

export default function NewEventPage() {
  const t = useTranslations();
  return (
    <div>
      <PageHeader title={t("events.new.title")} subtitle={t("events.new.subtitle")} />
      <Suspense fallback={<div className="grid h-64 place-items-center"><Spinner /></div>}>
        <Form />
      </Suspense>
    </div>
  );
}
