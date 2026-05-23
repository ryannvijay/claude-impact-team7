---
artifact: brainstorm
project_name: wattloop-melbourne
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
depth: standard
upstream: null
status: draft
---

# Brainstorm: WattLoop Melbourne *(working title — "Block & Watt" / "WattLoop")*

> Claude Impact Lab (SDG hackathon, 2026-05-23). **Energy** focus for Melbourne residents — strong civic value, **circular-economy angle.**
> SDG 7 (Affordable & Clean Energy), 13 (Climate Action), 12 (Responsible Consumption). Everyday-citizen, Melbourne-grounded.
> Reuses the MyBlock architecture (shared core + **web + MCP**, no CLI). Companion to `2026-05-23-brainstorm.md` (OpenNow) and `2026-05-23-brainstorm-circular.md` (Loop).

## 1. Reframed problem statement

> "**A Melbourne resident facing rising energy bills and a cold home** needs to **understand how energy-intensive their block actually is, whether they're carrying more than their share, and the highest-leverage circular action they can take** — because **energy bills arrive as a single opaque number with no benchmark, no equity context, and no honest steer on what actually moves the needle** — but the City of Melbourne already models energy use **block by block**, and the most circular kilowatt is the one never used."

The honest reframe of "circular economy" for energy: energy doesn't loop like a material (entropy wins), so the defensible circular act is **demand reduction and reuse of existing building stock** — *the watt you never use, and the building you retrofit instead of rebuild, are the circular wins.* Embodied energy, not just operational energy.

## 2. Jobs-to-be-Done

- **Core job:** "Make my energy situation legible — how does my block compare, am I exposed, and what's the one circular thing actually worth doing — without a sales pitch."
- **Trigger / context:** A bill shock, a cold snap (Melbourne winters), a news cycle on energy prices, or deciding whether to retrofit vs move. The resident wants a benchmark and a credible steer, not a quote.
- **Current alternatives & their failure modes:**
  - **The energy bill** — a single number, no benchmark, no "is this normal for around here?".
  - **Retailer comparison sites** — optimise *tariff*, never *consumption* or *building*; commercial intent.
  - **Generic "10 energy tips"** — ungrounded, un-prioritised, no local or equity context.
  - **Government rebate pages** — list schemes, not "what's highest-leverage for a block like mine".
- **Pain to avoid:** Bill anxiety with no frame of reference; greenwashed advice; feeling powerless; spending on the wrong upgrade.
- **Gain to achieve:** A grounded benchmark ("blocks like yours use ≈ X"), an equity read ("here's who carries the load near you"), and the single highest-leverage circular move + an honest avoided-impact estimate.

## 3. Stakeholders & systems

- **Primary actors:** Melbourne residents (renters and owners) anxious about bills/cold homes; **community energy groups and financial-counselling/advocacy workers** helping them (the MCP/helper path).
- **Secondary actors:** City of Melbourne (emissions/energy targets, SDG 7/13 reporting); landlords (split-incentive on retrofits); the grid.
- **Value flows:** Resident gives a location; receives a benchmark + equity context + a prioritised circular action + impact estimate. No data extraction, no account, no lead-gen to retailers.
- **External constraints:** CoM block-energy data is **modelled/projected, not metered** — a hard honesty boundary. There is **no CoM energy-services directory** to route actions to (the support-services dataset has no energy category). Statewide solar/rebate data lives in DataVic (out of scope: Melbourne-only). Glow used only as SDG-7 Victorian demand framing.
- **Ripple effects:** (2nd) Makes block-level energy visible and comparable, shifting the conversation from tariff to consumption + building. (3rd) The equity layer surfaces energy-poverty exposure as a civic signal beside the council's own footprint.

## 4. Scope

**In scope (today's build):**
- Web app: enter/select a location → **block-level energy mirror** — a choropleth of energy intensity (geo polygons exist), the resident's block highlighted, with a benchmark ("blocks like yours ≈ X"), and the **2021 residential-vs-commercial + per-property** breakdown.
- **Equity read:** overlay social/age profiles by small area to show who is most exposed to energy stress near them.
- **Circular steer:** the single highest-leverage *circular* action framed honestly — reduce demand, reuse/retrofit existing building fabric (embodied energy), shift load — with an **avoided-CO₂ "impact estimate"** using the Degraves avoided-CO₂ ratio pattern (clearly labelled estimate, consistent with the Loop brainstorm).
- **MCP surface:** the same core as tools, so an advocate/counsellor can query conversationally ("how energy-intensive is the block around Errol St, and who's most exposed?").
- MyBlock Editorial Civic Broadsheet design; every figure source-cited; "modelled, not metered" stated wherever the projection is shown.

**Out of scope (today):**
- CLI surface (dropped).
- Live/metered consumption, smart-meter integration, real tariff comparison.
- DataVic solar/rebate data, retailer switching, personalised quotes.
- A data-routed energy-services directory (no CoM dataset supports it — actions are a curated, honest checklist, not API-routed).
- Statewide coverage beyond CoM blocks.

**Decomposition note:** One project sharing the MyBlock geo/data core. **Key difference from OpenNow/Loop:** this is a **mirror + nudge**, not a **router** — there is no action directory to route to, so the agency comes from benchmark + prioritised steer, not a "go here now" list. Name this explicitly in the PRD.

## 5. Assumptions surfaced

| # | Assumption | Risk if wrong | Confidence | Action |
|---|------------|---------------|------------|--------|
| 1 | Modelled block energy is meaningful enough to benchmark a resident's situation | **High** (concept-defining) | Med | Label "modelled, not metered" everywhere; frame as "blocks like yours", never "your home uses X". Protects Signal Integrity. |
| 2 | A mirror+nudge delivers enough **agency** without an action router | **High** (this theme's core weakness) | Med | Make the *one prioritised circular action* + impact estimate the agency payoff; offer the MCP/advocate path. Accept it's lighter agency than OpenNow/Loop. |
| 3 | Avoided-CO₂ / impact estimates are defensible | High (over-claim) | Med | Label "estimate", show the Degraves-ratio basis, never assert as measured. |
| 4 | Residents read "circular" as efficiency/reuse, not recycling | Med | Med | Lead with the plain idea — "the cheapest, cleanest kilowatt is the one you never use" — not jargon. |
| 5 | Block-energy geo can be joined to a resident's address cleanly | Med | Med | Reuse MyBlock geocode + point-in-polygon on `geo_shape`; fall back to nearest block centroid. |
| 6 | Equity overlay (2018–2021 social data) is fresh enough to be fair | Med | Low | Label vintage; use as *context*, not a verdict on individuals. |

## 6. Approaches considered

### Approach A — Block-energy mirror + circular nudge *(Recommended)*
- **The approach:** Location → choropleth of modelled block energy intensity, your block benchmarked, resi/commercial + per-property split, an equity read, and the single highest-leverage circular action + avoided-CO₂ estimate. Web + MCP.
- **Why it might be right:** Uses the richest CoM energy asset (628/640 mapped blocks); honest civic value (transparency + equity); the circular framing ("never-used watt / retrofit-not-rebuild") is defensible; shares the MyBlock geo core.
- **Why it might be wrong:** It's a **mirror, not a router** — lighter personal agency than OpenNow/Loop; modelled data invites over-reading. Mitigated by the prioritised-action payoff and relentless "modelled, not metered" labelling.
- **Cost:** Med (choropleth/polygon rendering + benchmark logic are the new work; geocode/design reused).
- **Best for:** Strong civic transparency + a credible, non-commercial energy steer, finishable today.

### Approach B — Energy-poverty equity map
- **The approach:** Overlay block residential energy intensity with social/age/vulnerability profiles to surface energy-poverty hotspots — where high consumption meets low capacity to pay.
- **Why it might be right:** Powerful equity/justice narrative; strong civic-coherence (Alignment); advocacy-grade evidence.
- **Why it might be wrong:** Lowest *personal* agency (it's about populations, not the user's next move); leans on stale demographic data.
- **Cost:** Med-high (spatial joins + careful, non-stigmatising framing).
- **Best for:** Judges/advocates who reward systemic equity insight.

### Approach C — "Waste-to-Watt" circular loop
- **The approach:** Tell the literal circular-energy story through the Degraves organics→processing→avoided-CO₂ record — the one place CoM data closes a real material/energy loop.
- **Why it might be right:** Most *on-theme* for circular+energy; a concrete, measured loop; a clean impact-receipt basis.
- **Why it might be wrong:** Stale (2016), single-facility, council-side — almost no resident agency; a story, not a tool.
- **Cost:** Low (small dataset, narrative UI).
- **Best for:** A punchy explainer of the circular-energy concept — better as a *feature/sidebar* inside A than a standalone build.

## 7. Recommendation

**Build Approach A — the block-energy mirror + circular nudge — with B's equity overlay as a core layer and C's waste-to-watt loop as the impact-estimate basis + an explainer sidebar.**

Rationale: A is the only path that turns CoM's richest energy asset into something a resident can read about *their own block*, while staying honest that the data is modelled. The circular angle is delivered truthfully — efficiency and building-stock reuse as the real circular wins, not a forced materials-loop metaphor. I'm flagging the **honest weakness up front**: energy is the theme where the agency-rich "router" pattern from OpenNow/Loop fits *least*, because CoM has no energy-action directory. So the agency here is *understanding + one prioritised move + an impact estimate*, and the **advocate/counsellor MCP path** carries more of the agency weight than the resident-facing web app does. If the team wants the strongest *agency* demo of the three brainstorms, OpenNow still leads; WattLoop is the strongest *transparency/equity* demo.

**Civic Coherence read (for the build team):**
- **Agency** — *Thin by nature → boosted.* A mirror risks leaving the user informed-but-stuck. Boost it with one concrete prioritised action + the MCP advocate path. Be honest this is lighter than OpenNow/Loop.
- **Reciprocity** — *Coherent.* Gives a benchmark, equity context, and an impact estimate for just a location — and crucially, no retailer lead-gen. Keep it non-commercial.
- **Alignment** — *At risk.* The data is *modelled/projected*, not metered. Coherence depends on never letting the UI imply otherwise. "Blocks like yours", never "your home".
- **Signal integrity** — *Two estimates to police.* The modelled energy figure *and* the avoided-CO₂ estimate must both be labelled and sourced; never present a projection as a measurement.

## 8. Stress-test results

- **First thing that could go wrong:** A resident reads a *modelled block projection* as *their actual bill* and feels misjudged or misled. → Relentless "modelled, not metered / blocks like yours" framing; show the model source; never personalise to a dwelling.
- **Fallback if it fails:** If the modelled data feels too abstract to land for individuals, pivot the spine to **B** (the energy-poverty equity map) — same datasets, stronger civic/advocacy story, lower agency.
- **Untested assumption(s):** #1 (modelled data meaningful to a resident) and #2 (mirror delivers enough agency) — both inherent to the theme; mitigate by design, accept the residual.
- **Simpler MVP version:** One page — geocode → your block's modelled energy intensity vs the CoM median + the single highest-leverage circular action + one labelled avoided-CO₂ estimate. No equity overlay, no MCP, no choropleth (just your block + the benchmark).

## 9. Top 3–5 assumptions to validate first

*(Validation sprint not run — hackathon build-now context. The decisive one is #2: does a mirror+nudge feel agentic enough? Resolve by building the MVP's "one prioritised action + impact estimate" first and gut-checking it before investing in the choropleth/equity layers. Pivot to B if the citizen story feels inert.)*

## 10. Open questions remaining

- **Naming:** "WattLoop" vs "Block & Watt" vs other. (Working slug `wattloop-melbourne`.)
- **Benchmark definition:** median of all blocks, or like-for-like by `num_b_prop` / resi-share? (2021 set has the split; 2026 set is `total`-only — decide which drives the headline.)
- **Address→block join:** point-in-polygon on `geo_shape` vs nearest centroid — confirm reliability in the PRD.
- **Circular action list:** curated + sourced (not API-routed) — lock the 3–5 highest-leverage actions and their evidence basis; decide rent-vs-own branching (split-incentive).
- **Impact-estimate basis:** reuse the Degraves avoided-CO₂ ratio, or a published per-kWh emissions factor? Lock and caveat.
- **Glow framing:** include the Victorian SDG-7 priority line only if it's a clean one-liner.
- **Relationship to OpenNow/Loop:** shares geo/data core but is a mirror not a router — confirm the PRD treats it as a third lens with a *different interaction model*, not a clone.

## 11. Recommended next step

Run `/ryan-prd` from `C:\Users\ryann\Desktop\Antigravity\projects\claude-impact` to turn this brainstorm into a hyper-detailed PRD. The PRD skill will detect this file at `docs/planning/2026-05-23-brainstorm-energy.md` automatically. **Note for the PRD:** WattLoop shares the geo/data core with OpenNow and Loop, but its interaction model is a *mirror + nudge*, not a *router* — spec it as a distinct lens, and be honest that its personal-agency ceiling is lower than the other two.
