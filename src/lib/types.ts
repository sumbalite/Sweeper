export type WasteType =
  | "plastic"
  | "glass"
  | "paper"
  | "metal"
  | "organic"
  | "hazardous"
  | "textile"
  | "mixed";

export const WASTE_TYPES: WasteType[] = [
  "plastic",
  "glass",
  "paper",
  "metal",
  "organic",
  "hazardous",
  "textile",
  "mixed",
];

export type Severity = "low" | "medium" | "high";
export type SpotStatus = "open" | "scheduled" | "cleaned";

/** Recycling bin color the item should go into. */
export type BinType = "blue" | "green" | "yellow" | "gray" | "brown" | "red";

export type Spot = {
  id: string;
  reporterId: string;
  reporterName: string;
  lat: number;
  lng: number;
  photo: string; // data URL or storage URL
  title: string;
  wasteTypes: WasteType[];
  severity: Severity;
  estKg: number;
  status: SpotStatus;
  createdAt: string;
  /** how many times this spot got dirty again after a cleanup */
  recurrences: number;
};

export type EventComment = {
  id: string;
  userId: string;
  name: string;
  body: string;
  createdAt: string;
};

export type CleanupEvent = {
  id: string;
  spotId: string;
  organizerId: string;
  organizerName: string;
  startsAt: string;
  description: string;
  neededItems: string[];
  maxPeople: number;
  participants: { userId: string; name: string; checkedInAt: string | null }[];
  comments?: EventComment[];
  cleanupId: string | null;
};

export type Cleanup = {
  id: string;
  eventId: string;
  spotId: string;
  beforePhoto: string;
  afterPhoto: string;
  verified: boolean;
  confidence: number;
  collectedKg: number;
  breakdown: Partial<Record<WasteType, number>>;
  recyclableRatio: number; // 0..1
  createdAt: string;
};

export type Profile = {
  id: string;
  name: string;
  points: number;
};

/** What the AI returns when analysing a report photo. */
export type SpotAnalysis = {
  isWaste: boolean;
  wasteTypes: WasteType[];
  severity: Severity;
  estKg: number;
  neededItems: string[]; // codes, e.g. "gloves"
  disposal: { type: WasteType; bin: BinType }[];
  note: string;
};

export type CleanupAnalysis = {
  cleaned: boolean;
  confidence: number;
  collectedKg: number;
  breakdown: Partial<Record<WasteType, number>>;
  recyclableRatio: number;
  note: string;
};

/** What the AI returns when scanning a single item ("is this recyclable?"). */
export type ItemAnalysis = {
  isItem: boolean;
  name: string;
  material: WasteType;
  recyclable: boolean;
  bin: BinType;
  tip: string;
};
