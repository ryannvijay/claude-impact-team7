# The Loop

> Intercept the moment of disposal. Find the nearest capable reuse/repair/recycle destination in Greater Melbourne — with an honest two-tier impact receipt.

---

## How it works

```
┌──────────────────────────────────────────────────────┐
│                    SURFACES                          │
│                                                      │
│  /route (web)   /give (P2P board)   MCP (Claude)     │
└───────────┬────────────┬────────────┬────────────────┘
            │            │            │
            └────────────▼────────────┘
                   @loop/core
         ┌─────────────────────────────┐
         │  anchors.ts   routing.ts    │
         │  impact.ts    p2pStore.ts   │
         └──────────────┬──────────────┘
                        │
            ┌───────────▼────────────┐
            │       data/            │
            │  anchors/official-     │
            │  recovery.csv          │
            │  anchors/community-    │
            │  repair.json           │
            │  p2p/listings.json     │
            └────────────────────────┘
```

**One engine, three surfaces.** No surface re-queries or re-models data — everything imports `@loop/core`.

### Routing algorithm

```
given: category + origin coords
         │
         ▼
1. accepts-this-category?  ──no──► drop
         │ yes
         ▼
2. within radius (8km)?    ──no──► drop
         │ yes
         ▼
3. requirePatTest set?     ──yes──► canPatTest == true?  ──no──► drop
         │ no / pass
         ▼
4. requireOpenNow set?     ──yes──► openNow !== "closed"? ──no──► drop
         │ no / pass
         ▼
5. SORT: tier rank first, then distance
         │
         reuse (0) < repair (1) < recycle (2)
         │
         ▼
   ranked destination list
```

Tier rank always beats proximity — a repair café 4 km away ranks above a council depot 1 km away.

### Impact receipt

```
┌─────────────────────────────────────────────────────┐
│ IMPACT ESTIMATE  (indicative only — ranges, not      │
│ measured figures)                                    │
├──────────────────────────┬──────────────────────────┤
│  Tier 1: Kept in use     │  Tier 2: Material         │
│  (reuse / repair path)   │  recovered (recycling     │
│                          │  counterfactual)          │
│  embodied carbon         │  mass diverted from       │
│  preserved by NOT        │  landfill × material-     │
│  making a new item       │  recovery rate            │
│                          │                           │
│  e.g. 55–70 kg CO₂e      │  e.g. 0.7–1.2 kg diverted│
│  [MDPI 2024 cited]       │  [ABS cited]              │
└──────────────────────────┴──────────────────────────┘
  If no defensible source exists for Tier 1, it is
  omitted entirely. Numbers are never fabricated.
```

---

## Example flow

**Scenario:** broken power drill, standing in Brunswick.

```
User opens /
  └─► picks: Tools & appliances → Power tool
  └─► suburb: Brunswick
  └─► submits

POST /api/route  { cat: "tools.power-tool", loc: "Brunswick" }
  └─► geocode("Brunswick") → { lat: -37.7670, lon: 144.9612 }
  └─► loadAnchors() → 17 anchors (8 official + 9 community)
  └─► routeDestinations({ category, origin, radius: 8000 })

Ranking output:
  #1  Brunswick Tool Library     repair   0.3 km  [community]  ← WINS: tier=repair
  #2  Darebin Repair Café        repair   5.4 km  [community]
  #3  Yarra RRC                  recycle  6.1 km  [official]
  #4  Moreland Coburg depot      recycle  7.2 km  [official]

Impact receipt for #1:
  Kept in use:      55–70 kg CO₂e preserved  [MDPI 2024 + Right to Repair AU]
  Material saved:   2.1–2.8 kg diverted       [ABS material intensity]
```

Council depot is closer. It ranks third. **Tier first.**

---

## Data sources

### Two layers

```
  OFFICIAL layer (grey ring markers on map)
  ──────────────────────────────────────────────────────
  Source: Victorian Recovered Resources Database
          (Sustainability Victoria Opendatasoft API)
  Refreshed via: scripts/refresh-anchors.ts (offline)
  Runtime:       baked CSV snapshot (data/anchors/
                 official-recovery.csv)
  Anchors: 8 sites

  COMMUNITY layer (green dot markers on map)
  ──────────────────────────────────────────────────────
  Source: hand-curated JSON (data/anchors/
          community-repair.json)
  Curation: individually verified against each org's
            published website; canPatTest=false unless
            PAT capability explicitly confirmed
  Anchors: 9 sites
```

### Official anchors (baked snapshot)

| Name | Suburb | Accepts |
|------|--------|---------|
| Sustainability VIC DetoxYourHome | Brunswick | ewaste (batteries, cables) |
| NTCRS drop-off | Coburg | phones, small appliances, cables |
| NTCRS drop-off | Richmond | phones, small appliances, cables |
| Yarra Resource Recovery Centre | Richmond | large appliances, tools, e-waste, furniture |
| Boroondara transfer station | Hawthorn | appliances, tools, e-waste |
| Darebin Resource Recovery Centre | Reservoir | large appliances, tools, e-waste |
| Merri-bek Coburg depot | Coburg | large appliances, tools, e-waste |
| City of Melbourne recycling hub | Melbourne CBD | batteries, cables |

### Community anchors (curated)

| Name | Suburb | Pathway | PAT-capable |
|------|--------|---------|-------------|
| Brunswick Tool Library | Brunswick | repair / reuse | ✓ |
| Darebin Repair Café | Preston | repair | ✓ |
| Yarra City Library makerspace | Carlton | repair / reuse | ✗ |
| Reverse Garbage Co-op | Coburg | reuse | ✗ |
| Officeworks battery & cable drop-off | Brunswick | recycle | ✗ |
| Moreland Council e-waste drop-off | Coburg | recycle | ✗ |
| Salvos Stores | Brunswick | reuse | ✗ |
| Brotherhood of St Laurence | Fitzroy | reuse | ✗ |
| Repair Café Fitzroy | Fitzroy | repair | ✗ |

PAT = Portable Appliance Testing. Required for electricals going into reuse/repair. `false` = not confirmed, not `unknown`.

---

## Suburbs and areas covered

The engine uses a 8 km haversine radius from the user's origin. All 17 anchors are concentrated in Melbourne's inner north and inner east.

```
        COBURG / RESERVOIR
        (Darebin RRC, Merri-bek depot,
         NTCRS, Reverse Garbage,
         Moreland e-waste)
              │
              ▼
  BRUNSWICK ──┤──── FITZROY
  (Tool Library,    (BSL, Repair Café)
   DetoxYourHome,        │
   Salvos,               │
   Officeworks)          ▼
              │      CARLTON
              │      (Library makerspace)
              │
              ▼
        RICHMOND / HAWTHORN
        (Yarra RRC, NTCRS,
         Boroondara depot)
              │
              ▼
        MELBOURNE CBD
        (Degraves St recycling hub)
```

A query from any inner-north suburb (Brunswick, Fitzroy, Collingwood, Northcote, Thornbury) will surface 4–8 results within radius. Outer suburbs (Ringwood, Frankston, Werribee) will likely return `fallback: "widen-radius"` — no results in the baked dataset.

**In-bbox check:** any geocoded address must fall within lat −38.5 to −37.4, lon 144.2 to 145.8 (Greater Melbourne bounding box) or the page returns the geocode-fail error state.

---

## MCP server

The `@loop/mcp` stdio server exposes the core engine as Claude-callable tools. Instead of a web form, you ask conversationally — Claude decides which tool to call and formats the answer.

```
Claude Desktop
      │
      │  JSON-RPC over stdin/stdout
      ▼
  loop-mcp (node packages/mcp/dist/server.js)
      │
      ├── find_reuse_destinations   ← full ranked list
      ├── route_item                ← best result + impact (hero tool)
      ├── estimate_impact           ← impact only, any pathway
      ├── browse_p2p_items          ← open P2P board listings
      │
      ├── match_parts_need          ← [STUB — designed, not built]
      └── crisis_support            ← [STUB — designed, not built]
```

### Why use it over the web UI

- Ask in plain language without knowing the category taxonomy
- Combine tools in one turn: "find somewhere near me AND tell me the impact AND check the P2P board"
- Pipe results into a larger agent workflow (e.g. council service bot, circular-economy dashboard)
- No browser needed — works inside any MCP-compatible client

### Setup

```bash
# 1. build the server
pnpm --filter @loop/mcp build

# 2. add to claude_desktop_config.json
#    macOS: ~/Library/Application Support/Claude/
#    Windows: %APPDATA%/Claude/
```

```jsonc
{
  "mcpServers": {
    "loop": {
      "command": "node",
      "args": ["/absolute/path/to/projects/claude-impact/packages/mcp/dist/server.js"],
      "env": {
        "NODE_TLS_REJECT_UNAUTHORIZED": "0"
      }
    }
  }
}
```

```bash
# 3. restart Claude Desktop, then ask:
"Where can I take a broken power drill near Brunswick, open now?"
"What's the carbon impact of repairing a small appliance vs recycling it?"
"What's on the Brunswick P2P give board?"
```

### Tool reference

```
route_item(category, location, [requireOpenNow], [requirePatTest])
  → { top: RankedDestination, impact: ImpactEstimate, alternatives: [...] }
  Best single next-step + two-tier impact in one call.

find_reuse_destinations(category, location, [radius], [requireOpenNow], [requirePatTest])
  → { destinations: RankedDestination[], fallback? }
  Full ranked list. Use when you need all options, not just the top.

estimate_impact(category, pathway, [qty])
  → { keptInUse?: { low, high, unit, basis }, materialRecovered?: { ... } }
  Impact only, no routing. Pathway: "reuse" | "repair" | "recycle".

browse_p2p_items([category], [suburb])
  → P2PListing[]  (contact fields redacted)
  Read-only view of the give board. Claim via /give in the browser.
```

---

## Run locally

```bash
pnpm install
pnpm -r test                      # 28 tests — must be green before demo
pnpm --filter @loop/web dev       # http://localhost:3000
```

**After any test run:** restore `data/p2p/listings.json` — the test suite truncates it. The 3 demo seed items (bookshelf / kettle / cables) should be in place before a demo.

See `docs/demo-script.md` for the 60-second walkthrough.
