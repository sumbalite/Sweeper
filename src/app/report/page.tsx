"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { Camera, Crosshair, MapPin, Search, Sparkles, TriangleAlert } from "lucide-react";
import { POINTS, actions } from "@/data/store";
import { toast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Input";
import { PageHeader, Spinner } from "@/components/ui/Misc";
import { PhotoPicker } from "@/components/ui/PhotoPicker";
import { ModeTabs } from "@/components/layout/ModeTabs";
import { SpotMap } from "@/components/map/SpotMapLazy";
import { SeverityBadge } from "@/components/spot/parts";
import { DisposalGuide } from "@/components/spot/DisposalGuide";
import { aiErrorKey, analyzeSpotPhoto } from "@/lib/api";
import { extractDroppedImage, fileToResizedDataUrl, useImagePaste } from "@/lib/image";
import { useGeolocation } from "@/lib/geo";
import { WASTE_META } from "@/lib/waste";
import { APP } from "@/config/app";
import { WASTE_TYPES, type SpotAnalysis, type WasteType } from "@/lib/types";

type Step = "capture" | "analyzing" | "review";

export default function ReportPage() {
  const t = useTranslations();
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState<Step>("capture");
  const [photo, setPhoto] = useState("");
  const [analysis, setAnalysis] = useState<SpotAnalysis | null>(null);
  const [fallback, setFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [types, setTypes] = useState<WasteType[]>([]);
  const [pos, setPos] = useState<{ lat: number; lng: number }>({ ...APP.defaultCenter });
  const [addrQuery, setAddrQuery] = useState("");
  const [addrResults, setAddrResults] = useState<{ id: string; label: string; lat: number; lng: number }[]>([]);
  const [saving, setSaving] = useState(false);
  const geo = useGeolocation();

  useEffect(() => {
    geo.request().then((p) => p && setPos(p));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const q = addrQuery.trim();
    if (q.length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(q)}`,
          { signal: ctrl.signal, headers: { Accept: "application/json" } },
        );
        if (!res.ok) return;
        const rows = (await res.json()) as { place_id: number; display_name: string; lat: string; lon: string }[];
        setAddrResults(
          rows.map((r) => ({
            id: String(r.place_id),
            label: r.display_name.split(",").slice(0, 3).join(", "),
            lat: Number(r.lat),
            lng: Number(r.lon),
          })),
        );
      } catch {
        /* aborted or offline */
      }
    }, 380);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [addrQuery]);

  const onFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    try {
      const url = await fileToResizedDataUrl(file);
      setPhoto(url);
      setStep("analyzing");
      const res = await analyzeSpotPhoto(url);
      if (!res.data.isWaste) {
        setError(res.data.note || t("report.notWaste"));
        setStep("capture");
        return;
      }
      setAnalysis(res.data);
      setTypes(res.data.wasteTypes);
      setFallback(res.source === "fallback");
      setStep("review");
    } catch (e) {
      setError(t(aiErrorKey(e)));
      setStep("capture");
    }
  };

  useImagePaste(step === "capture" && !pickerOpen, (f) => void onFile(f));

  const toggleType = (w: WasteType) =>
    setTypes((cur) => (cur.includes(w) ? cur.filter((x) => x !== w) : [...cur, w]));

  const submit = async () => {
    if (!analysis || types.length === 0) return;
    setSaving(true);
    const spot = await actions.addSpot({
      title: title.trim() || t("report.defaultTitle"),
      lat: pos.lat,
      lng: pos.lng,
      photo,
      analysis: { ...analysis, wasteTypes: types },
    });
    toast.show(t("toast.reported", { points: POINTS.report }));
    router.push(`/spot/${spot.id}`);
  };

  return (
    <div className="pb-14">
      <PageHeader title={t("report.title")} subtitle={t("report.subtitle")} />
      <ModeTabs />

      <PhotoPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(f) => void onFile(f)}
        onPasteEmpty={() => setError(t("report.pasteEmpty"))}
      />

      {step === "capture" && (
        <div className="animate-pop space-y-4 px-4 pt-2">
          <button
            onClick={() => setPickerOpen(true)}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = extractDroppedImage(e);
              if (f) void onFile(f);
            }}
            className={clsx(
              "flex h-64 w-full flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed text-primary transition active:scale-[0.99]",
              dragging ? "border-accent bg-warning-soft" : "border-primary bg-primary-soft",
            )}
          >
            <Camera className="size-12" aria-hidden />
            <span className="text-lg font-bold">{t("report.takePhoto")}</span>
            <span className="px-8 text-center text-sm text-muted">{t("report.takePhotoHint")}</span>
          </button>
          {error && (
            <Card className="border-danger bg-danger-soft text-sm text-fg">{error}</Card>
          )}
        </div>
      )}

      {step === "analyzing" && (
        <div className="animate-pop space-y-4 px-4 pt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className="max-h-64 w-full rounded-lg bg-surface-alt object-contain" />
          <div className="flex items-center justify-center gap-3 text-fg">
            <Spinner />
            <span className="font-semibold">{t("report.analyzing")}</span>
          </div>
        </div>
      )}

      {step === "review" && analysis && (
        <div className="animate-pop space-y-4 px-4 pt-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="" className="max-h-64 w-full rounded-lg bg-surface-alt object-contain" />

          <Card className="space-y-3">
            <div className="flex items-center gap-2 font-bold text-fg">
              <Sparkles className="size-5 text-accent" aria-hidden />
              {t("report.aiResult")}
            </div>
            {analysis.note && <p className="text-sm text-muted">{analysis.note}</p>}
            {fallback && (
              <p className="flex items-start gap-2 rounded-md bg-warning-soft p-2 text-xs text-fg">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                {t("report.fallbackNote")}
              </p>
            )}
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted">{t("spot.severity")}</span>
              <SeverityBadge severity={analysis.severity} />
              <span className="ml-auto font-bold text-fg">{t("units.kg", { value: analysis.estKg })}</span>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-fg">{t("report.wasteTypes")}</p>
              <div className="flex flex-wrap gap-2">
                {WASTE_TYPES.map((w) => (
                  <button
                    key={w}
                    onClick={() => toggleType(w)}
                    aria-pressed={types.includes(w)}
                    className={clsx(
                      "flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition",
                      types.includes(w)
                        ? "border-primary bg-primary-soft text-fg"
                        : "border-border bg-surface text-muted",
                    )}
                  >
                    <span className={clsx("size-2.5 rounded-full", WASTE_META[w].bg)} />
                    {t(`waste.${w}`)}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {types.length > 0 && <DisposalGuide types={types} />}

          <Field label={t("report.nameLabel")}>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("report.namePlaceholder")}
              maxLength={60}
            />
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-fg">{t("report.location")}</p>
            <div className="relative flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
                <Input
                  value={addrQuery}
                  onChange={(e) => {
                    const v = e.target.value;
                    setAddrQuery(v);
                    if (v.trim().length < 3) setAddrResults([]);
                  }}
                  placeholder={t("report.addressPlaceholder")}
                  className="pl-9"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                aria-label={t("report.useMyLocation")}
                loading={geo.state.status === "loading"}
                onClick={async () => {
                  const p = await geo.request();
                  if (p) setPos({ ...p });
                }}
              >
                <Crosshair className="size-4" aria-hidden />
              </Button>
              {addrResults.length > 0 && (
                <ul className="animate-pop absolute inset-x-0 top-12 z-[600] overflow-hidden rounded-lg border border-border bg-surface shadow-lg">
                  {addrResults.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setPos({ lat: r.lat, lng: r.lng });
                          setAddrQuery("");
                          setAddrResults([]);
                        }}
                        className="flex w-full items-center gap-2 border-b border-border/50 px-3 py-2.5 text-left text-sm text-fg last:border-b-0 hover:bg-surface-alt"
                      >
                        <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                        <span className="truncate">{r.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="h-52 overflow-hidden rounded-lg border border-border">
              <SpotMap spots={[]} pick={pos} onPick={setPos} flyTo={pos} />
            </div>
            <p className="text-xs text-muted">{t("report.locationHint")}</p>
          </div>

          <Button full size="lg" loading={saving} disabled={types.length === 0} onClick={submit}>
            {t("report.submit")}
          </Button>
          <Button full variant="ghost" onClick={() => setStep("capture")}>
            {t("report.retake")}
          </Button>
        </div>
      )}
    </div>
  );
}
