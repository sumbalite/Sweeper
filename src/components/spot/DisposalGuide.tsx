"use client";

import { useTranslations } from "next-intl";
import clsx from "clsx";
import { Recycle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { BIN_FOR, BIN_STYLE } from "@/lib/waste";
import type { WasteType } from "@/lib/types";

/** Shows which bin each waste type belongs in. */
export function DisposalGuide({ types }: { types: WasteType[] }) {
  const t = useTranslations();
  return (
    <Card>
      <h3 className="mb-3 flex items-center gap-2 font-bold text-fg">
        <Recycle className="size-5 text-primary" aria-hidden />
        {t("disposal.title")}
      </h3>
      <ul className="space-y-2">
        {types.map((w) => (
          <li key={w} className="flex items-center gap-3 text-sm">
            <span className={clsx("size-4 shrink-0 rounded-sm", BIN_STYLE[BIN_FOR[w]])} />
            <span className="font-medium text-fg">{t(`waste.${w}`)}</span>
            <span className="ml-auto text-muted">{t(`disposal.bin.${BIN_FOR[w]}`)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
