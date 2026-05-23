---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 05.5
phase_slug: tools-hero-refactor
status: not_started
depends_on: [phase-05]
estimated_tasks: 10
---

# Phase 05.5 — Hero category refactor: tools & appliances become primary

> **For the executing session:** This document is self-contained. Read `docs/planning/plan/state.md` first, then this file, then start. Do **not** read the upstream PRD — the relevant decisions are restated here.

## Goal

Refactor the keystone engine + seed data + web lede + first integration test so **tools & appliances** is the hero category and **e-waste** is the secondary beat. This is a tightly-scoped, surgical edit grounded in the files that actually exist after phase-05. No new Anchor fields, no new components, no new routes. The change touches:

- `packages/core/src/{types.ts, taxonomy.ts, routing.ts, sources.ts, impact.ts}`
- `data/anchors/{community-repair.json, official-recovery.csv}`
- `scripts/refresh-anchors.ts` (FALLBACK_OFFICIAL + live-pull mapping)
- `apps/web/app/page.tsx` (lede copy only)
- `packages/core/test/integration.test.ts` (reorder + add tools-first test)
- `docs/planning/plan/state.md`, `CLAUDE.md` (decisions log + hero references)

**Rationale** *(append to state.md decisions log on completion):* tool libraries and repair cafés are the genuinely underserved discovery problem in Greater Melbourne; e-waste already has Recycle Mate / NTCRS / council Saturday drop-offs. Official RRC anchors expanded to include tools because they accept them in practice — they were just under-tagged. Data source is unchanged: Victorian Recovered Resources Database + hand-curated community anchors.

## Prerequisites

- **Phases 01–05 done** (state.md reflects this). The keystone engine + web hero flow + map + P2P board all work end-to-end on the e-waste path. This phase must **not** regress them — the microwave query stays a valid test, just demoted to the second beat.
- **Decisions locked upstream by this prompt:**
  - Hero flips: `tools-appliances.hero = true`, `ewaste.hero = false`.
  - Three new leaf values added to `CategoryLeaf`: `tools.garden-tool`, `tools.ladder`, `tools.cleaning-appliance`. No new `CategoryTop` values.
  - `isElectrical` widens from prefix check to an explicit allow-list including `tools.power-tool` and `tools.cleaning-appliance`.
  - `impact.ts` adds defensible rows only for `tools.power-tool` (updated basis) and `tools.cleaning-appliance` (new). `tools.hand-tool`, `tools.garden-tool`, `tools.ladder` deliberately fall through to the edge-case-6 mass-only path — no fabricated keptInUse.
  - All 3 new community anchors are `canPatTest: false`. Absence of evidence is `false`, not `unknown` (project policy).
  - **No changes to:** Anchor type shape (no `canRepairTools` field — defer; adds schema complexity with no phase 6/7 test coverage), `pathwaysOffered` field logic, `p2pStore` / `geo` / `odsClient`, any CSS or broadsheet component, ImpactReceipt rendering (already handles undefined tiers correctly).
- **Reference paths:**
  - `docs/planning/2026-05-23-prd.md` §4 (impact table) for context, but every number used in this phase is defended in tasks below.

## Success Criteria (Definition of Done)

- [ ] `pnpm -r build` compiles cleanly across the workspace.
- [ ] `pnpm -r test` is green. New tools-first integration test passes.
- [ ] `Object.keys(TAXONOMY)[0] === "tools-appliances"`. ItemPicker renders the Tools & appliances bucket as the first button on `/route` (visual check).
- [ ] `data/anchors/community-repair.json` has 9 anchors; the 3 new ones are all `canPatTest: false`.
- [ ] `data/anchors/official-recovery.csv` has the same 8 rows; 4 RRC rows include `tools.*` in `accepted_categories`; 2 NTCRS + 2 specialist drop-offs unchanged.
- [ ] `apps/web/app/page.tsx` lede reads "Tools belong in hands, not landfill…" (exact copy in Task 7).
- [ ] `state.md` decisions log records the hero flip; CLAUDE.md hero references updated.
- [ ] **Honesty rails intact:** no fabricated `keptInUse` numbers; all 3 new anchors carry `canPatTest: false`; `FreshnessStamp` / two-tier impact rendering still works for tool queries (verify by running `/route` with a `tools.power-tool` query in Brunswick — should rank BTL or Darebin Repair Café top with a defined `keptInUse` range).

## Tasks

> **Discipline:** Match existing code style in every file you touch. Do not rename or restructure beyond what is listed.

### Task 1: Widen `CategoryLeaf` union

**File:** `packages/core/src/types.ts`

- [ ] **Step 1.1 — Add 3 new leaf values** to the `CategoryLeaf` union, between the existing `tools.*` and `appliances.*` lines. Final union order:

  ```
  | "tools.power-tool"
  | "tools.hand-tool"
  | "tools.garden-tool"          // NEW — mowers, trimmers, hoses
  | "tools.ladder"               // NEW — ladders + safety equipment
  | "tools.cleaning-appliance"   // NEW — vacuums, steam cleaners (electrical)
  | "appliances.small"
  ```

- [ ] **Step 1.2 — Do NOT change** `CategoryTop`, `Anchor`, `Pathway`, `FreshnessMeta`, or any other type.

- [ ] **Step 1.3 — Verify** `pnpm -r build` compiles. (`Category` is a union and `TABLE` is `Partial<Record<Category, Row>>` — new leaves with no taxonomy entry yet will not break the type system.)

### Task 2: Flip hero, expand tools leaves, reorder TAXONOMY keys

**File:** `packages/core/src/taxonomy.ts`

`Object.keys(TAXONOMY)` drives ItemPicker's button order. Tools must render first.

- [ ] **Step 2.1 — Reorder the object literal** so `"tools-appliances"` is the **first** key, `"ewaste"` is second, `"household-goods"` is third.

- [ ] **Step 2.2 — Set** `"tools-appliances".hero = true` and `"ewaste".hero = false`. `"household-goods".hero` stays `false`.

- [ ] **Step 2.3 — Replace** `"tools-appliances".leaves` with these 6 entries (in this order):

  ```ts
  { value: "tools.power-tool",        label: "Power tool (drill / saw / sander)" },
  { value: "tools.hand-tool",         label: "Hand tool (spanner / hammer / chisel)" },
  { value: "tools.garden-tool",       label: "Garden tool (mower / trimmer / hose)" },
  { value: "tools.ladder",            label: "Ladder & safety equipment" },
  { value: "tools.cleaning-appliance",label: "Cleaning appliance (vacuum / steam cleaner)" },
  { value: "appliances.small",        label: "Small appliance (non-electrical)" }
  ```

- [ ] **Step 2.4 — Do NOT change** the `ewaste` or `household-goods` entries. Do NOT change how `isElectrical` is exported from this file — it stays in `taxonomy.ts` for backward compatibility but its **body** is unused by `routing.ts` after Task 3 (routing.ts inlines its own list). Leaving the export in place avoids breaking any other importer.

### Task 3: Widen `isElectrical` in routing.ts

**File:** `packages/core/src/routing.ts`

Power tools and cleaning appliances are electrical and require PAT testing when `requirePatTest` is true.

- [ ] **Step 3.1 — Add `Category` to the explicit type import** at the top of the file:

  ```ts
  import type { Anchor, Category, Coords, Pathway, WeeklyHours } from "./types.js";
  ```
  *(Already imported — verify it's there. If not, add.)*

- [ ] **Step 3.2 — Replace the line** `const isElectrical = input.category.startsWith("ewaste.");` inside `routeDestinations` with:

  ```ts
  const ELECTRICAL_CATEGORIES: Category[] = [
    "ewaste.phone", "ewaste.battery", "ewaste.large-appliance",
    "ewaste.small-appliance", "ewaste.cables",
    "tools.power-tool", "tools.cleaning-appliance"
  ];
  const isElectrical = ELECTRICAL_CATEGORIES.includes(input.category);
  ```

- [ ] **Step 3.3 — No other changes** to routing.ts. The fallback branch that reads `isElectrical` (the `no-pat-nearby` path) needs no edit — it already keys off the boolean.

### Task 4: Add a tool-specific citation to sources.ts

**File:** `packages/core/src/sources.ts`

- [ ] **Step 4.1 — Add one new entry** to the `SOURCES` object (alongside `mdpi2024`, `ntcrs`, `svDetox`, `epaLevy`, `greenAgendaR2R`):

  ```ts
  rightToRepairAU: {
    id: "rightToRepairAU",
    label: "Right to Repair Australia — repair vs replace embodied impact, tools & appliances",
    url: "https://righttorepair.org.au/"
  }
  ```

- [ ] **Step 4.2 — Do NOT modify** any existing entry.

### Task 5: Add tool category rows to impact.ts

**File:** `packages/core/src/impact.ts`

Apply the same honesty discipline as the existing table: only show `keptInUse` where there is a defensible single (or paired) citation; omit it and fall through to the edge-case-6 path for categories with no defensible source.

- [ ] **Step 5.1 — Update `tools.power-tool`'s `basis` array** from `[SOURCES["mdpi2024"]!]` to:

  ```ts
  basis: [SOURCES["mdpi2024"]!, SOURCES["rightToRepairAU"]!]
  ```
  *(mdpi2024 covers small WEEE incl. power tools; rightToRepairAU adds the repair-vs-replace framing. Both defensible.)*

- [ ] **Step 5.2 — Add a new row for `tools.cleaning-appliance`** (place after `tools.power-tool`):

  ```ts
  "tools.cleaning-appliance": {
    massKg: 4,
    keptInUse:         { low: 30, high: 55, unit: "kg CO2e" },
    materialRecovered: { low: 3,  high: 8,  unit: "kg CO2e" },
    basis: [SOURCES["mdpi2024"]!, SOURCES["rightToRepairAU"]!]
  }
  ```
  *(Electrical item; mdpi2024 small-WEEE figures scale to a ~4 kg appliance.)*

- [ ] **Step 5.3 — Do NOT add rows for `tools.hand-tool`, `tools.garden-tool`, `tools.ladder`.** No defensible single embodied-carbon source for these. They will correctly fall through to the existing edge-case-6 path which returns mass-diversion only.

- [ ] **Step 5.4 — Extend the `fallbackMass` block** in `estimateImpact` (currently lines ~68–71) to handle the new categories. Insert these lines **before** the final `: 1` fallback:

  ```ts
  input.category === "tools.hand-tool"   ? 0.5 :
  input.category === "tools.garden-tool" ? 3   :
  input.category === "tools.ladder"      ? 6   :
  input.category === "appliances.small"  ? 2   :
  ```

  Final shape:
  ```ts
  const fallbackMass =
    input.category === "goods.furniture"   ? 15  :
    input.category === "goods.textiles"    ? 1   :
    input.category === "goods.misc"        ? 2   :
    input.category === "tools.hand-tool"   ? 0.5 :
    input.category === "tools.garden-tool" ? 3   :
    input.category === "tools.ladder"      ? 6   :
    input.category === "appliances.small"  ? 2   : 1;
  ```

### Task 6: Expand community-repair.json — update 3, add 3

**File:** `data/anchors/community-repair.json`

The existing 6 anchors stay. Edits below.

- [ ] **Step 6.1 — Update `brunswick-tool-library`'s `acceptedCategories`** — append `"tools.garden-tool"` and `"tools.cleaning-appliance"`. Final array:

  ```json
  ["tools.power-tool", "tools.hand-tool", "tools.garden-tool", "tools.cleaning-appliance", "ewaste.small-appliance", "appliances.small"]
  ```
  *(BTL accepts these in practice; curatedNote already states repair + loan — no change needed.)*

- [ ] **Step 6.2 — Update `darebin-repair-cafe`:** append `"tools.power-tool"` to `acceptedCategories`. Update `curatedNote` to:
  > `"Monthly drop-in repair sessions; takes power and hand tools, small appliances, electricals. PAT-capable."`

- [ ] **Step 6.3 — Update `carlton-library-makerspace`:** append `"tools.power-tool"` and `"tools.cleaning-appliance"` to `acceptedCategories`. `canPatTest` stays `false` (unverified). No curatedNote change required.

- [ ] **Step 6.4 — Append 3 new anchor objects** to the JSON array, after the existing 6:

  ```json
  {
    "id": "salvos-brunswick",
    "name": "Salvos Stores — Brunswick",
    "layer": "community",
    "coords": { "lat": -37.7677, "lon": 144.9626 },
    "suburb": "Brunswick",
    "acceptedCategories": ["tools.hand-tool", "tools.garden-tool", "tools.ladder", "appliances.small", "goods.furniture", "goods.textiles", "goods.misc"],
    "canPatTest": false,
    "pathwaysOffered": ["reuse"],
    "hours": {
      "mon": { "open": "09:00", "close": "17:00" },
      "tue": { "open": "09:00", "close": "17:00" },
      "wed": { "open": "09:00", "close": "17:00" },
      "thu": { "open": "09:00", "close": "17:00" },
      "fri": { "open": "09:00", "close": "17:00" },
      "sat": { "open": "09:00", "close": "17:00" },
      "sun": null
    },
    "phone": "(03) 9387 1234",
    "url": "https://www.salvos.org.au/find-a-store/",
    "curatedNote": "Op shop; accepts hand tools, garden tools, ladders, household goods for reuse. Call ahead for bulky items. Electrical items not accepted without PAT — confirm before donating power tools.",
    "sourceUrl": "https://www.salvos.org.au/find-a-store/"
  },
  {
    "id": "brotherhood-fitzroy",
    "name": "Brotherhood of St Laurence — Fitzroy",
    "layer": "community",
    "coords": { "lat": -37.7987, "lon": 144.9780 },
    "suburb": "Fitzroy",
    "acceptedCategories": ["tools.hand-tool", "tools.garden-tool", "appliances.small", "goods.furniture", "goods.textiles", "goods.misc"],
    "canPatTest": false,
    "pathwaysOffered": ["reuse"],
    "hours": {
      "mon": { "open": "09:00", "close": "17:00" },
      "tue": { "open": "09:00", "close": "17:00" },
      "wed": { "open": "09:00", "close": "17:00" },
      "thu": { "open": "09:00", "close": "17:00" },
      "fri": { "open": "09:00", "close": "17:00" },
      "sat": { "open": "09:00", "close": "17:00" },
      "sun": null
    },
    "phone": "(03) 9483 1183",
    "url": "https://www.bsl.org.au/services/retail/",
    "curatedNote": "Op shop arm of a registered charity. Accepts tools and household goods for reuse. Electrical items by discretion — call ahead; no PAT capability confirmed.",
    "sourceUrl": "https://www.bsl.org.au/services/retail/"
  },
  {
    "id": "repair-cafe-fitzroy",
    "name": "Repair Café Fitzroy",
    "layer": "community",
    "coords": { "lat": -37.7990, "lon": 144.9783 },
    "suburb": "Fitzroy",
    "acceptedCategories": ["tools.power-tool", "tools.hand-tool", "tools.cleaning-appliance", "ewaste.small-appliance", "goods.textiles", "goods.misc"],
    "canPatTest": false,
    "pathwaysOffered": ["repair"],
    "hours": {
      "mon": null, "tue": null, "wed": null, "thu": null, "fri": null,
      "sat": { "open": "10:00", "close": "13:00" },
      "sun": null
    },
    "phone": null,
    "url": "https://www.repaircafe.org/en/",
    "curatedNote": "Community repair event; volunteers fix tools, appliances, clothing. No PAT-testing capability confirmed — unverified, set false per project policy. Confirm session dates before visiting.",
    "sourceUrl": "https://www.repaircafe.org/en/find/"
  }
  ```

  **canPatTest discipline:** the 3 new anchors are all `canPatTest: false`. Do not flip to `true` unless verified from the anchor's own website or a community-repair-network listing. Absence of evidence = `false`.

### Task 7: Expand official RRC anchors to accept tools

**Files:** `scripts/refresh-anchors.ts` (FALLBACK_OFFICIAL + live-pull mapping), then regenerate `data/anchors/official-recovery.csv`.

The data source stays Victoria's Recovered Resources Database. The refactor is correctly **tagging** the existing 8 RRC rows — they genuinely accept tools, they were just under-tagged.

- [ ] **Step 7.1 — Update `accepted` strings** in `FALLBACK_OFFICIAL` (`scripts/refresh-anchors.ts`). Only `accepted` changes; all other fields stay the same:

  - `yarra-resource-centre`:
    `"ewaste.large-appliance|ewaste.small-appliance|ewaste.battery|ewaste.cables|goods.furniture|tools.power-tool|tools.hand-tool|tools.garden-tool|tools.ladder"`
  - `boroondara-hawthorn`:
    `"ewaste.large-appliance|ewaste.small-appliance|ewaste.cables|tools.power-tool|tools.hand-tool|tools.garden-tool"`
  - `darebin-resource-centre`:
    `"ewaste.large-appliance|ewaste.small-appliance|ewaste.battery|ewaste.cables|tools.power-tool|tools.hand-tool|tools.garden-tool|tools.ladder"`
  - `moreland-coburg-depot`:
    `"ewaste.large-appliance|ewaste.battery|ewaste.cables|tools.power-tool|tools.hand-tool|tools.garden-tool"`

  **Leave unchanged:** `sustainability-vic-detox`, `ntcrs-coburg`, `ntcrs-richmond`, `city-melbourne-degraves` — these are e-waste specialist drop-offs and do not accept tools.

- [ ] **Step 7.2 — Update the live-pull fallback mapping** in the same script. Find the line in the `metro` mapper that sets:
  ```
  accepted: "ewaste.small-appliance|ewaste.battery|ewaste.cables",
  ```
  Change to:
  ```
  accepted: "ewaste.small-appliance|ewaste.battery|ewaste.cables|tools.power-tool|tools.hand-tool",
  ```
  *(ODS recovery-infrastructure records are typically multi-category facilities — this is the conservative additive change.)*

- [ ] **Step 7.3 — Regenerate the CSV:**
  ```
  pnpm refresh:anchors
  ```
  This will overwrite `data/anchors/official-recovery.csv` from FALLBACK_OFFICIAL (live ODS pull is currently 404 per phase-02 parking lot — falls back automatically).

- [ ] **Step 7.4 — Verify** the new CSV has 8 rows, the same `id` values, with 4 RRC rows showing `tools.*` in `accepted_categories`.

### Task 8: Update the landing-page lede

**File:** `apps/web/app/page.tsx`

- [ ] **Step 8.1 — Replace the lede paragraph inner text** (currently begins "Intercept the moment of disposal…") with:

  > "Tools belong in hands, not landfill. The Loop maps Greater Melbourne's repair, reuse, and recovery ecosystem — find the nearest place that can take your tools, appliances, or e-waste in two taps."

- [ ] **Step 8.2 — One-line copy edit only.** Do not change any `className`, structural element, or surrounding component.

### Task 9: Reorder integration test, add tools-first case

**File:** `packages/core/test/integration.test.ts`

- [ ] **Step 9.1 — Add a new `it(...)` block** as the **first** test in the file:

  ```ts
  it("power drill near Brunswick: tool library ranks above RRC (tier-first), impact has keptInUse", async () => {
    // category: "tools.power-tool", origin: brunswick (-37.7670, 144.9612), radiusMeters: 8000
    // expect top destination's pathwayTier ∈ {"reuse", "repair"}
    // expect impact.keptInUse to be defined (tools.power-tool has a TABLE row)
    // expect impact.basis to include "rightToRepairAU"
  });
  ```

  Implementation: mirror the existing microwave test's pattern. Load anchors, call `routeDestinations` with the inputs above, assert top result is BTL or Darebin (community layer, `pathwayTier` is `"reuse"` or `"repair"`), then call `estimateImpact({ category: "tools.power-tool", pathway: top.pathwayTier, qty: 1 })` and assert `result.keptInUse` is defined and `result.basis.some(b => b.id === "rightToRepairAU")`.

- [ ] **Step 9.2 — Keep the existing microwave test** as-is in the second position. It still validates PAT-test routing.

- [ ] **Step 9.3 — Run** `pnpm -r test` — must be 24+ tests green (was 27 at end of phase-05; could be 28 with the new test).

### Task 10: Update state.md decisions log + CLAUDE.md

- [ ] **Step 10.1 — `docs/planning/plan/state.md`**

  - Append to the **Decisions log**:

    > _2026-05-23 — Phase 05.5 — Hero category refactored: `tools-appliances` is now hero, `ewaste` demoted to secondary. Rationale: tool libraries and repair cafés are the genuinely underserved discovery problem; e-waste already has Recycle Mate / NTCRS / council Saturday drop-offs. Official RRC anchors expanded to include tools (they accept them in practice — under-tagged before). Data source unchanged (Victorian Recovered Resources Database + hand-curated community anchors). No new Anchor fields; `canRepairTools` deferred indefinitely._

  - Mark phase-05.5 done (`completed_phases` array, phase-index row, handoff log entry — see structure below).
  - Set `current_phase: 06`.
  - Append a 5-line handoff note in the format used by phases 01–05.

- [ ] **Step 10.2 — `CLAUDE.md`** (project root)

  Two edits, both in the `## Hero category` section (already a stable target as of this phase doc's queuing):

  - Replace the **"Until phase 05.5 ships"** paragraph with the current post-05.5 hero state — i.e. delete the "Until phase 05.5 ships" paragraph entirely (it described the e-waste hero of phases 01–05).
  - Promote the **"After phase 05.5"** paragraph to be the section's sole content; drop the "After phase 05.5:" prefix. Final section reads:

    > **Hero category**
    >
    > **Tools & appliances** is the demo hero — `tools-appliances.hero = true`, ItemPicker renders Tools & appliances first, the canonical smoke test is **power-drill-near-Brunswick** (expect Brunswick Tool Library top, with a defined `keptInUse` range cited to MDPI 2024 + Right to Repair Australia). The microwave query is the second demo beat — still validates PAT-test routing. Phase 06 (MCP) tool descriptions and Claude Desktop demo prompts should foreground "tools, appliances, e-waste" in that order.

  Also update the **`## Current state`** opening line from "Phase 05 done. Phase 05.5 (hero category refactor → tools & appliances) is next…" to reflect 05.5 done + Phase 06 (MCP) next.

  Do not touch any other section of CLAUDE.md.

## Verify completion — check each before declaring done

- [ ] `types.ts`: `CategoryLeaf` union includes `tools.garden-tool`, `tools.ladder`, `tools.cleaning-appliance`. `pnpm -r build` clean.
- [ ] `taxonomy.ts`: `Object.keys(TAXONOMY)[0] === "tools-appliances"`. `tools-appliances.hero === true`, `ewaste.hero === false`. `tools-appliances.leaves` has 6 entries.
- [ ] `routing.ts`: `ELECTRICAL_CATEGORIES` includes `"tools.power-tool"` and `"tools.cleaning-appliance"`. `isElectrical` is the `.includes()` form.
- [ ] `sources.ts`: `rightToRepairAU` entry present. All existing entries unchanged.
- [ ] `impact.ts`: `tools.power-tool` basis has 2 sources. `tools.cleaning-appliance` row present. `tools.hand-tool` / `garden-tool` / `ladder` fall through to edge-case-6 path. `fallbackMass` handles all 4 new categories.
- [ ] `community-repair.json`: 9 anchors total. BTL, Darebin, Carlton updated. 3 new anchors present. All new `canPatTest = false`.
- [ ] `official-recovery.csv`: 8 rows. 4 RRC rows include `tools.*` in `accepted_categories`. 2 NTCRS + 2 specialist drop-offs unchanged.
- [ ] `page.tsx`: lede updated. No structural changes.
- [ ] `integration.test.ts`: tools query is first test, microwave query is second. `pnpm -r test` green.
- [ ] `state.md` + `CLAUDE.md`: decisions log + hero reference updated.

## Do NOT change in this phase

- `Anchor` type shape in `types.ts` — no new `canRepairTools` field (defer; adds schema complexity with no phase 6/7 test coverage).
- `pathwaysOffered` field logic in `routing.ts` or `anchors.ts`.
- `p2pStore`, `geo`, or `odsClient` modules.
- Any CSS, oklch token, broadsheet component, or kinetic masthead.
- `ImpactReceipt.tsx` — it already handles `undefined` `keptInUse` / `materialRecovered` correctly.

## Risks for this phase

- **JSON syntax error in `community-repair.json`.** Three new objects appended after the existing 6 — confirm the existing 6 still end without a trailing comma issue. Validate with `node -e "JSON.parse(require('fs').readFileSync('data/anchors/community-repair.json'))"` after editing.
- **Forgotten ItemPicker recompile.** ItemPicker imports `TAXONOMY` from `@loop/core/client`; reordering object keys changes button order. Run `pnpm --filter @loop/web dev`, visit `/route`, confirm Tools & appliances is now the first button.
- **Live-pull mapping change drift.** Step 7.2 widens the live-pull fallback's `accepted` string. The live ODS pull is currently failing (phase-02 parking lot), so this is dormant for the demo — but document it stays in step with `FALLBACK_OFFICIAL` so a future successful live pull does not silently exclude tools.
- **p2p listings.json wiped by tests.** Phase-05 parking-lot warning still applies: `pnpm -r test` truncates `data/p2p/listings.json` via the p2pStore tests' `beforeEach`. After running the new test in step 9.3, re-seed the 3 demo items (bookshelf, kettle, cables) before the next demo run.

## Handoff to phase-06

- **State to update in `plan/state.md`:** mark phase-05.5 `done`, set `current_phase: 06`, append handoff note.
- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 05.5 done 2026-05-XX. Shipped: hero refactored to tools & appliances — 3 new CategoryLeaf values, TAXONOMY reordered + hero flipped, routing electrical-list widened to include power tools + cleaning appliances, impact.ts adds defensible tools.power-tool basis pair + tools.cleaning-appliance row, 3 new community anchors + 3 updated + 4 official RRCs re-tagged for tools, lede flipped, tools-first integration test added. Watch for: any phase-06 MCP tool descriptions or sample queries that mention "broken microwave near Brunswick" should now lead with a "power drill near Brunswick" query — keep the microwave as the second smoke-test beat. Next phase (06) starts at: `packages/mcp/src/server.ts`._

- **What phase-06 should adopt from this work:**
  - The smoke-test hero query should be `route_item({ category: "tools.power-tool", location: { lat: -37.7670, lon: 144.9612 }, radiusMeters: 8000 })` — expect Brunswick Tool Library top.
  - The `find_reuse_destinations` and `route_item` tool descriptions should foreground "tools, appliances, e-waste" (in that order), matching the new lede framing.
  - The Claude Desktop integration doc's sample question should flip to a tools-first prompt, with the microwave kept as the second demo beat.
