---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 04
phase_slug: map-layer
status: not_started
depends_on: [phase-03]
estimated_tasks: 6
---

# Phase 04 — Map layer (Leaflet, degrade-safe)

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.

## Goal

Add a Leaflet-based `EvidenceMap` to the `/route` page that visualises the two layers (official-recovery vs community-repair) as **visually and verbally distinct** point sets, with a `LayerLegend` carrying its own `FreshnessStamp`. The map is **lazy + client-only**, gracefully degrades to a styled container with the legend when tiles are blocked by the SSL-intercept proxy (lab-proven pattern), and never crashes the results list.

## Prerequisites

- **Files this phase assumes exist** *(from Phase 03):*
  - `apps/web/app/route/page.tsx` (Server Component) loads anchors and renders `ResultsColumn`.
  - `apps/web/components/loop/atoms/{LayerBadge, FreshnessStamp}.tsx` already exist.
  - `leaflet@^1.9` and `@types/leaflet` already in `apps/web/package.json`.
- **Decisions locked upstream:**
  - **Map degrades, doesn't fail.** If tiles are blocked (OSM behind SSL-intercept), render the container with the legend and a one-line "Map tiles unavailable — list below has every result." Same posture as the lab's `EvidenceMap`.
  - **Two layers, two badges, two colours.** Official = ink-toned outlined circle marker; community = `recovery-green` filled circle marker. The legend's wording must match the `LayerBadge` wording on cards (never call it "anchors" or "places" inconsistently).
  - **Map renders the *full anchor set in radius*, not just the ranked list.** A user scanning the map should see all capable destinations of that category in range, not only the top N the list shows.
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §2 (feature 3, edge case 8), §3 (Aesthetic), §4 (Architecture / `EvidenceMap`)
  - `../claude-impact-lab/apps/web/components/EvidenceMap.tsx` — fork target
  - `docs/planning/plan/phases/phase-03-web-hero-list.md` (page layout this phase adds to)

## Success Criteria (Definition of Done for this phase)

- [ ] `EvidenceMap` is a Client Component, loaded with `next/dynamic` and `{ ssr: false }`.
- [ ] When tile fetches succeed, the map renders with both layers visually distinct (official outlined ink-toned, community filled green) and a popup on click that shows the anchor name + suburb + `LayerBadge` text + `tel:` link if present.
- [ ] When tiles fail (proxy / offline), the map container renders with the legend + degrade message; the page does not throw or unmount the list.
- [ ] `LayerLegend` shows both layer badges, a colour swatch each, and the `FreshnessStamp`.
- [ ] An anchor with no `coords` renders only in the list (existing card behaviour); the map quietly skips it (edge case 7).
- [ ] Both themes still render legibly with the map below them.
- [ ] `pnpm -r test` still green.

## Tasks

### Task 1: Install Leaflet CSS + dynamic-import wrapper

**Files:**
- Modify: `apps/web/app/layout.tsx` (add Leaflet CSS import via `globals.css`)
- Modify: `apps/web/app/globals.css` (append Leaflet base + overrides)

- [ ] **Step 1.1 — Append to `apps/web/app/globals.css`:**

  ```css
  /* Leaflet base — kept minimal; markers ship as CSS-built circles, no default icon URLs */
  .leaflet-container { background: var(--paper-soft); font-family: var(--font-newsreader); }
  .leaflet-popup-content-wrapper { background: var(--paper); color: var(--ink); border-radius: 0; border: 1px solid var(--rule); }
  .leaflet-popup-tip { background: var(--paper); }
  .loop-marker-official  { width: 12px; height: 12px; border-radius: 50%; background: transparent; border: 2px solid var(--ink); box-sizing: border-box; }
  .loop-marker-community { width: 12px; height: 12px; border-radius: 50%; background: var(--recovery-green); border: 2px solid var(--recovery-green); box-sizing: border-box; }
  ```

- [ ] **Step 1.2 — Import the actual Leaflet CSS where the map component lives** (done in Task 2 inside `EvidenceMap.tsx` via `import "leaflet/dist/leaflet.css"`).

- [ ] **Step 1.3 — Commit**

  ```bash
  git add apps/web/app/globals.css
  git commit -m "phase-04: Leaflet base CSS + loop-themed marker classes"
  ```

### Task 2: `EvidenceMap` (Leaflet, lazy, degrade-safe)

**Files:**
- Create: `apps/web/components/loop/map/EvidenceMap.tsx` + `.module.css`

- [ ] **Step 2.1 — `EvidenceMap.tsx`**

  ```tsx
  "use client";
  import { useEffect, useRef, useState } from "react";
  import "leaflet/dist/leaflet.css";
  import styles from "./EvidenceMap.module.css";

  type Anchor = {
    id: string; name: string; layer: "official" | "community";
    coords?: { lat: number; lon: number };
    suburb: string; phone?: string;
  };

  export function EvidenceMap({ origin, anchors }: { origin: { lat: number; lon: number }; anchors: Anchor[] }) {
    const ref = useRef<HTMLDivElement>(null);
    const [degraded, setDegraded] = useState(false);

    useEffect(() => {
      let cancelled = false;
      let map: any = null;
      (async () => {
        const L = (await import("leaflet")).default;
        if (cancelled || !ref.current) return;

        map = L.map(ref.current, { zoomControl: true, attributionControl: false }).setView([origin.lat, origin.lon], 13);

        // Tile layer — degrade-safe. We watch for the first tileerror and switch to the styled container.
        const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap"
        });
        let degradedHit = false;
        tiles.on("tileerror", () => {
          if (degradedHit) return;
          degradedHit = true;
          setDegraded(true);
        });
        tiles.addTo(map);

        // Origin marker (small + ink-toned + filled)
        L.circleMarker([origin.lat, origin.lon], {
          radius: 5, color: "var(--accent)", fillColor: "var(--accent)", fillOpacity: 1
        }).addTo(map);

        // Anchors
        anchors
          .filter((a) => a.coords)
          .forEach((a) => {
            const cls = a.layer === "official" ? "loop-marker-official" : "loop-marker-community";
            const icon = L.divIcon({ className: cls, iconSize: [12, 12], iconAnchor: [6, 6] });
            const m = L.marker([a.coords!.lat, a.coords!.lon], { icon }).addTo(map);
            const layerLabel = a.layer === "official" ? "Official recovery" : "Community repair";
            const phoneHtml = a.phone ? `<br/><a href="tel:${a.phone}">${a.phone}</a>` : "";
            m.bindPopup(
              `<strong>${a.name}</strong><br/><em>${a.suburb}</em><br/><span style="font-family:var(--font-plex-mono);font-size:0.7rem">${layerLabel}</span>${phoneHtml}`
            );
          });
      })();
      return () => {
        cancelled = true;
        if (map) map.remove();
      };
    }, [origin.lat, origin.lon, anchors]);

    return (
      <div className={styles.wrap}>
        <div ref={ref} className={styles.map} role="img" aria-label="Map of capable destinations" />
        {degraded && (
          <p className={styles.degrade}>
            Map tiles unavailable behind this network. The list below has every result and is fully functional.
          </p>
        )}
      </div>
    );
  }
  ```

- [ ] **Step 2.2 — `EvidenceMap.module.css`**

  ```css
  .wrap { position: relative; border: 1px solid var(--rule); margin: 1rem 0 0.5rem; background: var(--paper-soft); }
  .map { height: 320px; width: 100%; }
  .degrade { font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--ink-muted); padding: 0.6rem 0.8rem; border-top: 1px solid var(--rule); }
  ```

- [ ] **Step 2.3 — Commit**

  ```bash
  git add apps/web/components/loop/map/EvidenceMap.tsx apps/web/components/loop/map/EvidenceMap.module.css
  git commit -m "phase-04: EvidenceMap (Leaflet lazy + tile-error degrade)"
  ```

### Task 3: `LayerLegend` molecule

**Files:**
- Create: `apps/web/components/loop/LayerLegend.tsx` + `.module.css`

- [ ] **Step 3.1 — `LayerLegend.tsx`**

  ```tsx
  import { LayerBadge } from "./atoms/LayerBadge";
  import { FreshnessStamp } from "./atoms/FreshnessStamp";
  import styles from "./LayerLegend.module.css";

  export function LayerLegend({ officialAsOf, communityAsOf }: { officialAsOf: string; communityAsOf: string }) {
    return (
      <aside className={styles.legend} aria-label="Map legend and freshness">
        <div className={styles.row}>
          <span className={styles.swatchOfficial} aria-hidden="true" />
          <LayerBadge layer="official" />
          <span className={styles.note}>Data-backed recovery infrastructure (council, NTCRS, retailer drop-offs).</span>
        </div>
        <div className={styles.row}>
          <span className={styles.swatchCommunity} aria-hidden="true" />
          <LayerBadge layer="community" />
          <span className={styles.note}>Curated, named community repair / reuse anchors.</span>
        </div>
        <FreshnessStamp officialAsOf={officialAsOf} communityAsOf={communityAsOf} />
      </aside>
    );
  }
  ```

- [ ] **Step 3.2 — `LayerLegend.module.css`**

  ```css
  .legend { padding: 0.6rem 0.9rem; border: 1px solid var(--rule); background: var(--paper); margin: 0 0 1rem; }
  .row { display: flex; align-items: center; gap: 0.6rem; margin: 0.3rem 0; flex-wrap: wrap; }
  .swatchOfficial  { width: 0.85rem; height: 0.85rem; border: 2px solid var(--ink); border-radius: 50%; }
  .swatchCommunity { width: 0.85rem; height: 0.85rem; background: var(--recovery-green); border-radius: 50%; }
  .note { font-family: var(--font-newsreader); font-size: 0.88rem; color: var(--ink-muted); }
  ```

- [ ] **Step 3.3 — Commit**

  ```bash
  git add apps/web/components/loop/LayerLegend.tsx apps/web/components/loop/LayerLegend.module.css
  git commit -m "phase-04: LayerLegend (swatches + badges + freshness)"
  ```

### Task 4: Wire map + legend into `/route` page

**Files:**
- Modify: `apps/web/app/route/page.tsx`

The map is a Client Component pulled in via `next/dynamic` with `{ ssr: false }`. The legend can be a Server Component since it's plain HTML.

- [ ] **Step 4.1 — Edit `apps/web/app/route/page.tsx`**

  Add the dynamic import at the top:

  ```tsx
  import dynamic from "next/dynamic";
  const EvidenceMap = dynamic(() => import("@/components/loop/map/EvidenceMap").then((m) => m.EvidenceMap), { ssr: false, loading: () => <div style={{ height: 320, background: "var(--paper-soft)" }} /> });
  import { LayerLegend } from "@/components/loop/LayerLegend";
  ```

  Then, inside the page render, between the query echo and the `ResultsColumn`:

  ```tsx
  <LayerLegend officialAsOf={meta.officialAsOf} communityAsOf={meta.communityAsOf} />
  <EvidenceMap
    origin={origin}
    anchors={[...official, ...community].filter((a) => a.acceptedCategories.includes(cat) && a.coords)}
  />
  ```

  Remove the duplicate `FreshnessStamp` in `queryEcho` (the legend now carries it) — or keep it if you prefer a stamp at top *and* bottom; pick one.

- [ ] **Step 4.2 — Commit**

  ```bash
  git add apps/web/app/route/page.tsx
  git commit -m "phase-04: wire EvidenceMap + LayerLegend into /route page"
  ```

### Task 5: Smoke — both layers, popup, degrade path

- [ ] **Step 5.1 — Run dev**

  Run: `pnpm --filter @loop/web dev`

- [ ] **Step 5.2 — Verify happy path**

  Visit `/route?cat=ewaste.small-appliance&loc=Brunswick`. The map should show ~6–8 markers in the Brunswick / Coburg / Preston area. Click one — the popup shows the name, suburb, layer label, and `tel:` link. The legend above the map shows both swatches + freshness stamp.

- [ ] **Step 5.3 — Force the degrade path**

  Block `tile.openstreetmap.org` in the browser devtools (Network → block request URL). Reload `/route`. The map container should render, the tile-error fires, and the degrade copy appears underneath. The list below still works.

- [ ] **Step 5.4 — Verify edge case 7**

  Add a temporary community anchor with `coords` omitted to `data/anchors/community-repair.json`, reload. The card should still render in the list; no marker on the map; no error in the console. *(Revert the temporary anchor after verifying.)*

- [ ] **Step 5.5 — Commit any fixes**

  ```bash
  git add -A
  git commit -m "phase-04: map smoke fixes"
  ```

### Task 6: Update `state.md`

- [ ] **Step 6.1 — Edit `docs/planning/plan/state.md`**: phase-04 → `done`, `current_phase: 05`, append handoff note + any decisions.

## Risks for this phase

- **Leaflet's default marker icons 404.** The `divIcon` approach above sidesteps this completely — don't pull in `marker-icon.png`. If you see broken marker images, that means a stray `L.marker(...)` without `{ icon }` is in play.
- **SSR + window.** Leaflet touches `window` on import. Dynamic import with `{ ssr: false }` is non-negotiable.
- **Tile-blocking is silent in production.** The `tileerror` handler fires once per failed tile, which is fine — we set `degraded` to true on first hit and stop re-rendering. Don't replace this with a `try/catch` around the import; it won't catch tile fetches.
- **Z-index against the masthead.** Leaflet sets z-indexes in the thousands. If the masthead is ever overlapped, lower the map container's `z-index` to 0 — don't raise the masthead.

## Handoff to next phase

- **State to update in `plan/state.md`:** mark phase 04 `done`, set `current_phase: 05`, append handoff note.
- **Files that should exist after this phase:**
  - `apps/web/components/loop/map/{EvidenceMap.tsx, EvidenceMap.module.css}`
  - `apps/web/components/loop/{LayerLegend.tsx, LayerLegend.module.css}`
  - Updated `apps/web/app/route/page.tsx` and `apps/web/app/globals.css`
- **What the NEXT phase assumes:**
  - `EvidenceMap` is a pattern any page (e.g. `/give`) can reuse. Phase 05 will mount a smaller variant on `GivePage` to show P2P listings.
  - `LayerLegend` is colocated with the map; future surfaces should reuse it rather than re-implementing swatches.

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 04 done 2026-05-XX. Shipped: EvidenceMap (Leaflet lazy + tile-error degrade) + LayerLegend wired into /route. Two layers visually distinct; popup carries layer label + tel:. Watch for: any future page that re-implements Leaflet — reuse EvidenceMap or factor a shared map primitive. Next phase (05) starts at: `packages/core/src/p2pStore.ts` (impl the typed surface scaffolded in phase 02)._
