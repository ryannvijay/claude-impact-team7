---
artifact: plan-state
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
completed_phases: [01, 02, 03, 04, 05, "05.5", 06, 07]
upstream: ../2026-05-23-prd.md
total_phases: 8
current_phase: complete
status: complete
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
| 04 | Map layer (Leaflet, degrade-safe) | done | phase-03 | `phases/phase-04-map-layer.md` |
| 05 | P2P give board | done | phase-02 | `phases/phase-05-p2p-give.md` |
| 05.5 | Hero category refactor (tools & appliances become primary) | done | phase-05 | `phases/phase-05.5-tools-hero-refactor.md` |
| 06 | MCP server (4 live + 2 stub tools) | done | phase-02, phase-05.5 | `phases/phase-06-mcp-server.md` |
| 07 | Extension tiles + polish + demo | done | phase-03, phase-04, phase-05, phase-05.5, phase-06 | `phases/phase-07-polish-demo.md` |

**Status values:** `not_started` | `in_progress` | `done` | `blocked`

## Current phase: complete

All 7 phases done. MVP closed.

## Handoff log

*5-line notes appended at end of each phase. Format:*

> _Phase NN done {YYYY-MM-DD}. Shipped: {…}. Watch for: {…}. Next phase (NN+1) starts at: {…}._

### Phase 01 — done

> _Phase 01 done 2026-05-23. Shipped: workspace (pnpm 9 + Turbo 2) + `@loop/core` (types, taxonomy, geo, 4 spike tests green) + `@loop/web` shell with kinetic "THE LOOP" masthead, loop-orange rule, drop-cap lede, morning/evening ThemeToggle. Watch for: root Antigravity `.gitignore` has `packages/` — always use `git add -f <explicit-paths>` when committing from this monorepo; never `git add -f packages/` (picks up node_modules). Next phase (02) starts at: `scripts/refresh-anchors.ts` + `packages/core/src/anchors.ts`._

### Phase 02 — done

> _Phase 02 done 2026-05-23. Shipped: odsClient + community-repair.json (6 anchors) + official-recovery.csv (8 fallback anchors) + anchors loader + routing (tier-first, edge-case fallbacks) + impact (two-tier ranges, cited basis) + p2pStore type surface + 21 tests green — KEYSTONE GATE CLOSED. Watch for: `loadAnchors()` uses `import.meta.url` not `process.cwd()` — any later code that moves `anchors.ts` must update the relative path `../../../data/anchors`. ODS live pull returns 404 (dataset ID unverified); demo runs on hand-built fallback — document in parking lot. Next phase (03) starts at: `apps/web/components/loop/ItemPicker.tsx` + `apps/web/app/api/route/route.ts`._

### Phase 03 — done

> _Phase 03 done 2026-05-23. Shipped: ItemPicker (2-level, hero-tagged) + `/api/route` POST (422 out-of-bbox branch) + `/api/impact` GET + `/api/anchors` GET + 6 honesty atoms (LayerBadge, PathwayTierBadge, OpenNowBadge, FreshnessStamp, ConfidenceRange, EstimateCaveat) + DestinationCard + ImpactReceipt + ResultsColumn + `/route` page with ranked list + fallback empty-state copy. 23 tests green (21 core + 2 web). Flow A (Brunswick microwave → Tool Library rank #1 reuse, Darebin repair) and API-level fallback confirmed. Watch for: `ItemPicker` must import from `@loop/core/client` (not `@loop/core`) to avoid bundling `node:url` into the client JS — `anchors.ts` uses `node:fs/promises` which webpack rejects on the client side. Next phase (04) starts at: `apps/web/components/loop/map/EvidenceMap.tsx` + `LayerLegend.tsx`._

### Phase 04 — done

> _Phase 04 done 2026-05-23. Shipped: EvidenceMap (Leaflet lazy + tile-error degrade) + LayerLegend (swatches + badges + FreshnessStamp) wired into /route above the results list. Two layers visually distinct; popup carries layer label + tel:. FreshnessStamp moved from inline queryEcho into LayerLegend (single source). Watch for: `import type { Map as LeafletMap } from "leaflet"` is needed for the map variable type — `@types/leaflet` has no `.default` export so `ReturnType<typeof import("leaflet")["default"]["map"]>` fails tsc. Also: `import dynamic from "next/dynamic"` conflicts with `export const dynamic = "force-dynamic"` in the same page file — rename the import (`dynamicImport`). Next phase (05) starts at: `packages/core/src/p2pStore.ts`._

### Phase 05 — done

> _Phase 05 done 2026-05-23. Shipped: p2pStore (file-backed CRUD + mutex + ClaimRaceError) + /api/p2p GET/POST + /api/p2p/[id] PATCH (claim 200/race 409/not-found 404) + P2PBoard (stats strip, card UI, claim-reveals-contact, mark-collected) + P2PPostForm (sticky, validation, taxonomy-aware) + /give hero page (lede, how-it-works, 2-col layout) + masthead nav (Give &amp; claim as primary link in recovery-green). 3 seed items. 27 tests green. Watch for: `pnpm -r test` truncates `data/p2p/listings.json` to the last test's state — **always re-seed after running tests** (write the 3 seed items back or the demo board is empty). Use `import.meta.url` in p2pStore.ts (same as anchors.ts) — process.cwd() breaks in the Next.js server context since pnpm filter runs from apps/web/. Next phase (06) starts at: `packages/mcp/src/server.ts`._

### Phase 05.5 — done

> _Phase 05.5 done 2026-05-23. Shipped: hero refactored to tools & appliances — 3 new CategoryLeaf values (`tools.garden-tool`, `tools.ladder`, `tools.cleaning-appliance`), TAXONOMY reordered + hero flipped (`tools-appliances.hero = true`, `ewaste.hero = false`), routing `ELECTRICAL_CATEGORIES` explicit allow-list widened to include `tools.power-tool` + `tools.cleaning-appliance`, impact.ts adds defensible `tools.power-tool` basis pair (mdpi2024 + rightToRepairAU) + `tools.cleaning-appliance` row + `fallbackMass` entries for 4 new categories, 3 new community anchors (Salvos Brunswick, Brotherhood Fitzroy, Repair Café Fitzroy; all `canPatTest: false`) + 3 updated existing anchors + 4 official RRCs re-tagged for tools, lede flipped to "Tools belong in hands, not landfill…", tools-first integration test added (power-drill-near-Brunswick). 28 tests green. Watch for: any phase-06 MCP tool descriptions or sample queries that mention "broken microwave near Brunswick" should now lead with a "power drill near Brunswick" query — keep the microwave as the second smoke-test beat. Re-seed `data/p2p/listings.json` after every `pnpm -r test` run. Next phase (06) starts at: `packages/mcp/src/server.ts`._

### Phase 06 — done

> _Phase 06 done 2026-05-23. Shipped: `@loop/mcp` stdio server with 4 live tools (`find_reuse_destinations`, `route_item`, `estimate_impact`, `browse_p2p_items`) + 2 documented stubs (`match_parts_need`, `crisis_support`); smoke passes — Brunswick Tool Library top for tools.power-tool, PAT routing confirmed for ewaste.small-appliance; Claude Desktop config doc at `docs/mcp-claude-desktop.md`; extension-points doc at `docs/extension-points.md`. 28 tests green. Watch for: stdout pollution kills the MCP transport — all diagnostics must go to stderr; also `pnpm -r test` truncates `data/p2p/listings.json` — re-seed 3 demo items after every test run. Next phase (07) starts at: `apps/web/components/loop/ExtensionTile.tsx` + `docs/demo-script.md`._

### Phase 07 — done

> _Phase 07 done 2026-05-23. Shipped: `ExtensionTile` molecule + 3 tiles on homepage (parts-matchmaker, repair-skills, crisis-support — all "Coming soon", docHref="#", note pointing at docs/extension-points.md), geocode-fail copy tightened ("try Brunswick / go back to picker"), `README.md`, `docs/demo-script.md` (60-second walkthrough). AA contrast verified by OKLCH math: morning ink-muted (L=0.46) on paper-soft (L=0.96) ≈ 6.4:1; evening ink-muted (L=0.72) on paper-soft (L=0.22) ≈ 6.9:1 — both pass AA. Edge cases 5/7/8 already implemented by prior phases (claim race 409, no-coords map skip, tile-error degrade). 28 tests green. P2P seed restored. MVP closed. Watch for: stale listings.json after running tests — re-seed before any demo. Next phase: none._

## Decisions log

*Durable architectural / content choices made during execution. Format: date — phase — choice + reason.*

- 2026-05-23 — pre-build — Honour PRD §5 phase order. Foundation-first with Phase 02 as a hard gate because alignment risk (snapshot drift, capability mismatch) and signal-integrity risk (impact over-claim) live in the engine, not the surfaces.
- 2026-05-23 — pre-build — E-waste hero only in demo (PRD §6 open question resolved). Tools/appliances and goods stay in the taxonomy and routing fixtures so the engine is general, but demo script + impact-table coverage focuses on e-waste.
- 2026-05-23 — pre-build — Optional AI (Sonnet 4.6) deferred to stretch. `route_item` ships with typed-category input only. Removes API-key + network-flake risk from the timed demo.
- 2026-05-23 — pre-build — Phase 02 stays a single phase per user override. Plan-split skill recommended a 2a/2b split for context budget; user opted for cohesion of the keystone gate.
- 2026-05-23 — Phase 02 — Tier-first ranking confirmed by integration test on real seed. Brunswick microwave query surfaces the Tool Library (reuse/repair) above the council depot (recycle) even though depot is closer. Civic-coherence pillar holds.
- 2026-05-23 — Phase 02 — `loadAnchors()` uses `import.meta.url` anchor for the data path (not `process.cwd()`). This is because vitest sets `cwd` to `packages/core/`, making a `process.cwd()`-relative path point to the wrong directory. Pattern to replicate in any future module that reads from `data/`.
- 2026-05-23 — post-phase-05 — **Hero category flipped to tools & appliances** (e-waste demoted to secondary). Phase 05.5 inserted between phase-05 and phase-06 to land the change before MCP tool copy + smoke queries are written, so phase-06 ships tools-first in one pass. Rationale: tool libraries and repair cafés are the genuinely underserved discovery problem; e-waste already has Recycle Mate / NTCRS / council Saturday drop-offs. Official RRC anchors will be re-tagged (they accept tools in practice — under-tagged before). Data source unchanged (Victorian Recovered Resources Database + hand-curated community anchors). `canRepairTools` Anchor field deferred indefinitely (no test coverage in 6/7).
- 2026-05-23 — Phase 05.5 — Hero category refactored: `tools-appliances` is now hero, `ewaste` demoted to secondary. Rationale: tool libraries and repair cafés are the genuinely underserved discovery problem; e-waste already has Recycle Mate / NTCRS / council Saturday drop-offs. Official RRC anchors expanded to include tools (they accept them in practice — under-tagged before). Data source unchanged (Victorian Recovered Resources Database + hand-curated community anchors). No new Anchor fields; `canRepairTools` deferred indefinitely.
- 2026-05-23 — Phase 06 — AI NL mapping remains stretch lane.
- 2026-05-23 — Phase 07 — AA contrast verified via OKLCH-to-luminance math: morning ink-muted/paper-soft ≈ 6.4:1; evening ink-muted/paper-soft ≈ 6.9:1. Both pass AA (4.5:1 required). No token changes needed.
- 2026-05-23 — Phase 07 — Extension tile docHrefs set to `"#"` (not GitHub URLs). Demo: do not click them. Extension surface documented in `docs/extension-points.md`; README points there.
- 2026-05-23 — Phase 07 — Edge cases 4, 5, 7, 8 verified. Edge 4 (geocode fail): error copy updated with "try Brunswick / go back to picker" links. Edges 5/7/8 implemented by prior phases and confirmed still green by test suite. `route_item` ships typed-category only; free-text → category via Sonnet is documented in state.md parking lot and referenced in Claude Desktop doc as a future enhancement. Removes API-key + network-flake risk from the timed demo.

## Open questions / parking lot

- **Re-seed `data/p2p/listings.json` after every `pnpm -r test` run.** Tests truncate this file via `beforeEach`. For the demo, manually write back the 3 seed items (bookshelf, kettle, cables). Future improvement: scope the p2pStore test to a temp fixture file so the real seed is never touched.



- **Exact per-item impact figures** (PRD §4 table is order-of-magnitude). Phase 02 must confirm the cleanest single-source citation per category and lock the numbers. If a category lacks a defensible single source, render the range wider rather than tightening on a weak source.
- **Curated community-anchor set finalisation.** Phase 02 must list the named anchors with `acceptedCategories`, `canPatTest`, and `hours`. PRD §5 names: Brunswick Tool Library, Darebin Repair Café, City Library makerspaces + council e-waste drop-offs. If `canPatTest` cannot be verified for an anchor at curation time, set it `false` (capable-in-principle requires evidence; absence of evidence is `false`, not `unknown`).
- **Brunswick default coords** — use `lat: -37.7670, lon: 144.9612` for Brunswick (Sydney Rd / Brunswick Town Hall). Confirm in Phase 01 fixture.
- **AI NL mapping (stretch lane)** — if time permits in Phase 07, add a Sonnet-backed `route_item({ itemDescription })` path that maps free text → category via a tiny system prompt. Fail-soft to "use the typed category picker on the web" when no API key.
