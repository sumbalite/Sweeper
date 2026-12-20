"use client";

import { useSyncExternalStore } from "react";
import type {
  Cleanup,
  CleanupAnalysis,
  CleanupEvent,
  EventComment,
  Spot,
  SpotAnalysis,
  WasteType,
} from "@/lib/types";
import { getSupabase, uploadPhoto } from "@/lib/supabase";
import { buildSeed, randomGuestName, type DataState } from "./seed";

/**
 * Client data store with automatic Supabase sync.
 * Uses localStorage immediately for instant UI, and automatically switches to
 * live Supabase read/write once the schema in supabase/schema.sql is applied.
 */

const KEY = "sweepr-data-v4";
let state: DataState | null = null;
let storageMode: "local" | "supabase" = "local";
let syncStarted = false;
let resetting = false;
const listeners = new Set<() => void>();

const uid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

function notify() {
  listeners.forEach((l) => l());
}

function load(): DataState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DataState;
      if (!parsed.profile.name) parsed.profile.name = randomGuestName();
      return parsed;
    }
  } catch {}
  return buildSeed(uid());
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota exceeded: keep in-memory state */
  }
}

async function checkedWrite<T extends { error: unknown }>(query: PromiseLike<T>) {
  const result = await query;
  if (result.error) throw result.error;
  return result;
}

async function seedSupabase(s: DataState) {
  const sb = getSupabase();
  if (!sb) return;
  await checkedWrite(sb.from("spots").upsert(
    s.spots.map((p) => ({
      id: p.id,
      reporter_id: p.reporterId,
      reporter_name: p.reporterName,
      title: p.title,
      lat: p.lat,
      lng: p.lng,
      photo_url: p.photo,
      waste_types: p.wasteTypes,
      severity: p.severity,
      est_kg: p.estKg,
      status: p.status,
      recurrences: p.recurrences,
      created_at: p.createdAt,
    })),
  ));
  await checkedWrite(sb.from("events").upsert(
    s.events.map((e) => ({
      id: e.id,
      spot_id: e.spotId,
      organizer_id: e.organizerId,
      organizer_name: e.organizerName,
      starts_at: e.startsAt,
      description: e.description,
      needed_items: e.neededItems,
      max_people: e.maxPeople,
      cleanup_id: e.cleanupId,
    })),
  ));
  const parts = s.events.flatMap((e) =>
    e.participants.map((p) => ({
      event_id: e.id,
      user_id: p.userId,
      user_name: p.name,
      checked_in_at: p.checkedInAt,
    })),
  );
  if (parts.length) await checkedWrite(sb.from("event_participants").upsert(parts, { ignoreDuplicates: true }));
  const comments = s.events.flatMap((e) =>
    (e.comments ?? []).map((c) => ({
      id: c.id,
      event_id: e.id,
      user_id: c.userId,
      user_name: c.name,
      body: c.body,
      created_at: c.createdAt,
    })),
  );
  if (comments.length) await checkedWrite(sb.from("event_comments").upsert(comments, { ignoreDuplicates: true }));
  if (s.cleanups.length) {
    await checkedWrite(sb.from("cleanups").upsert(
      s.cleanups.map((c) => ({
        id: c.id,
        event_id: c.eventId,
        spot_id: c.spotId,
        before_photo: c.beforePhoto,
        after_photo: c.afterPhoto,
        verified: c.verified,
        confidence: c.confidence,
        collected_kg: c.collectedKg,
        breakdown: c.breakdown,
        recyclable_ratio: c.recyclableRatio,
        created_at: c.createdAt,
      })),
      { ignoreDuplicates: true },
    ));
  }
}

async function hydrateFromSupabase() {
  if (resetting) return;
  const sb = getSupabase();
  if (!sb || !state) return;
  try {
    const [spotsRes, eventsRes, partsRes, commentsRes, cleanupsRes, profilesRes] = await Promise.all([
      sb.from("spots").select("*").order("created_at", { ascending: false }),
      sb.from("events").select("*").order("starts_at", { ascending: true }),
      sb.from("event_participants").select("*"),
      sb.from("event_comments").select("*").order("created_at", { ascending: true }),
      sb.from("cleanups").select("*").order("created_at", { ascending: false }),
      sb.from("profiles").select("id, display_name, points").order("points", { ascending: false }).limit(20),
    ]);
    if (resetting) return;
    if (spotsRes.error || eventsRes.error || partsRes.error || cleanupsRes.error) return;

    const firstConnect = storageMode !== "supabase";
    storageMode = "supabase";
    if (firstConnect) {
      void sb.from("profiles").upsert({
        id: state.profile.id,
        display_name: state.profile.name,
        points: state.profile.points,
      });
    }
    if (!spotsRes.data || spotsRes.data.length === 0) {
      await seedSupabase(buildSeed(state.profile.id));
      notify();
      return;
    }

    const spots: Spot[] = spotsRes.data.map((r) => ({
      id: r.id,
      reporterId: r.reporter_id,
      reporterName: r.reporter_name ?? "",
      lat: Number(r.lat),
      lng: Number(r.lng),
      photo: r.photo_url ?? "",
      title: r.title,
      wasteTypes: (r.waste_types ?? []) as WasteType[],
      severity: r.severity,
      estKg: Number(r.est_kg ?? 0),
      status: r.status,
      createdAt: r.created_at,
      recurrences: Number(r.recurrences ?? 0),
    }));

    const partsByEvent = new Map<string, CleanupEvent["participants"]>();
    for (const p of partsRes.data ?? []) {
      const list = partsByEvent.get(p.event_id) ?? [];
      list.push({ userId: p.user_id, name: p.user_name ?? "", checkedInAt: p.checked_in_at ?? null });
      partsByEvent.set(p.event_id, list);
    }

    const commentsByEvent = new Map<string, EventComment[]>();
    for (const c of commentsRes.data ?? []) {
      const list = commentsByEvent.get(c.event_id) ?? [];
      list.push({ id: c.id, userId: c.user_id, name: c.user_name ?? "", body: c.body, createdAt: c.created_at });
      commentsByEvent.set(c.event_id, list);
    }

    const events: CleanupEvent[] = (eventsRes.data ?? []).map((e) => ({
      id: e.id,
      spotId: e.spot_id,
      organizerId: e.organizer_id,
      organizerName: e.organizer_name ?? "",
      startsAt: e.starts_at,
      description: e.description ?? "",
      neededItems: e.needed_items ?? [],
      maxPeople: Number(e.max_people ?? 10),
      participants: partsByEvent.get(e.id) ?? [],
      comments: commentsByEvent.get(e.id) ?? [],
      cleanupId: e.cleanup_id ?? null,
    }));

    const cleanups: Cleanup[] = (cleanupsRes.data ?? []).map((c) => ({
      id: c.id,
      eventId: c.event_id,
      spotId: c.spot_id,
      beforePhoto: c.before_photo ?? "",
      afterPhoto: c.after_photo ?? "",
      verified: Boolean(c.verified),
      confidence: Number(c.confidence ?? 0),
      collectedKg: Number(c.collected_kg ?? 0),
      breakdown: (c.breakdown ?? {}) as Partial<Record<WasteType, number>>,
      recyclableRatio: Number(c.recyclable_ratio ?? 0),
      createdAt: c.created_at,
    }));

    const leaderboard = (profilesRes.data ?? [])
      .filter((p) => p.display_name)
      .map((p) => ({
        id: p.id,
        name: p.display_name,
        points: Number(p.points ?? 0),
      }));

    state = { ...state, spots, events, cleanups, leaderboard };
    persist();
    notify();
  } catch {
    /* keep local mode */
  }
}

function startLiveSync() {
  const sb = getSupabase();
  if (!sb) return;
  void hydrateFromSupabase();

  // Live updates via Supabase Realtime (when enabled on tables) + safe background refresh when visible.
  let debounce: ReturnType<typeof setTimeout> | null = null;
  const refreshSoon = () => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => void hydrateFromSupabase(), 400);
  };

  try {
    sb.channel("sweepr-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "spots" }, refreshSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, refreshSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_participants" }, refreshSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "event_comments" }, refreshSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "cleanups" }, refreshSoon)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, refreshSoon)
      .subscribe();
  } catch {
    /* Realtime optional; fallback polling below still keeps clients fresh */
  }

  window.addEventListener("focus", () => {
    if (storageMode === "supabase") void hydrateFromSupabase();
  });
  setInterval(() => {
    if (storageMode === "supabase" && document.visibilityState === "visible") {
      void hydrateFromSupabase();
    }
  }, 15_000);
}

function ensure(): DataState {
  if (!state) {
    state = load();
    persist();
    if (!syncStarted && typeof window !== "undefined") {
      syncStarted = true;
      startLiveSync();
    }
  }
  return state;
}

function commit(next: DataState) {
  state = next;
  persist();
  notify();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const getSnapshot = () => (typeof window === "undefined" ? null : ensure());
const getServerSnapshot = () => null;

export const POINTS = { report: 10, organize: 15, join: 5, checkIn: 20, cleanup: 50, perKg: 2 } as const;

const withPoints = (s: DataState, n: number): DataState => ({
  ...s,
  profile: { ...s.profile, points: s.profile.points + n },
});

function syncProfile(p: DataState["profile"]) {
  if (storageMode !== "supabase") return;
  const sb = getSupabase();
  if (!sb) return;
  void sb.from("profiles").upsert({ id: p.id, display_name: p.name, points: p.points });
}

export const actions = {
  async setName(name: string) {
    const s = ensure();
    const next = { ...s, profile: { ...s.profile, name } };
    commit(next);
    syncProfile(next.profile);
  },

  async addSpot(input: {
    title: string;
    lat: number;
    lng: number;
    photo: string;
    analysis: SpotAnalysis;
  }): Promise<Spot> {
    const s = ensure();
    const id = uid();
    const photoUrl = storageMode === "supabase" ? await uploadPhoto(`spots/${id}.jpg`, input.photo) : input.photo;
    const spot: Spot = {
      id,
      reporterId: s.profile.id,
      reporterName: s.profile.name,
      lat: input.lat,
      lng: input.lng,
      photo: photoUrl,
      title: input.title,
      wasteTypes: input.analysis.wasteTypes,
      severity: input.analysis.severity,
      estKg: input.analysis.estKg,
      status: "open",
      createdAt: new Date().toISOString(),
      recurrences: 0,
    };
    const next = withPoints({ ...s, spots: [spot, ...s.spots] }, POINTS.report);
    commit(next);
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb.from("spots").insert({
          id: spot.id,
          reporter_id: spot.reporterId,
          reporter_name: spot.reporterName,
          title: spot.title,
          lat: spot.lat,
          lng: spot.lng,
          photo_url: spot.photo,
          waste_types: spot.wasteTypes,
          severity: spot.severity,
          est_kg: spot.estKg,
          status: spot.status,
          recurrences: 0,
          created_at: spot.createdAt,
        });
        syncProfile(next.profile);
      }
    }
    return spot;
  },

  async createEvent(input: {
    spotId: string;
    startsAt: string;
    description: string;
    neededItems: string[];
    maxPeople: number;
  }): Promise<CleanupEvent> {
    const s = ensure();
    const ev: CleanupEvent = {
      id: uid(),
      organizerId: s.profile.id,
      organizerName: s.profile.name,
      cleanupId: null,
      participants: [{ userId: s.profile.id, name: s.profile.name, checkedInAt: null }],
      comments: [],
      ...input,
    };
    const next = withPoints(
      {
        ...s,
        events: [ev, ...s.events],
        spots: s.spots.map((p) => (p.id === input.spotId ? { ...p, status: "scheduled" } : p)),
      },
      POINTS.organize,
    );
    commit(next);
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb.from("events").insert({
          id: ev.id,
          spot_id: ev.spotId,
          organizer_id: ev.organizerId,
          organizer_name: ev.organizerName,
          starts_at: ev.startsAt,
          description: ev.description,
          needed_items: ev.neededItems,
          max_people: ev.maxPeople,
        });
        await sb.from("event_participants").insert({
          event_id: ev.id,
          user_id: s.profile.id,
          user_name: s.profile.name,
        });
        await sb.from("spots").update({ status: "scheduled" }).eq("id", ev.spotId);
        syncProfile(next.profile);
      }
    }
    return ev;
  },

  async join(eventId: string) {
    const s = ensure();
    const ev = s.events.find((e) => e.id === eventId);
    if (!ev || ev.participants.some((p) => p.userId === s.profile.id)) return;
    const next = withPoints(
      {
        ...s,
        events: s.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                participants: [
                  ...e.participants,
                  { userId: s.profile.id, name: s.profile.name, checkedInAt: null },
                ],
              }
            : e,
        ),
      },
      POINTS.join,
    );
    commit(next);
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb.from("event_participants").upsert({
          event_id: eventId,
          user_id: s.profile.id,
          user_name: s.profile.name,
        });
        syncProfile(next.profile);
      }
    }
  },

  async leave(eventId: string) {
    const s = ensure();
    commit({
      ...s,
      events: s.events.map((e) =>
        e.id === eventId
          ? { ...e, participants: e.participants.filter((p) => p.userId !== s.profile.id) }
          : e,
      ),
    });
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) await sb.from("event_participants").delete().match({ event_id: eventId, user_id: s.profile.id });
    }
  },

  async checkIn(eventId: string) {
    const s = ensure();
    const now = new Date().toISOString();
    const next = withPoints(
      {
        ...s,
        events: s.events.map((e) =>
          e.id === eventId
            ? {
                ...e,
                participants: e.participants.map((p) =>
                  p.userId === s.profile.id ? { ...p, checkedInAt: now } : p,
                ),
              }
            : e,
        ),
      },
      POINTS.checkIn,
    );
    commit(next);
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb
          .from("event_participants")
          .update({ checked_in_at: now })
          .match({ event_id: eventId, user_id: s.profile.id });
        syncProfile(next.profile);
      }
    }
  },

  async addComment(eventId: string, body: string) {
    const text = body.trim();
    if (!text) return;
    const s = ensure();
    const comment: EventComment = {
      id: uid(),
      userId: s.profile.id,
      name: s.profile.name,
      body: text,
      createdAt: new Date().toISOString(),
    };
    commit({
      ...s,
      events: s.events.map((e) =>
        e.id === eventId ? { ...e, comments: [...(e.comments ?? []), comment] } : e,
      ),
    });
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb.from("event_comments").insert({
          id: comment.id,
          event_id: eventId,
          user_id: comment.userId,
          user_name: comment.name,
          body: comment.body,
          created_at: comment.createdAt,
        });
      }
    }
  },

  async updateEvent(
    eventId: string,
    patch: { startsAt: string; description: string; neededItems: string[]; maxPeople: number },
    changeNotice?: string,
  ) {
    const s = ensure();
    const ev = s.events.find((e) => e.id === eventId);
    if (!ev) return;
    const noticeComment: EventComment | null = changeNotice
      ? {
          id: uid(),
          userId: s.profile.id,
          name: s.profile.name,
          body: changeNotice,
          createdAt: new Date().toISOString(),
        }
      : null;

    commit({
      ...s,
      events: s.events.map((e) =>
        e.id === eventId
          ? {
              ...e,
              ...patch,
              comments: noticeComment ? [...(e.comments ?? []), noticeComment] : e.comments,
            }
          : e,
      ),
    });

    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb
          .from("events")
          .update({
            starts_at: patch.startsAt,
            description: patch.description,
            needed_items: patch.neededItems,
            max_people: patch.maxPeople,
          })
          .eq("id", eventId);
        if (noticeComment) {
          await sb.from("event_comments").insert({
            id: noticeComment.id,
            event_id: eventId,
            user_id: noticeComment.userId,
            user_name: noticeComment.name,
            body: noticeComment.body,
            created_at: noticeComment.createdAt,
          });
        }
      }
    }
  },

  async cancelEvent(eventId: string) {
    const s = ensure();
    const ev = s.events.find((e) => e.id === eventId);
    if (!ev) return;
    const remainingEvents = s.events.filter((e) => e.id !== eventId);
    const hasOtherActive = remainingEvents.some((e) => e.spotId === ev.spotId && !e.cleanupId);

    commit({
      ...s,
      events: remainingEvents,
      spots: hasOtherActive
        ? s.spots
        : s.spots.map((p) => (p.id === ev.spotId && p.status === "scheduled" ? { ...p, status: "open" } : p)),
    });

    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb.from("events").delete().eq("id", eventId);
        if (!hasOtherActive) {
          await sb.from("spots").update({ status: "open" }).eq("id", ev.spotId).eq("status", "scheduled");
        }
      }
    }
  },

  async completeCleanup(input: {
    eventId: string;
    beforePhoto: string;
    afterPhoto: string;
    analysis: CleanupAnalysis;
  }): Promise<Cleanup> {
    const s = ensure();
    const ev = s.events.find((e) => e.id === input.eventId);
    if (!ev) throw new Error("event not found");
    const a = input.analysis;
    const id = uid();
    const [beforeUrl, afterUrl] =
      storageMode === "supabase"
        ? await Promise.all([
            uploadPhoto(`cleanups/${id}-before.jpg`, input.beforePhoto),
            uploadPhoto(`cleanups/${id}-after.jpg`, input.afterPhoto),
          ])
        : [input.beforePhoto, input.afterPhoto];
    const cleanup: Cleanup = {
      id,
      eventId: ev.id,
      spotId: ev.spotId,
      beforePhoto: beforeUrl,
      afterPhoto: afterUrl,
      verified: a.cleaned,
      confidence: a.confidence,
      collectedKg: a.collectedKg,
      breakdown: a.breakdown,
      recyclableRatio: a.recyclableRatio,
      createdAt: new Date().toISOString(),
    };
    const award = a.cleaned ? POINTS.cleanup + Math.round(a.collectedKg * POINTS.perKg) : 0;
    const next = withPoints(
      {
        ...s,
        cleanups: [cleanup, ...s.cleanups],
        events: s.events.map((e) => (e.id === ev.id ? { ...e, cleanupId: cleanup.id } : e)),
        spots: s.spots.map((p) =>
          p.id === ev.spotId ? { ...p, status: a.cleaned ? "cleaned" : p.status } : p,
        ),
      },
      award,
    );
    commit(next);
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb.from("cleanups").insert({
          id: cleanup.id,
          event_id: cleanup.eventId,
          spot_id: cleanup.spotId,
          before_photo: cleanup.beforePhoto,
          after_photo: cleanup.afterPhoto,
          verified: cleanup.verified,
          confidence: cleanup.confidence,
          collected_kg: cleanup.collectedKg,
          breakdown: cleanup.breakdown,
          recyclable_ratio: cleanup.recyclableRatio,
          created_at: cleanup.createdAt,
        });
        await sb.from("events").update({ cleanup_id: cleanup.id }).eq("id", ev.id);
        if (a.cleaned) await sb.from("spots").update({ status: "cleaned" }).eq("id", ev.spotId);
        syncProfile(next.profile);
      }
    }
    return cleanup;
  },

  /** Mark a cleaned spot as dirty again with AI-verified photo proof (feeds the recurrence heat map). */
  async reopenSpot(spotId: string, proof?: { photo: string; analysis: SpotAnalysis }) {
    const s = ensure();
    const cur = s.spots.find((p) => p.id === spotId);
    const nextRec = (cur?.recurrences ?? 0) + 1;
    const photoUrl =
      proof && storageMode === "supabase"
        ? await uploadPhoto(`spots/${spotId}-r${nextRec}.jpg`, proof.photo)
        : proof?.photo;
    const patch: Partial<Spot> = {
      status: "open",
      recurrences: nextRec,
      ...(proof
        ? {
            photo: photoUrl ?? proof.photo,
            wasteTypes: proof.analysis.wasteTypes,
            severity: proof.analysis.severity,
            estKg: proof.analysis.estKg,
          }
        : {}),
    };
    const next = withPoints(
      {
        ...s,
        spots: s.spots.map((p) => (p.id === spotId ? { ...p, ...patch } : p)),
      },
      proof ? POINTS.report : 0,
    );
    commit(next);
    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        await sb
          .from("spots")
          .update({
            status: "open",
            recurrences: nextRec,
            ...(proof
              ? {
                  photo_url: patch.photo,
                  waste_types: proof.analysis.wasteTypes,
                  severity: proof.analysis.severity,
                  est_kg: proof.analysis.estKg,
                }
              : {}),
          })
          .eq("id", spotId);
        if (proof) syncProfile(next.profile);
      }
    }
  },

  /** Admin-only: removes all added spots, events, comments, cleanups & uploaded photos from Supabase while keeping profiles. */
  async resetDatabase() {
    if (resetting) throw new Error("reset_in_progress");
    resetting = true;
    try {
    const cur = ensure();
    const fresh = buildSeed(cur.profile.id);
    const next: DataState = { ...fresh, profile: cur.profile, leaderboard: cur.leaderboard };

    if (storageMode === "supabase") {
      const sb = getSupabase();
      if (sb) {
        // Preserve published seed assets across resets. Uploaded user photos live
        // in separate spots/ and cleanups/ prefixes.
        const [seedSpots, seedCleanups] = await Promise.all([
          sb.from("spots").select("id,photo_url").in("id", fresh.spots.map(p => p.id)),
          sb.from("cleanups").select("id,before_photo,after_photo").in("id", fresh.cleanups.map(c => c.id)),
        ]);
        for (const p of fresh.spots) {
          const url = seedSpots.data?.find(row => row.id === p.id)?.photo_url;
          if (typeof url === "string" && url.includes("/storage/v1/object/public/photos/seed/")) p.photo = url;
        }
        for (const c of fresh.cleanups) {
          const row = seedCleanups.data?.find(item => item.id === c.id);
          if (typeof row?.before_photo === "string" && row.before_photo.includes("/storage/v1/object/public/photos/seed/") &&
              typeof row?.after_photo === "string" && row.after_photo.includes("/storage/v1/object/public/photos/seed/")) {
            c.beforePhoto = row.before_photo;
            c.afterPhoto = row.after_photo;
          }
        }
        const seedSpotIds = `(${fresh.spots.map((p) => p.id).join(",")})`;
        const seedEventIds = `(${fresh.events.map((e) => e.id).join(",")})`;
        const seedCleanupIds = `(${fresh.cleanups.map((c) => c.id).join(",")})`;
        const seedCommentIds = `(${fresh.events.flatMap((e) => e.comments ?? []).map((c) => c.id).join(",")})`;

        // Delete dependent rows before their parent records and surface RLS errors.
        const deletions = [
          () => sb.from("event_comments").delete().not("id", "in", seedCommentIds),
          () => sb.from("event_participants").delete().not("user_id", "like", "seed-%"),
          () => sb.from("cleanups").delete().not("id", "in", seedCleanupIds),
          () => sb.from("events").delete().not("id", "in", seedEventIds),
          () => sb.from("spots").delete().not("id", "in", seedSpotIds),
        ];
        for (const remove of deletions) {
          const { error } = await remove();
          if (error) throw error;
        }
        const remaining = await sb.from("spots").select("id").not("id", "in", seedSpotIds);
        if (remaining.error) throw remaining.error;
        if (remaining.data?.length) throw new Error("reset_incomplete");

        for (const folder of ["spots", "cleanups"]) {
          const { data: files } = await sb.storage.from("photos").list(folder, { limit: 200 });
          if (files && files.length > 0) {
            await sb.storage
              .from("photos")
              .remove(files.map((f) => `${folder}/${f.name}`));
          }
        }

        await seedSupabase(next);
      }
    }

    commit(next);
    } finally {
      resetting = false;
    }
  },
};

export function useData() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { ready: s !== null, data: s, storageMode };
}

export type { WasteType };
