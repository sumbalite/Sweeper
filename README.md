# Sweepr

<img src="public/brand/logo.png" width="112" height="112" alt="Sweepr logo" />

**AI-verified community waste cleanups and municipal hotspot intelligence.**

Built for **Arbiter Hacks V1 — Theme Track: Rethinking Waste**.

- **Live Demo:** https://sweepr-eight.vercel.app/
- **Track:** Theme Track — Rethinking Waste

> **Why a Mobile App on the Web (PWA)?**
> Sweepr is designed as a **mobile-first field app** (bottom navigation, native camera/gallery bottom sheet, GPS check-in, QR event sharing, installable to any phone's home screen as a PWA). We deliberately built it as a web app rather than a native APK/TestFlight build so **judges and volunteers can test every feature immediately from a single link — with zero downloads and zero signup walls**. On desktop, Sweepr renders in a centered mobile frame alongside a QR code to open on your phone, and supports **drag-and-drop / `Ctrl+V` photo paste** plus a one-click **Demo check-in** for remote testing.

---

## Try It in 60 Seconds (Judge Walkthrough)

1. **Open https://sweepr-eight.vercel.app/** — step through the 4-slide visual guide (or click `?` on the map anytime to see the Red / Orange / Green pin legend).
2. **Report a Waste Spot** (bottom green camera button → **Report spot**): upload, drag-and-drop, or paste (`Ctrl+V` / `Win+V`) any litter photo to see live Gemini Vision analysis, bin-sorting guidance, and global address search. *(Try a clean room/park photo too — AI rejects non-waste images with a clear explanation!)*
3. **Organize, Check In & Verify**: open any spot → **Organize a cleanup** → share via QR or post a note in **Volunteer notes** → click **Use demo check-in** → upload Before & After photos to see AI verification and the interactive **Before/After slider**.
4. **Daily Recycle Helper** (green camera button → **Scan item**): scan a single bottle, box, or wrapper (even tricky cases like broken glass) for instant bin-sorting instructions and a prep tip.
5. **Explore Impact (`/impact`) & Profile (`/profile`)**: check AI-verified kg removed, CO₂e avoided, repeat-pollution heat map, automated municipal action tags, one-click PDF/CSV reports, points, badges, live leaderboard, dark mode, and English/Turkish language switching.

---

## The Problem

Community cleanups suffer from three recurring gaps:
1. **Unverified impact:** Volunteers rarely know how much waste was actually removed or how much reached recycling.
2. **Coordination friction:** Litter hotspots are reported in scattered chat groups with no shared map, equipment checklist, or live check-in.
3. **Zero municipal feedback loop:** Cleaned areas get polluted again because cities lack structured, geolocated data showing *where* repeat dumping happens and *what* materials accumulate there.

---

## Key Features

- **AI Waste Spot Reporting (`/report`):** Camera, gallery, drag-and-drop, or clipboard paste (`Ctrl+V` / `Win+V`). Gemini Vision verifies real litter (rejecting non-waste images with an explanation), detects waste categories, severity, estimated volume/weight, and exact recycling bin colors. Open any reported spot directly in **Google Maps**.
- **Anti-Spam Reopen Verification (`/spot/[id]`):** Cleaned spots cannot be marked "dirty again" on a whim — volunteers must upload fresh AI-verified photo proof before the spot reopens and increments its recurrence count.
- **Daily Recycle Helper (`/scan`):** Everyday retention hook between cleanups — scan any single item to see whether it is recyclable, which bin color it belongs in, and a practical disposal tip.
- **Community Cleanup Events (`/events`):** Auto-suggested gear from 12 practical items, live **"Happening now"** badge for in-progress events, QR code & native sharing, live volunteer coordination notes, and organizer **Edit / Cancel** controls that automatically notify participants in event notes.
- **On-Site Check-In & Consistent AI Verification (`/events/[id]`):** Real GPS check-in (within 300 m and ±1 hour of event start, plus a demo check-in bypass for remote reviewers). Before/After Gemini Vision verification is anchored to the spot's initial estimate so reported and collected weights stay consistent, rendered with an interactive **Before/After slider**.
- **Impact Dashboard & Municipal Open Data (`/impact`):** Tracks AI-verified waste removed, community milestone progress, estimated CO₂e avoided and car-driving km offset, 3-stage neighborhood cleanup pipeline, recycling diversion & material breakdown, 6-week trend, a **repeat-pollution heat map**, prioritized hotspots with automated municipal action recommendations (*Install permanent bin*, *Municipal hazard pickup*, *Priority large sweep*, *Community sweep*), and one-click **printable PDF city reports & open CSV datasets**.
- **Motivation & Accessibility (`/profile`):** Zero-friction random guest profiles (editable anytime), points, levels, 5 badges, live Supabase leaderboard, light/dark themes, and full **English / Turkish** i18n with automatic `Accept-Language` detection.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router) + React 19 + TypeScript (strict) |
| Styling | Tailwind CSS v4 + single-source-of-truth design tokens (`src/theme/tokens.ts`) |
| Internationalization | `next-intl` (`en` default, `tr` included; add a language with 1 JSON file) |
| Maps & Geocoding | MapLibre GL + Leaflet + OpenFreeMap vector tiles + OpenStreetMap Nominatim search |
| AI Vision | Google Gemini API (`gemini-3.5-flash-lite`) with Zod structured validation & OpenRouter fallback |
| Database & Storage | Supabase (PostgreSQL, Row Level Security, Storage `photos` bucket, Realtime + live sync) |
| Hosting | Vercel |

---

## Architecture Highlights

- **Single source of truth for styling:** Every color, radius, shadow, and map palette token lives in `src/theme/tokens.ts`. Components never hardcode raw hex values.
- **Strict i18n:** Zero hardcoded user-facing strings; adding a new language requires only one JSON file in `messages/` and one line in `src/i18n/config.ts`.
- **Provider-agnostic AI module (`src/server/ai/`):** Server-side only, structured JSON validated via Zod, automatic retry on transient failures, consistent before/after weight anchoring, and clear quota (`429`) / outage (`503`) handling.
- **Graceful cloud sync (`src/data/store.ts`):** Syncs live with Supabase (Postgres + Storage + Realtime + focus refresh) and falls back cleanly to local demo mode when no database is configured.

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Add GEMINI_API_KEY (free at https://aistudio.google.com)
# Optionally add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

# 3. (Optional) Initialize Supabase
# Run supabase/schema.sql in your Supabase SQL Editor
# Create a public Storage bucket named "photos" with public read/insert policies

# 4. Start the dev server
npm run dev
```

Open `http://localhost:3000`.

---

## Map & Data Attribution

Map data &copy; [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, vector tiles by [OpenFreeMap](https://openfreemap.org) / [OpenMapTiles](https://www.openmaptiles.org/), geocoding by [Nominatim](https://nominatim.openstreetmap.org/).
