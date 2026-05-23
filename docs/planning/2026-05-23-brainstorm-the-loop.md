---
artifact: brainstorm
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: null
status: draft
---

# Brainstorm: The Loop *(working name — Greater Melbourne circular-resource ecosystem)*

> Claude Impact Lab (SDG hackathon, 2026-05-23). Circular-economy + civic angle — **SDG 12 (Responsible Consumption & Production)**, with a designed extension path to **SDG 1/3 (crisis & wellbeing support)**.
> Free civic **ecosystem platform** (deliberately *not* framed as a marketplace). Web + **MCP server**, no CLI.
> Reframe-restart of the archived `_archive/2026-05-23-brainstorm-circular/` ("Loop Melbourne / Don't Bin It" router). Sibling to `2026-05-23-brainstorm.md` (OpenNow) and `2026-05-23-brainstorm-energy.md` — shares OpenNow's core "route me to the right open, reachable place" engine.
> **Name note:** "The Loop" reads as both the *circular-economy loop* and a nod to Melbourne's *City Loop* — local resonance intended.

---

## 1. Reframed problem statement

> "**A Greater Melbourne resident holding e-waste, a broken tool/appliance, or other still-usable goods** needs to **get it repaired, salvaged, or redistributed into a real local reuse ecosystem instead of binned — quickly, nearby, and to a place that can legally handle it** — because **the default path is the bin (and for e-waste the bin is now illegal), while the alternatives — repair cafés, tool libraries, recovery centres — are scattered, unsearchable by 'open now / takes this / can test this', and invisible at the moment of disposal** — and they need to **see that the diversion mattered** (≈ kg kept from landfill, ≈ kg CO₂e avoided), not just be told 'recycling is good'."

**The civic insight:** circular behaviour fails at the *moment of disposal*, not from lack of goodwill. If the reuse path isn't as fast and legible as the bin, the bin wins. Two structural facts make this acute in Melbourne: (1) **e-waste has been banned from landfill in Victoria since 1 July 2019** — so "where do I take this?" is a *legal* need, not just a virtuous one; (2) the community repair ecosystem (Brunswick Tool Library, repair cafés) is real but throttled by three operational bottlenecks — the **volunteer PAT-testing wall**, the **spare-parts void**, and the **tech-training gap**. The Loop is the citizen-facing front door to that ecosystem, with an **impact receipt** as the reciprocity payoff.

---

## 2. Jobs-to-be-Done

- **Core job:** "I have something still usable — e-waste, a broken tool/appliance, surplus goods — help me get it to where it'll be reused, repaired, or salvaged, quickly and nearby and to a place that can *legally* take it, and show me it was worth the effort instead of binning it."
- **Trigger / context:** Decluttering, moving, a wardrobe/shed clear-out, an appliance that died, a gadget upgrade leaving old e-waste behind. Decision happens with the item in hand and the bin one step away — convenience decides the outcome. (Planned moments, not split-second — which is what makes a check-before-binning tool viable.)
- **Current alternatives & their failure modes:**
  - **The bin** — frictionless default; wins by inertia. For e-waste it's also illegal, but residents often don't know or don't have an easy alternative at hand.
  - **General search / "e-waste near me"** — returns commercial recyclers or retail, not the *community* reuse ecosystem; no "open now"; no "do they take *this* / can they *test* it?"; no transport help.
  - **Council waste pages** — focus on *disposal* rules (hard rubbish, kerbside), not *reuse/repair*; rarely list who'll take a donation, when, or whether they can PAT-test an electrical item.
  - **Sustainability Victoria / Recycle Mate maps** — exist, but are item-disposal-routing, not a *living ecosystem* that includes repair cafés, tool libraries, parts, and an impact payoff; no clean public data feed for embedding.
- **Pain to avoid:** Driving to a closed/wrong place; being turned away ("we can't take an untested electrical"); guilt-binning a usable item; the effort feeling pointless.
- **Gain to achieve:** A nearby, open-now, *capable* destination that wants the item + a one-step next action + a tangible "you diverted X" payoff — and a sense of belonging to a city-wide loop.

---

## 3. Stakeholders & systems

- **Primary actor (MVP target):** The Greater Melbourne **resident at the point of disposal** — holding e-waste / a broken tool / surplus goods, wanting it reused not binned. Highest agency + reciprocity.
- **Secondary actors:**
  - **Community repair/reuse orgs** (Brunswick Tool Library, Darebin Repair Café, City Library makerspaces, op shops) — the supply-side beneficiaries: better-matched donations, fewer dumped-at-the-door problems, visibility to residents. *Hand-curated, small, real set in MVP.*
  - **Official recovery infrastructure** (recovery centres, MRFs, reprocessors) — data-backed map anchors.
  - **Local & state government (esp. Sustainability Victoria / Recycling Victoria)** — waste-diversion targets (80% by 2030, *not on track*), landfill-levy cost reduction (~$170/tonne metro), e-waste-ban compliance, SDG 12 reporting. The natural **funder/endorser** and trust anchor — see the adoption case in §5c.
- **Value flows:** Resident gives an item + seconds of attention → receives a capable reuse destination + an impact receipt + (optionally) a P2P listing. Orgs receive better-matched supply + demand signal. Near-zero data extraction; **no account required** for the core flow. The platform is **free to use** — civic infrastructure, not a marketplace taking a cut.
- **External constraints:**
  - **Australian electrical safety law** — donated electricals legally require **Portable Appliance Testing (PAT) & tagging**; this is the real bottleneck behind "we can't take that." The Loop *surfaces* which anchors can test, it does not certify.
  - **Open-data shape** — see §5. Statewide recovery infrastructure is well-structured; community repair orgs and e-waste drop-off points are *not* cleanly published and must be curated/scraped.
  - **Avoided-CO₂ / diversion figures are estimates** — must be labelled as such (Signal-Integrity risk).
- **Ripple effects:** (2nd) Makes reuse/repair the legible default at the moment that decides landfill-vs-loop; routes electricals to places that can legally handle them, easing the testing-wall backlog at the demand end. (3rd) Aggregated diversion becomes a citizen-side circular-behaviour signal beside the council's own waste-cost data; the platform's extension points (parts matchmaking, repair skills, crisis support) let one civic front door grow into an ecosystem.

---

## 4. Scope

**In scope (MVP / hackathon build):**
- **Web app:** resident picks **what they're getting rid of** (hero category: **e-waste / electricals**; plus broken tools/appliances; goods coverage permitting) + location → nearest **capable reuse/repair/recovery destinations** in Greater Melbourne that are **open now**, **reachable**, and **can handle this item** (incl. *can PAT-test electricals*), each with a clear next step. (Same engine as OpenNow, parameterised to the circular lens.)
- **Seeded "living" map** from **real data on day one:** Victoria's Waste & Resource Recovery Infrastructure CSV/API (filtered to metro Melbourne) for official anchors + a **hand-curated set of community repair anchors** (Brunswick Tool Library, repair cafés, makerspaces). The two layers are **visually and labelled distinct** ("official recovery infrastructure" vs "community repair ecosystem").
- **PAT-testing as metadata:** anchors tagged with whether they can **test & tag** electricals, so e-waste routes to a place that can legally accept it. (Acknowledges bottleneck #1; no build of a testing queue.)
- **Impact receipt:** estimated "≈ X kg kept from landfill ≈ Y kg CO₂e avoided," **clearly labelled "estimate"** with its basis shown. Reciprocity payoff, SDG-12 tie.
- **P2P listing layer (light):** residents can post/claim a still-usable item into the local loop — layered *on top of* the seeded anchors so the platform is never empty. (Hand-entered items demoable; not the load-bearing wall.)
- **MCP server:** the same core find/route engine exposed as MCP tools — conversational front door ("where can I take a broken microwave near Brunswick, open now, that can test it?"). Lets any AI assistant act as an entry point.
- **Extension points (designed, not built):** (a) a **parts/needs matchmaker** tool surface (attacks the spare-parts void) exposed as a documented stub; (b) a **repair-skills/training** lane (attacks the training gap); (c) a **crisis & wellbeing support** lane — a visible "coming soon" category + a documented architectural extension point (one ecosystem for objects *and* people).
- **MyBlock Editorial Civic Broadsheet design;** every fact + every estimate source-cited and caveated.

**Out of scope (today):**
- CLI surface (dropped).
- Building the PAT-testing queue/tracker (org-facing; conflicts with resident-first MVP).
- Building the parts matchmaker, training content, or crisis-support service (extension points only — stubs/placeholders).
- Hard-rubbish booking, kerbside recycling rules (council disposal, not reuse).
- Accounts / cumulative lifetime tracking / payments (it's free; no marketplace economics).
- Statewide-wide framing as the spine (data is statewide, but the *story* is Greater Melbourne).

**Decomposition note:** One coherent project. It shares OpenNow's core "route to the right open, reachable, *capable* place" engine — **spec the engine once and parameterise the lens** (OpenNow = crisis-support lens; The Loop = circular-reuse lens). The parts-matchmaker, training, and crisis-support lanes are *extension points within The Loop*, not separate subsystems — they stay stubs until the citizen reuse path is solid.

---

## 5. Assumptions surfaced

| # | Assumption | Risk if wrong | Confidence | Action |
|---|------------|---------------|------------|--------|
| 1 | Greater-Melbourne open data has **enough capable reuse/repair/recovery points** to feel like a living ecosystem | **High** (concept-defining) | **Med-High** (statewide infrastructure CSV is broad + real; community-repair set is small but namable) | **Verified materially better than the old CoM-only router.** Seed from the metro-filtered infrastructure CSV; hand-curate the community-repair layer; lead with e-waste/electricals where the legal driver + anchors are strongest. |
| 2 | The community-repair layer (tool libraries, repair cafés) and e-waste drop-offs can be **assembled without a clean dataset** | High (it's the *original* part of the story) | Med | Hand-curate a small, accurate, **named** set (BTL, Darebin Repair Café, City Library makerspaces, CoM-listed drop-offs); scrape Sustainability Victoria / Recycle Mate where permissible. Label as curated, not authoritative. |
| 3 | Avoided-CO₂ / landfill-diversion **estimates are defensible** | High (over-claim risk) | Med | Label every figure "estimate", show the basis, never present as measured. Protects Signal Integrity. |
| 4 | Opening hours + "can test/take this" accurate enough to act on | High (wasted/refused trip) | Med | Inherit OpenNow's "published hours" + call-to-confirm layer; treat PAT-test capability as a curated flag with a confirm prompt. |
| 5 | Residents will check a tool **before** binning | High | Med | Design for the planned declutter/move moment + the MCP/helper path; accept this is a habit-shift the tool nudges, not guarantees. |
| 6 | The impact receipt **motivates** rather than feels gimmicky | Med | Med | Keep it honest and modest; tie to a real destination, not a vanity score. |
| 7 | The "free ecosystem, not marketplace" + extension-to-support framing **reads as coherent**, not scope-creep | Med | Med-High | Keep extensions as visible stubs/architecture, not half-built features; let the name ("The Loop") and the objects-and-people framing carry the coherence. |

---

## 5b. Real-world validation & differentiation *(web-researched 2026-05-23)*

**Validated thesis — the default destroys functional value to recover material value:**
- Australia's default e-waste path, the **National TV & Computer Recycling Scheme (NTCRS)**, has processed **274,000+ tonnes**, but its legal target is **90% by *weight* recovered/remanufactured into new material** — i.e. devices are **shredded into material streams** (metals, plastics, circuit boards; batteries to South Korea, boards to Singapore). Material value recovered; *functional value destroyed*. [DCCEEW – NTCRS](https://www.dcceew.gov.au/environment/protection/waste/product-stewardship/television-computer-recycling-scheme); [Sustainability Victoria – where your e-waste goes](https://www.sustainability.vic.gov.au/recycling-and-reducing-waste-at-home/recycling-at-home/e-waste/where-your-e-waste-goes).
- **Reuse/repair sits *above* recycling on the waste hierarchy**, and Australia is repeatedly cited as **over-relying on recycling** at the expense of repair/reuse/refurbishment. [Charitable Reuse Australia – waste hierarchy](https://www.charitablereuse.org.au/about/policies-and-projects/resource-and-waste-hierarchy/); [Right to Repair – Green Agenda](https://greenagenda.org.au/2024/11/the-right-to-repair/).
- **Carbon case:** ~**70% of a laptop's lifecycle energy is in manufacturing**, so keeping a device working preserves embodied carbon that shredding discards. Reuse/refurbishment has a markedly lower footprint than recycle-then-remanufacture. [Repair vs Recycle for small WEEE – MDPI](https://www.mdpi.com/2071-1050/16/7/3035).
- **Scale of the need:** Australia generated **~580 million kg of e-waste in 2022**, projected **~657 million kg by 2030** at current trends; e-waste is **banned from Victorian landfill since 1 July 2019**. [Green Agenda](https://greenagenda.org.au/2024/11/the-right-to-repair/); [EPA Victoria – electronic waste](https://www.epa.vic.gov.au/electronic-waste).

> **One-line thesis:** *the default path destroys a working device to recover its materials; The Loop keeps the device at its highest value — repaired, reused, or its parts salvaged — moving citizens UP the waste hierarchy, not down it.*

**The repair layer works but is invisible and under-capacity** (validates JTBD + the three bottlenecks):
- Repair cafés report **63–85% repair success rates**, but **Darebin Repair Café diverted only ~2 tonnes across 23 events over ~4 years**, and there are only **~40 repair cafés nationally**. The binding constraints are discoverability + the testing-wall / parts-void / training-gap capacity limits — not lack of citizen desire. [Darebin Repair Café – PC submission](https://assets.pc.gov.au/__data/assets/pdf_file/0007/272356/sub069-repair.pdf); [SBS Small Business Secrets](https://www.sbs.com.au/news/small-business-secrets/article/wendy-is-working-to-solve-a-13-billion-waste-problem-in-australia/wws820w73).

**Competitive gap — what already exists and what none of them do:**

| Existing tool | What it does | The gap The Loop fills |
|---|---|---|
| **Recycle Mate** (govt-funded; AI photo→disposal; ~30,000 geolocated options) | Tells you where to **dispose/recycle** an item | Frames everything as *disposal*; routes to recycling/kerbside, **not repair cafés / tool libraries**; no "can this be repaired/reused first?"; no electrical-safety/PAT-capability metadata; no impact receipt; no agent/MCP surface. [recyclemate.com.au](https://recyclemate.com.au/) |
| **Ziilch / Buy Nothing / Trash Nothing / Freecycle** | P2P give-away of usable goods | Generic any-item; **no e-waste / electrical-safety handling, no repair pathway**; no recovery-infrastructure integration; pure cold-start (Ziilch itself reports having "faced challenges"). [ziilch.com](https://ziilch.com/); [buynothingproject.org](https://buynothingproject.org/) |
| **Facebook Marketplace / Gumtree** | Buy/sell classifieds for items *worth money* | Optimises for **price discovery and selling**, not diversion — so it only moves resale-worthy goods and **structurally ignores the broken, the bulky-but-low-value, and the e-waste** (the bulk of avoidable waste). No pathway for *non-working* items, no repair/salvage routing, no e-waste-ban awareness, no impact; trust failures (scams, no-shows, data monetisation). **Complementary, not competitive:** FB handles what's worth money; The Loop handles everything it leaves behind. |

**No existing tool combines** reuse-*first*, hierarchy-aware routing **+** the community repair ecosystem (cafés/tool libraries) **+** official recovery infrastructure **+** electrical-safety / PAT-capability metadata **+** an honest impact receipt **+** an MCP/agent front door. **Recycle Mate asks "how do I get rid of this?"; The Loop asks "how do I keep this in use?"** — that inversion is the differentiator, and it is defensible because it sits on the published waste hierarchy and the embodied-carbon evidence, not on opinion.

## 5c. Governance, trust & the Vic Gov adoption case *(positioning, not MVP dependency — web-researched 2026-05-23)*

**Why a civic/government-backed model beats a commercial platform on trust:**
- **Authority on the compliance question.** "Is it legal to bin this? Where do I take it?" — government is the natural trusted source for a rule it set (the 2019 e-waste landfill ban). A commercial app has no standing here.
- **Authoritative anchor data.** The recovery-infrastructure map *is* government open data; gov endorsement makes the anchors credible in a way a startup directory isn't.
- **"We're not selling your data."** A free civic tool that takes nothing directly counters the trust deficit of Meta/Marketplace (data monetisation, scams, stranger meetups).

**Push-back — "managed *by* Vic Gov" is the wrong frame; "government-backed, community-operated" is the right one:**
- Government-*run* risks slow procurement-bound velocity, "gov-app" UX, surveillance perception, and loss of the grassroots warmth that makes Buy Nothing work.
- **Precedent favours the hybrid:** Recycle Mate is *government-funded but ACOR/industry-operated*; Sustainability Victoria *funds* repair-café guides rather than running cafés. The Loop should be **gov-data-powered + target-aligned + endorsed/funded, community-operated.**

**What's in it for Vic Gov (the adoption case, with numbers):**
- **They're missing their own legally-stated target.** Recycling Victoria committed to **80% landfill diversion by 2030 (72% interim by 2025)**, and the **Victorian Auditor-General reports they are *not on track*** — strong motivation for cheap, citizen-side diversion wins. [VAGO – Recycling Resources from Waste](https://www.audit.vic.gov.au/report/recycling-resources-waste); [Premier – recycling reform](https://www.premier.vic.gov.au/rolling-out-nation-first-recycling-reform).
- **Direct dollar avoidance.** The **metropolitan landfill levy rose to ~$169.79/tonne (+~28% from 1 July 2025)** — every diverted tonne is direct council/ratepayer saving (quantifies the original "government spends a lot on waste removal" point). [EPA Victoria – waste levy](https://www.epa.vic.gov.au/waste-levy).
- **The e-waste ban needs a usable compliance path** — a ban with no easy "where do I take it?" answer under-performs; The Loop *is* that answer, lifting compliance.
- **Low-risk extension of existing spend** — they already fund Recycle Mate, the data hub, and repair-café guides; The Loop extends that investment rather than starting a new bet.

**Sparring discipline:** all of the above is **go-to-market positioning, not an MVP build requirement.** Build The Loop govt-data-powered and target-aligned; *pitch* it as "ready for Sustainability Victoria to adopt or fund." Do **not** let "who governs/operates it" creep into MVP scope — speccing an org chart instead of a product is the classic hackathon trap.

## 6. Approaches considered

### Approach A — The Loop: seeded reuse/repair router + light P2P + impact receipt *(Recommended)*
- **The approach:** Resident's item-type + location → nearest open-now, reachable, *capable* destination (incl. can-PAT-test) across a **seeded living map** (official recovery infrastructure data + curated community-repair anchors), plus a light P2P listing layer and an honest impact receipt. Web + MCP. E-waste/electricals is the hero category.
- **Why it might be right:** Highest **agency + reciprocity**; the seeded map kills the cold-start problem that dooms pure marketplaces; the e-waste-landfill-ban gives a *legal* reason the need is real; near-total architectural reuse of OpenNow → finishable today; clean SDG-12 story with a credible, data-backed civic narrative (real tonnage + cost figures).
- **Why it might be wrong:** Two-layer map (data-backed + curated) risks blurring authority if not labelled carefully; the P2P layer can look thin if over-promised. Mitigated by honest labelling + treating P2P as enrichment, not spine.
- **Cost:** Low-Med (shares OpenNow core/geo/design; new logic = the capability/PAT metadata, the seed-data pipeline, the impact-receipt conversion, the light P2P CRUD).
- **Best for:** Maximum citizen agency + a memorable reciprocity hook + a credible "the data supports it" defence, finishable in the time available.

### Approach B — Pure peer-to-peer sharing marketplace (broad, multi-category)
- **The approach:** Citizens list/claim anything (tools, e-waste, books, food, produce); the platform is the inventory.
- **Why it might be right:** Widest appeal; pure "ecosystem" feel; unlimited category growth.
- **Why it might be wrong:** **Cold-start kills it** — empty until both sides show up, and *no open data seeds it*; weak differentiation from Gumtree/Marketplace/Buy-Nothing groups; trust/safety nightmare for electricals (the PAT-testing problem lands on untrained citizens); the "make sure data supports it" criterion is *failed*, not met.
- **Cost:** Med-High (marketplace mechanics, trust/safety, moderation) for a demo that looks hollow.
- **Best for:** A funded multi-quarter product with a community-growth budget — not a hackathon, not this data.

### Approach C — "Is the City Circular?" accountability dashboard
- **The approach:** Visualise Melbourne/Victoria's waste tonnage, cost, and landfill-diversion performance from the rich open data — does the institution practise the circularity it asks of residents?
- **Why it might be right:** **Richest, most defensible data**; strong civic-transparency narrative.
- **Why it might be wrong:** Low *personal* agency — a dashboard, not an action (fails the deciding criterion: resident-first); citizen-as-spectator; doesn't touch the repair/e-waste bottlenecks at all.
- **Cost:** Med (data wrangling + charts; less novel UX).
- **Best for:** Judges who reward systemic transparency over individual utility. **Folded into A** as the data layer behind the impact receipt + an optional stretch view, not the spine.

---

## 7. Recommendation

**Build Approach A — The Loop — with C's rich waste data powering the civic narrative + impact receipt, and B's P2P sharing as a *light enrichment layer*, never the load-bearing wall.**

Rationale: it is the only approach that simultaneously (1) honours the resident-first deciding criterion, (2) **passes the "make sure the data supports it" hard constraint** — the statewide infrastructure CSV (geolocated, downloadable, CC-BY, updated Feb 2026) seeds a living map on day one, and the LG waste dashboard gives real tonnage/cost figures for the narrative — and (3) is the cheapest possible build because it **reuses OpenNow's entire engine**, differing only in lens (circular reuse vs crisis support), the capability/PAT metadata, and the impact-receipt conversion. Approach B fails the data constraint and the cold-start test; Approach C fails the agency test. The honest move is to *name the data shape*: official recovery infrastructure is data-backed and broad; the community-repair ecosystem is hand-curated and small — keep those two visually and verbally distinct, and frame deeper category/coverage growth as the explicit next step.

**Civic-coherence quick read (for the build team):**
- **Agency** — *Coherent.* The resident chooses an item and leaves with a *capable* destination + a one-step action. Guard against empty results outside e-waste/electricals — always offer "nearest place that accepts donations / a confirm-by-phone step."
- **Reciprocity** — *Strong, distinctively so.* The impact receipt returns visible value for almost no data — provided it stays honest. The free-platform framing reinforces it (we take nothing).
- **Alignment** — *At risk → mitigated.* Live hours + PAT-capability must match reality; the **estimate** layer is where alignment can break — keep it transparent and modest.
- **Signal Integrity** — *The dimension to watch, triply.* "Open now", "can take/test this", and "≈ CO₂ avoided" must each be act-on-able and never over-confident. Label estimates; show the basis; keep the official-vs-curated map distinction crisp; offer the call-to-confirm.

---

## 8. Stress-test results

- **First thing that could go wrong:** The map blurs "official recovery infrastructure" with "small curated community-repair set" and a judge catches an authority over-claim (or the P2P layer looks empty). → Label the two layers distinctly; treat P2P as enrichment with a few real hand-entered items; lead the demo with the e-waste/electricals flow where anchors + the legal driver are strongest.
- **Fallback if it fails:** If the citizen reuse path proves too thin to carry the story, **lean into Approach C** (the rich, defensible waste-cost accountability view) as the spine — same datasets already in hand, still SDG 12, still Melbourne-grounded.
- **Untested assumption(s):** #1 (is the seeded + curated set *enough* to feel alive) and #5 (check-before-binning behaviour). Confront #1 by a quick live count of metro recovery points + curated repair anchors per hero category before locking the spine; accept #5 as a habit-shift the tool nudges.
- **Simpler MVP version:** One page — pick **e-waste/electricals** → nearest open-now, can-take/can-test recovery or repair point near a Greater-Melbourne default + an impact-receipt line. No P2P, no MCP, no extension lanes.

---

## 9. Top 3–5 assumptions to validate first

*(Validation sprint not run — hackathon build-now context, Standard depth. Assumption #1 (coverage sufficiency) is the one to resolve first, via a 5-minute live count of metro-filtered recovery points + curated repair anchors per hero category before committing the spine; mitigated by the Approach-C pivot if it fails. #2 (assembling the curated community-repair layer) is the second to confront, by listing the named real anchors now.)*

---

## 10. Open questions remaining

- **Impact-receipt basis:** lock the diversion / avoided-CO₂ conversion ratios (per-item vs per-kg framing) and finalise the caveat wording. **Sharper, research-backed framing (see §5b):** distinguish *reuse-value preserved* (embodied carbon kept by repairing/reusing — the ~70%-of-lifecycle-energy-is-manufacturing point) from mere *material recovered* (what shredding/recycling achieves) — so the receipt honestly rewards moving *up* the waste hierarchy rather than just "you recycled." Candidate basis: published e-waste material-recovery / avoided-emissions ratios + the LG waste dashboard's cost-per-tonne figures — confirm a clean, citable source in the PRD.
- **Curated anchor set:** finalise the named community-repair anchors for the MVP (Brunswick Tool Library, Darebin Repair Café, City Library makerspaces, CoM-listed e-waste drop-offs) and their PAT-test/can-take flags.
- **Hero-category breadth:** e-waste/electricals only for the live demo, or e-waste + broken tools/appliances + a goods category? (Lean: e-waste hero, tools/appliances second, goods only if anchors support it.)
- **Shared core with OpenNow:** confirm in the PRD that the "route me to the right open, reachable, *capable* place" engine is factored **once** and parameterised by lens — avoid two divergent cores across OpenNow / The Loop / energy sibling.
- **P2P scope:** how light is "light"? (Lean: post + claim + mark-collected, no accounts, no messaging beyond a contact handoff.)
- **Extension-stub depth:** how much of the parts-matchmaker MCP surface and the crisis-support lane to expose as documented stubs vs a single "coming soon" tile.
- **Glow / SDG-12 framing:** include the Victorian SDG-12 priority line only if it's a clean one-liner.

---

## 11. Recommended next step

Run `/ryan-prd` from `C:\Users\ryann\Desktop\Antigravity\projects\claude-impact` to turn this brainstorm into a hyper-detailed PRD. **Note for the PRD:** there are now several sibling brainstorms in this lab (`-the-loop`, OpenNow `2026-05-23-brainstorm.md`, `-energy`, archived `-circular`) — point the PRD at **`docs/planning/2026-05-23-brainstorm-the-loop.md`** specifically, and spec OpenNow + The Loop as **one shared engine, two lenses**, not two cores.
