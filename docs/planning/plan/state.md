---
artifact: plan-state
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
completed_phases: [01, 02, 03]
upstream: ../2026-05-23-prd.md
total_phases: 7
current_phase: 04
status: in_progress
---

# Plan State — The Loop

> **Source of truth for project progress.** Read this first in every fresh session. Update it at every phase boundary.

## Project summary

- **Type:** technical
- **Upstream PRD:** `docs/planning/2026-05-23-prd.md`
- **Upstream brainstorm:** `docs/planning/2026-05-23-brainstorm-the-loop.md`
- **Decomposition strategy:** Foundation-first (Phase 02 is a hard test gate — no surface work begins until the keystone engine is green)
- **Dependency posture:** Strictly linear
- **Sibling fork source:** `../claude-impact-lab/` (MyBlock Melbourne — `@myblock/*` → `@loop/*`)
- **Demo scope decisions (locked):**
  - Hero category in built demo = **e-waste/electricals only** (tools/appliances + goods exist in taxonomy with anchors, but demo script focuses on e-waste).
  - Optional AI (Sonnet 4.6) = **stretch only**. Phase 06 ships `route_item` over typed category input; NL mapping documented as a future lane. No grounded web lede in MVP.
  - Phase 02 (keystone) kept as **one single phase** per user decision — context budget will be tight; executor should run tests incrementally.

## Phase index

| # | Title | Status | Depends on | File |
|---|-------|--------|------------|------|
| 01 | Foundation (monorepo + tokens + `@loop/core` shell) | done | — | `phases/phase-01-foundation.md` |
| 02 | Keystone engine (seed + routing + impact) — **GATE** | done | phase-01 | `phases/phase-02-keystone-engine.md` |
| 03 | Web hero flow (list-only) | done | phase-02 | `phases/phase-03-web-hero-list.md` |
| 04 | Map layer (Leaflet, degrade-safe) | in_progress | phase-03 | `phases/phase-04-map-layer.md` |
| 05 | P2P give board | not_started | phase-02 | `phases/phase-05-p2p-give.md` |
| 06 | MCP server (4 live + 2 stub tools) | not_started | phase-02 | `phases/phase-06-mcp-server.md` |
| 07 | Extension tiles + polish + demo | not_started | phase-03, phase-04, phase-05, phase-06 | `phases/phase-07-polish-demo.md` |

**Status values:** `not_started` | `in_progress` | `done` | `blocked`

## Current phase: 04

- **Goal:** Map layer — Leaflet `EvidenceMap` + `LayerLegend` panel added above the results list on `/route`. Lazy-loaded, client-only, degrades to null container when geo absent or tiles blocked. Forked from sibling `EvidenceMap` pattern.
- **Started:** 2026-05-23
- **Blockers:** none

## Handoff log

*5-line notes appended at end of each phase. Format:*

> _Phase NN done {YYYY-MM-DD}. Shipped: {…}. Watch for: {…}. Next phase (NN+1) starts at: {…}._

### Phase 01 — done

> _Phase 01 done 2026-05-23. Shipped: workspace (pnpm 9 + Turbo 2) + `@loop/core` (types, taxonomy, geo, 4 spike tests green) + `@loop/web` shell with kinetic "THE LOOP" masthead, loop-orange rule, drop-cap lede, morning/evening ThemeToggle. Watch for: root Antigravity `.gitignore` has `packages/` — always use `git add -f <explicit-paths>` when committing from this monorepo; never `git add -f packages/` (picks up node_modules). Next phase (02) starts at: `scripts/refresh-anchors.ts` + `packages/core/src/anchors.ts`._

### Phase 02 — done

> _Phase 02 done 2026-05-23. Shipped: odsClient + community-repair.json (6 anchors) + official-recovery.csv (8 fallback anchors) + anchors loader + routing (tier-first, edge-case fallbacks) + impact (two-tier ranges, cited basis) + p2pStore type surface + 21 tests green — KEYSTONE GATE CLOSED. Watch for: `loadAnchors()` uses `import.meta.url` not `process.cwd()` — any later code that moves `anchors.ts` must update the relative path `../../../data/anchors`. ODS live pull returns 404 (dataset ID unverified); demo runs on hand-built fallback — document in parking lot. Next phase (03) starts at: `apps/web/components/loop/ItemPicker.tsx` + `apps/web/app/api/route/route.ts`._

### Phase 03 — done

> _Phase 03 done 2026-05-23. Shipped: ItemPicker (2-level, hero-tagged) + `/api/route` POST (422 out-of-bbox branch) + `/api/impact` GET + `/api/anchors` GET + 6 honesty atoms (LayerBadge, PathwayTierBadge, OpenNowBadge, FreshnessStamp, ConfidenceRange, EstimateCaveat) + DestinationCard + ImpactReceipt + ResultsColumn + `/route` page with ranked list + fallback empty-state copy. 23 tests green (21 core + 2 web). Flow A (Brunswick microwave → Tool Library rank #1 reuse, Darebin repair) and API-level fallback confirmed. Watch for: `ItemPicker` must import from `@loop/core/client` (not `@loop/core`) to avoid bundling `node:url` into the client JS — `anchors.ts` uses `node:fs/promises` which webpack rejects on the client side. Next phase (04) starts at: `apps/web/components/loop/map/EvidenceMap.tsx` + `LayerLegend.tsx`._

### Phase 04 — not started
*(filled in on completion)*

### Phase 05 — not started
*(filled in on completion)*

### Phase 06 — not started
*(filled in on completion)*

### Phase 07 — not started
*(filled in on completion)*

## Decisions log

*Durable architectural / content choices made during execution. Format: date — phase — choice + reason.*

- 2026-05-23 — pre-build — Honour PRD §5 phase order. Foundation-first with Phase 02 as a hard gate because alignment risk (snapshot drift, capability mismatch) and signal-integrity risk (impact over-claim) live in the engine, not the surfaces.
- 2026-05-23 — pre-build — E-waste hero only in demo (PRD §6 open question resolved). Tools/appliances and goods stay in the taxonomy and routing fixtures so the engine is general, but demo script + impact-table coverage focuses on e-waste.
- 2026-05-23 — pre-build — Optional AI (Sonnet 4.6) deferred to stretch. `route_item` ships with typed-category input only. Removes API-key + network-flake risk from the timed demo.
- 2026-05-23 — pre-build — Phase 02 stays a single phase per user override. Plan-split skill recommended a 2a/2b split for context budget; user opted for cohesion of the keystone gate.
- 2026-05-23 — Phase 02 — Tier-first ranking confirmed by integration test on real seed. Brunswick microwave query surfaces the Tool Library (reuse/repair) above the council depot (recycle) even though depot is closer. Civic-coherence pillar holds.
- 2026-05-23 — Phase 02 — `loadAnchors()` uses `import.meta.url` anchor for the data path (not `process.cwd()`). This is because vitest sets `cwd` to `packages/core/`, making a `process.cwd()`-relative path point to the wrong directory. Pattern to replicate in any future module that reads from `data/`.

## Open questions / parking lot

- **Exact per-item impact figures** (PRD §4 table is order-of-magnitude). Phase 02 must confirm the cleanest single-source citation per category and lock the numbers. If a category lacks a defensible single source, render the range wider rather than tightening on a weak source.
- **Curated community-anchor set finalisation.** Phase 02 must list the named anchors with `acceptedCategories`, `canPatTest`, and `hours`. PRD §5 names: Brunswick Tool Library, Darebin Repair Café, City Library makerspaces + council e-waste drop-offs. If `canPatTest` cannot be verified for an anchor at curation time, set it `false` (capable-in-principle requires evidence; absence of evidence is `false`, not `unknown`).
- **Brunswick default coords** — use `lat: -37.7670, lon: 144.9612` for Brunswick (Sydney Rd / Brunswick Town Hall). Confirm in Phase 01 fixture.
- **AI NL mapping (stretch lane)** — if time permits in Phase 07, add a Sonnet-backed `route_item({ itemDescription })` path that maps free text → category via a tiny system prompt. Fail-soft to "use the typed category picker on the web" when no API key.
