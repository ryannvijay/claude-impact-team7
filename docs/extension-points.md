# Extension points — designed, not built

The Loop's MCP surface exposes two tools that return `{ status: "designed-not-built" }` today. Both are real surfaces, not placeholders — the data model, ranking, and UI affordances are designed so the surface can ship in a single follow-on phase.

## `match_parts_need`

- **Input:** `{ part: string, location: {lat, lon} }`.
- **Output:** `{ donors: RankedDonor[], orgs: RepairOrg[] }` where `RankedDonor` is the same shape as the P2P listing plus a `partRelevance: number` 0–1, and `RepairOrg` is an `Anchor` with `pathwaysOffered: ["repair"]` and `acceptsPartsRequests: true`.
- **Ranking rule:** P2P donors first if a high-confidence text match exists, else community repair orgs that part out donor items.
- **Build path:** add a `partsIndex.ts` to `@loop/core` that ingests donor-listing titles + a small synonym map; expose `matchParts({ part, listings })` returning `RankedDonor[]`.

## `crisis_support`

- **Input:** `{ location: {lat, lon}, urgency: "info" | "today" | "urgent" }`.
- **Output:** `{ services: CrisisService[] }` where `CrisisService = { name, suburb, hours, intakeNote, phone, url, tier: "info" | "today" | "urgent" }`.
- **Ranking rule:** match `tier` to `urgency`; within tier, rank by distance.
- **Build path:** curate a `data/crisis/services.json` mirroring the community-repair JSON shape; expose `loadCrisis()` from `@loop/core`.

Both stubs link here so downstream consumers see *what they would return* rather than just an empty payload.
