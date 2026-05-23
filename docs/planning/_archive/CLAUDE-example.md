# CLAUDE.md — MyBlock Melbourne

Guidance for Claude Code working in this repository.

## What this is

**MyBlock Melbourne** — a café/hospitality pre-lease site check for the Melbourne Claude Impact Lab
hackathon. Enter a shopfront address → get a grounded, source-cited "Site Decision Brief" (viability
/ risk / what to verify before signing) built from live City of Melbourne open data.

Architecture: **one shared civic-intelligence core (`@myblock/core`) exposed through three thin
surfaces** — web app (Next.js), MCP server, CLI. The core is built first; all surfaces import it and
none re-query the API independently.

## Current state

**ALL 11 phases complete. Project is demo-ready.** See `docs/planning/plan/state.md` for the full phase log.

The `/brief` page is a **dashboard** (verdict band + signal radar + 5 KPI scorecards + 3 Recharts charts + Leaflet map + collapsible full analysis). All three surfaces (web, CLI, MCP) are built and wired to `@myblock/core`. Demo profiles ship in `data/demo-profiles/`. The 60-second demo script is at `docs/demo-script.md`.

```
docs/planning/2026-05-22-prd.md                      # BINDING spec
docs/planning/2026-05-22-frontend-dashboard-revamp.md # BINDING plan for the dashboard revamp (Phases 10–11)
docs/planning/2026-05-21-dataset-map-analysis.md     # BINDING data reference (dataset IDs, fields, gotchas)
docs/planning/plan/state.md                          # Phase index + current status — read first in every session
docs/planning/plan/phases/phase-NN-*.md              # 11 self-contained execution docs
docs/planning/design/site-brief-mockup.html          # LOCKED design reference ("Editorial Civic Broadsheet")
```

**Start every build session by reading `state.md`.** Then read the current phase doc. Do not read
the full PRD unless the phase doc directs you to.

## The non-negotiable gate

**Phase 02 gate is now GREEN.** Demo profiles in `data/demo-profiles/*.json`. All surfaces (`packages/cli`, `apps/web`, `apps/mcp`) import `@myblock/core` — none re-query the API directly.

## Tech stack

- **Language:** TypeScript end-to-end, Node 20+
- **Monorepo:** pnpm workspaces + Turborepo (`packages/core`, `packages/cli`, `apps/web`, `apps/mcp`)
- **Web:** Next.js 15 (App Router; spec said 16 but 15.x is latest available — fully compatible) + Tailwind CSS v4 (oklch tokens; shadcn only if genuinely needed, restyled)
- **Charts:** Recharts (added Phase 11), restyled to the broadsheet oklch tokens — radar/donut/bar; client-only components
- **Map:** Leaflet + OSM tiles (lightweight; droppable Phase 08)
- **AI:** `@anthropic-ai/sdk`, model `claude-sonnet-4-6`, streamed
- **MCP:** `@modelcontextprotocol/sdk`, stdio transport
- **CLI:** commander + `@myblock/core`
- **Geocoding:** Nominatim (OpenStreetMap), Melbourne `viewbox` + `countrycodes=au`
- **Persistence:** file-based only — `data/demo-profiles/*.json` + in-memory TTL `Map`. No DB.

Commands:
- `pnpm install` · `pnpm -r build` · `pnpm -r test` · `pnpm dev`
- Per-package: `pnpm --filter @myblock/core test` · `pnpm --filter @myblock/core build`
- Web app: `pnpm --filter @myblock/web dev` (run from repo root — pnpm resolves CWD to `apps/web`)
- Demo profiles: `pnpm --filter @myblock/core demo:gen` (regenerates `data/demo-profiles/*.json`)

## Running the dev server

```powershell
# Start (run from repo root — opens on http://localhost:3000)
pnpm --filter @myblock/web dev

# Custom port if 3000 is taken
pnpm --filter @myblock/web dev -- --port 3001

# Stop: Ctrl+C in the terminal running the server
```

Key routes once running:
- `http://localhost:3000/` — home page (address input + demo chips)
- `http://localhost:3000/brief?demo=lygon-carlton` — demo brief (no network needed)
- `http://localhost:3000/brief?demo=degraves-cbd` — richer demo (strong footfall + disruption)
- `http://localhost:3000/brief?address=<address>` — live brief (hits City of Melbourne API)

## Build & run

```bash
# Install
pnpm install

# Build all packages
pnpm -r build

# Test all packages (includes live API tests)
pnpm -r test

# Lint (Next.js ESLint)
pnpm -r lint

# Core package only
pnpm --filter @myblock/core test
pnpm --filter @myblock/core build

# Regenerate demo profiles
pnpm --filter @myblock/core demo:gen

# Web dev server
pnpm --filter @myblock/web dev

# CLI (after building core + cli)
node packages/cli/dist/index.js profile "412 Lygon Street, Carlton"
node packages/cli/dist/index.js profile lygon-carlton --demo

# MCP server
node packages/mcp/dist/server.js
```

## Design

**Visual style** is locked to `docs/planning/design/site-brief-mockup.html`: **Editorial Civic
Broadsheet** — broadsheet newspaper × financial research note. Fonts: Fraunces (display) / Newsreader
(body) / IBM Plex Mono (utility). Light ("morning paper") and dark ("evening edition") modes. Verdict
masthead animates variable-weight serif on load. **Not** clean SaaS.

**Layout/structure** of `/brief` is being revamped (Phases 10–11) from the original newspaper *reader*
(masthead → 2-col article/rail → ledger) into an insight **dashboard**: masthead bar → verdict band +
signal radar → 5 KPI scorecards → chart row (parking donut / competition bars / development breakdown)
→ map slot + "Before you sign" → collapsible "full analysis" (the old prose, kept) → sources ledger.
The *styling* above is unchanged — only the structure becomes scannable. Charts are Recharts restyled
to the oklch tokens (no generic chart look). Binding: `docs/planning/2026-05-22-frontend-dashboard-revamp.md`.

## Accessing the City of Melbourne Open Data API

Opendatasoft Explore API v2.1:

```
https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets
https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets/{id}/records
```

**IMPORTANT — Bash networking is sandboxed.** Use PowerShell `Invoke-RestMethod` for any live API
calls from within Claude's tools. Node `fetch` in the *running app* is **not** sandboxed.

```powershell
$base = 'https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets'
$d = Invoke-RestMethod -Uri "$base/development-activity-monitor" -Headers @{ 'User-Agent' = 'Mozilla/5.0' }
$d.fields | ForEach-Object { "$($_.name) :: $($_.type)" }

function Q($id,$q){ Invoke-RestMethod -Uri ("$base/$id/records?$q") -Headers @{ 'User-Agent'='Mozilla/5.0' } }
$enc = [uri]::EscapeDataString("within_distance(point, geom'POINT(144.9674 -37.8001)', 300m)")
(Q 'business-establishments-with-address-and-industry-classification' "where=$enc%20and%20census_year=date'2024'&select=count(*)%20as%20n").results
```

- v2.1 metadata: `$d.fields` and `$d.metas.default` (no `.dataset` wrapper).
- Geo filter: `within_distance(<field>, geom'POINT(lon lat)', Nm)` — **longitude before latitude**.

### Data gotchas

- Census-style datasets (businesses, car parks, buildings): filter to `census_year=2024` — snapshots, not live.
- Pedestrian past-hour feed: filter to latest 60 min from `max(sensing_datetime)` — never sum unfiltered. **ODSQL `date'X' - 60 minutes` arithmetic is unsupported (400 error).** Compute the lower bound in JS: `new Date(new Date(maxTs).getTime() - 60*60*1000).toISOString()` and pass as a literal ISO string in `where`. The past-hour sum is city-wide (no geo filter) — treat as a macro signal, not a per-site count.
- Parking sensors: live; availability signal is `status_description` (`Present`/`Unoccupied`).
- Building permits: filter `issue_date <= demo_date` (future rows exist to 2027).
- No usable geometry on: customer service requests, building permits, parking restrictions — render as cards, not map points.
- `kerbsideid → bayid` sensor→restriction join does **not** match.
- **Verified geo field names (live-checked 2026-05-22):** `business`→`point`; `pedestrianSensors`, `onStreetSensors`, `offStreetParking`, `publicToilets`, `buildings`→`location`; `development`→`geopoint`. For any new dataset: `$d.fields | Where-Object { $_.type -eq 'geo_point_2d' }` — do not guess.

## Environment gotchas (this machine)

- **SSL proxy intercepts Node `fetch`.** Every new package's `test`/`dev` scripts must use `cross-env NODE_TLS_REJECT_UNAUTHORIZED=0`. Add `cross-env` to that package's `devDependencies`. Already set in `@myblock/core` — replicate to every new package.
- **`process` not available in TS without node types.** Every new package's `tsconfig.json` needs `"types": ["node"]` in `compilerOptions`, and `@types/node` in `devDependencies`.
- **`npm strict-ssl` is off on this machine** (`npm config set strict-ssl false`) — required to install packages via `npm`/`pnpm`.
- **PowerShell env var + command chaining.** `&&` does NOT set `$env:X` inline in PowerShell. Use semicolons: `; $env:NODE_TLS_REJECT_UNAUTHORIZED='0'; node …`
- **No tsconfig `references` without `composite: true`.** New packages should NOT add `references` pointing at `packages/core` — core lacks `composite: true` and it causes TS errors. pnpm workspace symlinks resolve `@myblock/core` via its `exports` field without project references.
- **Next.js auto-patches tsconfig on first build.** It adds `allowJs: true` and `isolatedModules: true` automatically — this is expected and harmless.
- **`apps/web` demo-profile path.** `DEMO_PROFILES_DIR=../../data/demo-profiles` in `apps/web/.env.local` resolves correctly relative to `apps/web` CWD (→ repo root `data/demo-profiles`). Without this, `listDemos()` throws ENOENT.
- **Next.js `next/font/google` hashes class names** — don't search for font names ("Fraunces") in rendered HTML to verify fonts loaded; they appear only in generated CSS, not HTML body.
- **Testing Next.js API routes with PowerShell.** Use a PS background job to start the server and hit endpoints within the same session: `$job = Start-Job { Set-Location apps/web; pnpm next dev --port 3001 2>&1 }; Start-Sleep 20; Invoke-RestMethod http://localhost:3001/api/demo`.
- **`pnpm --filter` CWD.** When using `pnpm --filter @myblock/web dev` from repo root, Next.js CWD is `apps/web` — env vars in `.env.local` and relative paths resolve against `apps/web`, not repo root.
- **`ANTHROPIC_API_KEY` is server-only.** Lives in `apps/web/.env.local` (git-ignored). Only accessed in `apps/web/app/api/brief/route.ts` (`export const runtime = "nodejs"`). Never use `NEXT_PUBLIC_` prefix — that exposes it to the browser bundle. For Vercel/cloud deployment, set it in the platform dashboard, not in committed files.
- **MCP stdio: never `console.log` to stdout.** stdout is the JSON-RPC channel — any `console.log` in the server path corrupts the protocol stream and breaks all clients silently. All diagnostics go to `console.error` (stderr only).
- **MCP client must pass env vars explicitly.** The MCP server inherits no `.env.local` or shell env from the host process. Always set `NODE_TLS_REJECT_UNAUTHORIZED=0` and `DEMO_PROFILES_DIR` in the Claude Desktop `mcpServers[name].env` block — omitting either causes silent TLS failures or `listDemos()` ENOENT crashes.
- **Recharts SVG label clipping.** `position: "right"` labels on horizontal `BarChart` bars that fill 100% of the plot area are clipped by the SVG viewbox — a value like `1796` renders as `17`. Fix: set `margin={{ right: 48 }}` (or wider) on the `BarChart` to give label text room outside the plot area.
- **Playwright Chromium install (SSL proxy).** `npx playwright` (v1.60.0) is available but the binary must be downloaded first. With the SSL proxy: `$env:NODE_TLS_REJECT_UNAUTHORIZED='0'; npx playwright install chromium`. Binary lands in `%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*`.
- **Headless Chrome + Next.js dev server chunk 404s.** In dev mode, HMR re-stamps chunk URLs (`?v=timestamp`) between page load and hydration — chunks 404 and React never mounts. For automated screenshots, always use a production build (`pnpm --filter @myblock/web build` then `pnpm --filter @myblock/web start --port 3002`) not the dev server. `next/dynamic ssr:false` components (like `EvidenceMap`) stay on their loading placeholder indefinitely if hydration fails.
- **OSM tiles blocked by SSL proxy.** Leaflet tile fetches fail on this machine. `circleMarker` (SVG vector) renders without tiles — never use image-based `L.marker` for evidence points or they'll 404 on the marker-icon PNG.
- **Inline `<style>` tag class selectors must match the element's actual `className`.** If a Tailwind class (e.g. `grid`) and a custom class (e.g. `kpi-grid`) diverge, the responsive override is silently dead. Always add the custom class to the element's `className` alongside the Tailwind utility.
- **Recharts has no built-in ARIA.** Charts render as raw SVG with no accessible role or label. Add `role="img"` and `aria-label` to the outer `<div>` wrapper of every Recharts container — not to the Recharts component itself.

## Conventions

- Planning artifacts: date-stamped `YYYY-MM-DD-*.md` with YAML frontmatter. Update cross-references when renaming.
- Every rendered fact must carry `source_dataset` name + portal URL.
- Don't build from `docs/planning-codex/` (historical baseline only).

## Coding behavior

**Think first.** State assumptions before coding. If multiple interpretations exist, present them —
don't pick silently. If something is unclear, ask rather than guess.

**Minimum code.** No features, abstractions, or error handling beyond what was asked. If 200 lines
could be 50, rewrite it.

**Surgical edits.** Touch only what the request requires. Match existing style. Mention unrelated
dead code but don't remove it. Remove only imports/variables that *your* changes orphaned.

**Verify completion.** For multi-step tasks, state a brief plan with a check per step
(`[Step] → verify: [check]`). Don't declare done until each check passes.

## Git

- Remote: `https://github.com/ryannvijay/Antigravity.git` (monorepo — scope commits to `projects/claude-impact-lab/`).
- Commit/push only when asked.
