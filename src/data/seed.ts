import type { Cleanup, CleanupEvent, Profile, Spot, WasteType } from "@/lib/types";
import seedAnalysis from "./seed-analysis.json";

const day = 86_400_000;
const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
const at = (days: number, hour: number) => {
  const d = new Date(Date.now() + days * day);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const ADJECTIVES = ["Green", "Swift", "Sunny", "Mossy", "River", "Pine", "Coral", "Cedar", "Breezy", "Bright"];
const ANIMALS = ["Fox", "Otter", "Owl", "Bear", "Hawk", "Seal", "Jay", "Wolf", "Lynx", "Heron"];

export function randomGuestName() {
  const a = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const b = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const n = Math.floor(10 + Math.random() * 90);
  return `${a} ${b} ${n}`;
}

export type DataState = {
  profile: Profile;
  spots: Spot[];
  events: CleanupEvent[];
  cleanups: Cleanup[];
  leaderboard?: { id: string; name: string; points: number }[];
};

const mk = (
  id: string,
  title: string,
  lat: number,
  lng: number,
  wasteTypes: Spot["wasteTypes"],
  severity: Spot["severity"],
  estKg: number,
  status: Spot["status"],
  ageDays: number,
  recurrences = 0,
  reporterName = "Maya",
): Spot => ({
  id,
  reporterId: "seed-" + reporterName,
  reporterName,
  lat,
  lng,
  photo: `/seed/${id}.jpg`,
  title,
  wasteTypes,
  severity,
  estKg,
  status,
  createdAt: iso(-ageDays * day),
  recurrences,
});

export function buildSeed(profileId: string): DataState {
  const spots: Spot[] = [
    mk("s1", "Embarcadero Waterfront", 37.7955, -122.3937, ["plastic", "glass"], "high", 18, "open", 2),
    mk("s2", "Mission Dolores Park", 37.7596, -122.4269, ["mixed", "paper"], "medium", 8, "open", 1, 0, "Alex"),
    mk("s3", "Golden Gate Park Trail", 37.7694, -122.4562, ["paper", "plastic"], "low", 4, "scheduled", 4, 0, "Liam"),
    mk("s4", "Alamo Square Lawn", 37.7763, -122.4328, ["organic"], "medium", 6, "cleaned", 14, 1, "Noah"),
    mk("s5", "Crissy Field Beach", 37.804, -122.4648, ["plastic"], "high", 22, "open", 3, 1, "Sofia"),
    mk("s6", "SoMa Alleyway", 37.7785, -122.4056, ["metal", "hazardous"], "medium", 10, "open", 5, 0, "Alex"),
    mk("s7", "Marina Green Promenade", 37.8065, -122.438, ["textile", "mixed"], "low", 5, "cleaned", 20, 0, "Maya"),
    mk("s8", "Islais Creek Bank", 37.7465, -122.391, ["mixed", "plastic"], "high", 30, "scheduled", 6, 0, "Liam"),
    mk("s9", "Civic Center Plaza", 37.7793, -122.4193, ["glass", "metal"], "medium", 9, "cleaned", 9, 0, "Noah"),
  ];

  const people = ["Maya", "Alex", "Liam", "Noah", "Sofia", "Chloe", "Ethan"];
  const part = (n: number, checkedIn: boolean) =>
    people.slice(0, n).map((name, i) => ({
      userId: "seed-" + name,
      name,
      checkedInAt: checkedIn ? iso(-i * 1000) : null,
    }));

  const events: CleanupEvent[] = [
    {
      id: "e1",
      spotId: "s3",
      organizerId: "seed-Liam",
      organizerName: "Liam",
      startsAt: at(1, 10),
      description: "Quick Sunday-morning sweep along the trail. Bring a friend!",
      neededItems: ["gloves", "bags"],
      maxPeople: 12,
      participants: part(4, false),
      comments: [
        {
          id: "cm1",
          userId: "seed-Liam",
          name: "Liam",
          body: "Meeting at the east trailhead. I am bringing 30 heavy-duty bags!",
          createdAt: iso(-6 * 3600_000),
        },
        {
          id: "cm2",
          userId: "seed-Maya",
          name: "Maya",
          body: "Count me in, bringing extra gloves for anyone who needs them.",
          createdAt: iso(-2 * 3600_000),
        },
      ],
      cleanupId: null,
    },
    {
      id: "e2",
      spotId: "s8",
      organizerId: "seed-Liam",
      organizerName: "Liam",
      startsAt: at(2, 15),
      description: "Big creek cleanup. We will sort everything on site.",
      neededItems: ["gloves", "bags", "grabber", "sorting_bins"],
      maxPeople: 25,
      participants: part(6, false),
      comments: [
        {
          id: "cm3",
          userId: "seed-Alex",
          name: "Alex",
          body: "We have two sorting crates for plastic and glass.",
          createdAt: iso(-4 * 3600_000),
        },
      ],
      cleanupId: null,
    },
    {
      id: "e3",
      spotId: "s4",
      organizerId: "seed-Noah",
      organizerName: "Noah",
      startsAt: iso(-13 * day),
      description: "Park cleanup completed.",
      neededItems: ["gloves", "bags"],
      maxPeople: 10,
      participants: part(5, true),
      cleanupId: "c1",
    },
    {
      id: "e4",
      spotId: "s7",
      organizerId: "seed-Maya",
      organizerName: "Maya",
      startsAt: iso(-19 * day),
      description: "Promenade cleanup completed.",
      neededItems: ["gloves", "bags", "sorting_bins"],
      maxPeople: 10,
      participants: part(7, true),
      cleanupId: "c2",
    },
    {
      id: "e5",
      spotId: "s9",
      organizerId: "seed-Noah",
      organizerName: "Noah",
      startsAt: iso(-8 * day),
      description: "Plaza cleanup completed.",
      neededItems: ["gloves", "bags", "wheelbarrow"],
      maxPeople: 8,
      participants: part(4, true),
      cleanupId: "c3",
    },
  ];

  const cleanups: Cleanup[] = [
    {
      id: "c1",
      eventId: "e3",
      spotId: "s4",
      beforePhoto: "/seed/s4.jpg",
      afterPhoto: "/seed/s4-after.jpg",
      verified: true,
      confidence: 0.93,
      collectedKg: 6.5,
      breakdown: { organic: 5, paper: 1, plastic: 0.5 },
      recyclableRatio: 0.23,
      createdAt: iso(-13 * day),
    },
    {
      id: "c2",
      eventId: "e4",
      spotId: "s7",
      beforePhoto: "/seed/s7.jpg",
      afterPhoto: "/seed/s7-after.jpg",
      verified: true,
      confidence: 0.9,
      collectedKg: 5.2,
      breakdown: { textile: 3, mixed: 1.2, plastic: 1 },
      recyclableRatio: 0.77,
      createdAt: iso(-19 * day),
    },
    {
      id: "c3",
      eventId: "e5",
      spotId: "s9",
      beforePhoto: "/seed/s9.jpg",
      afterPhoto: "/seed/s9-after.jpg",
      verified: true,
      confidence: 0.95,
      collectedKg: 11.4,
      breakdown: { glass: 7, metal: 3.4, plastic: 1 },
      recyclableRatio: 1,
      createdAt: iso(-8 * day),
    },
  ];

  for (const spot of spots) {
    const result = seedAnalysis.spots[spot.id as keyof typeof seedAnalysis.spots]?.data;
    if (result) {
      spot.wasteTypes = result.wasteTypes as WasteType[];
      spot.severity = result.severity as Spot["severity"];
      spot.estKg = result.estKg;
    }
  }
  for (const cleanup of cleanups) {
    const result = seedAnalysis.cleanups[cleanup.spotId as keyof typeof seedAnalysis.cleanups]?.data;
    if (result) {
      cleanup.verified = result.cleaned;
      cleanup.confidence = result.confidence;
      cleanup.collectedKg = result.collectedKg;
      cleanup.breakdown = result.breakdown as Cleanup["breakdown"];
      cleanup.recyclableRatio = result.recyclableRatio;
    }
  }

  return {
    profile: { id: profileId, name: randomGuestName(), points: 0 },
    spots,
    events,
    cleanups,
  };
}

/** Demo volunteers shown on the leaderboard next to the real user. */
export const LEADERBOARD_SEED = [
  { name: "Noah", points: 420 },
  { name: "Maya", points: 380 },
  { name: "Liam", points: 310 },
  { name: "Alex", points: 250 },
  { name: "Sofia", points: 190 },
  { name: "Chloe", points: 120 },
  { name: "Ethan", points: 80 },
];
