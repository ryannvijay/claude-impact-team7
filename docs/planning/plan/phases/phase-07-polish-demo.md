---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 07
phase_slug: polish-demo
status: not_started
depends_on: [phase-03, phase-04, phase-05, phase-06]
estimated_tasks: 8
---

# Phase 07 — Extension tiles + polish + demo

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.

## Goal

Close out the MVP: add three visible **"coming soon" extension tiles** (parts-matchmaker, repair-skills, crisis-support) that each link to their architectural extension-point doc; harden the remaining PRD edge cases (geocode fails / claim race / no-coords anchor / tiles blocked); run an AA-contrast pass in both themes; write the `README.md` and the **60-second `docs/demo-script.md`**; and verify `pnpm -r test` is green and all flows work end-to-end behind the SSL-intercept proxy.

## Prerequisites

- **Files this phase assumes exist** *(from Phases 01–06):*
  - Web app with `/`, `/route`, `/give` working.
  - MCP server with 6 tools.
  - `docs/extension-points.md` already lives (Phase 06).
- **Decisions locked upstream:**
  - **Three tiles, not five.** Parts-matchmaker + repair-skills + crisis-support — each with one paragraph, the extension-point link, and a `Coming soon` badge.
  - **AA contrast is a pass, not a perfection sweep.** Spot-check 6 surfaces per theme (masthead, item picker, destination card, impact receipt, give board, map legend). Document any failure inline rather than blocking the demo.
  - **Demo is timed at 60 seconds.** If the script reads slower than that aloud, cut copy — don't add features.
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §1 (Success Metrics 1–7), §2 (Edge cases 4, 5, 7, 8), §6 (Risks)
  - `docs/extension-points.md` (linked from the tiles)

## Success Criteria (Definition of Done for this phase)

- [ ] Three `ExtensionTile`s render on the homepage (below the picker / above the footer) with consistent design, a "Coming soon" badge, and a working link to `docs/extension-points.md#<anchor>`.
- [ ] Edge case 4 (geocode fail) — confirmed in `/route` page: invalid address shows the friendly 422 copy with "try Brunswick" suggestion.
- [ ] Edge case 5 (claim race) — confirmed in P2P board UI: a deliberately-double-claimed listing shows the `alert("Already claimed by someone else.")` then refreshes.
- [ ] Edge case 7 (no-coords anchor) — confirmed in `/route`: an anchor with `coords` removed shows in the list, not on the map, no console errors.
- [ ] Edge case 8 (tiles blocked) — confirmed on `/route`: blocking OSM tile URLs in devtools fires the degrade message.
- [ ] AA contrast spot-check completed in both themes — any failure noted in `state.md` Decisions log.
- [ ] `README.md` written at the repo root: what it is, how to install, how to run, how to demo.
- [ ] `docs/demo-script.md` written: a 60-second walkthrough covering item → top result → impact receipt → P2P board → MCP conversational call.
- [ ] `pnpm -r test` is green.
- [ ] State.md is final: every phase `done`, `current_phase: complete`, top-level `status: complete`.

## Tasks

### Task 1: `ExtensionTile` molecule

**Files:**
- Create: `apps/web/components/loop/ExtensionTile.tsx` + `.module.css`

- [ ] **Step 1.1 — `ExtensionTile.tsx`**

  ```tsx
  import styles from "./ExtensionTile.module.css";

  type Props = {
    title: string;
    blurb: string;
    docHref: string;        // anchor link to docs/extension-points.md
    badge?: string;         // default "Coming soon"
  };

  export function ExtensionTile({ title, blurb, docHref, badge = "Coming soon" }: Props) {
    return (
      <article className={styles.tile}>
        <span className={styles.badge}>{badge}</span>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.blurb}>{blurb}</p>
        <a className={styles.link} href={docHref}>How it's designed →</a>
      </article>
    );
  }
  ```

- [ ] **Step 1.2 — `ExtensionTile.module.css`**

  ```css
  .tile { border: 1px dashed var(--rule); padding: 1rem 1.1rem; background: var(--paper-soft); display: flex; flex-direction: column; gap: 0.4rem; position: relative; }
  .badge { font-family: var(--font-plex-mono); font-size: 0.62rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--loop-orange); border: 1px solid var(--loop-orange); padding: 0.1rem 0.4rem; align-self: flex-start; }
  .title { font-family: var(--font-fraunces); font-size: 1.15rem; font-weight: 500; margin: 0.2rem 0 0; }
  .blurb { font-family: var(--font-newsreader); font-size: 0.94rem; line-height: 1.5; color: var(--ink); margin: 0; }
  .link  { font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--accent); text-decoration: underline; align-self: flex-start; }
  ```

- [ ] **Step 1.3 — Commit**

  ```bash
  git add apps/web/components/loop/ExtensionTile.tsx apps/web/components/loop/ExtensionTile.module.css
  git commit -m "phase-07: ExtensionTile molecule"
  ```

### Task 2: Mount three tiles on the homepage

**Files:**
- Modify: `apps/web/app/page.tsx` + `apps/web/app/page.module.css`

- [ ] **Step 2.1 — Update `apps/web/app/page.tsx`**

  Add an `ExtensionTile` strip below the `ItemPicker`:

  ```tsx
  import { ExtensionTile } from "@/components/loop/ExtensionTile";
  // …
  <section className={styles.tiles}>
    <h2 className={styles.h2}>Designed extensions</h2>
    <div className={styles.grid}>
      <ExtensionTile
        title="Parts matchmaker"
        blurb="Need a kettle thermostat or a laptop battery? Match the part to anyone listing the donor item or a community repair org that parts out donors."
        docHref="/docs/extension-points.md#match_parts_need"
      />
      <ExtensionTile
        title="Repair-skills lane"
        blurb="Learn the fix instead of paying for it. Pair residents with the right repair clinic, makerspace, or online walkthrough — keyed to the item and the suburb."
        docHref="/docs/extension-points.md#repair-skills"
      />
      <ExtensionTile
        title="Crisis &amp; wellbeing"
        blurb="When disposal is part of a harder moment — financial hardship, displacement — surface the nearest tier-matched service alongside the reuse path."
        docHref="/docs/extension-points.md#crisis_support"
      />
    </div>
  </section>
  ```

- [ ] **Step 2.2 — Append to `apps/web/app/page.module.css`**

  ```css
  .tiles { margin-top: 3rem; border-top: 4px solid var(--accent); padding-top: 1.5rem; }
  .h2 { font-family: var(--font-fraunces); font-size: 1.4rem; margin: 0 0 0.8rem; }
  .grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }
  @media (min-width: 720px) { .grid { grid-template-columns: repeat(3, 1fr); } }
  ```

- [ ] **Step 2.3 — Add a route for the docs anchor links**

  Because Next 15 doesn't serve markdown out of the docs/ folder by default, either (a) ship a tiny dynamic route that reads and renders the markdown, or (b) point the tile links at the GitHub-rendered file. For the demo, ship (b) — replace `docHref="/docs/..."` with the repo-relative path the demo machine has open in an editor (the README will mention the path). Acceptable trade-off for the demo's blast radius. **Decision: tile links go to `https://github.com/<user>/the-loop/blob/main/docs/extension-points.md#<anchor>` if a repo url exists, otherwise to a placeholder `#` and the README spells it out.** Document this in state.md.

  Quick concrete edit — keep the hrefs as `#` for now and add a note above them:

  ```tsx
  <p className={styles.note}>Read the design surface in <code>docs/extension-points.md</code>.</p>
  ```

  Then replace each `docHref` with `"#"`. Demo-day: do not click them. Designed, not built — same posture as the MCP stubs.

- [ ] **Step 2.4 — Commit**

  ```bash
  git add apps/web/app/page.tsx apps/web/app/page.module.css
  git commit -m "phase-07: three extension tiles wired on homepage"
  ```

### Task 3: Edge case 4 — geocode fail polish

**Files:**
- Modify: `apps/web/app/route/page.tsx`

Phase 03 already renders an error block when `resolveOrigin` returns null. Tighten the copy and add a "try Brunswick" link with a working href.

- [ ] **Step 3.1 — Edit the error JSX**

  Replace the `<section className={styles.error}>` block with:

  ```tsx
  return (
    <main className={styles.main}>
      <Masthead />
      <section className={styles.error}>
        <h2>That address didn&rsquo;t resolve inside Greater Melbourne.</h2>
        <p>Try the demo default: <a href={`/route?cat=${cat}&loc=Brunswick`}>Brunswick</a> — or <a href="/">go back to the picker</a>.</p>
      </section>
    </main>
  );
  ```

- [ ] **Step 3.2 — Verify in browser**

  Visit `/route?loc=Sydney&cat=ewaste.small-appliance`. Expected: error block with two working links.

- [ ] **Step 3.3 — Commit**

  ```bash
  git add apps/web/app/route/page.tsx
  git commit -m "phase-07: geocode-fail edge-case copy (try Brunswick / back to picker)"
  ```

### Task 4: Edge cases 5, 7, 8 — verify and document

These are already implemented; this task is **verification + a one-line entry in `state.md` confirming the demo machine walked them**.

- [ ] **Step 4.1 — Edge case 5 (claim race)**

  1. Boot dev. Open `/give` in two browser tabs.
  2. Click "Claim" on the same listing in tab A.
  3. Click "Claim" in tab B.
  4. Expected: tab B shows the `alert("Already claimed by someone else.")` and refreshes.

- [ ] **Step 4.2 — Edge case 7 (no-coords anchor)**

  1. Temporarily edit one community anchor in `data/anchors/community-repair.json` to delete its `coords` field.
  2. Visit `/route`. Expected: the anchor still appears as a card, the map has no marker for it, no console error.
  3. Revert the edit.

- [ ] **Step 4.3 — Edge case 8 (tiles blocked)**

  1. In devtools Network tab, block `tile.openstreetmap.org/*`.
  2. Reload `/route`. Expected: degrade message appears under the map container.

- [ ] **Step 4.4 — Update `state.md` Decisions:** "Edge cases 4, 5, 7, 8 verified on 2026-05-XX. No regressions."

### Task 5: AA contrast pass

- [ ] **Step 5.1 — Both themes, six surfaces**

  Open devtools → Lighthouse or the colour-picker eyedrop on each of these in both `morning` and `evening` themes:
  1. Masthead title on paper background.
  2. ItemPicker top button text on paper.
  3. DestinationCard rank rule + name.
  4. ImpactReceipt range figure (ink on `paper-soft`).
  5. P2PBoard claim button border + label.
  6. LayerLegend swatch label.

- [ ] **Step 5.2 — Document**

  Any pair that fails AA (4.5:1 for body / 3:1 for large text): add an entry to state.md and adjust the token in `globals.css`. The most likely failure point is `--ink-muted` on `--paper-soft` in evening theme.

- [ ] **Step 5.3 — Commit any fixes**

  ```bash
  git add apps/web/app/globals.css
  git commit -m "phase-07: AA contrast fixes (ink-muted in evening theme)"
  ```

### Task 6: `README.md`

**Files:**
- Create: `README.md`

- [ ] **Step 6.1 — Write `README.md`**

  ```markdown
  # The Loop — Greater Melbourne circular-resource ecosystem

  Intercept the moment of disposal. The Loop maps Greater Melbourne's repair, reuse, and recovery ecosystem so the nearest **open, reachable, capable** place is one tap away — and shows an honest two-tier impact receipt for the diversion.

  ## What's in here

  - **`apps/web`** — Next.js 15 broadsheet UI. `/` item picker → `/route` ranked results + map → `/give` P2P board.
  - **`packages/core`** — engine. Anchors loader, routing (tier-first), impact (cited two-tier ranges), P2P store.
  - **`packages/mcp`** — `@loop/mcp` stdio server with 4 live tools + 2 documented stubs.
  - **`data/anchors`** — baked snapshot of official-recovery + curated community-repair anchors.
  - **`data/p2p`** — file-backed listings (3 demo items seeded).

  ## Run

  ```bash
  pnpm install
  pnpm -r test           # green
  pnpm refresh:anchors   # optional — re-pulls the seed (falls back to baked snapshot if offline)
  pnpm --filter @loop/web dev
  ```

  Visit `http://localhost:3000`. The default Brunswick microwave query is the demo path.

  ## MCP

  ```bash
  pnpm --filter @loop/mcp build
  ```

  Wire into Claude Desktop per `docs/mcp-claude-desktop.md`. Then ask: *"Where can I take a broken microwave near Brunswick, open now, that can test it?"*

  ## Demo

  See `docs/demo-script.md` — a 60-second walkthrough.

  ## Design surfaces (designed-not-built)

  See `docs/extension-points.md` — `match_parts_need`, `repair-skills`, `crisis_support`. Each has a designed shape; the MCP tools return the corresponding designed-not-built payload until built.

  ## Honesty discipline

  - **Pathway tier ranks above distance.** Reuse / repair anchors outrank recycle even if recycle is closer.
  - **Capability shown is capable-in-principle.** Every result carries a "confirm before you go" nudge.
  - **Hours unknown = "call to confirm"**, never a fabricated open/closed status.
  - **Impact figures are ranges with "indicative only"**, never measured numbers.
  - **Data as of {date}** — a `FreshnessStamp` appears on every results page and the map legend.
  ```

- [ ] **Step 6.2 — Commit**

  ```bash
  git add README.md
  git commit -m "phase-07: README — run, demo, honesty discipline"
  ```

### Task 7: `docs/demo-script.md`

**Files:**
- Create: `docs/demo-script.md`

- [ ] **Step 7.1 — Write the 60-second script**

  ```markdown
  # The Loop — 60-second demo

  > **Setup before the demo:** `pnpm --filter @loop/web dev` running on `:3000`. Have Claude Desktop open in another window with `loop-mcp` wired. Browser zoomed to ~110% so the broadsheet reads from across the room.

  ## 0:00 — Open at `/`

  > "Victoria banned e-waste from landfill in 2019. So when someone is standing next to the bin holding a broken kettle, the question 'where do I take this?' isn't environmental — it's legal. The Loop intercepts that moment."

  ## 0:10 — Pick *E-waste / electricals → Small appliance* + Brunswick → submit

  > "Two interactions. I picked a category and a suburb. Now —"

  ## 0:18 — `/route` lands. Point at rank #1.

  > "— the top result is the Brunswick Tool Library. **Not** the council depot down the road, even though it's closer. Reuse and repair rank above recycle. The badge says *Repair — keeps it in use*, and the layer is *Community repair*. The hours say it's actually open right now, but we still tell you to call to confirm — capability is capable-in-principle, not a same-day guarantee."

  ## 0:32 — Click "See impact"

  > "Two tiers. **Kept in use** is ≈ 25 to 40 kg of CO₂e — embodied carbon preserved by repairing the device. **Material recovered** is the recycling counterfactual. Both labelled 'estimate'. Both ranges, not single numbers. The sources are right below."

  ## 0:42 — Navigate to `/give`

  > "Light P2P lane. Someone in Brunswick is giving away a kettle. Claim, contact reveals, mark collected. No accounts, no economy."

  ## 0:50 — Switch to Claude Desktop. Ask: *"Where can I take a broken microwave near Brunswick, open now, that can test it?"*

  > "Same engine, conversational surface. The MCP tool returns the Brunswick Tool Library and the impact estimate — *not* through the web, through the assistant."

  ## 0:58 — Close

  > "One engine, two surfaces, an honest receipt. That's it."
  ```

- [ ] **Step 7.2 — Commit**

  ```bash
  git add docs/demo-script.md
  git commit -m "phase-07: 60-second demo script"
  ```

### Task 8: Final green-bar + state.md close-out

- [ ] **Step 8.1 — Run all tests**

  Run: `pnpm -r test`
  Expected: green.

- [ ] **Step 8.2 — Re-seed P2P** (the test rewrites `listings.json` to `[]`)

  Restore `data/p2p/listings.json` to the Phase 05 Task 2 seed content. If a Phase 02 seed-script extension to re-seed P2P is desirable, defer it — write a one-line note in state.md parking lot.

- [ ] **Step 8.3 — Rehearse the demo end to end**

  Time yourself. If >60 seconds, cut copy on the 0:18 or 0:32 beat (the longest two).

- [ ] **Step 8.4 — Edit `docs/planning/plan/state.md`**

  - All phases → `done`.
  - `current_phase: complete`.
  - Top-level `status: complete`.
  - Append final handoff note.

- [ ] **Step 8.5 — Final commit**

  ```bash
  git add -A
  git commit -m "phase-07: MVP complete — demo green, edge cases verified, state.md closed"
  ```

## Risks for this phase

- **Time creep.** Phase 07 is "polish and ship" — resist the urge to refactor or rename. If you find a real bug, fix it; if you find an aesthetic itch, write it down in state.md and move on.
- **Demo-script length.** 60 seconds is tight — every extra clause is a second you'll regret on the day. Read the script aloud with a stopwatch.
- **AA contrast in evening theme.** `--ink-muted` on `--paper-soft` is the most likely fail. If you adjust, test both surfaces (DestinationCard meta, P2PBoard meta) so you don't fix one and break the other.
- **Re-seeding P2P after `pnpm -r test`.** The board will look empty if you forget. Demo machine: re-seed before the demo and verify three items show on `/give`.

## Handoff to next phase

There is no next phase — Phase 07 closes the MVP.

- **State to update in `plan/state.md`:** mark phase 07 `done`, `current_phase: complete`, top-level `status: complete`.
- **Files that should exist after this phase:**
  - `apps/web/components/loop/{ExtensionTile.tsx, ExtensionTile.module.css}`
  - Updated `apps/web/app/page.tsx` + `page.module.css` with tile strip
  - `README.md`
  - `docs/demo-script.md`
  - (Possibly tweaked) `apps/web/app/globals.css` for AA contrast

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 07 done 2026-05-XX. Shipped: extension tiles, edge-case verification (4/5/7/8), AA contrast pass, README, 60-second demo script. MVP closed. Watch for: stale `listings.json` after running tests — re-seed before any demo. Next phase: none — project complete._
