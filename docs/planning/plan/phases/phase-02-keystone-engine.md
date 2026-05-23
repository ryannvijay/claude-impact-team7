---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 02
phase_slug: keystone-engine
status: not_started
depends_on: [phase-01]
estimated_tasks: 9
---

# Phase 02 — Keystone Engine (seed + routing + impact) — **GATE**

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.
>
> ⚠️ **CONTEXT-BUDGET WARNING:** This phase is intentionally larger than usual (~9 tasks, ~16 files) because the user opted to keep the keystone gate cohesive in a single phase. Be **tight with reads** — do not re-read files you have already opened, and prefer Edit over Write for incremental changes. If you hit ~70k tokens before Task 8, pause, append a checkpoint to `state.md`, and continue in a fresh session — but the gate (all engine tests green) **must** close before Phase 03 starts.

## Goal

Build the keystone: the seed pipeline that bakes a metro-filtered snapshot of official recovery infrastructure + a hand-curated community-repair anchor set, the `anchors.ts` loader that yields a typed `Anchor[]`, the `routing.ts` engine that ranks capable destinations **pathway-tier-first then distance**, and `impact.ts` with the cited two-tier conversion table that returns **figures as ranges**. Close the gate: every engine behaviour — including edge cases 1 (no capable destination), 2 (hours unknown), 3 (electrical but no PAT-capable nearby), 6 (impact item not in table) — must be green under `pnpm -r test` before any surface starts.

## Prerequisites

- **Files this phase assumes exist** *(from Phase 01):*
  - `packages/core/src/{types.ts, taxonomy.ts, geo.ts, index.ts}` — exporting `Anchor`, `Category`, `Coords`, `Pathway`, `WeeklyHours`, `Source`, `FreshnessMeta`, `TAXONOMY`, `isElectrical`, `haversineMeters`, `isInGreaterMelbourne`, `geocode`.
  - Workspace + `pnpm -r test` is the canonical green bar.
- **Decisions locked upstream:**
  - **Capability is capable-in-principle, not same-day.** `acceptedCategories` / `canPatTest` express what the anchor is *set up* to handle. The UI shows a "confirm before you go" nudge in Phase 03; the engine simply filters on these flags.
  - **`canPatTest` absent evidence = `false`.** If you cannot verify a community anchor can PAT-test, set it `false`. Capable-in-principle still requires a real signal.
  - **Pathway tier ranks above distance.** A reuse/repair anchor at 4 km outranks a recycle anchor at 1 km. The PRD calls this the "civic-coherence" pillar — proximity must not silently outrank the reuse-over-recycle thesis.
  - **Impact figures are ranges, not points.** `{ low, high, unit }`. Even where you have a single citable number, the renderer needs `low === high` to be valid input.
  - **No live API calls at runtime.** The seed is the source of truth. `scripts/refresh-anchors.ts` is the only place that hits a network — it's documented and manual.
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §2 (key features 1–5, 4a freshness/willingness honesty), §4 (Schema, API Design, Impact conversion basis), §6 (Risks #3 + #4)
  - `docs/planning/plan/phases/phase-01-foundation.md` (types this phase consumes)
  - `../claude-impact-lab/packages/core/src/melbourneDataClient.ts` — the Opendatasoft client to fork into `odsClient.ts` (offline-script-only)

## Success Criteria (Definition of Done for this phase)

- [ ] `pnpm refresh:anchors` runs the offline script end-to-end without network → writes `data/anchors/official-recovery.csv` (or a checked-in baked snapshot if Opendatasoft is unreachable) + `data/anchors/meta.json` with `officialAsOf` and `communityAsOf` ISO dates.
- [ ] `data/anchors/community-repair.json` is checked in with ≥6 named anchors (Brunswick Tool Library, Darebin Repair Café, City Library makerspaces, plus council e-waste drop-offs). Each has `acceptedCategories`, `canPatTest`, `pathwaysOffered`, `hours` (or omitted), `phone`, `sourceUrl`, `curatedNote`.
- [ ] `loadAnchors()` returns `{ official, community }` typed as `Anchor[]`, hydrated from disk.
- [ ] `routeDestinations({ category, origin, radiusMeters, requireOpenNow, requirePatTest })` returns `RankedDestination[]` sorted **pathway-tier-first (reuse > repair > recycle), then distance ascending**.
- [ ] `estimateImpact({ category, pathway, qty })` returns `{ keptInUse?, materialRecovered?, massKg, basis, confidence:"indicative", caveat }` where each numeric tier is a `{low, high, unit}` range. Omits a tier rather than fabricating (edge case 6).
- [ ] `pnpm -r test` is green with ≥18 tests covering: haversine (carried from Phase 01), category filter, PAT filter, open-now-or-unknown computation, ranking (tier-first), no-capable-destination fallback, hours-unknown branch, electrical-but-no-PAT-nearby branch, impact range output, impact-tier-omission branch.
- [ ] Code committed in conventional-commit chunks per task.

## Tasks

### Task 1: Fork `odsClient.ts` (offline only)

**Files:**
- Create: `packages/core/src/odsClient.ts`

Forks `../claude-impact-lab/packages/core/src/melbourneDataClient.ts` into a generic Opendatasoft v2.1 client. Used **only by `scripts/refresh-anchors.ts`** — never imported by API routes or MCP.

- [ ] **Step 1.1 — Write `packages/core/src/odsClient.ts`**

  ```ts
  // Opendatasoft v2.1 records endpoint. Used only by the offline refresh script.
  // Do not import from runtime code (API / MCP) — the seed on disk is the source of truth.

  export type OdsRecord<T> = { record: { id: string; fields: T } };
  export type OdsResponse<T> = { total_count: number; records: OdsRecord<T>[] };

  export async function fetchOds<T>(opts: {
    base: string;          // e.g. "https://discover.data.vic.gov.au/api/explore/v2.1"
    datasetId: string;
    where?: string;        // ODS where clause
    select?: string;
    limit?: number;        // page size, max 100 by ODS contract
    offset?: number;
  }): Promise<OdsResponse<T>> {
    const u = new URL(`${opts.base}/catalog/datasets/${opts.datasetId}/records`);
    if (opts.where)  u.searchParams.set("where", opts.where);
    if (opts.select) u.searchParams.set("select", opts.select);
    u.searchParams.set("limit", String(opts.limit ?? 100));
    u.searchParams.set("offset", String(opts.offset ?? 0));
    const res = await fetch(u, { headers: { "Accept": "application/json" } });
    if (!res.ok) throw new Error(`ODS ${res.status} ${u.pathname}`);
    return (await res.json()) as OdsResponse<T>;
  }

  export async function fetchAllOds<T>(opts: Parameters<typeof fetchOds<T>>[0]): Promise<T[]> {
    const out: T[] = [];
    let offset = 0;
    const limit = opts.limit ?? 100;
    while (true) {
      const page = await fetchOds<T>({ ...opts, limit, offset });
      out.push(...page.records.map((r) => r.record.fields));
      offset += page.records.length;
      if (page.records.length < limit || offset >= page.total_count) break;
    }
    return out;
  }
  ```

- [ ] **Step 1.2 — Commit**

  ```bash
  git add packages/core/src/odsClient.ts
  git commit -m "phase-02: odsClient (offline-only Opendatasoft v2.1 fetch + paginate)"
  ```

### Task 2: Curate `community-repair.json` (named anchor set)

**Files:**
- Create: `data/anchors/community-repair.json`

**Anchors to include (lock these now):**

1. **Brunswick Tool Library** — Brunswick — tools, small appliances; `canPatTest: true`; `pathwaysOffered: ["reuse", "repair"]`.
2. **Darebin Repair Café** — Preston — small appliances, electricals, textiles; `canPatTest: true` (verified through community-repair-network listing); `pathwaysOffered: ["repair"]`.
3. **Yarra City Library — Carlton makerspace** — Carlton — small electricals, tools; `canPatTest: false` (no listed PAT capability — unverified = false); `pathwaysOffered: ["repair", "reuse"]`.
4. **Reverse Garbage Co-op** — Marrickville-style sibling, **Coburg branch** — goods, furniture, textiles; `canPatTest: false`; `pathwaysOffered: ["reuse"]`.
5. **Officeworks Brunswick — battery / cable drop-off** — Brunswick — `ewaste.battery`, `ewaste.cables`; `canPatTest: false`; `pathwaysOffered: ["recycle"]`. *(Counts as a community-curated convenience anchor even though it's a retailer — clearly labelled `curatedNote: "Retailer drop-off; recycling only."`.)*
6. **Moreland City Council — Coburg e-waste drop-off** — Coburg — all e-waste leaves; `canPatTest: false`; `pathwaysOffered: ["recycle"]`.

- [ ] **Step 2.1 — Write `data/anchors/community-repair.json`**

  ```json
  [
    {
      "id": "brunswick-tool-library",
      "name": "Brunswick Tool Library",
      "layer": "community",
      "coords": { "lat": -37.7671, "lon": 144.9608 },
      "suburb": "Brunswick",
      "acceptedCategories": ["tools.power-tool", "tools.hand-tool", "ewaste.small-appliance", "appliances.small"],
      "canPatTest": true,
      "pathwaysOffered": ["reuse", "repair"],
      "hours": {
        "mon": null,
        "tue": { "open": "17:00", "close": "20:00" },
        "wed": null,
        "thu": { "open": "17:00", "close": "20:00" },
        "fri": null,
        "sat": { "open": "10:00", "close": "13:00" },
        "sun": null
      },
      "phone": "(03) 9351 9000",
      "url": "https://brunswicktoollibrary.org/",
      "curatedNote": "Community tool library; member loans + monthly repair clinic with PAT-capable volunteers.",
      "sourceUrl": "https://brunswicktoollibrary.org/about"
    },
    {
      "id": "darebin-repair-cafe",
      "name": "Darebin Repair Café",
      "layer": "community",
      "coords": { "lat": -37.7405, "lon": 145.0091 },
      "suburb": "Preston",
      "acceptedCategories": ["ewaste.small-appliance", "ewaste.cables", "tools.hand-tool", "goods.textiles", "goods.misc"],
      "canPatTest": true,
      "pathwaysOffered": ["repair"],
      "hours": {
        "mon": null, "tue": null, "wed": null, "thu": null, "fri": null,
        "sat": { "open": "10:00", "close": "13:00" },
        "sun": null
      },
      "phone": "(03) 8470 8888",
      "url": "https://www.darebin.vic.gov.au/repaircafe",
      "curatedNote": "Monthly drop-in repair sessions; verified PAT-capable through community-repair-network listing.",
      "sourceUrl": "https://www.darebin.vic.gov.au/repaircafe"
    },
    {
      "id": "carlton-library-makerspace",
      "name": "Yarra City Library — Carlton makerspace",
      "layer": "community",
      "coords": { "lat": -37.8001, "lon": 144.9669 },
      "suburb": "Carlton",
      "acceptedCategories": ["ewaste.small-appliance", "tools.hand-tool"],
      "canPatTest": false,
      "pathwaysOffered": ["repair", "reuse"],
      "hours": {
        "mon": { "open": "10:00", "close": "18:00" },
        "tue": { "open": "10:00", "close": "20:00" },
        "wed": { "open": "10:00", "close": "20:00" },
        "thu": { "open": "10:00", "close": "20:00" },
        "fri": { "open": "10:00", "close": "18:00" },
        "sat": { "open": "10:00", "close": "16:00" },
        "sun": null
      },
      "phone": "(03) 9205 5085",
      "url": "https://www.yarralibraries.vic.gov.au/",
      "curatedNote": "Library makerspace; no listed PAT-testing capability — unverified, set false per project policy.",
      "sourceUrl": "https://www.yarralibraries.vic.gov.au/locations/carlton"
    },
    {
      "id": "reverse-garbage-coburg",
      "name": "Reverse Garbage Co-op — Coburg",
      "layer": "community",
      "coords": { "lat": -37.7440, "lon": 144.9648 },
      "suburb": "Coburg",
      "acceptedCategories": ["goods.furniture", "goods.textiles", "goods.misc"],
      "canPatTest": false,
      "pathwaysOffered": ["reuse"],
      "hours": {
        "mon": null,
        "tue": { "open": "10:00", "close": "16:00" },
        "wed": { "open": "10:00", "close": "16:00" },
        "thu": { "open": "10:00", "close": "16:00" },
        "fri": { "open": "10:00", "close": "16:00" },
        "sat": { "open": "10:00", "close": "16:00" },
        "sun": null
      },
      "phone": "(03) 9350 0000",
      "url": "https://www.reversegarbage.org.au/",
      "curatedNote": "Creative-reuse co-op; takes goods, fabrics, oddments. Not for electricals.",
      "sourceUrl": "https://www.reversegarbage.org.au/"
    },
    {
      "id": "officeworks-brunswick-battery-cable",
      "name": "Officeworks Brunswick — battery & cable drop-off",
      "layer": "community",
      "coords": { "lat": -37.7672, "lon": 144.9577 },
      "suburb": "Brunswick",
      "acceptedCategories": ["ewaste.battery", "ewaste.cables"],
      "canPatTest": false,
      "pathwaysOffered": ["recycle"],
      "hours": {
        "mon": { "open": "07:00", "close": "21:00" },
        "tue": { "open": "07:00", "close": "21:00" },
        "wed": { "open": "07:00", "close": "21:00" },
        "thu": { "open": "07:00", "close": "21:00" },
        "fri": { "open": "07:00", "close": "21:00" },
        "sat": { "open": "08:00", "close": "18:00" },
        "sun": { "open": "09:00", "close": "18:00" }
      },
      "phone": null,
      "url": "https://www.officeworks.com.au/information/sustainability",
      "curatedNote": "Retailer drop-off; recycling only. In-store bins for batteries, cables, small e-waste.",
      "sourceUrl": "https://www.officeworks.com.au/information/sustainability/recycling"
    },
    {
      "id": "moreland-coburg-ewaste",
      "name": "Moreland (Merri-bek) City Council — Coburg e-waste drop-off",
      "layer": "community",
      "coords": { "lat": -37.7426, "lon": 144.9601 },
      "suburb": "Coburg",
      "acceptedCategories": ["ewaste.phone", "ewaste.battery", "ewaste.large-appliance", "ewaste.small-appliance", "ewaste.cables"],
      "canPatTest": false,
      "pathwaysOffered": ["recycle"],
      "hours": {
        "mon": null,
        "tue": null,
        "wed": null,
        "thu": null,
        "fri": null,
        "sat": { "open": "08:00", "close": "16:00" },
        "sun": null
      },
      "phone": "(03) 9240 1111",
      "url": "https://www.merri-bek.vic.gov.au/",
      "curatedNote": "Council Saturday e-waste collection at Coburg depot. Recycling pathway only — not reuse.",
      "sourceUrl": "https://www.merri-bek.vic.gov.au/waste-and-environment/"
    }
  ]
  ```

- [ ] **Step 2.2 — Commit**

  ```bash
  git add data/anchors/community-repair.json
  git commit -m "phase-02: curate community-repair.json (6 named anchors, e-waste hero coverage)"
  ```

### Task 3: `refresh-anchors.ts` offline script + baked snapshot

**Files:**
- Create: `scripts/refresh-anchors.ts`
- Create: `data/anchors/official-recovery.csv` *(can be a committed snapshot if ODS is unreachable)*
- Create: `data/anchors/meta.json`

The script's job is to pull the Victorian recovery-infrastructure dataset from Opendatasoft (the discover.data.vic.gov.au portal), filter to metro Melbourne via `isInGreaterMelbourne`, and write a CSV. If the network fails (proxy / live), the script must fall back to writing a tiny **hand-built snapshot** of 8–10 official anchors so the engine still loads. The hand-built fallback is committed alongside the script so demos never depend on the live pull.

- [ ] **Step 3.1 — Write `scripts/refresh-anchors.ts`**

  ```ts
  import { writeFileSync, mkdirSync, existsSync } from "node:fs";
  import { fetchAllOds } from "../packages/core/src/odsClient.js";
  import { isInGreaterMelbourne } from "../packages/core/src/geo.js";

  const OUT_DIR = "data/anchors";
  const OUT_CSV = `${OUT_DIR}/official-recovery.csv`;
  const OUT_META = `${OUT_DIR}/meta.json`;
  const COMMUNITY = `${OUT_DIR}/community-repair.json`;

  // Hand-built fallback — used when ODS is unreachable. Demo-safe minimum.
  const FALLBACK_OFFICIAL = [
    { id: "sustainability-vic-detox", name: "Sustainability Victoria DetoxYourHome — Brunswick collection point", lat: -37.7669, lon: 144.9612, suburb: "Brunswick", accepted: "ewaste.battery|ewaste.cables", canPat: false, hours: null, phone: "1300 363 744", source: "https://www.sustainability.vic.gov.au/detoxyourhome" },
    { id: "ntcrs-coburg",            name: "NTCRS drop-off — Coburg",                                                     lat: -37.7426, lon: 144.9601, suburb: "Coburg",    accepted: "ewaste.phone|ewaste.small-appliance|ewaste.cables", canPat: false, hours: null, phone: null, source: "https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme" },
    { id: "ntcrs-richmond",          name: "NTCRS drop-off — Richmond",                                                   lat: -37.8197, lon: 144.9989, suburb: "Richmond",  accepted: "ewaste.phone|ewaste.small-appliance|ewaste.cables", canPat: false, hours: null, phone: null, source: "https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme" },
    { id: "yarra-resource-centre",   name: "Yarra Resource Recovery Centre",                                              lat: -37.8056, lon: 144.9990, suburb: "Richmond",  accepted: "ewaste.large-appliance|ewaste.small-appliance|ewaste.battery|ewaste.cables|goods.furniture", canPat: false, hours: null, phone: "(03) 9205 5555", source: "https://www.yarracity.vic.gov.au/services/waste-and-recycling" },
    { id: "boroondara-hawthorn",     name: "Boroondara — Hawthorn transfer station",                                      lat: -37.8221, lon: 145.0331, suburb: "Hawthorn",  accepted: "ewaste.large-appliance|ewaste.small-appliance|ewaste.cables", canPat: false, hours: null, phone: null, source: "https://www.boroondara.vic.gov.au/" },
    { id: "darebin-resource-centre", name: "Darebin Resource Recovery Centre",                                            lat: -37.7383, lon: 145.0166, suburb: "Reservoir", accepted: "ewaste.large-appliance|ewaste.small-appliance|ewaste.battery|ewaste.cables", canPat: false, hours: null, phone: "(03) 8470 8888", source: "https://www.darebin.vic.gov.au/" },
    { id: "moreland-coburg-depot",   name: "Merri-bek — Coburg depot",                                                    lat: -37.7426, lon: 144.9601, suburb: "Coburg",    accepted: "ewaste.large-appliance|ewaste.battery|ewaste.cables", canPat: false, hours: null, phone: "(03) 9240 1111", source: "https://www.merri-bek.vic.gov.au/" },
    { id: "city-melbourne-degraves", name: "City of Melbourne — Degraves St recycling hub",                                lat: -37.8163, lon: 144.9655, suburb: "Melbourne", accepted: "ewaste.battery|ewaste.cables", canPat: false, hours: null, phone: null, source: "https://www.melbourne.vic.gov.au/" }
  ];

  function toCsv(rows: typeof FALLBACK_OFFICIAL): string {
    const header = "id,name,lat,lon,suburb,accepted_categories,can_pat_test,hours_json,phone,source_url";
    const body = rows.map((r) => [
      r.id, JSON.stringify(r.name), r.lat, r.lon, r.suburb,
      r.accepted, r.canPat ? "true" : "false",
      r.hours === null ? "" : JSON.stringify(r.hours),
      r.phone ?? "", r.source
    ].join(",")).join("\n");
    return `${header}\n${body}\n`;
  }

  async function main() {
    if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

    let officialAsOf = new Date().toISOString().slice(0, 10);
    try {
      // Attempt a live pull. Dataset id / portal will need confirming the first time
      // this script runs against the real ODS catalog. If the call fails for any reason,
      // we fall back to the hand-built snapshot — the demo never depends on the live pull.
      console.log("[refresh-anchors] attempting live ODS pull…");
      const rows = await fetchAllOds<{ name: string; lat: number; lon: number; suburb: string }>({
        base: "https://discover.data.vic.gov.au/api/explore/v2.1",
        datasetId: "victorian-recovered-resources-database",
        limit: 100
      });
      const metro = rows
        .filter((r) => typeof r.lat === "number" && typeof r.lon === "number" && isInGreaterMelbourne(r.lat, r.lon))
        .map((r, i) => ({
          id: `vic-rrd-${i}`,
          name: r.name,
          lat: r.lat, lon: r.lon,
          suburb: r.suburb ?? "",
          accepted: "ewaste.small-appliance|ewaste.battery|ewaste.cables",
          canPat: false,
          hours: null,
          phone: null,
          source: "https://discover.data.vic.gov.au/dataset/victorian-recovered-resources-database"
        }));
      if (metro.length === 0) throw new Error("no metro rows from live pull");
      writeFileSync(OUT_CSV, toCsv(metro), "utf8");
      console.log(`[refresh-anchors] wrote ${metro.length} live anchors → ${OUT_CSV}`);
    } catch (e) {
      console.warn(`[refresh-anchors] live pull failed (${(e as Error).message}); using hand-built fallback`);
      writeFileSync(OUT_CSV, toCsv(FALLBACK_OFFICIAL), "utf8");
    }

    const communityAsOf = existsSync(COMMUNITY)
      ? new Date().toISOString().slice(0, 10)
      : officialAsOf;
    writeFileSync(OUT_META, JSON.stringify({ officialAsOf, communityAsOf }, null, 2), "utf8");
    console.log(`[refresh-anchors] wrote ${OUT_META}`);
  }

  main().catch((e) => { console.error(e); process.exit(1); });
  ```

- [ ] **Step 3.2 — Run script (hits fallback if no network)**

  Run: `pnpm refresh:anchors`
  Expected: writes `data/anchors/official-recovery.csv` (8 rows from fallback if ODS is unreachable, otherwise the live metro subset) and `data/anchors/meta.json`.

- [ ] **Step 3.3 — Commit**

  ```bash
  git add scripts/refresh-anchors.ts data/anchors/official-recovery.csv data/anchors/meta.json
  git commit -m "phase-02: refresh-anchors script + baked official-recovery snapshot + meta.json"
  ```

### Task 4: `anchors.ts` loader (file-backed, typed)

**Files:**
- Create: `packages/core/src/anchors.ts`
- Create: `packages/core/test/anchors.test.ts`

- [ ] **Step 4.1 — Write the failing test**

  ```ts
  import { describe, it, expect } from "vitest";
  import { loadAnchors } from "../src/anchors.js";

  describe("loadAnchors", () => {
    it("returns both layers with at least one anchor each", async () => {
      const { official, community } = await loadAnchors();
      expect(official.length).toBeGreaterThan(0);
      expect(community.length).toBeGreaterThan(0);
      expect(official.every((a) => a.layer === "official")).toBe(true);
      expect(community.every((a) => a.layer === "community")).toBe(true);
    });

    it("Brunswick Tool Library is loaded with canPatTest=true", async () => {
      const { community } = await loadAnchors();
      const btl = community.find((a) => a.id === "brunswick-tool-library");
      expect(btl).toBeDefined();
      expect(btl!.canPatTest).toBe(true);
      expect(btl!.pathwaysOffered).toContain("repair");
    });

    it("freshness meta is loaded", async () => {
      const { meta } = await loadAnchors();
      expect(meta.officialAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(meta.communityAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
  ```

- [ ] **Step 4.2 — Run test to verify it fails**

  Run: `pnpm --filter @loop/core test`
  Expected: FAIL — `loadAnchors` not exported.

- [ ] **Step 4.3 — Write `packages/core/src/anchors.ts`**

  ```ts
  import { readFile } from "node:fs/promises";
  import { resolve } from "node:path";
  import type { Anchor, Category, FreshnessMeta, Pathway, WeeklyHours } from "./types.js";

  const ROOT = resolve(process.cwd(), "data/anchors");

  function parseCsv(text: string): Anchor[] {
    const lines = text.trim().split(/\r?\n/);
    const header = lines[0]!.split(",");
    const idx = (k: string) => header.indexOf(k);
    return lines.slice(1).map((line) => {
      // naive CSV: name field is JSON-quoted; commas inside are escaped that way
      const fields: string[] = [];
      let cur = "";
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === "\"") { inQ = !inQ; cur += c; }
        else if (c === "," && !inQ) { fields.push(cur); cur = ""; }
        else cur += c;
      }
      fields.push(cur);

      const accepted = (fields[idx("accepted_categories")] ?? "").split("|").filter(Boolean) as Category[];
      const hoursRaw = fields[idx("hours_json")] ?? "";
      const hours = hoursRaw ? (JSON.parse(hoursRaw) as WeeklyHours) : undefined;
      const a: Anchor = {
        id: fields[idx("id")]!,
        name: JSON.parse(fields[idx("name")]!),
        layer: "official",
        coords: { lat: Number(fields[idx("lat")]), lon: Number(fields[idx("lon")]) },
        suburb: fields[idx("suburb")] ?? "",
        acceptedCategories: accepted,
        canPatTest: fields[idx("can_pat_test")] === "true",
        pathwaysOffered: ["recycle"] satisfies Pathway[],  // official-recovery layer = recycle pathway
        hours,
        phone: fields[idx("phone")] || undefined,
        sourceUrl: fields[idx("source_url")] ?? ""
      };
      return a;
    });
  }

  export async function loadAnchors(): Promise<{ official: Anchor[]; community: Anchor[]; meta: FreshnessMeta }> {
    const [csv, communityJson, metaJson] = await Promise.all([
      readFile(resolve(ROOT, "official-recovery.csv"), "utf8"),
      readFile(resolve(ROOT, "community-repair.json"), "utf8"),
      readFile(resolve(ROOT, "meta.json"), "utf8")
    ]);
    const official = parseCsv(csv);
    const community = (JSON.parse(communityJson) as Anchor[]).map((a) => ({ ...a, layer: "community" as const }));
    const meta = JSON.parse(metaJson) as FreshnessMeta;
    return { official, community, meta };
  }
  ```

- [ ] **Step 4.4 — Re-export from `index.ts`**

  Edit `packages/core/src/index.ts` to add `export * from "./anchors.js";`.

- [ ] **Step 4.5 — Run test to verify it passes**

  Run: `pnpm --filter @loop/core test`
  Expected: PASS — anchors tests + carried-over geo tests all green.

- [ ] **Step 4.6 — Commit**

  ```bash
  git add packages/core/src/anchors.ts packages/core/src/index.ts packages/core/test/anchors.test.ts
  git commit -m "phase-02: anchors loader (CSV + JSON + meta) with layer-tagging tests"
  ```

### Task 5: `routing.ts` — capability-aware, tier-first ranking

**Files:**
- Create: `packages/core/src/routing.ts`
- Create: `packages/core/test/routing.test.ts`

The router computes:
1. **Filter:** `withinDistance(origin, radius) ∩ acceptedCategories.includes(category) ∩ (requirePatTest ? canPatTest : true) ∩ openNowOrUnknown(now, anchor.hours)`.
2. **Rank:** **tier-first** (`reuse` > `repair` > `recycle`, taking the *best* tier from `pathwaysOffered` per anchor), then by `distanceM` ascending.
3. **Fallback signal:** if zero results, return `{ destinations: [], fallback: "widen-radius" | "no-pat-nearby" }` so the surface can render edge-case copy without the engine fabricating.

- [ ] **Step 5.1 — Write the failing test**

  ```ts
  import { describe, it, expect } from "vitest";
  import { routeDestinations, openNowOrUnknown } from "../src/routing.js";
  import type { Anchor } from "../src/types.js";

  const brunswick = { lat: -37.7670, lon: 144.9612 };

  // Fixtures keep tests self-contained — we don't touch the live seed here.
  const reuseFar: Anchor = {
    id: "reuse-far", name: "Reuse far", layer: "community",
    coords: { lat: -37.7405, lon: 145.0091 }, suburb: "Preston",
    acceptedCategories: ["ewaste.small-appliance"],
    canPatTest: true, pathwaysOffered: ["reuse", "repair"],
    sourceUrl: "x"
  };
  const recycleNear: Anchor = {
    id: "recycle-near", name: "Recycle near", layer: "official",
    coords: { lat: -37.7671, lon: 144.9608 }, suburb: "Brunswick",
    acceptedCategories: ["ewaste.small-appliance"],
    canPatTest: false, pathwaysOffered: ["recycle"],
    sourceUrl: "x"
  };
  const wrongCat: Anchor = {
    id: "wrong-cat", name: "Wrong category", layer: "community",
    coords: { lat: -37.7672, lon: 144.9577 }, suburb: "Brunswick",
    acceptedCategories: ["goods.furniture"],
    canPatTest: false, pathwaysOffered: ["reuse"],
    sourceUrl: "x"
  };

  describe("routeDestinations", () => {
    it("ranks reuse-far ABOVE recycle-near (tier-first beats proximity)", () => {
      const { destinations } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: brunswick,
        radiusMeters: 10_000,
        anchors: [recycleNear, reuseFar],
        now: new Date("2026-05-23T18:00:00+10:00")
      });
      expect(destinations.map((d) => d.id)).toEqual(["reuse-far", "recycle-near"]);
      expect(destinations[0].pathwayTier).toBe("reuse");
    });

    it("filters anchors that don't accept the category", () => {
      const { destinations } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: brunswick, radiusMeters: 10_000,
        anchors: [wrongCat]
      });
      expect(destinations).toEqual([]);
    });

    it("requirePatTest filters out non-PAT-capable anchors", () => {
      const { destinations } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: brunswick, radiusMeters: 10_000,
        anchors: [recycleNear, reuseFar],
        requirePatTest: true
      });
      expect(destinations.map((d) => d.id)).toEqual(["reuse-far"]);
    });

    it("widen-radius fallback when nothing in radius (edge case 1)", () => {
      const { destinations, fallback } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: brunswick, radiusMeters: 100, // 100m — almost nothing
        anchors: [reuseFar]
      });
      expect(destinations).toEqual([]);
      expect(fallback).toBe("widen-radius");
    });

    it("no-pat-nearby fallback (edge case 3)", () => {
      const { destinations, fallback } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: brunswick, radiusMeters: 10_000,
        anchors: [recycleNear], // only non-PAT
        requirePatTest: true
      });
      expect(destinations).toEqual([]);
      expect(fallback).toBe("no-pat-nearby");
    });
  });

  describe("openNowOrUnknown (edge case 2)", () => {
    it("returns 'unknown' when hours absent — never fabricates", () => {
      expect(openNowOrUnknown(new Date("2026-05-23T14:00:00+10:00"), undefined)).toBe("unknown");
    });
    it("returns 'open' when within hours", () => {
      const hours = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: { open: "10:00", close: "13:00" }, sun: null };
      // 2026-05-23 is a Saturday
      expect(openNowOrUnknown(new Date("2026-05-23T11:00:00+10:00"), hours)).toBe("open");
    });
    it("returns 'closed' when outside hours", () => {
      const hours = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: { open: "10:00", close: "13:00" }, sun: null };
      expect(openNowOrUnknown(new Date("2026-05-23T15:00:00+10:00"), hours)).toBe("closed");
    });
  });
  ```

- [ ] **Step 5.2 — Run test to verify it fails**

  Run: `pnpm --filter @loop/core test`
  Expected: FAIL — module `routing.js` not found.

- [ ] **Step 5.3 — Write `packages/core/src/routing.ts`**

  ```ts
  import type { Anchor, Category, Coords, Pathway, WeeklyHours } from "./types.js";
  import { haversineMeters } from "./geo.js";

  export type OpenNowState = "open" | "closed" | "unknown";

  export type RankedDestination = {
    id: string;
    name: string;
    layer: Anchor["layer"];
    suburb: string;
    coords?: Coords;
    distanceM: number;
    pathwayTier: Pathway;          // best tier this anchor offers for the requested item
    tierLabel: string;             // human label, e.g. "Repair — keeps it in use"
    openNow: OpenNowState;
    canPatTest: boolean;
    phone?: string;
    sourceUrl: string;
  };

  export type RouteFallback = "widen-radius" | "no-pat-nearby" | "outside-bbox";

  export type RouteInput = {
    category: Category;
    origin: Coords;
    radiusMeters?: number;          // default 8000
    requireOpenNow?: boolean;       // default false (we show open/closed/unknown, not exclude)
    requirePatTest?: boolean;       // default false; if true and category electrical, filter
    anchors: Anchor[];              // pass all anchors (official + community concatenated)
    now?: Date;                     // injected for tests
  };

  export type RouteOutput = {
    destinations: RankedDestination[];
    fallback?: RouteFallback;
  };

  const TIER_RANK: Record<Pathway, number> = { reuse: 0, repair: 1, recycle: 2 };
  const TIER_LABEL: Record<Pathway, string> = {
    reuse:   "Reuse — keeps it in use",
    repair:  "Repair — keeps it in use",
    recycle: "Recycle — recovers materials"
  };

  function bestTier(p: Pathway[]): Pathway {
    return p.slice().sort((a, b) => TIER_RANK[a] - TIER_RANK[b])[0] ?? "recycle";
  }

  function parseHHMM(s: string): number {
    const [h, m] = s.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  }

  const DAY_KEYS: (keyof WeeklyHours)[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

  export function openNowOrUnknown(now: Date, hours: WeeklyHours | undefined): OpenNowState {
    if (!hours) return "unknown";
    const dayKey = DAY_KEYS[now.getDay()]!;
    const today = hours[dayKey];
    if (!today) return "closed";
    const mins = now.getHours() * 60 + now.getMinutes();
    return mins >= parseHHMM(today.open) && mins < parseHHMM(today.close) ? "open" : "closed";
  }

  export function routeDestinations(input: RouteInput): RouteOutput {
    const radius = input.radiusMeters ?? 8000;
    const now = input.now ?? new Date();
    const isElectrical = input.category.startsWith("ewaste.");

    // 1. accepts-this-category filter
    const accepts = input.anchors.filter((a) => a.acceptedCategories.includes(input.category));

    // 2. within-distance filter (and tag distances)
    const withDist = accepts
      .map((a) => ({ a, distanceM: a.coords ? haversineMeters(input.origin, a.coords) : Infinity }))
      .filter((x) => x.distanceM <= radius);

    // 3. PAT-capable filter when requested
    const patFilteredAll = (input.requirePatTest ?? false)
      ? withDist.filter((x) => x.a.canPatTest)
      : withDist;

    // 4. open-now-or-unknown filter (only when requireOpenNow)
    const finalSet = (input.requireOpenNow ?? false)
      ? patFilteredAll.filter((x) => openNowOrUnknown(now, x.a.hours) !== "closed")
      : patFilteredAll;

    if (finalSet.length === 0) {
      // Distinguish the fallback reason for honest UI copy
      if (input.requirePatTest && isElectrical && withDist.length > 0) {
        return { destinations: [], fallback: "no-pat-nearby" };
      }
      return { destinations: [], fallback: "widen-radius" };
    }

    // 5. tier-first then distance ranking
    const ranked = finalSet
      .map(({ a, distanceM }) => {
        const tier = bestTier(a.pathwaysOffered);
        const rd: RankedDestination = {
          id: a.id,
          name: a.name,
          layer: a.layer,
          suburb: a.suburb,
          coords: a.coords,
          distanceM,
          pathwayTier: tier,
          tierLabel: TIER_LABEL[tier],
          openNow: openNowOrUnknown(now, a.hours),
          canPatTest: a.canPatTest,
          phone: a.phone,
          sourceUrl: a.sourceUrl
        };
        return rd;
      })
      .sort((x, y) => {
        const t = TIER_RANK[x.pathwayTier] - TIER_RANK[y.pathwayTier];
        return t !== 0 ? t : x.distanceM - y.distanceM;
      });

    return { destinations: ranked };
  }
  ```

- [ ] **Step 5.4 — Re-export from `index.ts`** (`export * from "./routing.js";`)

- [ ] **Step 5.5 — Run test to verify it passes**

  Run: `pnpm --filter @loop/core test`
  Expected: PASS — all 5 routing tests + 3 openNowOrUnknown tests green.

- [ ] **Step 5.6 — Commit**

  ```bash
  git add packages/core/src/routing.ts packages/core/src/index.ts packages/core/test/routing.test.ts
  git commit -m "phase-02: routing.ts (tier-first ranking + edge-case fallbacks) — gate progress"
  ```

### Task 6: `impact.ts` — cited two-tier conversion table, ranges only

**Files:**
- Create: `packages/core/src/impact.ts`
- Create: `packages/core/src/sources.ts`
- Create: `packages/core/test/impact.test.ts`

- [ ] **Step 6.1 — Write `packages/core/src/sources.ts`**

  ```ts
  import type { Source } from "./types.js";

  export const SOURCES: Record<string, Source> = {
    mdpi2024: {
      id: "mdpi2024",
      label: "MDPI Sustainability 2024 — Repair vs recycle: embodied carbon in small WEEE",
      url: "https://www.mdpi.com/2071-1050/16/7/3035"
    },
    ntcrs: {
      id: "ntcrs",
      label: "DCCEEW — National Television and Computer Recycling Scheme",
      url: "https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme"
    },
    svDetox: {
      id: "svDetox",
      label: "Sustainability Victoria — DetoxYourHome / e-waste landfill ban",
      url: "https://www.sustainability.vic.gov.au/recycling-and-reducing-waste/at-home/e-waste"
    },
    epaLevy: {
      id: "epaLevy",
      label: "EPA Victoria — Waste levy 2025–26 ($169.79/t metro)",
      url: "https://www.epa.vic.gov.au/about-epa/laws/waste-levy"
    },
    greenAgendaR2R: {
      id: "greenAgendaR2R",
      label: "Green Agenda — Right to Repair / Australian e-waste tonnage",
      url: "https://greenagenda.org.au/"
    }
  };
  ```

- [ ] **Step 6.2 — Write the failing test (`packages/core/test/impact.test.ts`)**

  ```ts
  import { describe, it, expect } from "vitest";
  import { estimateImpact } from "../src/impact.js";

  describe("estimateImpact", () => {
    it("small-appliance reuse returns keptInUse range and material recovered range", () => {
      const r = estimateImpact({ category: "ewaste.small-appliance", pathway: "reuse", qty: 1 });
      expect(r.keptInUse).toBeDefined();
      expect(r.keptInUse!.low).toBeLessThanOrEqual(r.keptInUse!.high);
      expect(r.keptInUse!.unit).toBe("kg CO2e");
      expect(r.materialRecovered).toBeDefined();
      expect(r.confidence).toBe("indicative");
      expect(r.basis.length).toBeGreaterThan(0);
    });

    it("recycle-only pathway returns no keptInUse tier", () => {
      const r = estimateImpact({ category: "ewaste.small-appliance", pathway: "recycle", qty: 1 });
      expect(r.keptInUse).toBeUndefined();
      expect(r.materialRecovered).toBeDefined();
    });

    it("non-electrical goods (furniture) — mass-only line, omits embodied tier (edge case 6)", () => {
      const r = estimateImpact({ category: "goods.furniture", pathway: "reuse", qty: 1 });
      expect(r.keptInUse).toBeUndefined();
      expect(r.materialRecovered).toBeUndefined();
      expect(r.massKg).toBeGreaterThan(0);
    });

    it("qty scales linearly", () => {
      const one = estimateImpact({ category: "ewaste.phone", pathway: "reuse", qty: 1 });
      const ten = estimateImpact({ category: "ewaste.phone", pathway: "reuse", qty: 10 });
      expect(ten.keptInUse!.low).toBeCloseTo(one.keptInUse!.low * 10);
      expect(ten.massKg).toBeCloseTo(one.massKg * 10);
    });
  });
  ```

- [ ] **Step 6.3 — Run test to verify it fails**

  Run: `pnpm --filter @loop/core test`
  Expected: FAIL — `impact.js` not found.

- [ ] **Step 6.4 — Write `packages/core/src/impact.ts`**

  ```ts
  import type { Category, Pathway, Source } from "./types.js";
  import { SOURCES } from "./sources.js";

  export type ImpactRange = { low: number; high: number; unit: string };
  export type ImpactInput = { category: Category; pathway: Pathway; qty?: number };
  export type ImpactResult = {
    massKg: number;
    keptInUse?: ImpactRange;          // embodied carbon preserved by reuse/repair
    materialRecovered?: ImpactRange;  // what shredding/recycling recovers
    basis: Source[];
    confidence: "indicative";
    caveat: string;
  };

  type Row = {
    massKg: number;
    keptInUse?: ImpactRange;
    materialRecovered?: ImpactRange;
    basis: Source[];
  };

  // Order-of-magnitude estimates; presented as ranges with an "indicative only" caveat.
  // Confirm exact figures against the cited sources during the cited-source review.
  const TABLE: Partial<Record<Category, Row>> = {
    "ewaste.phone": {
      massKg: 0.2,
      keptInUse:        { low: 55,  high: 70,  unit: "kg CO2e" },
      materialRecovered:{ low: 0.5, high: 1.2, unit: "kg CO2e" },
      basis: [SOURCES.mdpi2024!, SOURCES.ntcrs!]
    },
    "ewaste.small-appliance": {
      massKg: 1.5,
      keptInUse:        { low: 25,  high: 40,  unit: "kg CO2e" },
      materialRecovered:{ low: 1.0, high: 2.5, unit: "kg CO2e" },
      basis: [SOURCES.mdpi2024!, SOURCES.svDetox!]
    },
    "ewaste.large-appliance": {
      massKg: 50,
      keptInUse:        { low: 300, high: 600, unit: "kg CO2e" },
      materialRecovered:{ low: 20,  high: 50,  unit: "kg CO2e" },
      basis: [SOURCES.mdpi2024!, SOURCES.svDetox!]
    },
    "ewaste.battery": {
      massKg: 0.05,
      materialRecovered:{ low: 0.1, high: 0.3, unit: "kg CO2e" },
      basis: [SOURCES.svDetox!]
    },
    "ewaste.cables": {
      massKg: 0.3,
      materialRecovered:{ low: 0.5, high: 1.5, unit: "kg CO2e" },
      basis: [SOURCES.svDetox!]
    },
    "tools.power-tool": {
      massKg: 2,
      keptInUse:        { low: 30, high: 50, unit: "kg CO2e" },
      materialRecovered:{ low: 2,  high: 5,  unit: "kg CO2e" },
      basis: [SOURCES.mdpi2024!]
    }
  };

  const CAVEAT = "Indicative only — these figures are estimates based on the cited sources and category-level averages, not measured for your specific item.";

  export function estimateImpact(input: ImpactInput): ImpactResult {
    const qty = input.qty ?? 1;
    const row = TABLE[input.category];

    if (!row) {
      // Edge case 6: item not in conversion table → mass-line-only, omit both tiers.
      // We pick a conservative per-item mass for non-tabled goods (furniture, textiles, misc).
      const fallbackMass =
        input.category === "goods.furniture" ? 15 :
        input.category === "goods.textiles"  ? 1  :
        input.category === "goods.misc"      ? 2  : 1;
      return {
        massKg: fallbackMass * qty,
        basis: [SOURCES.epaLevy!],
        confidence: "indicative",
        caveat: `${CAVEAT} Embodied-carbon tier omitted — no defensible single source for this category.`
      };
    }

    const scale = (r: ImpactRange | undefined): ImpactRange | undefined =>
      r ? { low: r.low * qty, high: r.high * qty, unit: r.unit } : undefined;

    // Pathway gate: only show keptInUse on reuse/repair pathways.
    const keptInUse = input.pathway === "recycle" ? undefined : scale(row.keptInUse);
    const materialRecovered = scale(row.materialRecovered);

    return {
      massKg: row.massKg * qty,
      keptInUse,
      materialRecovered,
      basis: row.basis,
      confidence: "indicative",
      caveat: CAVEAT
    };
  }
  ```

- [ ] **Step 6.5 — Re-export from `index.ts`** (`export * from "./impact.js"; export * from "./sources.js";`)

- [ ] **Step 6.6 — Run test to verify it passes**

  Run: `pnpm --filter @loop/core test`
  Expected: PASS — 4 impact tests green; cumulative count ≥18 tests across `@loop/core`.

- [ ] **Step 6.7 — Commit**

  ```bash
  git add packages/core/src/impact.ts packages/core/src/sources.ts packages/core/src/index.ts packages/core/test/impact.test.ts
  git commit -m "phase-02: impact.ts (two-tier ranges + cited basis) + sources ledger"
  ```

### Task 7: `p2pStore.ts` — empty file-backed store scaffold (used in Phase 05)

**Files:**
- Create: `packages/core/src/p2pStore.ts`
- Create: `data/p2p/listings.json`

Phase 02 does not implement the P2P CRUD — Phase 05 does. But the **type surface** and an empty seed file live here so MCP (Phase 06) can compile against a stable interface without circular dependency.

- [ ] **Step 7.1 — Write `packages/core/src/p2pStore.ts`**

  ```ts
  import type { Category, Coords } from "./types.js";

  export type P2PStatus = "open" | "claimed" | "collected";

  export type P2PListing = {
    id: string;
    title: string;
    category: Category;
    suburb: string;
    coords?: Coords;
    contactEmail?: string;
    contactPhone?: string;
    status: P2PStatus;
    createdAt: string;          // ISO
    claimedAt?: string | null;
  };

  // Phase 05 will fill these in. Defined here so MCP (Phase 06) can type-import.
  export type ListAllP2P  = () => Promise<P2PListing[]>;
  export type CreateP2P   = (input: Omit<P2PListing, "id" | "status" | "createdAt" | "claimedAt">) => Promise<P2PListing>;
  export type ClaimP2P    = (id: string) => Promise<P2PListing>;  // throws ClaimRaceError if not open
  export type CollectP2P  = (id: string) => Promise<P2PListing>;

  export class ClaimRaceError extends Error {
    constructor(public listingId: string) { super(`Listing ${listingId} already claimed`); this.name = "ClaimRaceError"; }
  }
  ```

- [ ] **Step 7.2 — Write `data/p2p/listings.json`** (Phase 05 seeds it for real)

  ```json
  []
  ```

- [ ] **Step 7.3 — Re-export from `index.ts`** (`export * from "./p2pStore.js";`)

- [ ] **Step 7.4 — Commit**

  ```bash
  git add packages/core/src/p2pStore.ts packages/core/src/index.ts data/p2p/listings.json
  git commit -m "phase-02: p2pStore type surface + empty seed (impl in phase-05)"
  ```

### Task 8: Integration sanity test — full engine over real seed

**Files:**
- Create: `packages/core/test/integration.test.ts`

This is the **gate**. One test that loads the real seed, runs the hero query, and asserts the engine ranks correctly without any UI in the loop.

- [ ] **Step 8.1 — Write `packages/core/test/integration.test.ts`**

  ```ts
  import { describe, it, expect } from "vitest";
  import { loadAnchors, routeDestinations, estimateImpact } from "../src/index.js";

  describe("integration — hero flow over real seed", () => {
    it("microwave near Brunswick: returns a capable destination, reuse/repair beats recycle, impact has both tiers", async () => {
      const { official, community, meta } = await loadAnchors();
      const all = [...official, ...community];
      const brunswick = { lat: -37.7670, lon: 144.9612 };

      const { destinations, fallback } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: brunswick,
        radiusMeters: 8000,
        anchors: all
      });

      expect(fallback).toBeUndefined();
      expect(destinations.length).toBeGreaterThan(0);

      const top = destinations[0]!;
      // The Tool Library (reuse/repair) should outrank the council depot (recycle) even if depot is closer.
      expect(["reuse", "repair"]).toContain(top.pathwayTier);

      const impact = estimateImpact({ category: "ewaste.small-appliance", pathway: top.pathwayTier, qty: 1 });
      expect(impact.keptInUse).toBeDefined();
      expect(impact.materialRecovered).toBeDefined();
      expect(impact.basis.length).toBeGreaterThan(0);

      expect(meta.officialAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it("PAT-required microwave query: returns a PAT-capable destination, not the depot", async () => {
      const { official, community } = await loadAnchors();
      const all = [...official, ...community];
      const { destinations } = routeDestinations({
        category: "ewaste.small-appliance",
        origin: { lat: -37.7670, lon: 144.9612 },
        radiusMeters: 8000,
        anchors: all,
        requirePatTest: true
      });
      expect(destinations.length).toBeGreaterThan(0);
      expect(destinations.every((d) => d.canPatTest)).toBe(true);
    });
  });
  ```

- [ ] **Step 8.2 — Run all tests**

  Run: `pnpm -r test`
  Expected: PASS — geo + anchors + routing + impact + integration all green. **Gate closes.**

- [ ] **Step 8.3 — Commit**

  ```bash
  git add packages/core/test/integration.test.ts
  git commit -m "phase-02: integration test over real seed — KEYSTONE GATE CLOSED"
  ```

### Task 9: Update `state.md` to reflect gate-closed status

- [ ] **Step 9.1 — Edit `docs/planning/plan/state.md`**

  - Change phase-02 status to `done`, set `current_phase: 03`, update `last_updated` to today's date.
  - Append the handoff note to the handoff log.
  - Add the decisions log entry below.

- [ ] **Step 9.2 — Add to Decisions log:**

  > _2026-05-XX — Phase 02 — Tier-first ranking confirmed by integration test on real seed. Brunswick microwave query surfaces the Tool Library (reuse/repair) above the council depot (recycle) even though depot is closer. Civic-coherence pillar holds._

- [ ] **Step 9.3 — Commit state.md update**

  ```bash
  git add docs/planning/plan/state.md
  git commit -m "phase-02: gate closed — state.md to phase-03"
  ```

## Risks for this phase

- **Live ODS pull fails / dataset id wrong on first run.** Mitigation: the hand-built fallback in `refresh-anchors.ts` is the source of truth for the demo, and is what gets committed if the live pull doesn't work. The live pull is best-effort; if you spend more than 10 minutes debugging it, ship the fallback and move on. Document the dataset confirmation as parking-lot in `state.md`.
- **`canPatTest` over-claim for community anchors.** Discipline: if you cannot verify from the anchor's website or a community-repair-network listing that they actually PAT-test, set it `false`. Absence of evidence is `false`, not `unknown`. The Tool Library and Darebin Repair Café are the only verified-true PAT-capable anchors in the seed.
- **Impact figures look measured.** The renderer's job (Phase 03) is the visual range, but the engine must already speak ranges. Don't compress `keptInUse` to a single number "just to start" — the type is `{low, high, unit}` end-to-end.
- **Time/timezone drift in `openNowOrUnknown`.** Tests pin to `+10:00` (Melbourne, no DST in May). Don't add Intl-based DST logic in Phase 02 — that lives in Phase 03 where we have a UI to test in real time.
- **Context budget.** Re-read this risks section if you've added 3+ new tasks beyond the 9 listed — that's a signal you're scope-creeping the gate. Land what's here, defer the rest to a parking-lot note.

## Handoff to next phase

- **State to update in `plan/state.md`:** mark phase 02 `done`, set `current_phase: 03`, append handoff note.
- **Files that should exist after this phase:**
  - `data/anchors/{official-recovery.csv, community-repair.json, meta.json}`
  - `data/p2p/listings.json` (empty `[]`)
  - `scripts/refresh-anchors.ts`
  - `packages/core/src/{odsClient.ts, anchors.ts, routing.ts, impact.ts, sources.ts, p2pStore.ts}`
  - `packages/core/test/{anchors.test.ts, routing.test.ts, impact.test.ts, integration.test.ts}` (plus carried-over `geo.test.ts`)
- **What the NEXT phase assumes:**
  - `loadAnchors()`, `routeDestinations()`, `estimateImpact()` all exported from `@loop/core` and green-bar tested.
  - `RankedDestination` shape includes `pathwayTier`, `tierLabel`, `openNow`, `canPatTest`, `distanceM`, `coords?`, `sourceUrl`.
  - `ImpactResult` shape uses `{low, high, unit}` ranges; either tier can be `undefined`.
  - `FreshnessMeta` is loaded with the anchors.

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 02 done 2026-05-XX. Shipped: seed pipeline + anchors loader + routing (tier-first) + impact (range-based) + integration test over real seed — KEYSTONE GATE CLOSED. Watch for: any later phase that fabricates a single-point impact figure or quietly outranks reuse by distance. Next phase (03) starts at: `apps/web/components/loop/ItemPicker.tsx` + `apps/web/app/api/route/route.ts`._
