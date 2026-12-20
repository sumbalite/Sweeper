"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Database, ShieldAlert, Trash2 } from "lucide-react";
import { actions, useData } from "@/data/store";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader, Spinner, Stat } from "@/components/ui/Misc";
import { toast } from "@/components/ui/Toast";

/** Unlisted admin page (/admin) for resetting shared Supabase demo data safely. */
export default function AdminPage() {
  const t = useTranslations();
  const { ready, data, storageMode } = useData();
  const [busy, setBusy] = useState(false);

  if (!ready || !data) {
    return (
      <div className="grid h-64 place-items-center">
        <Spinner />
      </div>
    );
  }

  const handleResetDb = async () => {
    if (!confirm(t("admin.resetConfirm"))) return;
    setBusy(true);
    try {
      await actions.resetDatabase();
      toast.show(t("admin.resetDone"), "info");
    } catch {
      toast.show(t("admin.resetFailed"), "info");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      <PageHeader
        title={t("admin.title")}
        subtitle={t("admin.subtitle")}
        right={
          <Badge tone={storageMode === "supabase" ? "success" : "neutral"}>
            {storageMode === "supabase" ? t("profile.syncLive") : t("profile.syncLocal")}
          </Badge>
        }
      />

      <div className="space-y-4 px-4">
        <div className="grid grid-cols-3 gap-2">
          <Stat label={t("admin.spots")} value={data.spots.length} />
          <Stat label={t("admin.events")} value={data.events.length} tone="info" />
          <Stat label={t("admin.cleanups")} value={data.cleanups.length} tone="success" />
        </div>

        <Card className="space-y-3 border-danger">
          <div className="flex items-center gap-2 font-bold text-danger">
            <ShieldAlert className="size-5" aria-hidden />
            {t("admin.dangerTitle")}
          </div>
          <p className="text-sm text-muted">{t("admin.dangerText")}</p>
          <Button full variant="danger" loading={busy} onClick={handleResetDb}>
            <Trash2 className="size-4" aria-hidden />
            {t("admin.resetButton")}
          </Button>
        </Card>

        <Card className="flex items-center gap-3 text-xs text-muted">
          <Database className="size-4 shrink-0 text-primary" aria-hidden />
          <span>{t("admin.keepAccountsNote")}</span>
        </Card>

        <ButtonLink href="/" full variant="secondary">
          {t("common.backToMap")}
        </ButtonLink>
      </div>
    </div>
  );
}
