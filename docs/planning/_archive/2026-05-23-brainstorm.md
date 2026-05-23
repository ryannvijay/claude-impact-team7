---
artifact: brainstorm
project_name: opennow-melbourne
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
depth: standard
upstream: null
status: draft
---

# Brainstorm: OpenNow Melbourne *(working title — "After Hours" / "Open Now")*

> Claude Impact Lab (SDG hackathon, 2026-05-23). Everyday-citizen civic tool, Melbourne-grounded.
> Reuses the MyBlock architecture (shared core + **web + MCP** surfaces only — no CLI).

## Problem statement

When a Melbourne resident hits a moment of acute need — no food, nowhere to sleep, a mental-health or AOD crisis, a tenancy or financial emergency — they need to find free or low-cost support that is **open right now and reachable without a car**. Today's options fail them precisely then: general search returns businesses rather than the safety net, council and NGO directories bury static opening hours in undated PDFs with no "open now" filter and no transport routing, and a single hotline assumes you already know which one to call and that it's staffed at 9pm on a Sunday. The result is travelling to a closed door, decision paralysis under stress, and being told to "go online" with no battery or data.

Yet the live data to answer *"what's open now, and how do I get there without a car?"* already sits largely unused in the City of Melbourne open-data API. The civic gap is stark — only **27% of listed services are open Saturday, 19% Sunday, and 15% on public holidays** — so the safety net is most often shut exactly when a person is most alone with a crisis.

**OpenNow Melbourne** turns that idle open data into a tool that gives a person (or the frontline worker, friend, or family member searching on their behalf) a small set of the right options — open now, reachable on the listed tram/bus/train, low-cost — each with a single do-this-next step, while quietly exposing the coverage gap as an accountability signal for advocates and council.

## 1. Reframed problem statement

> "**A Melbourne resident in a moment of need** — often after hours, often without a car — needs to **find support that is actually open and reachable right now**, because **the existing alternatives assume 9-to-5, assume a car, and bury opening hours in PDFs and stale directories** — but **the live data to answer 'what's open now and how do I get there without a car' already sits unused in the City of Melbourne open-data API.**"

The civic insight, verified against the live data: only **27% of listed services are open Saturday, 19% Sunday, and 15% on public holidays.** The safety net is largely shut exactly when a person is most alone with a crisis. The tool serves the citizen *and* quietly exposes that gap.

## 2. Jobs-to-be-Done

- **Core job:** "Help me get the specific help I need — *now*, near me, that I can actually reach and afford — and tell me exactly what to do next."
- **Trigger / context:** A moment of acute need — no food, nowhere to sleep, mental-health crisis, needing a needle exchange, a shower, legal/tenancy trouble. Frequently evenings/weekends; frequently no car; frequently low digital confidence or low battery, so speed and clarity matter.
- **Current alternatives & their failure modes:**
  - **Google / general search** — returns businesses, not the free/low-cost safety net; doesn't filter to "open right now"; doesn't tell you how to get there without a car.
  - **Council / NGO PDF directories** — comprehensive but static, undated, not searchable by "open now," no transport routing, often out of date.
  - **Calling a single hotline** — works, but assumes you know which one and that it's staffed at 9pm Sunday.
- **Pain to avoid:** Travelling to a closed door. Wrong "open" status (worse than no answer). Decision paralysis under stress. Being told to "go online" with no battery/data.
- **Gain to achieve:** A *small* set of the right options — open now, reachable on the listed tram/bus/train, low-cost — each with a single do-this-next step (call this number / go here / it opens at 8:30am).

## 3. Stakeholders & systems

- **Primary actors:** Melbourne residents in need (homelessness, food insecurity, mental-health/AOD crisis, tenancy/financial distress); and the **frontline workers, friends, and family who help them** (a huge secondary "search on someone's behalf" use case — and the natural fit for the **MCP surface** inside a conversation).
- **Secondary actors:** The service providers themselves (more right-fit referrals, fewer wasted trips); the City of Melbourne (its data, made to land); advocates who can use the coverage-gap view as evidence.
- **Value flows:** Citizen gives a *need + location + constraints*; receives *reachable, open, low-cost options + a next step* — high reciprocity, near-zero data extraction. No login, no account, no tracking required.
- **External constraints:** Data is the City of Melbourne open-data API (Opendatasoft v2.1), already wired in the MyBlock core. Glow SDG data is hackathon-use-only, non-commercial — used (if at all) only as filtered Victorian *demand context* in the framing, never as PII. **Safety-critical accuracy:** opening hours are static free-text and can be stale.
- **Ripple effects:** (2nd) Normalises "open now + how to reach it" as the baseline expectation for civic directories. (3rd) The aggregate coverage-gap view becomes an accountability signal — where/when is the net thin? — feeding advocacy and council planning.

## 4. Scope

**In scope (today's build):**
- Web app: a resident selects a **need category** (Food, Accommodation, Mental health, Drug & Alcohol, Needle Exchange, Showers/Laundry, Clothes & Blankets, Legal/Financial, Tenancy, Employment, Hospitals/Emergency) + location + optional constraints ("open now", "no car").
- A **grounded, ranked shortlist** (small N): open-now status computed from per-day hours, distance, transport reachability, low-cost framing, phone, and a **single next step**.
- **"Call to confirm" honesty layer** on every result (phone present in 93% of records) — never assert "open" without an out.
- Map + list (list is primary; ~24% of records lack geo and must still appear).
- **MCP surface**: the same core exposed as tools so a helper/worker can ask conversationally inside Claude ("find a needle exchange open now near Collingwood, no car").
- MyBlock's Editorial Civic Broadsheet design language, every fact source-cited.

**Out of scope (today):**
- CLI surface (explicitly dropped).
- Real-time/crowd-sourced hours (rely on published data + "verify by calling").
- Accounts, saved history, notifications.
- Statewide DataVic coverage — Melbourne CoM data only.
- The full coherence/desert map as the *spine* (kept as an optional stretch "zoom-out" view).

**Decomposition note:** One coherent project. The optional "coverage-gap / after-hours map" is a *stretch view* over the same core, not a separate subsystem — build only if the citizen path is solid first.

## 5. Assumptions surfaced

| # | Assumption | Risk if wrong | Confidence | Action |
|---|------------|---------------|------------|--------|
| 1 | Per-day opening hours are accurate enough to drive an "open now" claim | **High** (safety-critical) | **Med** | **Mitigate, not validate:** always show last-checked caveat + "call to confirm" (phone in 93%). Frame as "published hours," never a guarantee. |
| 2 | Enough services publish weekend/holiday hours for "open now" to be meaningful | High | **High** (verified: 27% Sat / 19% Sun / 15% PH) | Accept. The sparsity *is* the story — surface "nothing open now nearby → here's the nearest open / a 24h phone line." |
| 3 | Residents in crisis will reach a phone/web tool at the moment of need | High | Med | Accept + design for the **helper/worker** path (MCP) as co-primary, not just the person in crisis. |
| 4 | `cost` field is reliable enough to promise "free" | Med | **Low** (only 12/100 populated) | **Do not** drive "free" from the `cost` field. Use the dataset's "free & cheap" framing + show cost text only when present. |
| 5 | ~24% of records without geo can still be useful | Med | High | Accept. List-first UI; geo enriches but never gates inclusion. |
| 6 | Glow SDG demand data adds civic weight without diluting the citizen tool | Low | Med | Use only as filtered-Victoria *framing* ("X% of Victorians rank Good Health & Reduced Inequalities top-3"); skip if it complicates the build. |

## 6. Approaches considered

### Approach A — "Open Now" crisis companion *(Recommended)*
- **The approach:** Citizen (or helper) states a need + location + constraints; the tool returns a small, ranked, *open-now*, reachable, low-cost shortlist — each with one do-this-next step and a call-to-confirm. Web + MCP over the shared core.
- **Why it might be right:** Highest **agency & reciprocity** of the three (civic-coherence lens); the dataset is purpose-built for it (hours + transport + phone + categories + geo); simplest, most legible demo; serves both the person in need and the worker helping them.
- **Why it might be wrong:** Opening-hours accuracy is safety-critical — a false "open" is worse than nothing. Mitigated by the mandatory call-to-confirm + "published hours" framing.
- **Cost:** Low-med. Reuses MyBlock core/geo/design almost wholesale; the "open now" time logic is the main new core function.
- **Best for:** Maximum human impact with a simple, honest, finish-today story.

### Approach B — Safety-Net Coherence Map
- **The approach:** Overlay where services exist vs where need/demand is (social/age/multicultural profiles + Glow Victorian SDG priorities) to surface service deserts and after-hours coverage gaps.
- **Why it might be right:** Strongest civic-coherence (Alignment) narrative; doubles as advocacy evidence; the gap is empirically real.
- **Why it might be wrong:** Analytical, thin on *personal* agency (the user's stated deciding criterion); leans on stale 2016/2021 demographic data — an alignment risk in itself.
- **Cost:** Med-high. Spatial joins + Glow wiring + heavier UI.
- **Best for:** Judges who reward systemic insight over individual utility.

### Approach C — "After Hours" (time-axis reframe)
- **The approach:** Reframe the entire tool around *time* — "it's 9pm Sunday, what's open?" — making the coverage gap the headline.
- **Why it might be right:** Genuine reframe; uses the dataset's unique per-day-hours field; memorable demo (set clock to Sun 9pm → map empties).
- **Why it might be wrong:** Leads with the *accountability* point over the *citizen* point; per the user's "strongest personal agency" steer, the gap-narrative should be a *consequence*, not the lead.
- **Cost:** Low-med (same core as A).
- **Best for:** A differentiated accountability demo — folded into A as a built-in capability, not the spine.

## 7. Recommendation

**Build Approach A — the "Open Now" crisis companion — with C's time-axis as a built-in capability and B's coverage view as an optional stretch.**

Rationale: the user's deciding criterion is **strongest personal agency**, and A wins it outright — it ends in a do-able next step for a real person in a real moment, not a chart. "Open now" *is* the time axis (C), so we get C's reframe for free without leading with accountability. B's systemic view is genuinely valuable but fails the agency test and depends on stale data, so it becomes an optional "zoom out" once the citizen path is solid. This sequencing also protects the **civic-coherence lens**: A is strong on Agency and Reciprocity by construction; the call-to-confirm layer protects Signal Integrity; using live hours (not 2021 demographics) protects Alignment. The one dimension to actively defend is **Signal Integrity** — never overstate an "open" status.

**Civic-coherence quick read (for the build team):**
- **Agency** — *Coherent.* The citizen chooses need + constraints and leaves with a concrete action. Guard against over-filtering to an empty result; always offer a fallback (nearest open / 24h line).
- **Reciprocity** — *Coherent.* Gives reachable, open, low-cost help for almost no data. Keep it login-free.
- **Alignment** — *At risk → mitigated.* Live hours match reality far better than stale stats, but published hours drift. The "last updated / call to confirm" layer is what keeps the signal matched to the institution's real behaviour.
- **Signal Integrity** — *The one to watch.* Output must be act-on-able under stress and never over-confident. A wrong "open" is the failure mode. → call-to-confirm, "published hours" wording, and an explicit "nothing open now" state are non-negotiable.

## 8. Stress-test results

- **First thing that could go wrong:** A user travels to a service the data says is "open" but isn't. → Never assert open as fact; show source + last-updated + one-tap call; lead with phone for after-hours.
- **Fallback if it fails:** If "open now" yields nothing nearby, degrade gracefully to *nearest open*, *opens-next*, and an always-available 24h phone line — never a dead end.
- **Untested assumption(s):** #1 (hours accuracy) and #3 (will a person in crisis reach the tool) — both mitigated by design (call-to-confirm; co-design for the helper/worker via MCP) rather than validated pre-build.
- **Simpler MVP version:** Single page — pick a category → list of services *open now* near a default Melbourne point, each a card with hours, distance, transport line, phone, next step. No map, no Glow, no constraints. Everything else is enhancement.

## 9. Top 3–5 assumptions to validate first

*(Validation sprint not run — hackathon build-now context. Assumptions are mitigated by design per §5 / §8 rather than pre-validated. Carried as the live risks to watch during the build.)*

## 10. Open questions remaining

- **Naming:** "OpenNow Melbourne" vs "After Hours" vs other. (Working slug `opennow-melbourne`.)
- **"Open now" semantics:** parse free-text hours ("8.30am - 5.30pm", "Closed", ranges, notes) robustly — needs a small tolerant parser; decide handling of ambiguous/missing entries (treat as "hours unknown — call", never as "open").
- **Default location & geocoding:** reuse MyBlock's Nominatim geocode; pick a sensible CBD default for the no-input demo.
- **Glow in or out for the demo:** include the Victorian SDG-priority framing line only if it's a clean one-liner; otherwise ship without.
- **Stretch coverage-gap view:** include the "what's open by hour/day across the city" zoom-out only if the citizen path is fully solid first.

## 11. Recommended next step

Run `/ryan-prd` from `C:\Users\ryann\Desktop\Antigravity\projects\claude-impact` to turn this brainstorm into a hyper-detailed PRD. The PRD skill will detect this file at `docs/planning/2026-05-23-brainstorm.md` automatically.
