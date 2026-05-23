---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 06
phase_slug: mcp-server
status: not_started
depends_on: [phase-02, phase-05.5]
estimated_tasks: 7
---

# Phase 06 — MCP server (4 live tools + 2 documented stubs)

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.

## Goal

Ship `@loop/mcp`, a stdio MCP server that exposes the keystone engine as conversational tools. Four live tools (`find_reuse_destinations`, `route_item`, `estimate_impact`, `browse_p2p_items`) and two **documented stubs** (`match_parts_need`, `crisis_support`) that return a `{ status: "designed-not-built", note, extensionPointDoc }` payload — present in `tools/list`, transparent that they're not built yet, and visibly designed enough to pass a hostile review.

**Hero smoke-test (post phase-05.5):** *"where can I take my old power drill near Brunswick, open now?"* over `route_item({ category: "tools.power-tool", ... })` — expect Brunswick Tool Library top, with a defined `keptInUse` impact range. Microwave query (`ewaste.small-appliance` + `requirePatTest: true`) is the second smoke beat — it still validates PAT-test routing.

## Prerequisites

- **Files this phase assumes exist** *(from Phase 02, 05, and 05.5):*
  - `packages/core/src/` exports: `loadAnchors`, `routeDestinations`, `estimateImpact`, `loadAllP2P`, types `Category`, `Pathway`, `Coords`.
  - `data/anchors/`, `data/p2p/listings.json` populated.
  - `@loop/core` builds cleanly (`pnpm --filter @loop/core build`).
  - **Phase 05.5 done:** `tools-appliances` is hero in `TAXONOMY`; `CategoryLeaf` includes `tools.garden-tool`, `tools.ladder`, `tools.cleaning-appliance`; routing's `ELECTRICAL_CATEGORIES` includes `tools.power-tool` and `tools.cleaning-appliance`; impact table has rows for `tools.power-tool` (basis: mdpi2024 + rightToRepairAU) and `tools.cleaning-appliance`; 9 community anchors + 4 retagged official RRCs accept tool categories. MCP tool descriptions and smoke queries below already reflect this — if 05.5 is **not** green, stop and execute it first.
- **Decisions locked upstream:**
  - **No AI NL mapping in this phase.** `route_item` accepts `{ category, location, radiusMeters?, requirePatTest? }` — typed category, not free text. AI free-text→category is documented as a stretch lane.
  - **Stubs are tools, not silence.** `match_parts_need` and `crisis_support` appear in `tools/list` with full descriptions and schemas. They return a stable payload that explains *what they would do* and links to the architectural extension point doc. Hiding them would understate the design surface; faking them would be dishonest.
  - **Stdio + log-to-stderr only.** stdout is the MCP transport. Any `console.log` on stdout will crash the JSON-RPC channel.
  - **Catch everything; return `{error}` instead of throwing.** A thrown error closes the channel; an `{error: "..."}` keeps it alive (lab pattern).
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §2 (user story 4, feature 7), §4 (MCP tools)
  - `../claude-impact-lab/packages/mcp/src/{server.ts, tools.ts}` (fork target — pattern, not literal code)

## Success Criteria (Definition of Done for this phase)

- [ ] `packages/mcp/package.json` declares `@loop/mcp` as a bin-exporting stdio server with `@modelcontextprotocol/sdk` as a dep.
- [ ] `pnpm --filter @loop/mcp build` produces `dist/server.js` with a shebang.
- [ ] Running `node packages/mcp/dist/server.js` against a stdin-piped `tools/list` JSON-RPC request returns 6 tools: 4 live + 2 stubs.
- [ ] **Hero (tools-first):** `route_item({ category: "tools.power-tool", location: { lat: -37.7670, lon: 144.9612 }, radiusMeters: 8000 })` returns a single top destination (expect Brunswick Tool Library, `pathwayTier ∈ {"reuse", "repair"}`) + an `estimate_impact` body with a defined `keptInUse` range and `rightToRepairAU` in `basis`. Matches what the web `/route` page shows for the same query.
- [ ] **Second beat (still valid):** `route_item({ category: "ewaste.small-appliance", location: { lat: -37.7670, lon: 144.9612 }, requirePatTest: true })` returns a single top destination + an `estimate_impact` body, matching the web `/route` for the same query.
- [ ] `match_parts_need(...)` and `crisis_support(...)` return `{ status: "designed-not-built", note, extensionPointDoc }`.
- [ ] A smoke-test script (`packages/mcp/scripts/smoke.ts`) calls `tools/list` and `route_item`, prints results to stderr (with `process.stdout` reserved for the transport in real runs), and exits 0 on success.
- [ ] `pnpm -r test` still green.
- [ ] `docs/mcp-claude-desktop.md` shows the exact stanza to drop into `claude_desktop_config.json`.

## Tasks

### Task 1: Scaffold `@loop/mcp` package

**Files:**
- Create: `packages/mcp/package.json`
- Create: `packages/mcp/tsconfig.json`
- Create: `packages/mcp/src/server.ts` (skeleton)

- [ ] **Step 1.1 — `packages/mcp/package.json`**

  ```json
  {
    "name": "@loop/mcp",
    "version": "0.1.0",
    "type": "module",
    "main": "./dist/server.js",
    "bin": { "loop-mcp": "./dist/server.js" },
    "scripts": {
      "build": "tsc -p tsconfig.json && node -e \"require('fs').chmodSync('dist/server.js', 0o755)\"",
      "start": "node dist/server.js",
      "smoke": "tsx scripts/smoke.ts",
      "lint": "tsc -p tsconfig.json --noEmit"
    },
    "dependencies": {
      "@loop/core": "workspace:*",
      "@modelcontextprotocol/sdk": "^1.0.0"
    },
    "devDependencies": {
      "@types/node": "^20.0.0",
      "tsx": "^4.19.0",
      "typescript": "^5.6.0"
    }
  }
  ```

- [ ] **Step 1.2 — `packages/mcp/tsconfig.json`**

  ```json
  {
    "extends": "../../tsconfig.base.json",
    "compilerOptions": { "outDir": "dist", "rootDir": "src", "module": "ESNext" },
    "include": ["src/**/*"]
  }
  ```

- [ ] **Step 1.3 — `packages/mcp/src/server.ts`** (shebang + skeleton — Task 2 fills the tools)

  ```ts
  #!/usr/bin/env node
  import { Server } from "@modelcontextprotocol/sdk/server/index.js";
  import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
  import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
  import { TOOLS, dispatch } from "./tools.js";

  // stdout is the transport; log to stderr only.
  const log = (...args: unknown[]) => console.error("[loop-mcp]", ...args);

  async function main() {
    const server = new Server({ name: "loop-mcp", version: "0.1.0" }, { capabilities: { tools: {} } });

    server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

    server.setRequestHandler(CallToolRequestSchema, async (req) => {
      const { name, arguments: args } = req.params;
      try {
        const result = await dispatch(name, args ?? {});
        return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        // Stay on the wire — return error payload, do not throw.
        return { content: [{ type: "text", text: JSON.stringify({ error: message, tool: name }) }], isError: true };
      }
    });

    const transport = new StdioServerTransport();
    await server.connect(transport);
    log("ready");
  }

  main().catch((e) => { console.error("[loop-mcp] fatal", e); process.exit(1); });
  ```

- [ ] **Step 1.4 — Commit**

  ```bash
  git add packages/mcp/package.json packages/mcp/tsconfig.json packages/mcp/src/server.ts
  git commit -m "phase-06: scaffold @loop/mcp (stdio + log-to-stderr posture)"
  ```

### Task 2: `tools.ts` — 4 live + 2 stubs

**Files:**
- Create: `packages/mcp/src/tools.ts`

- [ ] **Step 2.1 — Write `packages/mcp/src/tools.ts`**

  ```ts
  import {
    loadAnchors, routeDestinations, estimateImpact, loadAllP2P,
    type Category
  } from "@loop/core";

  type ToolDef = {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
  };

  export const TOOLS: ToolDef[] = [
    {
      name: "find_reuse_destinations",
      description:
        "Find capable reuse/repair/recycle destinations for a given tool, appliance, e-waste, or household item near a Greater Melbourne location. Ranks reuse/repair pathways above recycle (waste hierarchy), then by distance. Each result names its pathway tier explicitly.",
      inputSchema: {
        type: "object",
        required: ["category", "location"],
        properties: {
          category: { type: "string", description: "Loop category id, e.g. 'tools.power-tool', 'tools.hand-tool', 'ewaste.small-appliance', 'goods.furniture'." },
          location: {
            type: "object",
            required: ["lat", "lon"],
            properties: {
              lat: { type: "number" },
              lon: { type: "number" }
            }
          },
          radiusMeters: { type: "number", description: "Default 8000" },
          requireOpenNow: { type: "boolean" },
          requirePatTest: { type: "boolean", description: "If true, restrict to PAT-test-capable destinations (electricals)." }
        }
      }
    },
    {
      name: "route_item",
      description:
        "End-to-end: take an item category + location, return the single best capable next-step destination AND an honest two-tier impact estimate. The conversational hero — answers 'where do I take this, and does it matter?' in one call.",
      inputSchema: {
        type: "object",
        required: ["category", "location"],
        properties: {
          category: { type: "string" },
          location: { type: "object", required: ["lat", "lon"], properties: { lat: { type: "number" }, lon: { type: "number" } } },
          radiusMeters: { type: "number" },
          requireOpenNow: { type: "boolean" },
          requirePatTest: { type: "boolean" }
        }
      }
    },
    {
      name: "estimate_impact",
      description:
        "Return the two-tier impact estimate for a category + pathway. 'keptInUse' is embodied carbon preserved by reuse/repair; 'materialRecovered' is what recycling salvages. Figures are ranges with an 'indicative only' caveat.",
      inputSchema: {
        type: "object",
        required: ["category", "pathway"],
        properties: {
          category: { type: "string" },
          pathway: { type: "string", enum: ["reuse", "repair", "recycle"] },
          qty: { type: "number", description: "Default 1" }
        }
      }
    },
    {
      name: "browse_p2p_items",
      description:
        "List currently open peer-to-peer give items on the Loop board, optionally filtered by category or suburb. Contact details are redacted; claiming a listing on the web reveals contact.",
      inputSchema: {
        type: "object",
        properties: {
          category: { type: "string" },
          suburb: { type: "string" }
        }
      }
    },
    {
      name: "match_parts_need",
      description:
        "[STUB — DESIGNED, NOT BUILT] Match a needed part to anyone listing the donor item locally. Designed extension surface: same shape as find_reuse_destinations + a 'part' field. Will return designed-not-built payload until built.",
      inputSchema: {
        type: "object",
        required: ["part", "location"],
        properties: {
          part: { type: "string", description: "Free-text part needed, e.g. 'kettle thermostat'." },
          location: { type: "object", required: ["lat", "lon"], properties: { lat: { type: "number" }, lon: { type: "number" } } }
        }
      }
    },
    {
      name: "crisis_support",
      description:
        "[STUB — DESIGNED, NOT BUILT] Connect a resident at the moment of disposal to crisis & wellbeing supports (financial hardship, displacement). Designed extension surface: returns a curated list with hours and intake notes. Will return designed-not-built payload until built.",
      inputSchema: {
        type: "object",
        properties: {
          location: { type: "object", required: ["lat", "lon"], properties: { lat: { type: "number" }, lon: { type: "number" } } },
          urgency: { type: "string", enum: ["info", "today", "urgent"] }
        }
      }
    }
  ];

  type Args = Record<string, unknown>;

  async function callFind(args: Args) {
    const { official, community } = await loadAnchors();
    const result = routeDestinations({
      category: args.category as Category,
      origin: args.location as { lat: number; lon: number },
      radiusMeters: (args.radiusMeters as number) ?? 8000,
      requireOpenNow: args.requireOpenNow as boolean | undefined,
      requirePatTest: args.requirePatTest as boolean | undefined,
      anchors: [...official, ...community]
    });
    return result;
  }

  async function callRouteItem(args: Args) {
    const route = await callFind(args);
    if (route.destinations.length === 0) {
      return { top: null, fallback: route.fallback, impact: null };
    }
    const top = route.destinations[0]!;
    const impact = estimateImpact({
      category: args.category as Category,
      pathway: top.pathwayTier,
      qty: 1
    });
    return { top, impact, alternatives: route.destinations.slice(1, 4) };
  }

  async function callImpact(args: Args) {
    return estimateImpact({
      category: args.category as Category,
      pathway: args.pathway as "reuse" | "repair" | "recycle",
      qty: (args.qty as number) ?? 1
    });
  }

  async function callBrowseP2P(args: Args) {
    const all = await loadAllP2P();
    const open = all.filter((l) => l.status === "open").map((l) => ({
      ...l, contactEmail: undefined, contactPhone: undefined
    }));
    return open.filter((l) =>
      (!args.category || l.category === args.category) &&
      (!args.suburb || l.suburb.toLowerCase() === (args.suburb as string).toLowerCase())
    );
  }

  function stub(name: string, what: string) {
    return {
      status: "designed-not-built" as const,
      tool: name,
      note: what,
      extensionPointDoc: "docs/extension-points.md#" + name
    };
  }

  export async function dispatch(name: string, args: Args) {
    switch (name) {
      case "find_reuse_destinations": return callFind(args);
      case "route_item":              return callRouteItem(args);
      case "estimate_impact":         return callImpact(args);
      case "browse_p2p_items":        return callBrowseP2P(args);
      case "match_parts_need":
        return stub("match_parts_need",
          "Would match the given part to active P2P listings + community anchors that part out donor items. Designed shape: returns ranked donor sources + suggested takeover orgs.");
      case "crisis_support":
        return stub("crisis_support",
          "Would return curated crisis & wellbeing services (financial hardship, displacement) keyed to the user's location and urgency. Designed shape: list with hours, intake notes, and a single hotline tier-1.");
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }
  ```

- [ ] **Step 2.2 — Commit**

  ```bash
  git add packages/mcp/src/tools.ts
  git commit -m "phase-06: tools.ts (4 live + 2 documented stubs)"
  ```

### Task 3: Extension-points doc

**Files:**
- Create: `docs/extension-points.md`

- [ ] **Step 3.1 — Write the doc**

  ```markdown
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
  ```

- [ ] **Step 3.2 — Commit**

  ```bash
  git add docs/extension-points.md
  git commit -m "phase-06: extension-points doc (designed surfaces for both stubs)"
  ```

### Task 4: Smoke test script

**Files:**
- Create: `packages/mcp/scripts/smoke.ts`

- [ ] **Step 4.1 — Write `smoke.ts`**

  ```ts
  // Programmatic smoke test of the dispatch surface — does not boot the stdio transport.
  // Verifies the hero microwave query and that stubs return designed-not-built payloads.

  import { TOOLS, dispatch } from "../src/tools.js";

  async function main() {
    console.error(`[smoke] ${TOOLS.length} tools registered`);
    if (TOOLS.length !== 6) throw new Error(`expected 6 tools, got ${TOOLS.length}`);

    // Hero (tools-first) — should land on Brunswick Tool Library with a defined keptInUse range.
    const route = await dispatch("route_item", {
      category: "tools.power-tool",
      location: { lat: -37.7670, lon: 144.9612 },
      radiusMeters: 8000
    });
    console.error("[smoke] route_item (power tool) top:", JSON.stringify((route as { top?: { name?: string } }).top?.name));
    if (!(route as { top?: unknown }).top) throw new Error("no top destination for tools.power-tool");
    if (!(route as { impact?: { keptInUse?: unknown } }).impact?.keptInUse) {
      throw new Error("expected keptInUse range on tools.power-tool (basis: mdpi2024 + rightToRepairAU)");
    }

    // Second beat — microwave + requirePatTest still validates PAT routing.
    const routeMicrowave = await dispatch("route_item", {
      category: "ewaste.small-appliance",
      location: { lat: -37.7670, lon: 144.9612 },
      radiusMeters: 8000,
      requirePatTest: true
    });
    console.error("[smoke] route_item (microwave + PAT) top:", JSON.stringify((routeMicrowave as { top?: { name?: string } }).top?.name));
    if (!(routeMicrowave as { top?: unknown }).top) throw new Error("no top destination for microwave");

    const stub = await dispatch("match_parts_need", {
      part: "kettle thermostat",
      location: { lat: -37.7670, lon: 144.9612 }
    });
    if ((stub as { status?: string }).status !== "designed-not-built") {
      throw new Error("stub did not return designed-not-built payload");
    }

    const p2p = await dispatch("browse_p2p_items", { category: "ewaste.small-appliance" });
    console.error("[smoke] p2p open kettles:", (p2p as unknown[]).length);

    console.error("[smoke] OK");
  }
  main().catch((e) => { console.error("[smoke] FAIL", e); process.exit(1); });
  ```

- [ ] **Step 4.2 — Run smoke**

  Run: `pnpm --filter @loop/mcp smoke`
  Expected: stderr prints OK; exit 0.

- [ ] **Step 4.3 — Commit**

  ```bash
  git add packages/mcp/scripts/smoke.ts
  git commit -m "phase-06: smoke script (verifies hero route_item + stub posture)"
  ```

### Task 5: Build the bin + verify shebang

- [ ] **Step 5.1 — Build**

  Run: `pnpm --filter @loop/mcp build`
  Expected: `packages/mcp/dist/server.js` exists with the `#!/usr/bin/env node` shebang and is executable.

- [ ] **Step 5.2 — Sanity-pipe `tools/list`**

  Run *(in bash)*:
  ```bash
  printf '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\n' | node packages/mcp/dist/server.js
  ```
  Expected: a single JSON line on stdout listing 6 tools; stderr shows `[loop-mcp] ready`.

  *(If the SDK version uses a slightly different request envelope and complains, follow the SDK's docs — the test is "we can list tools over stdio without crashing", not the exact line above.)*

- [ ] **Step 5.3 — Commit (none expected unless tweaks)**

### Task 6: Claude Desktop integration doc

**Files:**
- Create: `docs/mcp-claude-desktop.md`

- [ ] **Step 6.1 — Write the doc**

  ```markdown
  # Wiring The Loop MCP into Claude Desktop

  Drop this into `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`; Windows: `%APPDATA%/Claude/`):

  ```jsonc
  {
    "mcpServers": {
      "loop": {
        "command": "node",
        "args": ["<absolute path to repo>/packages/mcp/dist/server.js"],
        "env": {
          "NODE_TLS_REJECT_UNAUTHORIZED": "0"
        }
      }
    }
  }
  ```

  Then in Claude Desktop ask (hero, tools-first):

  > Where can I take my old power drill near Brunswick, open now?

  The assistant should call `loop.route_item({ category: "tools.power-tool", location: { lat: -37.7670, lon: 144.9612 }, requireOpenNow: true })` and return the Brunswick Tool Library (or Darebin Repair Café if it's their Saturday) with a `keptInUse` impact range cited to MDPI 2024 + Right to Repair Australia.

  Second demo beat (microwave + PAT routing):

  > Where can I take a broken microwave near Brunswick, open now, that can test it?

  Expect `loop.route_item({ category: "ewaste.small-appliance", ..., requirePatTest: true })` → same top result with the PAT-capable filter applied.
  ```

- [ ] **Step 6.2 — Commit**

  ```bash
  git add docs/mcp-claude-desktop.md
  git commit -m "phase-06: Claude Desktop integration doc"
  ```

### Task 7: Update `state.md`

- [ ] **Step 7.1 — Edit `docs/planning/plan/state.md`**: phase-06 → `done`, `current_phase: 07`, append handoff note. Add a decisions-log entry that NL mapping stays a stretch.

## Risks for this phase

- **stdout pollution killing the transport.** Any `console.log` in `@loop/mcp` (or in any code it imports!) will crash the JSON-RPC channel. The `console.error` discipline is non-negotiable. If `@loop/core` ever adds a `console.log`, it will leak into the MCP run — grep before shipping.
- **`@modelcontextprotocol/sdk` shape drift.** The SDK has shifted a few times; if `Server`, `StdioServerTransport`, or the request schemas don't match the installed version, follow the version's README — the architecture stays the same. Don't downgrade to chase a tutorial.
- **Stub leakage into the demo.** If the demo script accidentally asks the assistant a "find me parts" question, it will land on the stub. The stub returns honest `designed-not-built` — that's fine. The demo script (Phase 07) should not lean on the stubs as if they're live.
- **Path resolution from MCP runtime.** `loadAnchors`, `loadAllP2P` both use `process.cwd()` to find the data files. When invoked through Claude Desktop the cwd is **the project root** if you launched it that way, but Desktop runs the `node` command with the system root by default. Mitigation: in the Claude Desktop config above we point at the absolute dist path — and `@loop/core` resolves data files relative to `process.cwd()`. If this misfires, set `cwd` explicitly in the MCP config: `"cwd": "<absolute repo path>"`.

## Handoff to next phase

- **State to update in `plan/state.md`:** mark phase 06 `done`, set `current_phase: 07`, append handoff note.
- **Files that should exist after this phase:**
  - `packages/mcp/{package.json, tsconfig.json}`
  - `packages/mcp/src/{server.ts, tools.ts}`
  - `packages/mcp/scripts/smoke.ts`
  - `packages/mcp/dist/server.js` (built)
  - `docs/{extension-points.md, mcp-claude-desktop.md}`
- **What the NEXT phase assumes:**
  - The MCP server boots, lists 6 tools, answers `route_item` and `estimate_impact` correctly. Phase 07's demo script will reference this as the "conversational lane" of the demo.
  - The two stubs are visible-in-list and return the designed-not-built payload.

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 06 done 2026-05-XX. Shipped: @loop/mcp stdio with 4 live tools + 2 documented stubs; smoke passes route_item; Claude Desktop config doc. Watch for: any stdout pollution leaking into MCP runs — must stay stderr-only. Next phase (07) starts at: `apps/web/components/loop/ExtensionTile.tsx` + `docs/demo-script.md`._
