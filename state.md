---
artifact: plan-state
project_name: myblock-melbourne
project_type: technical
created: 2026-05-22
last_updated: 2026-05-22
upstream: ../2026-05-22-prd.md
total_phases: 11
current_phase: 9
status: complete
---

# Plan State — MyBlock Melbourne (Pre-Lease Site Check)

> **Source of truth for project progress.** Read this first in every fresh session. Update it at every phase boundary.

## Project summary

- **Type:** technical (TypeScript monorepo — shared civic-data core + 3 thin surfaces)
- **Upstream PRD:** `docs/planning/2026-05-22-prd.md`
- **Upstream brainstorm:** `docs/planning/2026-05-21-brainstorm.md`
- **Binding data reference:** `docs/planning/2026-05-21-dataset-map-analysis.md` (exact dataset IDs, fields, gotchas)
- **Binding design reference:** `docs/planning/design/site-brief-mockup.html` ("Editorial Civic Broadsheet")
- **Decomposition strategy:** Foundation-first (core reaches "done" before any surface — PRD §5 non-negotiable build order)
- **Dependency posture:** Strictly linear on paper (03/04 and 07 are parallelizable after the Phase 02 gate, but `depends_on` is written so a solo executor can run linearly)

## The non-negotiable gate

**Phase 02 (`profileBuilder` core) must be green — tests passing, demo profiles serialised — before ANY surface phase (03 CLI, 04/05 web, 07 MCP) begins.** The dominant failure mode is three half-built surfaces forking their own data logic. Every surface imports `@myblock/core`; none re-queries the API.

## Phase index

| # | Title | Status | Depends on | File |
|---|-------|--------|------------|------|
| 01 | Foundation + spikes | done | — | `phases/phase-01-foundation.md` |
| 02 | profileBuilder (keystone) | done | phase-01 | `phases/phase-02-profile-builder.md` |
| 03 | CLI surface | done | phase-02 | `phases/phase-03-cli.md` |
| 04 | Web foundation | done | phase-02 | `phases/phase-04-web-foundation.md` |
| 05 | Web brief (deterministic) | done | phase-04 | `phases/phase-05-web-brief.md` |
| 06 | Claude verdict (streamed) | done | phase-05 | `phases/phase-06-claude-verdict.md` |
| 07 | MCP server | done | phase-02 | `phases/phase-07-mcp.md` |
| 10 | Dashboard revamp — foundation (shell, verdict band, KPIs, data layer) | done | phase-06 | `phases/phase-10-dashboard-foundation.md` |
| 11 | Dashboard revamp — charts (radar, parking, competition, development) | done | phase-10 | `phases/phase-11-dashboard-charts.md` |
| 08 | Lightweight map (droppable) | done | phase-10 | `phases/phase-08-map.md` |
| 09 | Polish & demo | done | phase-02..08, 10, 11 | `phases/phase-09-polish-demo.md` |

**Status values:** `not_started` | `in_progress` | `done` | `blocked`

> **Phases 10–11 (frontend dashboard revamp)** were added 2026-05-22 after Phase 07. They restructure the web `/brief` from a long-form broadsheet *reader* into a scannable insight **dashboard** (verdict band + KPI cards + 4 charts), keeping the locked Editorial Civic Broadsheet styling. Binding plan: `docs/planning/2026-05-22-frontend-dashboard-revamp.md`. **Re-sequenced:** the revamp runs *before* the map (08) because the map now drops into the new `DashboardLayout` `map` slot, not the retired `DataRail`. No `@myblock/core` changes in 10/11 — the Phase 02 gate stays green.

**Suggested execution order for a solo builder:** 01 → 02 (gate) → 03 → 04 → 05 → 06 → 07 → **10 → 11** → 08 → 09.
**If a team splits after the gate:** 02 done → {03 CLI} ‖ {04→05→06 web → 10 → 11} ‖ {07 MCP} in parallel → 08 → 09.

## Current phase: 09 (COMPLETE — project done)

- **Goal:** Polish & demo — edge-case hardening, light/dark QA, README, 60s demo script.
- **Started:** 2026-05-22
- **Completed:** 2026-05-22
- **Blockers:** none

## Handoff log

*5-line notes appended at end of each phase. Format:*

> _Phase NN done {YYYY-MM-DD}. Shipped: {…}. Watch for: {…}. Next phase (NN+1) starts at: {…}._

### Phase 01 — done 2026-05-22
_Phase 01 done 2026-05-22. Shipped: pnpm/Turborepo monorepo, `@myblock/core` skeleton (types/datasets/geocode/dataClient), live spikes all green (geocoding, within_distance, TTL cache). Watch for: corporate proxy requires `NODE_TLS_REJECT_UNAUTHORIZED=0` — baked into test/dev scripts via cross-env; geo field names corrected live (publicToilets/offStreetParking/buildings use `location`, not `geopoint`). Next phase (02) starts at: `packages/core/src/profileBuilder.ts`._

### Phase 02 — done 2026-05-22
_Phase 02 done 2026-05-22. Shipped: `buildProfile` fan-out across 5 core dimensions (competition/footfall/disruption/access/amenity) + deterministic scoring + 4 cached demo profiles (lygon-carlton, degraves-cbd, hardware-lane, errol-nth-melb); 24 tests green (11 unit + 3 offline fixtures + 7 live + 3 Phase01 spikes) — GATE OPEN. Watch for: ODSQL `- 60 minutes` date arithmetic is unsupported (400 error) — must compute ISO lower bound in JS before the `where` clause; footfall reading is city-wide (not geo-filtered to radius) so it is a signal, not a per-site count. Next phase (03 CLI / 04 web / 07 MCP) starts at: `import { buildProfile } from "@myblock/core"`._

### Phase 03 — done 2026-05-22
_Phase 03 done 2026-05-22. Shipped: `@myblock/cli` package (profile/datasets/query commands, table + --json + --demo) over core; core verified end-to-end from a real entry point — live geocode + 5-dimension API call worked first run. Watch for: run CLI from repo root so `--demo` finds `data/demo-profiles`; use PowerShell semicolon chain (`; $env:NODE_TLS_REJECT_UNAUTHORIZED='0'; node …`) not `&&` for env var + command in PowerShell. Next phase (04) starts at: `apps/web` Next.js scaffold._

### Phase 04 — done 2026-05-22
_Phase 04 done 2026-05-22. Shipped: Next.js 15.5.18 app shell (note: Next 16 spec'd but 15.x was the available release — App Router fully compatible), broadsheet tokens + 3 fonts (Fraunces/Newsreader/IBM Plex Mono via next/font/google), BroadsheetLayout, home page (input + demo chips), `/api/profile` + `/api/demo` wired to @myblock/core. All success criteria verified: `/api/demo` returns 4 demos, `POST /api/profile` returns SiteProfile, bad address returns 422, home page renders masthead + chips + heading. Watch for: set `DEMO_PROFILES_DIR=../../data/demo-profiles` in `.env.local` so server finds cached profiles; Next.js auto-adds `allowJs + isolatedModules` to tsconfig on first build (harmless); run dev server from repo root with `pnpm --filter @myblock/web dev` (not from apps/web dir directly for pnpm filter). Next phase (05) starts at: `apps/web/app/brief/page.tsx` (replace the stub with full deterministic brief)._

### Phase 05 — done 2026-05-22
_Phase 05 done 2026-05-22. Shipped: full deterministic broadsheet brief (`VerdictMasthead`, `ArticleColumn`/`ArticleSection`, `DataRail`/`SignalFlag`/`SignBox`, anchored `SourcesLedger`) for live + demo profiles; `getProfile` server helper; `sources.ts` + `Citation` atom for single-sourced footnote numbering. All routes verified: demo brief, live geocode, bad-address error state. Watch for: citation↔ledger numbering must stay single-sourced via `indexSources` — do not number sources in any other component. Next phase (06) starts at: `apps/web/app/api/brief/route.ts` + the `verdict`/`lede` slots in `VerdictMasthead`/`ArticleColumn`._

### Phase 06 — done 2026-05-22
_Phase 06 done 2026-05-22. Shipped: grounded streamed Sonnet 4.6 verdict via `/api/brief` (plain-text with `[VERDICT]/[LEDE]/[CHECKLIST]` markers), `VerdictProvider` context (single `useVerdict` call, two slot consumers), kinetic masthead (`font-weight` 340→580 / 1.1s `power2.out` via GSAP), fail-soft to "AI verdict unavailable" banner when key is absent. All three output sections verified live; no guarantee language; no invented facts. Watch for: `ANTHROPIC_API_KEY` must stay server-only — it lives in `.env.local` (git-ignored) and is read only in `app/api/brief/route.ts`; for cloud deployment set it in the platform dashboard (not `NEXT_PUBLIC_`). Next phase (07) starts at: `packages/mcp/src/server.ts`._

### Phase 07 — done 2026-05-22
_Phase 07 done 2026-05-22. Shipped: MCP stdio server (`@myblock/mcp`) with 4 tools — `get_site_profile` (full buildProfile), `find_nearby_amenities` (amenity/parking layers), `search_datasets` (catalog), `query_dataset` (ODSQL pass-through) — all over `@myblock/core`; build clean, smoke-tested via JSON-RPC pipe (tools/list → 4 tools, search_datasets → 10 datasets, bad-address → `{error, demos}` not crash). Watch for: DO NOT add `references` to the mcp tsconfig — core lacks `composite: true` and it breaks tsc; all server logs must go to stderr (stdout is the JSON-RPC channel); pass `NODE_TLS_REJECT_UNAUTHORIZED=0` in the Claude Desktop env block on this machine. Next phase (08) starts at: `apps/web/components/EvidenceMap.tsx` (fills DataRail's mapSlot)._

### Phase 10 — done 2026-05-22
_Phase 10 done 2026-05-22. Shipped: `/brief` restructured to dashboard — `DashboardLayout`, deterministic `VerdictBand` (qualitative, no score), 5-card `KpiRow`, collapsible `FullAnalysis` over the old prose, pure `chartData.ts` selectors (radarData, competitionData, parkingData, developmentData, kpis); AI lede streams into the band via `ArticleLedeSlot`. Watch for: keep "(city-wide)" on footfall KPI — it's a city-wide aggregate, not per-site; chart/radar/map slots are empty by design; no `@myblock/core` changes (Phase 02 gate stays green). Next phase (11) starts at: `apps/web/components/dashboard/SignalRadar.tsx` + the `radar`/`charts` slots in `DashboardLayout`._

### Phase 11 — done 2026-05-22
_Phase 11 done 2026-05-22. Shipped: four Recharts visuals restyled to broadsheet tokens — signal radar (hero beside verdict band), live parking donut (45% free, centre label), competition horizontal bars (1796/95/527), development vertical bars (26/3/4) — in shared `ChartCard` frames with citations + caveats + unavailable states; `useChartColors` MutationObserver follows `data-theme` attribute for morning/evening flip; `CAVEAT` extracted to `lib/caveats.ts` shared by `ArticleSection`. Watch for: competition chart `right: 48` margin is required — `position: "right"` labels for the widest bar (1796) would be SVG-clipped with a smaller margin (shows "17" instead of "1796"); charts are client-only (`"use client"`); keep Recharts defaults stripped or it looks generic. Next phase: map drops into `DashboardLayout`'s open `map` slot (`EvidenceMap`, Phase 08)._

### Phase 08 — done 2026-05-22
_Phase 08 done 2026-05-22. Shipped: lazy Leaflet evidence map (`EvidenceMap` + `MapPanel`) in `DashboardLayout`'s `map` slot — droppable, degrades to `null` when no geo points; live parking bays in two colours (free/occupied), pedestrian sensors, development, public toilets all render; legend auto-filters to present layer kinds; site centre marked with ring. Watch for: all 4 geo layers have valid Melbourne coords (business layer returns 0 points in demo profiles — expected); OSM tiles blocked by SSL proxy on this machine so map renders container-only in headless tests but loads tiles fine in a real browser. Next phase (09) starts at: light/dark QA + README + 60s demo script._

### Phase 09 — done 2026-05-22
_Phase 09 done 2026-05-22. Shipped: edge-case hardening (widen-to-500m link in VerdictBand when unknown≥3, confirmed 7/8 edge cases already handled), KpiRow responsive `.kpi-grid` class fix, chart aria-labels (role="img" + aria-label on all four Recharts containers), light/dark AA tokens verified, offline cached-fallback rehearsal confirmed, README.md + docs/demo-script.md written, CLAUDE.md updated with Build & run section + current-state summary. Watch for: re-run `pnpm -r test` after any last-minute tweak. PROJECT COMPLETE — demo-ready._

## Decisions log

*Durable architectural / content choices made during execution. Format: date — phase — choice + reason.*

- 2026-05-22 — Frontend revamp (Phases 10–11) — Restructure web `/brief` from a long-form broadsheet *reader* into a scannable insight **dashboard** (qualitative verdict band + 5 KPI scorecards + 4 Recharts charts: radar/parking-donut/competition-bars/development-breakdown), keeping the locked Editorial Civic Broadsheet styling. Split into two phases so each fits a fresh ~80k-token session: 10 = shell + verdict band + KPIs + data-selector layer (chart-free skeleton); 11 = the four charts + responsive/integration. **Key choices:** (a) verdict band is *qualitative* (no fabricated 0–100 score) to protect the grounded/verify-before-signing ethos; (b) prose is demoted to a collapsible "full analysis", not deleted; (c) Recharts, restyled to oklch tokens; (d) provenance preserved — every KPI/chart carries a citation via the single-sourced `indexSources`; (e) **no `@myblock/core` changes** — all view-models derive from the existing `SiteProfile`, so the Phase 02 gate stays green and CLI/MCP are untouched. Re-sequenced before the map (08) because the map now fills the new `DashboardLayout` `map` slot. Binding plan: `docs/planning/2026-05-22-frontend-dashboard-revamp.md`.
- 2026-05-22 — Plan-split — Foundation-first decomposition; Phase 0 spikes folded into Phase 01; PRD Phase 4 web split into Phase 04 (foundation) + Phase 05 (brief); Leaflet map kept as separate droppable Phase 08. Because the core-before-surface gate is the project's #1 risk mitigation and the web rendering work exceeds one session's budget.
- 2026-05-22 — Phase 02 — ODSQL `date'X' - 60 minutes` arithmetic is unsupported (returns 400 ODSQLSyntaxError). Compute lower bound as `new Date(new Date(maxTs).getTime() - 60*60*1000).toISOString()` in JS and pass as a literal ISO string to `where`. Also: footfall reading (`queryFootfallReading`) is a city-wide aggregate sum (not geo-filtered near the address) — treat as a macro signal, not a site-specific count.
- 2026-05-22 — Phase 01 — Three geo field corrections from live verification: `publicToilets`, `offStreetParking`, `buildings` all use `location` (not `geopoint`); `development` uses `geopoint` (correct); `business` uses `point` (correct). Added `cross-env NODE_TLS_REJECT_UNAUTHORIZED=0` to test/dev scripts — required by corporate SSL interception proxy on this machine.

## Open questions / parking lot

- **RESOLVED (Phase 02):** Hero demo address → `degraves-cbd` (Degraves Street, Melbourne VIC, lat=-37.8166, lon=144.9665). Richest flag mix: competition=moderate, footfall=strong, disruption=strong, access=strong, amenity=strong. All 4 demos have 10 facts each; `lygon-carlton` also strong (access=weak makes for a good risk story).
- Map default layers vs toggles — confirm against live coordinate quality before locking Phase 08 (PRD §6 OQ2).
- Team split: owners for `core`, web, MCP/CLI, README/demo (PRD §6 OQ3).
- `deviceid` may be a better sensor→restriction join key than `kerbsideid→bayid` — spike only if parking-restriction text becomes a priority; do not block (dataset-map Amendment 3).
