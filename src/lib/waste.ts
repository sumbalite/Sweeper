import type { PaletteKey } from "@/theme/tokens";
import type { BinType, Severity, SpotStatus, WasteType } from "./types";

/** Which palette token colors each waste type. Tailwind class names must be literal. */
export const WASTE_META: Record<
  WasteType,
  { token: PaletteKey; bg: string; text: string; ring: string; recyclable: boolean }
> = {
  plastic: { token: "wastePlastic", bg: "bg-waste-plastic", text: "text-waste-plastic", ring: "ring-waste-plastic", recyclable: true },
  glass: { token: "wasteGlass", bg: "bg-waste-glass", text: "text-waste-glass", ring: "ring-waste-glass", recyclable: true },
  paper: { token: "wastePaper", bg: "bg-waste-paper", text: "text-waste-paper", ring: "ring-waste-paper", recyclable: true },
  metal: { token: "wasteMetal", bg: "bg-waste-metal", text: "text-waste-metal", ring: "ring-waste-metal", recyclable: true },
  organic: { token: "wasteOrganic", bg: "bg-waste-organic", text: "text-waste-organic", ring: "ring-waste-organic", recyclable: false },
  hazardous: { token: "wasteHazardous", bg: "bg-waste-hazardous", text: "text-waste-hazardous", ring: "ring-waste-hazardous", recyclable: false },
  textile: { token: "wasteTextile", bg: "bg-waste-textile", text: "text-waste-textile", ring: "ring-waste-textile", recyclable: true },
  mixed: { token: "wasteMixed", bg: "bg-waste-mixed", text: "text-waste-mixed", ring: "ring-waste-mixed", recyclable: false },
};

export const STATUS_TOKEN: Record<SpotStatus, PaletteKey> = {
  open: "statusOpen",
  scheduled: "statusScheduled",
  cleaned: "statusCleaned",
};

export const STATUS_STYLE: Record<SpotStatus, { bg: string; text: string }> = {
  open: { bg: "bg-danger-soft", text: "text-status-open" },
  scheduled: { bg: "bg-warning-soft", text: "text-status-scheduled" },
  cleaned: { bg: "bg-success-soft", text: "text-status-cleaned" },
};

export const SEVERITY_STYLE: Record<Severity, { bg: string; text: string }> = {
  low: { bg: "bg-success-soft", text: "text-success" },
  medium: { bg: "bg-warning-soft", text: "text-warning" },
  high: { bg: "bg-danger-soft", text: "text-danger" },
};

export const BIN_STYLE: Record<BinType, string> = {
  blue: "bg-info",
  green: "bg-success",
  yellow: "bg-waste-paper",
  gray: "bg-waste-metal",
  brown: "bg-waste-mixed",
  red: "bg-danger",
};

export const NEEDED_ITEMS = [
  "gloves",
  "bags",
  "grabber",
  "sorting_bins",
  "broom",
  "rake",
  "wheelbarrow",
  "water",
  "sanitizer",
  "first_aid",
  "vest",
  "sunscreen",
] as const;

export function isRecyclable(t: WasteType) {
  return WASTE_META[t].recyclable;
}

/** Fraction of kg that is recyclable given a breakdown. */
export function recyclableRatio(breakdown: Partial<Record<WasteType, number>>) {
  const entries = Object.entries(breakdown) as [WasteType, number][];
  const total = entries.reduce((s, [, kg]) => s + kg, 0);
  if (!total) return 0;
  const rec = entries.filter(([t]) => isRecyclable(t)).reduce((s, [, kg]) => s + kg, 0);
  return rec / total;
}

export const STATUS_DOT: Record<SpotStatus, string> = {
  open: "bg-status-open",
  scheduled: "bg-status-scheduled",
  cleaned: "bg-status-cleaned",
};


export const BIN_FOR: Record<WasteType, BinType> = {
  plastic: "blue",
  glass: "green",
  paper: "yellow",
  metal: "gray",
  organic: "brown",
  hazardous: "red",
  textile: "gray",
  mixed: "brown",
};

