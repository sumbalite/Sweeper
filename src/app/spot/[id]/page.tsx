"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowLeft,
  CalendarPlus,
  Camera,
  MapPinned,
  RotateCcw,
  Scale,
  Users,
} from "lucide-react";
import { POINTS, actions, useData } from "@/data/store";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, Spinner, Stat } from "@/components/ui/Misc";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { toast } from "@/components/ui/Toast";
import { DisposalGuide } from "@/components/spot/DisposalGuide";
import { Photo, SeverityBadge, StatusBadge, WasteBadges } from "@/components/spot/parts";
import { BeforeAfterSlider } from "@/components/cleanup/BeforeAfterSlider";
import { getSpotComparison } from "@/lib/spotComparison";
import { aiErrorKey, analyzeSpotPhoto } from "@/lib/api";
import { fileToResizedDataUrl, useImagePaste } from "@/lib/image";

export default function SpotPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations();
  const format = useFormatter();
  const router = useRouter();
  const { ready, data } = useData();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [checking, setChecking] = useState(false);
  const [reopenError, setReopenError] = useState<string | null>(null);

  const spot = data?.spots.find((s) => s.id === id);

  const verifyReopen = async (file?: File) => {
    if (!file || !spot) return;
    setReopenError(null);
    setChecking(true);
    try {
      const url = await fileToResizedDataUrl(file);
      const res = await analyzeSpotPhoto(url);
      if (!res.data.isWaste) {
        setReopenError(res.data.note || t("report.notWaste"));
        return;
      }
      await actions.reopenSpot(spot.id, { photo: url, analysis: res.data });
      toast.show(t("spot.reopenVerified", { points: POINTS.report }));
      setReopening(false);
    } catch (e) {
      setReopenError(t(aiErrorKey(e)));
    } finally {
      setChecking(false);
    }
  };

  useImagePaste(reopening && !checking, (f) => void verifyReopen(f));

  if (!ready) return <div className="grid h-64 place-items-center"><Spinner /></div>;
  if (!spot)
    return (
      <EmptyState
        title={t("spot.notFound")}
        action={<ButtonLink href="/">{t("common.backToMap")}</ButtonLink>}
      />
    );

  const events = data!.events.filter((e) => e.spotId === spot.id);
  const comparison = getSpotComparison(spot, data!.cleanups);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`;

  return (
    <div className="animate-pop pb-10">
      <div className="relative">
        {comparison
          ? <BeforeAfterSlider before={comparison.beforePhoto} after={comparison.afterPhoto} />
          : <Photo src={spot.photo} alt={spot.title} fit="contain" className="h-64 w-full" />}
        <button
          onClick={() => router.back()}
          aria-label={t("common.back")}
          className={`absolute left-3 ${comparison ? "bottom-3" : "top-3"} grid size-10 place-items-center rounded-full bg-surface/90 text-fg shadow-md`}
        >
          <ArrowLeft className="size-5" />
        </button>
      </div>

      <div className="space-y-4 px-4 pt-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-2xl font-bold text-fg">{spot.title}</h1>
            <StatusBadge status={spot.status} />
          </div>
          <WasteBadges types={spot.wasteTypes} />
          <p className="text-sm text-muted">
            {t("spot.reportedBy", {
              name: spot.reporterName || t("common.guest"),
              when: format.relativeTime(new Date(spot.createdAt)),
            })}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Stat label={t("spot.estWeight")} value={t("units.kg", { value: spot.estKg })} icon={<Scale className="size-4" />} />
          <Stat label={t("spot.severity")} value={<SeverityBadge severity={spot.severity} />} tone="warning" />
        </div>

        {spot.recurrences > 0 && (
          <Card className="border-warning bg-warning-soft text-sm text-fg">
            {t("spot.recurrenceNote", { count: spot.recurrences })}
          </Card>
        )}

        <DisposalGuide types={spot.wasteTypes} />

        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-bold text-fg">
            <Users className="size-5 text-primary" aria-hidden />
            {t("spot.events")}
          </h2>
          {events.length === 0 && <p className="text-sm text-muted">{t("spot.noEvents")}</p>}
          {events.map((e) => (
            <Link key={e.id} href={`/events/${e.id}`}>
              <Card className="mb-2 flex items-center justify-between hover:bg-surface-alt">
                <div>
                  <p className="font-semibold text-fg">
                    {format.dateTime(new Date(e.startsAt), { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  <p className="text-sm text-muted">
                    {t("events.going", { count: e.participants.length, max: e.maxPeople })}
                  </p>
                </div>
                <span className="text-primary">→</span>
              </Card>
            </Link>
          ))}
        </section>

        <div className="space-y-2">
          {spot.status === "open" && (
            <ButtonLink href={`/events/new?spot=${spot.id}`} full size="lg">
              <CalendarPlus className="size-5" />
              {t("spot.organize")}
            </ButtonLink>
          )}
          {spot.status === "cleaned" && !reopening && (
            <Button full variant="secondary" onClick={() => setReopening(true)}>
              <RotateCcw className="size-5" />
              {t("spot.dirtyAgain")}
            </Button>
          )}
          {spot.status === "cleaned" && reopening && (
            <Card className="animate-pop space-y-3 border-warning">
              <div>
                <h3 className="font-bold text-fg">{t("spot.reopenTitle")}</h3>
                <p className="text-xs text-muted">{t("spot.reopenHint")}</p>
              </div>
              <PhotoPicker
                open={pickerOpen}
                onClose={() => setPickerOpen(false)}
                onPick={(f) => void verifyReopen(f)}
                onPasteEmpty={() => setReopenError(t("report.pasteEmpty"))}
              />
              {reopenError && <p className="text-sm text-danger">{reopenError}</p>}
              <div className="space-y-2">
                <Button full loading={checking} onClick={() => setPickerOpen(true)}>
                  <Camera className="size-4" />
                  {checking ? t("report.analyzing") : t("report.takePhoto")}
                </Button>
                <Button
                  full
                  variant="ghost"
                  disabled={checking}
                  onClick={() => {
                    setReopening(false);
                    setReopenError(null);
                  }}
                >
                  {t("spot.cancel")}
                </Button>
              </div>
            </Card>
          )}
          <ButtonLink href={googleMapsUrl} external full variant="secondary">
            <MapPinned className="size-5" />
            {t("spot.openInMaps")}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
