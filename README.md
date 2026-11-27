# Night Rogaine

A rogaine for the office: every checkpoint carries a printed token, teams punch it on their phone, the app checks the time window, the one-visit rule and whether the hop between two punches is physically possible, and a route planner helps a team choose what to chase with the time left.

![Screenshot](apps/night-rogaine/docs/screenshot.png)


## This repository

```text
apps/night-rogaine/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

Campus scavenger hunts on paper break down when photo proof is ambiguous, two teams claim checkpoints at opposite ends of the grounds four minutes apart, and finishers argue over late penalties. Night Rogaine implements International Rogaining Federation (IRF) scoring rules: SHA-256 token verification, strict one-visit-per-control enforcement, a `3.2 m/s` sustained straight-line hop-speed gate, `penaltyPerMin × ceil(minutesLate)` overtime deductions, `> 30 min` disqualification, mandatory-control ranking gates, and a greedy-insertion + 2-opt orienteering route planner.

## What it looks like

The home screen is **The Orienteering Map at Dusk** — an IOF-style generated map rendered on HTML5 Canvas with marching-squares elevation contours from seeded value noise, woodland tints, footpaths, ponds, magenta control rings scaled by points, double rings for mandatory controls, stars for bonuses, minute-stamped team routes, a fading head-torch cone, and pulsing dashed lines for held hops.

- **Lenses (`1`–`5`):** Points, Visited, Time of visit, Route heat, Flags.
- **View as (`V`):** Organiser (full map) or Team (fog of war dims distant unvisited controls).
- **Tools:** **Punch Card** (one-tap token entry/scan), **Map Case** (orienteering route planner with what-if pace slider), **Control Desk** (place controls with ≥ 40 m spacing + print token cards), **Finish Chute** (rankings, overtime penalties, mandatory checks), **Hop Check** (implied speed evidence and rulings), and **About**.
- **Fallbacks:** `?nowebgl` renders a complete SVG orienteering map with the exact same contours, controls, circles, double rings, stars, and team routes, plus an accessible List view (`L`) and reduced-motion support.

## Prerequisites

- Microsoft Fabric Apps workload enabled in a Fabric workspace on a capacity with Edit permission.
- Node.js 20+ (Node 24 recommended).
- An Organiser (admin) account to place controls and rule on held punches.

## Run locally

```bash
# From the repository root
npm install

# Run Night Rogaine in offline demo mode (port 5298, seeded hunt + persona switcher)
cd apps/night-rogaine
npm run dev

# Run against local Fabric dev backend
npm run dev:fabric
```

## Deploy to Microsoft Fabric

```bash
cd apps/night-rogaine
npx rayfin login
npx rayfin up --workspace-id <your-workspace-id>
npx rayfin up status
```

## Seed & making an Organiser (admin)

```bash
cd apps/night-rogaine
npm run seed:fabric -- --admin-email you@org.com
```

The first persona (`Kieran O'Sullivan`) is seeded as the Organiser (`isAdmin: true`).

## How it works

### Entities

| Entity | Key fields | Row-level security |
| --- | --- | --- |
| `Hunt` | `id`, `name` (3–80), `startsAt`, `durationMin`, `organiserSub`, `widthM`, `heightM`, `penaltyPerMin`, `status` | Authenticated read; create/update/delete where `claims.sub.eq(item.organiserSub)` |
| `Control` | `id`, `huntId`, `organiserSub`, `code` (max 6), `label` (max 60), `xM`, `yM`, `points`, `kind`, `tokenHash` | Authenticated read; create/update/delete where `claims.sub.eq(item.organiserSub)` |
| `Team` | `id`, `huntId`, `name` (3–40), `captainSub`, `captainName` (max 100), `speedMs` | Authenticated read; create/update/delete where `claims.sub.eq(item.captainSub)` |
| `Punch` | `id`, `huntId`, `teamId`, `controlId`, `captainSub`, `at`, `tokenHash` | Authenticated read; create where `claims.sub.eq(item.captainSub)`; no update/delete |
| `Ruling` | `id`, `punchId`, `huntId`, `organiserSub`, `outcome`, `note?` (max 200), `at` | Authenticated read; create where `claims.sub.eq(item.organiserSub)`; no update/delete |

### Rules & enforcement

All five rules live as pure functions in `src/domain/rules.ts` backed by `src/domain/config.ts`:
1. **Valid punch:** SHA-256 token hash matches control, timestamp inside `[startsAt, startsAt + durationMin + 30]`, and no duplicate visit by the same team.
2. **Plausible hop:** Straight-line distance ÷ elapsed seconds; `> 3.2 m/s` holds the punch (0 pts) until organiser accepts.
3. **Score:** Sum of distinct accepted points − `penaltyPerMin × ceil(minutesLate)`; `> 30 min` late is disqualified; missing mandatory controls move team to unranked; ties break by earlier finish.
4. **Route planner:** Greedy insertion by `points / extraDistance` + 2-opt, guaranteed never to exceed remaining time.
5. **Control placement:** Inside `[0, widthM] × [0, heightM]` and at least `40 m` from every existing control.

Owner isolation is enforced at the database layer via Rayfin `@role` policies; admin-only Organiser checks and placement spacing validation are enforced in `src/domain/rogaine.ts`.

## Known limits

- Physical camera QR scanning is stood in for by the "Scan token" helper in demo mode; teams on mobile can type or paste scanned QR payloads into the token field.
- Admin-only Organiser checks (`me.isAdmin`) are enforced in `src/domain/rogaine.ts` alongside `organiserSub` row policies.
- Note on AC2 arithmetic: `700 m / 240 s = 2.92 m/s` is below `MAX_SPEED_MS = 3.2 m/s`, so the seeded implausible hop places controls `804 m` apart in 4 minutes (`3.35 m/s > 3.2 m/s`) to cleanly trigger the `3.2 m/s` gate.

## Later

- Native camera QR barcode scanner integration via `BarcodeDetector` API.
- Printable PDF control-card export with embedded QR codes.
- Live GPS breadcrumb overlay for post-event route replay.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 7.6 – Night Rogaine

**Blurb:**
Turn the office scavenger hunt into a dusk orienteering rogaine. Night Rogaine renders a procedural IOF-style contour map on HTML5 Canvas with magenta control rings, mandatory double rings, bonus stars, fog of war, and a fading head-torch cone. Teams punch SHA-256 hashed tokens on their phone while the app enforces the one-visit rule, holds physically implausible hops above 3.2 m/s for the organiser, calculates overtime penalties, and solves live greedy + 2-opt routes for the minutes left. Built on Microsoft Fabric Apps for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
