---
artifact: brainstorm
project_name: loop-melbourne
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
depth: standard
upstream: null
status: draft
---

# Brainstorm: Loop Melbourne *(working title — "Don't Bin It" / "Loop")*

> Claude Impact Lab (SDG hackathon, 2026-05-23). Circular-economy angle — **SDG 12, Responsible Consumption & Production.**
> Everyday-citizen civic tool, Melbourne-grounded. Reuses the MyBlock architecture (shared core + **web + MCP**, no CLI).
> Companion to `2026-05-23-brainstorm.md` (OpenNow) — **shares the same core engine and support-services dataset**, different lens.

## 1. Reframed problem statement

> "**A Melbourne resident about to throw something away** — food, clothes, blankets, usable goods — needs to **find the nearest place that will take it for reuse or redistribution instead of landfill, right now and reachable without a car** — because **the default path is the bin, and the alternatives (op shops, food relief, donation points) are scattered, unsearchable by 'open now', and invisible at the moment of disposal** — and they need to **see that the diversion actually mattered** (what they kept out of landfill), not just be told 'recycling is good'."

The civic insight: circular behaviour fails at the *moment of disposal*, not from lack of goodwill. If the reuse option isn't as fast and legible as the bin, the bin wins. The unique reciprocity hook — an **"impact receipt"** (≈ kg diverted from landfill, ≈ kg CO₂e avoided) — turns an abstract SDG into a number the resident earned.

## 2. Jobs-to-be-Done

- **Core job:** "I have something I no longer need but it's still usable — help me get it to where it'll be reused, quickly and nearby, and show me it was worth the effort instead of just binning it."
- **Trigger / context:** Decluttering, moving house, surplus food, a wardrobe clear-out, an item that "feels wrong to throw out." Decision happens with the item in hand and the bin one step away — convenience decides the outcome.
- **Current alternatives & their failure modes:**
  - **The bin** — frictionless default; wins by inertia.
  - **General search / "op shop near me"** — returns retail, not redistribution; no "open now"; no "do they take *this*?"; no transport for the car-less.
  - **Council waste pages** — focus on *disposal* (hard rubbish, recycling rules), not *reuse*; rarely list who'll take a donation, when.
- **Pain to avoid:** Driving to a closed donation point; being turned away ("we don't take that"); guilt-binning a usable item; the effort feeling pointless.
- **Gain to achieve:** A nearby, open-now, reachable place that wants the item + a one-step action + a tangible "you diverted X" payoff.

## 3. Stakeholders & systems

- **Primary actors:** Melbourne residents at the point of disposal; **community/charity orgs** receiving redistributed goods and food (the supply side — more usable donations, fewer dumped-at-the-door problems).
- **Secondary actors:** City of Melbourne (waste-diversion targets, SDG 12 reporting); food-relief networks; the broader landfill/emissions system.
- **Value flows:** Resident gives an item + a few seconds of attention; receives a reuse destination + an impact receipt. Charities receive better-matched donations. Near-zero data extraction; no account.
- **External constraints:** CoM open data is **thin** on citizen-facing reuse (≈30 redistribution points in the support-services set) — the binding constraint of this whole concept. Glow SDG data (Vic, SDG 12 priority share) used only as framing. Avoided-CO₂ figures are *estimates* and must be labelled as such.
- **Ripple effects:** (2nd) Makes reuse the legible default at the moment that decides landfill-vs-loop. (3rd) Aggregated diversion becomes a citizen-side signal of circular behaviour to sit beside the council's own footprint data — an honesty mirror on SDG 12.

## 4. Scope

**In scope (today's build):**
- Web app: resident picks **what they're getting rid of** (Food, Clothes & Blankets, and — coverage permitting — usable goods) + location → nearest **reuse/redistribution points** that are open now and reachable, each with a next step. (Same engine as OpenNow.)
- **Impact receipt:** an estimated "≈ X kg kept from landfill ≈ Y kg CO₂e avoided" using the Degraves dehydrator's measured mass-reduction / avoided-CO₂ ratios as a transparent, clearly-labelled proxy.
- **MCP surface:** same core as tools, so it works conversationally ("where can I donate winter coats near Carlton, open now?").
- MyBlock Editorial Civic Broadsheet design; every fact + every estimate source-cited and caveated.

**Out of scope (today):**
- CLI surface (dropped).
- Hard-rubbish booking, kerbside recycling rules, e-waste/battery specifics (no clean CoM dataset).
- Statewide DataVic / container-deposit / external op-shop directories (conflicts with Melbourne-only constraint — noted as the key enrichment if scope opens).
- Accounts, cumulative lifetime impact tracking.
- The council-footprint accountability view as the *spine* (kept as optional stretch).

**Decomposition note:** One project, sharing OpenNow's core. The "city's own loop" accountability view (over `environmental-resources-consumed`) is an optional stretch lens, not a separate subsystem.

## 5. Assumptions surfaced

| # | Assumption | Risk if wrong | Confidence | Action |
|---|------------|---------------|------------|--------|
| 1 | CoM-only data has **enough** reuse/redistribution points to feel useful | **High** (concept-defining) | **Low** (~30 points verified) | **Confront it:** scope the demo to Food + Clothes/Blankets where coverage is real; be explicit "Melbourne CoM data" and frame breadth as the obvious next step. Or pivot to the accountability lens (rich data). |
| 2 | Avoided-CO₂ / landfill-diversion estimates are defensible | High (over-claim risk) | Med | Label every figure "estimate", show the basis (Degraves ratios), never present as measured fact. Protects Signal Integrity. |
| 3 | Opening hours accurate enough for "open now" | High (wasted trip) | Med | Inherit OpenNow's call-to-confirm + "published hours" layer (phone present in 93%). |
| 4 | Residents will check a tool *before* binning | High | Med | Design for the decluttering/moving moment (planned, not split-second) + the helper/MCP path; accept this is a habit-shift, not a given. |
| 5 | The impact receipt motivates rather than feels gimmicky | Med | Med | Keep it honest and modest; tie to a real destination, not a vanity score. |

## 6. Approaches considered

### Approach A — "Don't Bin It" reuse router *(Recommended)*
- **The approach:** Item-type in → nearest open-now, reachable reuse/redistribution point + next step + an impact receipt. Same engine as OpenNow; web + MCP.
- **Why it might be right:** Highest **agency & reciprocity** (consistent with the OpenNow steer); the impact receipt is a payoff plain directories lack; near-total architectural reuse → finishable today; clean SDG 12 story.
- **Why it might be wrong:** Pure-CoM coverage is thin (~30 points) — the demo can feel sparse outside Food/Clothes. Mitigated by honest scoping + framing breadth as next step.
- **Cost:** Low (shares OpenNow core/geo/design; impact-receipt conversion is the only genuinely new logic).
- **Best for:** Maximum citizen agency + a memorable reciprocity hook, finishable in the time available.

### Approach B — "Is the City Circular?" accountability mirror
- **The approach:** Visualise the City of Melbourne's own resource consumption + greenhouse gases (`environmental-resources-consumed`, 9,474 rows) + the Degraves diversion record — does the institution practise the circularity it asks of residents?
- **Why it might be right:** **Rich, defensible data**; strong civic-coherence (Alignment) narrative; an honesty mirror on SDG 12.
- **Why it might be wrong:** Low *personal* agency — it's a dashboard, not an action (fails the session-1 deciding criterion); council-as-subject, citizen-as-spectator.
- **Cost:** Med (data wrangling + charts, less novel UX).
- **Best for:** Judges who reward systemic transparency over individual utility.

### Approach C — "Loop Receipt" behaviour-nudge (impact-first reframe)
- **The approach:** Lead entirely with the impact receipt — gamify diversion ("this week Melburnians kept ~N kg from landfill") with the router as the means.
- **Why it might be right:** Emotionally sticky; differentiated; foregrounds reciprocity.
- **Why it might be wrong:** Estimates carry the whole experience → high over-claim/Signal-Integrity risk; thin real data behind a confident-feeling number.
- **Cost:** Low-med.
- **Best for:** A punchy demo — but riskier on honesty; better folded into A as a *feature*, not the spine.

## 7. Recommendation

**Build Approach A — the "Don't Bin It" reuse router — with C's impact receipt as a feature and B's accountability view as an optional stretch.**

Rationale: it keeps faith with the session-1 deciding criterion (**strongest personal agency**), and it is the cheapest possible second build because it **reuses OpenNow's entire engine** — the difference is the lens (SDG 12 reuse vs SDG 1/3/10 crisis support) and the impact receipt. The honest move is to *name* the data-thinness rather than hide it: scope the live demo to Food + Clothes/Blankets where coverage is genuine, present everything as Melbourne CoM open data, and frame broader item coverage as the explicit next step. B is the data-rich path but fails on agency; C is compelling but, led alone, over-leans on estimates. The dimension to defend here is **Signal Integrity twice over** — both the "open now" claim (inherited mitigation) *and* every avoided-CO₂ estimate (labelled, sourced, never asserted as measured).

**Civic-coherence quick read (for the build team):**
- **Agency** — *Coherent.* The resident chooses an item and leaves with a reuse destination + action. Guard against empty results outside the two strong categories — always offer "nearest that accepts donations / a 24h info line."
- **Reciprocity** — *Strong, distinctively so.* The impact receipt returns visible value (diversion + avoided CO₂) for almost no data — provided it stays honest.
- **Alignment** — *At risk → mitigated.* Live hours match reality; the **estimate** layer is where alignment can break — keep it transparent and modest.
- **Signal Integrity** — *The dimension to watch, doubly.* Both "open now" and "≈ CO₂ avoided" must be act-on-able and never over-confident. Label estimates; show the basis; offer the call-to-confirm.

## 8. Stress-test results

- **First thing that could go wrong:** The map looks empty / "is that all?" because CoM lists so few reuse points. → Scope demo to strong categories; lead with the impact receipt's payoff; frame coverage as next step, not a gap to hide.
- **Fallback if it fails:** If reuse coverage proves too thin to carry the citizen story, **pivot to Approach B** (the rich council-footprint accountability mirror) — same datasets already explored, still SDG 12, still Melbourne-grounded.
- **Untested assumption(s):** #1 (coverage sufficiency) and #4 (check-before-binning behaviour) — confront #1 by scoping; accept #4 as a habit-shift the tool nudges, not guarantees.
- **Simpler MVP version:** One page — pick Food or Clothes/Blankets → nearest open-now redistribution point near a Melbourne default + an impact-receipt line. No goods category, no MCP, no accountability view.

## 9. Top 3–5 assumptions to validate first

*(Validation sprint not run — hackathon build-now context. Assumption #1 (coverage) is the one to resolve first, by a 5-minute live count of usable points per category before committing the spine; mitigated by the Approach-B pivot if it fails.)*

## 10. Open questions remaining

- **Naming:** "Loop Melbourne" vs "Don't Bin It" vs other. (Working slug `loop-melbourne`.)
- **Impact-receipt basis:** lock the Degraves mass-reduction / avoided-CO₂ ratios as the published conversion; decide per-item vs per-kg framing; finalise caveat wording.
- **Coverage decision:** Food + Clothes/Blankets only, or attempt a broader "usable goods" category from sparser data?
- **Shared core with OpenNow:** factor the "route me to the right open, reachable place" engine once and parameterise the lens — confirm in the PRD to avoid two divergent cores.
- **Glow framing:** include the Victorian SDG-12 priority line only if it's a clean one-liner.
- **Stretch accountability view:** include "Is the City Circular?" only if the citizen path is solid first.

## 11. Recommended next step

Run `/ryan-prd` from `C:\Users\ryann\Desktop\Antigravity\projects\claude-impact` to turn this brainstorm into a hyper-detailed PRD. The PRD skill will detect this file at `docs/planning/2026-05-23-brainstorm-circular.md` automatically. **Note for the PRD:** OpenNow and Loop share one core engine — spec them as one engine, two lenses, not two projects.
