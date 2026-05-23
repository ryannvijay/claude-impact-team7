---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 03
phase_slug: web-hero-list
status: not_started
depends_on: [phase-02]
estimated_tasks: 8
---

# Phase 03 — Web hero flow (list-only, no map)

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.

## Goal

Ship the load-bearing wall of the demo: a homepage with a 2-level item picker + location entry, a `POST /api/route` handler that runs the keystone engine against the seed, and a results page that renders ranked destinations as a list (no map yet — that's Phase 04) with `DestinationCard` + the full set of honesty atoms: `PathwayTierBadge`, `LayerBadge`, `OpenNowBadge`, `FreshnessStamp`, `ConfidenceRange` (for the impact receipt). Two complete user flows work end to end: (a) hero microwave near Brunswick → top result with two-tier impact receipt; (b) no-capable-destination → widen-radius fallback copy.

## Prerequisites

- **Files this phase assumes exist** *(from Phase 02):*
  - `data/anchors/{official-recovery.csv, community-repair.json, meta.json}`
  - `packages/core/src/{anchors.ts, routing.ts, impact.ts}` exporting `loadAnchors`, `routeDestinations`, `estimateImpact`, types `RankedDestination`, `ImpactResult`, `ImpactRange`, `FreshnessMeta`.
  - `apps/web/` Next 15 scaffold from Phase 01 with `Masthead`, `ThemeToggle`, broadsheet tokens.
  - `pnpm -r test` is green.
- **Decisions locked upstream:**
  - **Hero category for the demo = e-waste only.** The picker shows all three top categories, but the demo script only walks the e-waste path. Tools/appliances + goods work but aren't rehearsed.
  - **Default origin = Brunswick** (`-37.7670, 144.9612`). The picker also accepts a typed suburb, geocoded server-side.
  - **List-only this phase.** No `EvidenceMap` here — the results column is a typographic list. The Phase 04 map is added on top later. This keeps the load-bearing wall small.
  - **Impact figure renders as a range, not a single number.** `ConfidenceRange` atom shows "≈ 25–40 kg CO₂e" with an "estimate" caveat baked into the figure's visual weight, not tucked below.
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §2 (user stories 1, 2; features 1, 2, 4, 4a, 5), §3 (Aesthetic Concept), §4 (API Design)
  - `docs/planning/plan/phases/phase-02-keystone-engine.md` (engine API the surface consumes)
  - `../claude-impact-lab/apps/web/components/ArticleColumn.tsx` (broadsheet article-column pattern to fork)

## Success Criteria (Definition of Done for this phase)

- [ ] `POST /api/route` accepts `{ category, location, radiusMeters?, requireOpenNow?, requirePatTest? }`. Geocodes a string `location.address` server-side if present, or uses `location.lat/lon` directly. Returns `{ destinations, query, fallback?, dataAsOf }`. Returns `422 { error, suggestion: "Brunswick" }` on geocode failure or out-of-bbox.
- [ ] `GET /api/impact?category=&pathway=&qty=` returns the `ImpactResult` JSON.
- [ ] Homepage (`/`) renders the masthead + a 2-level `ItemPicker` + suburb input. Submitting routes to `/route?cat=…&loc=…`.
- [ ] Results page (`/route`) renders the query echo, a `FreshnessStamp` ("data as of YYYY-MM-DD"), a sources/legend strip, and a ranked list of `DestinationCard`s.
- [ ] The top `DestinationCard` shows: name, suburb, distance (m → km), `PathwayTierBadge` (reuse / repair / recycle, colour-tagged), `LayerBadge` (official / community), `OpenNowBadge` (open / closed / "hours unknown — call to confirm" with `tel:` link), a one-line `curatedNote` if present, and a "Confirm capability with the venue before you go" nudge.
- [ ] Clicking the top result expands an `ImpactReceipt` showing two tiers as ranges with an "indicative only" caveat and a sources line.
- [ ] **No-capable-destination flow:** picking a category with no anchor in a tight radius shows a "widen radius" link + "accepts donations" fallback + call-to-confirm copy. Never an empty dead-end.
- [ ] Both `morning` and `evening` themes render with adequate contrast (formal AA QA happens in Phase 07).
- [ ] `pnpm -r test` still green (Phase 02 tests carried through). A new unit test covers the API route's 422 branch.

## Tasks

### Task 1: API — `POST /api/route`

**Files:**
- Create: `apps/web/app/api/route/route.ts`
- Create: `apps/web/app/api/route/route.test.ts`

- [ ] **Step 1.1 — Write the failing test**

  ```ts
  import { describe, it, expect } from "vitest";
  import { POST } from "./route";

  function makeReq(body: unknown): Request {
    return new Request("http://localhost/api/route", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
  }

  describe("POST /api/route", () => {
    it("returns 422 when address is outside Greater Melbourne", async () => {
      const res = await POST(makeReq({ category: "ewaste.small-appliance", location: { lat: -33.87, lon: 151.21 } }));
      expect(res.status).toBe(422);
      const json = await res.json();
      expect(json.suggestion).toBe("Brunswick");
    });

    it("returns ranked destinations for the Brunswick microwave query", async () => {
      const res = await POST(makeReq({
        category: "ewaste.small-appliance",
        location: { lat: -37.7670, lon: 144.9612 },
        radiusMeters: 8000
      }));
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.destinations.length).toBeGreaterThan(0);
      expect(json.dataAsOf.officialAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(["reuse", "repair"]).toContain(json.destinations[0].pathwayTier);
    });
  });
  ```

- [ ] **Step 1.2 — Run test to verify it fails**

  Run: `pnpm --filter @loop/web test` (configure vitest in `apps/web` if not yet — add `"test": "vitest run"` to `apps/web/package.json` and a minimal `vitest.config.ts` if needed).
  Expected: FAIL — `./route` doesn't exist.

- [ ] **Step 1.3 — Write `apps/web/app/api/route/route.ts`**

  ```ts
  import { NextResponse } from "next/server";
  import {
    loadAnchors, routeDestinations, geocode, isInGreaterMelbourne,
    type Category, type Coords
  } from "@loop/core";

  type Body = {
    category: Category;
    location: { address?: string; lat?: number; lon?: number };
    radiusMeters?: number;
    requireOpenNow?: boolean;
    requirePatTest?: boolean;
  };

  async function resolveOrigin(loc: Body["location"]): Promise<Coords | { error: string }> {
    if (typeof loc.lat === "number" && typeof loc.lon === "number") {
      if (!isInGreaterMelbourne(loc.lat, loc.lon)) return { error: "Location outside Greater Melbourne" };
      return { lat: loc.lat, lon: loc.lon };
    }
    if (loc.address) {
      try {
        const g = await geocode(loc.address);
        if (!isInGreaterMelbourne(g.lat, g.lon)) return { error: "Address outside Greater Melbourne" };
        return { lat: g.lat, lon: g.lon };
      } catch (e) {
        return { error: `Could not geocode "${loc.address}"` };
      }
    }
    return { error: "Provide either address or lat/lon" };
  }

  export async function POST(req: Request) {
    const body = (await req.json()) as Body;
    const origin = await resolveOrigin(body.location);
    if ("error" in origin) {
      return NextResponse.json({ error: origin.error, suggestion: "Brunswick" }, { status: 422 });
    }

    const { official, community, meta } = await loadAnchors();
    const all = [...official, ...community];
    const result = routeDestinations({
      category: body.category,
      origin,
      radiusMeters: body.radiusMeters ?? 8000,
      requireOpenNow: body.requireOpenNow,
      requirePatTest: body.requirePatTest,
      anchors: all
    });

    return NextResponse.json({
      destinations: result.destinations,
      fallback: result.fallback,
      query: { category: body.category, origin, radiusMeters: body.radiusMeters ?? 8000 },
      dataAsOf: meta
    });
  }
  ```

- [ ] **Step 1.4 — Run test to verify it passes**

  Run: `pnpm --filter @loop/web test`
  Expected: PASS.

- [ ] **Step 1.5 — Commit**

  ```bash
  git add apps/web/app/api/route apps/web/package.json apps/web/vitest.config.ts
  git commit -m "phase-03: POST /api/route with 422 out-of-bbox branch + green test"
  ```

### Task 2: API — `GET /api/impact` and `GET /api/anchors`

**Files:**
- Create: `apps/web/app/api/impact/route.ts`
- Create: `apps/web/app/api/anchors/route.ts`

- [ ] **Step 2.1 — `apps/web/app/api/impact/route.ts`**

  ```ts
  import { NextResponse } from "next/server";
  import { estimateImpact, type Category, type Pathway } from "@loop/core";

  export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") as Category | null;
    const pathway = searchParams.get("pathway") as Pathway | null;
    const qty = Number(searchParams.get("qty") ?? "1");
    if (!category || !pathway) {
      return NextResponse.json({ error: "category and pathway required" }, { status: 400 });
    }
    const result = estimateImpact({ category, pathway, qty });
    return NextResponse.json(result);
  }
  ```

- [ ] **Step 2.2 — `apps/web/app/api/anchors/route.ts`**

  ```ts
  import { NextResponse } from "next/server";
  import { loadAnchors } from "@loop/core";

  export async function GET() {
    const { official, community, meta } = await loadAnchors();
    return NextResponse.json({ official, community, meta });
  }
  ```

- [ ] **Step 2.3 — Commit**

  ```bash
  git add apps/web/app/api/impact apps/web/app/api/anchors
  git commit -m "phase-03: GET /api/impact + GET /api/anchors"
  ```

### Task 3: Atoms — `LayerBadge`, `PathwayTierBadge`, `OpenNowBadge`, `FreshnessStamp`, `ConfidenceRange`, `EstimateCaveat`

**Files:**
- Create: `apps/web/components/loop/atoms/LayerBadge.tsx` + `.module.css`
- Create: `apps/web/components/loop/atoms/PathwayTierBadge.tsx` + `.module.css`
- Create: `apps/web/components/loop/atoms/OpenNowBadge.tsx` + `.module.css`
- Create: `apps/web/components/loop/atoms/FreshnessStamp.tsx` + `.module.css`
- Create: `apps/web/components/loop/atoms/ConfidenceRange.tsx` + `.module.css`
- Create: `apps/web/components/loop/atoms/EstimateCaveat.tsx` + `.module.css`

Each atom is a small typed function component. Write them all in one commit — they're tiny and tightly coupled by the design tokens.

- [ ] **Step 3.1 — `LayerBadge.tsx`**

  ```tsx
  import styles from "./LayerBadge.module.css";

  export function LayerBadge({ layer }: { layer: "official" | "community" }) {
    const label = layer === "official" ? "Official recovery" : "Community repair";
    return <span className={`${styles.badge} ${styles[layer]}`} aria-label={`${label} layer`}>{label}</span>;
  }
  ```

  ```css
  /* LayerBadge.module.css */
  .badge { font-family: var(--font-plex-mono); font-size: 0.68rem; letter-spacing: 0.08em; text-transform: uppercase; padding: 0.18rem 0.45rem; border: 1px solid var(--rule); border-radius: 2px; }
  .official  { color: var(--ink); border-color: var(--ink-muted); background: var(--paper-soft); }
  .community { color: var(--recovery-green); border-color: var(--recovery-green); background: transparent; }
  ```

- [ ] **Step 3.2 — `PathwayTierBadge.tsx`**

  ```tsx
  import styles from "./PathwayTierBadge.module.css";

  type Tier = "reuse" | "repair" | "recycle";
  const LABEL: Record<Tier, string> = {
    reuse:   "Reuse — keeps it in use",
    repair:  "Repair — keeps it in use",
    recycle: "Recycle — recovers materials"
  };

  export function PathwayTierBadge({ tier }: { tier: Tier }) {
    return <span className={`${styles.tier} ${styles[tier]}`}>{LABEL[tier]}</span>;
  }
  ```

  ```css
  .tier { font-family: var(--font-fraunces); font-weight: 500; font-size: 0.82rem; padding: 0.2rem 0.5rem; border-left: 3px solid currentColor; }
  .reuse, .repair { color: var(--recovery-green); }
  .recycle { color: var(--ink-muted); }
  ```

- [ ] **Step 3.3 — `OpenNowBadge.tsx`**

  ```tsx
  import styles from "./OpenNowBadge.module.css";

  type State = "open" | "closed" | "unknown";

  export function OpenNowBadge({ state, phone }: { state: State; phone?: string }) {
    if (state === "open")   return <span className={`${styles.dot} ${styles.open}`}>Open now</span>;
    if (state === "closed") return <span className={`${styles.dot} ${styles.closed}`}>Closed</span>;
    return (
      <span className={`${styles.dot} ${styles.unknown}`}>
        Hours unknown — {phone ? <a href={`tel:${phone}`}>call to confirm</a> : "call to confirm"}
      </span>
    );
  }
  ```

  ```css
  .dot { font-family: var(--font-plex-mono); font-size: 0.72rem; }
  .dot::before { content: ""; display: inline-block; width: 0.5rem; height: 0.5rem; border-radius: 50%; margin-right: 0.4rem; vertical-align: 0.05em; }
  .open::before     { background: var(--recovery-green); }
  .closed::before   { background: var(--ink-muted); }
  .unknown::before  { background: var(--loop-orange); }
  .dot a { color: inherit; text-decoration: underline; }
  ```

- [ ] **Step 3.4 — `FreshnessStamp.tsx`**

  ```tsx
  import styles from "./FreshnessStamp.module.css";

  export function FreshnessStamp({ officialAsOf, communityAsOf }: { officialAsOf: string; communityAsOf: string }) {
    return (
      <p className={styles.stamp} aria-label="Data freshness">
        Data as of <time dateTime={officialAsOf}>{officialAsOf}</time> (official) ·
        <time dateTime={communityAsOf}> {communityAsOf}</time> (community). Snapshot — confirm with the venue before you go.
      </p>
    );
  }
  ```

  ```css
  .stamp { font-family: var(--font-plex-mono); font-size: 0.72rem; color: var(--ink-muted); border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule); padding: 0.4rem 0; margin: 0.6rem 0; }
  ```

- [ ] **Step 3.5 — `ConfidenceRange.tsx`** (the load-bearing honesty atom for the impact figure)

  ```tsx
  import styles from "./ConfidenceRange.module.css";

  export function ConfidenceRange({ low, high, unit, label }: { low: number; high: number; unit: string; label: string }) {
    const same = Math.abs(high - low) < 1e-6;
    return (
      <div className={styles.range}>
        <div className={styles.label}>{label}</div>
        <div className={styles.figure}>
          ≈ <span className={styles.num}>{same ? low.toFixed(0) : `${low.toFixed(0)}–${high.toFixed(0)}`}</span>
          <span className={styles.unit}>{unit}</span>
        </div>
        <div className={styles.caveat}>estimate</div>
      </div>
    );
  }
  ```

  ```css
  .range { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.6rem 0.8rem; border-left: 4px solid var(--accent-2); background: var(--paper-soft); }
  .label  { font-family: var(--font-plex-mono); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ink-muted); }
  .figure { font-family: var(--font-fraunces); font-size: 1.7rem; font-weight: 500; color: var(--ink); }
  .num    { font-family: var(--font-plex-mono); font-feature-settings: "tnum"; }
  .unit   { font-family: var(--font-plex-mono); font-size: 0.9rem; color: var(--ink-muted); margin-left: 0.35rem; }
  .caveat { font-family: var(--font-plex-mono); font-size: 0.66rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--loop-orange); }
  ```

- [ ] **Step 3.6 — `EstimateCaveat.tsx`**

  ```tsx
  import styles from "./EstimateCaveat.module.css";

  export function EstimateCaveat({ text }: { text: string }) {
    return <p className={styles.caveat}>{text}</p>;
  }
  ```

  ```css
  .caveat { font-family: var(--font-plex-mono); font-size: 0.74rem; color: var(--ink-muted); border-left: 2px solid var(--loop-orange); padding-left: 0.6rem; margin: 0.5rem 0; }
  ```

- [ ] **Step 3.7 — Commit**

  ```bash
  git add apps/web/components/loop/atoms
  git commit -m "phase-03: honesty atoms (LayerBadge, PathwayTierBadge, OpenNowBadge, FreshnessStamp, ConfidenceRange, EstimateCaveat)"
  ```

### Task 4: `ItemPicker` (2-level) — homepage

**Files:**
- Create: `apps/web/components/loop/ItemPicker.tsx` + `.module.css`
- Modify: `apps/web/app/page.tsx`

- [ ] **Step 4.1 — `ItemPicker.tsx`**

  ```tsx
  "use client";
  import { useState } from "react";
  import { useRouter } from "next/navigation";
  import { TAXONOMY, type Category, type CategoryTop } from "@loop/core";
  import styles from "./ItemPicker.module.css";

  export function ItemPicker() {
    const router = useRouter();
    const [top, setTop] = useState<CategoryTop | null>(null);
    const [leaf, setLeaf] = useState<Category | null>(null);
    const [suburb, setSuburb] = useState("Brunswick");

    function submit(e: React.FormEvent) {
      e.preventDefault();
      if (!leaf) return;
      router.push(`/route?cat=${encodeURIComponent(leaf)}&loc=${encodeURIComponent(suburb)}`);
    }

    return (
      <form className={styles.form} onSubmit={submit}>
        <fieldset className={styles.tops}>
          <legend>What do you have?</legend>
          {(Object.keys(TAXONOMY) as CategoryTop[]).map((k) => (
            <button
              type="button"
              key={k}
              className={`${styles.topBtn} ${top === k ? styles.topActive : ""} ${TAXONOMY[k].hero ? styles.hero : ""}`}
              onClick={() => { setTop(k); setLeaf(null); }}
            >
              {TAXONOMY[k].label}
              {TAXONOMY[k].hero && <span className={styles.heroTag}>Hero</span>}
            </button>
          ))}
        </fieldset>

        {top && (
          <fieldset className={styles.leaves}>
            <legend>Pick a type</legend>
            {TAXONOMY[top].leaves.map((l) => (
              <label key={l.value} className={`${styles.leafLabel} ${leaf === l.value ? styles.leafActive : ""}`}>
                <input
                  type="radio"
                  name="leaf"
                  value={l.value}
                  checked={leaf === l.value}
                  onChange={() => setLeaf(l.value)}
                />
                {l.label}
              </label>
            ))}
          </fieldset>
        )}

        <label className={styles.suburb}>
          Where are you?
          <input
            type="text"
            value={suburb}
            onChange={(e) => setSuburb(e.target.value)}
            placeholder="Brunswick"
          />
        </label>

        <button type="submit" className={styles.submit} disabled={!leaf}>
          Find the nearest reuse path →
        </button>
      </form>
    );
  }
  ```

- [ ] **Step 4.2 — `ItemPicker.module.css`**

  ```css
  .form { display: flex; flex-direction: column; gap: 1.5rem; margin-top: 2rem; }
  fieldset { border: none; padding: 0; margin: 0; }
  legend { font-family: var(--font-fraunces); font-size: 1.05rem; font-weight: 500; margin-bottom: 0.6rem; }

  .tops { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.6rem; }
  .topBtn { font-family: var(--font-fraunces); font-size: 1rem; padding: 0.8rem 1rem; border: 1px solid var(--rule); background: var(--paper); color: var(--ink); cursor: pointer; text-align: left; position: relative; }
  .topBtn:hover { border-color: var(--accent); }
  .topActive { border-color: var(--accent); border-width: 2px; }
  .hero .heroTag { display: inline-block; margin-left: 0.6rem; font-family: var(--font-plex-mono); font-size: 0.62rem; padding: 0.1rem 0.35rem; background: var(--loop-orange); color: white; }

  .leaves { display: flex; flex-direction: column; gap: 0.4rem; padding-left: 1rem; border-left: 2px solid var(--accent); }
  .leafLabel { font-family: var(--font-newsreader); font-size: 1rem; cursor: pointer; padding: 0.3rem 0; display: flex; gap: 0.5rem; align-items: center; }
  .leafActive { color: var(--accent); }

  .suburb { font-family: var(--font-fraunces); font-size: 1rem; display: flex; flex-direction: column; gap: 0.4rem; }
  .suburb input { font-family: var(--font-newsreader); font-size: 1.05rem; padding: 0.6rem 0.8rem; border: 1px solid var(--rule); background: var(--paper); color: var(--ink); }
  .suburb input:focus { outline: 2px solid var(--accent); }

  .submit { font-family: var(--font-fraunces); font-size: 1.05rem; padding: 0.9rem 1.2rem; background: var(--accent); color: white; border: none; cursor: pointer; align-self: flex-start; }
  .submit:disabled { opacity: 0.4; cursor: not-allowed; }
  ```

- [ ] **Step 4.3 — Update `apps/web/app/page.tsx`** to render `<ItemPicker />` in place of the placeholder paragraph.

  ```tsx
  import styles from "./page.module.css";
  import { Masthead } from "@/components/broadsheet/Masthead";
  import { ItemPicker } from "@/components/loop/ItemPicker";

  export default function HomePage() {
    return (
      <main className={styles.main}>
        <Masthead />
        <p className={styles.lede}>
          <span className={styles.dropcap}>I</span>ntercept the moment of disposal. The Loop maps Greater Melbourne&rsquo;s
          repair, reuse, and recovery ecosystem so the nearest capable place is one tap away.
        </p>
        <ItemPicker />
      </main>
    );
  }
  ```

- [ ] **Step 4.4 — Commit**

  ```bash
  git add apps/web/components/loop/ItemPicker.tsx apps/web/components/loop/ItemPicker.module.css apps/web/app/page.tsx
  git commit -m "phase-03: ItemPicker (2-level, hero-tagged) + homepage wired"
  ```

### Task 5: `DestinationCard` molecule

**Files:**
- Create: `apps/web/components/loop/DestinationCard.tsx` + `.module.css`

- [ ] **Step 5.1 — `DestinationCard.tsx`**

  ```tsx
  import { LayerBadge } from "./atoms/LayerBadge";
  import { PathwayTierBadge } from "./atoms/PathwayTierBadge";
  import { OpenNowBadge } from "./atoms/OpenNowBadge";
  import styles from "./DestinationCard.module.css";

  type Props = {
    rank: number;
    name: string;
    suburb: string;
    distanceM: number;
    pathwayTier: "reuse" | "repair" | "recycle";
    layer: "official" | "community";
    openNow: "open" | "closed" | "unknown";
    canPatTest: boolean;
    phone?: string;
    sourceUrl: string;
    onExpand?: () => void;
    expanded?: boolean;
  };

  export function DestinationCard(p: Props) {
    const km = (p.distanceM / 1000).toFixed(p.distanceM < 1000 ? 2 : 1);
    return (
      <article className={`${styles.card} ${p.rank === 1 ? styles.top : ""}`}>
        <div className={styles.rankRule}><span className={styles.rank}>{String(p.rank).padStart(2, "0")}</span></div>
        <div className={styles.body}>
          <header className={styles.head}>
            <h3 className={styles.name}>{p.name}</h3>
            <div className={styles.meta}>
              <span className={styles.suburb}>{p.suburb}</span>
              <span className={styles.dot}>·</span>
              <span className={styles.distance}>{km} km</span>
            </div>
          </header>
          <div className={styles.badges}>
            <PathwayTierBadge tier={p.pathwayTier} />
            <LayerBadge layer={p.layer} />
            <OpenNowBadge state={p.openNow} phone={p.phone} />
            {p.canPatTest && <span className={styles.pat}>PAT-capable in principle</span>}
          </div>
          <p className={styles.nudge}>Confirm capability with the venue before you go.</p>
          <div className={styles.actions}>
            {p.phone && <a href={`tel:${p.phone}`} className={styles.btn}>Call</a>}
            <a href={p.sourceUrl} target="_blank" rel="noreferrer" className={styles.btn}>Details</a>
            <button type="button" className={styles.btn} onClick={p.onExpand}>{p.expanded ? "Hide impact" : "See impact"}</button>
          </div>
        </div>
      </article>
    );
  }
  ```

- [ ] **Step 5.2 — `DestinationCard.module.css`**

  ```css
  .card { display: grid; grid-template-columns: 4rem 1fr; gap: 1rem; padding: 1.25rem 0; border-bottom: 1px solid var(--rule); }
  .top  { border-top: 4px solid var(--accent); padding-top: 1.25rem; }
  .rankRule { font-family: var(--font-fraunces); font-weight: 580; font-size: 2rem; color: var(--ink-muted); }
  .name { font-family: var(--font-fraunces); font-size: 1.4rem; margin: 0 0 0.2rem; }
  .meta { font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--ink-muted); }
  .dot { padding: 0 0.4rem; }
  .badges { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.6rem 0; align-items: baseline; }
  .pat { font-family: var(--font-plex-mono); font-size: 0.68rem; color: var(--recovery-green); border: 1px solid var(--recovery-green); padding: 0.15rem 0.4rem; }
  .nudge { font-family: var(--font-newsreader); font-style: italic; font-size: 0.88rem; color: var(--ink-muted); margin: 0.4rem 0; }
  .actions { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
  .btn { font-family: var(--font-plex-mono); font-size: 0.78rem; padding: 0.4rem 0.7rem; border: 1px solid var(--rule); background: var(--paper); color: var(--ink); cursor: pointer; text-decoration: none; }
  .btn:hover { border-color: var(--accent); color: var(--accent); }
  ```

- [ ] **Step 5.3 — Commit**

  ```bash
  git add apps/web/components/loop/DestinationCard.tsx apps/web/components/loop/DestinationCard.module.css
  git commit -m "phase-03: DestinationCard molecule (rank rule, badges, nudge, actions)"
  ```

### Task 6: `ImpactReceipt` molecule

**Files:**
- Create: `apps/web/components/loop/ImpactReceipt.tsx` + `.module.css`

- [ ] **Step 6.1 — `ImpactReceipt.tsx`**

  ```tsx
  "use client";
  import { useEffect, useState } from "react";
  import { ConfidenceRange } from "./atoms/ConfidenceRange";
  import { EstimateCaveat } from "./atoms/EstimateCaveat";
  import styles from "./ImpactReceipt.module.css";

  type ImpactResult = {
    massKg: number;
    keptInUse?: { low: number; high: number; unit: string };
    materialRecovered?: { low: number; high: number; unit: string };
    basis: { id: string; label: string; url: string }[];
    confidence: "indicative";
    caveat: string;
  };

  export function ImpactReceipt({ category, pathway, qty = 1 }: { category: string; pathway: string; qty?: number }) {
    const [data, setData] = useState<ImpactResult | null>(null);
    useEffect(() => {
      fetch(`/api/impact?category=${category}&pathway=${pathway}&qty=${qty}`)
        .then((r) => r.json())
        .then(setData)
        .catch(() => setData(null));
    }, [category, pathway, qty]);

    if (!data) return <p className={styles.loading}>Impact estimate loading…</p>;

    return (
      <section className={styles.receipt} aria-label="Impact receipt">
        <div className={styles.sealRow}>
          <span className={styles.seal}>○</span>
          <h4 className={styles.title}>Impact receipt</h4>
        </div>
        <div className={styles.ranges}>
          {data.keptInUse && (
            <ConfidenceRange
              label="Kept in use (embodied carbon preserved)"
              low={data.keptInUse.low} high={data.keptInUse.high} unit={data.keptInUse.unit}
            />
          )}
          {data.materialRecovered && (
            <ConfidenceRange
              label="Material recovered (recycling pathway)"
              low={data.materialRecovered.low} high={data.materialRecovered.high} unit={data.materialRecovered.unit}
            />
          )}
          {!data.keptInUse && !data.materialRecovered && (
            <p className={styles.mass}>
              Mass diverted: <strong>≈ {data.massKg.toFixed(1)} kg</strong> (no embodied-carbon source for this category)
            </p>
          )}
        </div>
        <EstimateCaveat text={data.caveat} />
        <ul className={styles.sources}>
          {data.basis.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  ```

- [ ] **Step 6.2 — `ImpactReceipt.module.css`**

  ```css
  .receipt { border: 1px solid var(--rule); padding: 1rem 1.2rem; margin-top: 0.8rem; background: var(--paper-soft); position: relative; }
  .sealRow { display: flex; align-items: center; gap: 0.6rem; }
  .seal { font-size: 1.4rem; color: var(--recovery-green); }
  .title { font-family: var(--font-fraunces); font-weight: 500; font-size: 1.1rem; margin: 0; }
  .ranges { display: flex; flex-direction: column; gap: 0.6rem; margin: 0.8rem 0; }
  .mass { font-family: var(--font-newsreader); font-size: 1rem; }
  .sources { font-family: var(--font-plex-mono); font-size: 0.72rem; padding-left: 1.1rem; margin-top: 0.6rem; }
  .sources a { color: var(--ink); }
  .loading { font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--ink-muted); }
  ```

- [ ] **Step 6.3 — Commit**

  ```bash
  git add apps/web/components/loop/ImpactReceipt.tsx apps/web/components/loop/ImpactReceipt.module.css
  git commit -m "phase-03: ImpactReceipt molecule (two-tier ranges + sources)"
  ```

### Task 7: `ResultsColumn` organism + `/route` page

**Files:**
- Create: `apps/web/components/loop/ResultsColumn.tsx` + `.module.css`
- Create: `apps/web/app/route/page.tsx` + `apps/web/app/route/page.module.css`

The `/route` page is a Server Component that:

1. Reads `cat` and `loc` from `searchParams`.
2. Internally calls the engine via `loadAnchors()` + `routeDestinations()` (NOT through the `/api/route` HTTP loop — avoid a self-fetch on the server). This is a Next 15 idiom.
3. Renders the `FreshnessStamp`, intro, and the `ResultsColumn`.

- [ ] **Step 7.1 — `ResultsColumn.tsx`**

  ```tsx
  "use client";
  import { useState } from "react";
  import { DestinationCard } from "./DestinationCard";
  import { ImpactReceipt } from "./ImpactReceipt";
  import styles from "./ResultsColumn.module.css";

  type Dest = {
    id: string; name: string; suburb: string; distanceM: number;
    pathwayTier: "reuse" | "repair" | "recycle";
    layer: "official" | "community";
    openNow: "open" | "closed" | "unknown";
    canPatTest: boolean; phone?: string; sourceUrl: string;
  };

  export function ResultsColumn({ destinations, category, fallback }: { destinations: Dest[]; category: string; fallback?: string }) {
    const [openId, setOpenId] = useState<string | null>(destinations[0]?.id ?? null);

    if (destinations.length === 0) {
      const message =
        fallback === "no-pat-nearby"
          ? "No PAT-capable destination in range. The nearest *official recovery* point can still take this item on the recycle pathway — confirm before you go."
          : "Nothing capable in this radius. Try widening the search, or use the nearest place that accepts donations and confirm by phone first.";
      return (
        <div className={styles.empty}>
          <h3>No capable destination found</h3>
          <p>{message}</p>
          <a href="/" className={styles.cta}>Try again</a>
        </div>
      );
    }

    return (
      <div className={styles.col}>
        {destinations.map((d, i) => (
          <div key={d.id}>
            <DestinationCard
              rank={i + 1}
              {...d}
              expanded={openId === d.id}
              onExpand={() => setOpenId(openId === d.id ? null : d.id)}
            />
            {openId === d.id && <ImpactReceipt category={category} pathway={d.pathwayTier} qty={1} />}
          </div>
        ))}
      </div>
    );
  }
  ```

  ```css
  /* ResultsColumn.module.css */
  .col { display: flex; flex-direction: column; }
  .empty { border-left: 4px solid var(--loop-orange); padding: 1rem 1.2rem; background: var(--paper-soft); }
  .empty h3 { font-family: var(--font-fraunces); margin: 0 0 0.4rem; }
  .empty p  { font-family: var(--font-newsreader); margin: 0 0 0.8rem; }
  .cta      { font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--accent); text-decoration: underline; }
  ```

- [ ] **Step 7.2 — `apps/web/app/route/page.tsx`**

  ```tsx
  import { loadAnchors, routeDestinations, geocode, isInGreaterMelbourne, type Category } from "@loop/core";
  import { Masthead } from "@/components/broadsheet/Masthead";
  import { FreshnessStamp } from "@/components/loop/atoms/FreshnessStamp";
  import { ResultsColumn } from "@/components/loop/ResultsColumn";
  import styles from "./page.module.css";

  export const dynamic = "force-dynamic";

  async function resolveOrigin(loc: string) {
    if (loc.toLowerCase().trim() === "brunswick") return { lat: -37.7670, lon: 144.9612 };
    try {
      const g = await geocode(loc);
      if (!isInGreaterMelbourne(g.lat, g.lon)) return null;
      return { lat: g.lat, lon: g.lon };
    } catch {
      return null;
    }
  }

  export default async function RoutePage({ searchParams }: { searchParams: Promise<{ cat?: string; loc?: string }> }) {
    const sp = await searchParams;
    const cat = (sp.cat ?? "ewaste.small-appliance") as Category;
    const loc = sp.loc ?? "Brunswick";
    const origin = await resolveOrigin(loc);

    if (!origin) {
      return (
        <main className={styles.main}>
          <Masthead />
          <section className={styles.error}>
            <h2>That address didn&rsquo;t resolve inside Greater Melbourne.</h2>
            <p>Try <a href="/route?cat={cat}&loc=Brunswick">Brunswick</a> or return to the picker.</p>
          </section>
        </main>
      );
    }

    const { official, community, meta } = await loadAnchors();
    const { destinations, fallback } = routeDestinations({
      category: cat,
      origin,
      radiusMeters: 8000,
      anchors: [...official, ...community]
    });

    return (
      <main className={styles.main}>
        <Masthead />
        <section className={styles.queryEcho}>
          <h2 className={styles.h2}>{loc} — capable destinations for <em>{cat}</em></h2>
          <FreshnessStamp officialAsOf={meta.officialAsOf} communityAsOf={meta.communityAsOf} />
          <p className={styles.legend}>
            Ranked <strong>reuse / repair first</strong>, then by distance. Capability shown is <em>capable-in-principle</em> — confirm with the venue before you go.
          </p>
        </section>
        <ResultsColumn destinations={destinations} category={cat} fallback={fallback} />
      </main>
    );
  }
  ```

- [ ] **Step 7.3 — `apps/web/app/route/page.module.css`**

  ```css
  .main { max-width: 72ch; margin: 0 auto; padding: 2rem 1.5rem 4rem; }
  .queryEcho { margin: 1.5rem 0 1rem; }
  .h2 { font-family: var(--font-fraunces); font-weight: 500; font-size: 1.6rem; margin: 0 0 0.4rem; }
  .h2 em { font-family: var(--font-plex-mono); font-style: normal; font-size: 1rem; color: var(--ink-muted); }
  .legend { font-family: var(--font-newsreader); font-size: 1rem; line-height: 1.5; color: var(--ink-muted); margin: 0.6rem 0; }
  .error { padding: 1rem; border-left: 4px solid var(--loop-orange); margin-top: 1rem; }
  ```

- [ ] **Step 7.4 — Commit**

  ```bash
  git add apps/web/components/loop/ResultsColumn.tsx apps/web/components/loop/ResultsColumn.module.css apps/web/app/route
  git commit -m "phase-03: /route page + ResultsColumn (ranked list + fallback copy)"
  ```

### Task 8: End-to-end smoke + walk both flows

- [ ] **Step 8.1 — Run all tests**

  Run: `pnpm -r test`
  Expected: all carried tests + new `route` API test green.

- [ ] **Step 8.2 — Boot the web app**

  Run: `pnpm --filter @loop/web dev`

- [ ] **Step 8.3 — Walk Flow A (hero microwave)**

  1. Visit `http://localhost:3000`.
  2. Pick **E-waste / electricals → Small appliance (kettle / toaster)**, suburb = Brunswick.
  3. Submit.
  4. Verify: `/route` shows results sorted with reuse/repair on top. Brunswick Tool Library or Darebin Repair Café (whichever is closer that's reuse/repair) should be rank #1.
  5. Expand rank #1. The `ImpactReceipt` shows two ranges: `Kept in use ≈ 25–40 kg CO₂e` and `Material recovered ≈ 1.0–2.5 kg CO₂e`, both labelled "estimate", with sources beneath.

- [ ] **Step 8.4 — Walk Flow B (no-capable fallback)**

  1. Hard-code a tighter radius temporarily by visiting `/route?cat=tools.power-tool&loc=Brunswick&r=200` *(if you add a `r` URL param — optional; otherwise just pick a category with no anchor coverage, e.g. `goods.textiles` then visit a far suburb)*.
  2. Verify: the empty-state copy renders (no dead-end), with the "Try again" link.

- [ ] **Step 8.5 — Theme flip QA**

  Toggle the masthead theme. Verify both Flow A and Flow B remain legible.

- [ ] **Step 8.6 — Commit any fixes**

  ```bash
  git add -A
  git commit -m "phase-03: smoke fixes (theme contrast / typo)"
  ```

## Risks for this phase

- **Server Component vs Client Component drift.** The `/route` page is a Server Component (it calls `loadAnchors` directly). `ResultsColumn` is a Client Component (it needs state for the expand). Don't accidentally make the page a client component by sprinkling `"use client"` at the top — `loadAnchors` reads the filesystem and will fail in the browser.
- **`searchParams` as Promise.** Next 15 ships `searchParams` as a Promise — the page must `await` it. If the typecheck complains, do not "fix" by typing it as a non-promise; await it.
- **Hours-unknown vs hours-known display.** When `hours` is `undefined`, the badge must say "Hours unknown — call to confirm" with the `tel:` link wired. Resist the urge to default to "Open" or "Closed". This is the freshness/willingness honesty pillar.
- **Fabricated single-number impact.** If `ConfidenceRange` ever gets called with `low === high` for a tier that should be a true range, that is a *bug in the data*, not in the renderer — fix it in `impact.ts`, not by making the renderer hide the range.

## Handoff to next phase

- **State to update in `plan/state.md`:** mark phase 03 `done`, set `current_phase: 04`, append handoff note.
- **Files that should exist after this phase:**
  - `apps/web/app/api/{route,impact,anchors}/route.ts`
  - `apps/web/app/route/{page.tsx, page.module.css}`
  - `apps/web/components/loop/atoms/{LayerBadge, PathwayTierBadge, OpenNowBadge, FreshnessStamp, ConfidenceRange, EstimateCaveat}.tsx`
  - `apps/web/components/loop/{ItemPicker, DestinationCard, ResultsColumn, ImpactReceipt}.tsx` (+ `.module.css` each)
  - `apps/web/app/api/route/route.test.ts`
- **What the NEXT phase assumes:**
  - `/route` page renders a list. Phase 04 will add an `EvidenceMap` panel above or beside the list, hydrated from the same `loadAnchors()` data (the page passes anchors to a new Client Component).
  - `FreshnessStamp` and `LayerBadge` are already in the component tree — the map will reuse them in its legend.

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 03 done 2026-05-XX. Shipped: ItemPicker + /api/route + /route page with ranked DestinationCards, two-tier ImpactReceipt (ranges), freshness stamp, fallback copy. Two flows walked clean. Watch for: any single-number impact figure sneaking past the ConfidenceRange atom. Next phase (04) starts at: `apps/web/components/loop/map/EvidenceMap.tsx` + `LayerLegend.tsx`._
