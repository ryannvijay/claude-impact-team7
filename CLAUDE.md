# CLAUDE.md — The Loop

Guidance for Claude Code working in this repository.

## What this is

**The Loop** — a Greater Melbourne circular-resource ecosystem app for the Melbourne Claude Impact Lab hackathon. Resident holds a broken/unwanted item → enters location → gets the nearest **open-now, reachable, *capable*** reuse/repair/recycle destination (capable = accepts category, PAT-test-ready for electricals), plus an honest two-tier impact receipt.

**Sibling fork.** Forks the proven primitives of `../claude-impact-lab/` (MyBlock Melbourne — pnpm/Turborepo TS monorepo with `@myblock/core`, Next.js Editorial Civic Broadsheet, MCP stdio server) into a fresh `@loop/*` workspace with a different domain model (reuse destinations + item-acceptance + PAT capability + impact math). **"One engine, two lenses" is pattern reuse, not literal shared code.**

## Current state

**MVP complete — all 7 phases done.** See `docs/planning/plan/state.md` for the full log. Demo path: `pnpm --filter @loop/web dev` → `/route?cat=tools.power-tool&loc=Brunswick`.

```
docs/planning/2026-05-23-prd.md                  # BINDING spec
docs/planning/2026-05-23-brainstorm-the-loop.md  # upstream brainstorm
docs/planning/plan/state.md                      # Phase index — read first in every session
docs/planning/plan/phases/phase-NN-*.md          # 8 self-contained execution docs
../claude-impact-lab/                            # sibling lab — fork primitives from here
```

**Start every build session by reading `docs/planning/plan/state.md`.** Then read the current phase doc. Do not read the full PRD unless the phase doc directs you to.

## Hero category

**Tools & appliances** is the demo hero — `tools-appliances.hero = true`, ItemPicker renders Tools & appliances first, the canonical smoke test is **power-drill-near-Brunswick** (expect Brunswick Tool Library top, with a defined `keptInUse` range cited to MDPI 2024 + Right to Repair Australia). The microwave query is the second demo beat — still validates PAT-test routing. Phase 06 (MCP) tool descriptions and Claude Desktop demo prompts should foreground "tools, appliances, e-waste" in that order.

## The non-negotiable gate

**Phase 02 (keystone engine) must be green — `routing.ts` + `impact.ts` tests passing, seeded anchors loadable — before ANY surface phase (03 web, 04 map, 05 P2P, 06 MCP) begins.** The dominant failure mode is multiple half-built surfaces forking their own data logic. Every surface imports `@loop/core`; none re-queries or re-models anchors directly.

## Tech stack (forked from the lab — keep the family coherent)

- **Language:** TypeScript end-to-end, Node ≥20, **Vitest** for tests
- **Monorepo:** pnpm 9 + Turborepo (`packages/core`, `packages/mcp`, `apps/web`)
- **Web:** Next.js 15 (App Router) + **CSS Modules + oklch tokens** — *no Tailwind* (mirrors the lab); `data-theme` morning/evening flip
- **Fonts:** Fraunces (display) / Newsreader (body) / IBM Plex Mono (utility) via `next/font/google`
- **Motion:** GSAP (kinetic masthead 340→580 weight, ~1.1s `power2.out`)
- **Charts:** Recharts restyled to broadsheet tokens (forked `ChartCard`)
- **Map:** Leaflet (lazy, client-only), forked `EvidenceMap`; degrades to null/container when geo absent or tiles blocked
- **MCP:** `@modelcontextprotocol/sdk`, stdio transport
- **AI (optional, stretch):** `@anthropic-ai/sdk`, model `claude-sonnet-4-6`, server-only key, fail-soft when absent
- **Data engine:** forked Opendatasoft client (`odsClient.ts`) — used **only by the offline refresh script**, never at runtime
- **Persistence:** file-based — `data/anchors/*.{csv,json}`, `data/p2p/listings.json`. No DB.

## Brand identity (reskin, do not clone the lab)

- **Accent 1 (primary):** loop-orange `#E8590C` — masthead rule, primary CTAs, City Loop civic nod
- **Accent 2 (secondary):** recovery-green `#2F9E44` — "kept in use" state, impact-receipt *preserved* tier, community-repair layer badge
- Masthead reads **"THE LOOP"** — never mistakable for MyBlock. New decorative element vs lab: thin **loop/ring** flourish on the receipt seal + map legend.

## Commands

### Run the dev server (localhost)

Run from the repo root (`projects/claude-impact/`):

```powershell
pnpm --filter @loop/web dev
```

App starts at **http://localhost:3000**. Pages to verify:
- `/` — home (THE LOOP masthead, lede, nav)
- `/route` — hero flow: pick a category → enter suburb → get ranked destinations + map + impact receipt
- `/give` — P2P give board (lists open items, post form)

The dev script already injects `NODE_TLS_REJECT_UNAUTHORIZED=0` via `cross-env` — no extra env var needed.

### Other useful commands

```powershell
pnpm install              # install / sync workspace deps
pnpm -r build             # build all packages (core → mcp → web)
pnpm -r test              # run all tests (re-seed p2p after — see gotcha below)
pnpm --filter @loop/mcp smoke   # smoke-test the MCP server dispatch surface
node packages/mcp/dist/server.js  # run the MCP stdio server directly
```

### Re-seed p2p after tests

`pnpm -r test` truncates `data/p2p/listings.json`. If the `/give` board is empty after a test run, restore the 3 seed items (bookshelf / kettle / cables) in that file.

- Seed refresh (offline, manual): `pnpm refresh:anchors` → regenerates `data/anchors/official-recovery.csv`

## Environment gotchas (this machine — lab-proven, will recur)

- **SSL proxy intercepts Node `fetch`.** Every package's `test`/`dev`/`script` commands must use `cross-env NODE_TLS_REJECT_UNAUTHORIZED=0`. Add `cross-env` to that package's `devDependencies`.
- **`process` not available in TS without node types.** Every package's `tsconfig.json` needs `"types": ["node"]` in `compilerOptions`, and `@types/node` in `devDependencies`.
- **PowerShell env var + command chaining.** `&&` does NOT set `$env:X` inline. Use semicolons: `; $env:NODE_TLS_REJECT_UNAUTHORIZED='0'; node …`
- **No tsconfig `references` without `composite: true`.** New packages must NOT add `references` pointing at `packages/core` — it causes TS errors. pnpm workspace symlinks resolve `@loop/core` via its `exports` field.
- **`npm strict-ssl` is off on this machine** (`npm config set strict-ssl false`) — required to install via `npm`/`pnpm`.
- **`ANTHROPIC_API_KEY` is server-only.** Lives in `apps/web/.env.local` (git-ignored). Only accessed in API routes (`export const runtime = "nodejs"`). Never use `NEXT_PUBLIC_` prefix.
- **MCP stdio: never `console.log` to stdout.** stdout is the JSON-RPC channel — all diagnostics go to `console.error` (stderr only).
- **MCP client must pass env vars explicitly.** The MCP server inherits no `.env.local` or shell env. Set `NODE_TLS_REJECT_UNAUTHORIZED=0` and any data dir paths in the Claude Desktop `mcpServers[name].env` block.
- **OSM tiles blocked by SSL proxy.** Leaflet tile fetches fail on this machine. Use `circleMarker` (SVG vector); never image-based `L.marker` (the marker-icon PNG 404s).
- **Recharts has no built-in ARIA.** Add `role="img"` and `aria-label` to the outer `<div>` wrapper of every Recharts container.
- **Recharts SVG label clipping.** For `position: "right"` labels on bars filling the plot area, set `margin={{ right: 48 }}` (or wider) or labels get clipped.
- **Next.js auto-patches tsconfig on first build.** It adds `allowJs: true` and `isolatedModules: true` — expected and harmless.
- **Root Antigravity `.gitignore` has `packages/` and `apps/` is blocked by `build/`.** New `packages/core/` and `apps/web/` directories are ignored by the root repo. Always use `git add -f <explicit-file-paths>` (not `git add -f packages/` which picks up `node_modules/`). List each source file or directory (`src/`, `test/`, `package.json`, `tsconfig.json`) individually. Never force-add a top-level directory with `-f`.
- **`process.cwd()` is unreliable inside vitest.** vitest sets CWD to the package directory (e.g. `packages/core/`), not the monorepo root. Any module that reads from `data/` must use `import.meta.url` to anchor the path: `resolve(dirname(fileURLToPath(import.meta.url)), "../../../data/anchors")`. Never use `resolve(process.cwd(), "data/...")` in a module that will be consumed by tests.
- **Headless Chrome + Next.js dev server chunk 404s.** For automated screenshots, always build + `next start`, not `next dev` — HMR re-stamps chunks between load and hydration.
- **Leaflet `@types/leaflet` has no `.default` export.** `ReturnType<typeof import("leaflet")["default"]["map"]>` fails tsc. For typing the `map` variable in a `useEffect`, use `import type { Map as LeafletMap } from "leaflet"` at the top of the file and `let map: LeafletMap | null = null`.
- **`import dynamic` vs `export const dynamic` conflict in Next.js pages.** If a page uses `export const dynamic = "force-dynamic"` AND needs `next/dynamic`, name the import `dynamicImport` (or any non-colliding name) to avoid a duplicate-identifier TS error.
- **`next/dynamic` with `ssr: false` must live in a Client Component (Next.js 15).** Server Components cannot use `ssr: false` with `next/dynamic` — even via a renamed import. Solution: create a thin `"use client"` wrapper file (e.g. `EvidenceMapLazy.tsx`) that holds the dynamic import, then import the wrapper from the Server Component. See `apps/web/components/loop/map/EvidenceMapLazy.tsx`.
- **`pnpm -r test` truncates `data/p2p/listings.json`.** The p2pStore tests use `beforeEach` to reset the file to `[]`. After every test run, manually re-seed the 3 demo items (bookshelf, kettle, cables) or the `/give` board will be empty. Future improvement: scope the test to a temp file.
- **`p2pStore.ts` uses `import.meta.url`, not `process.cwd()`.** `pnpm --filter @loop/web dev` runs from `apps/web/`, so `process.cwd()` would resolve `data/p2p/listings.json` to `apps/web/data/p2p/listings.json` (wrong). Use `import.meta.url` (same pattern as `anchors.ts`) so the path anchors to `packages/core/src/` → `../../../data/p2p/listings.json` at the repo root.

## Honesty rails (alignment-critical — do NOT compromise)

- **Pathway tier label is visible on every result.** Sort tier-first (reuse/repair > recycle), then distance. Never let proximity silently outrank the reuse-over-recycle thesis.
- **Impact figures render as ranges** (e.g. `~55–70 kg CO₂e`), never crisp single numbers. Visible **"estimate / indicative only"** weight on the figure itself — not hidden in a footnote.
- **`FreshnessStamp` ("data as of {date}")** on every result + the map legend. The seed is a snapshot — say so.
- **Capability flags (`canPatTest`, `acceptedCategories`)** = capable-in-principle + a **confirm-before-you-go** nudge. Never a same-day guarantee.
- **Hours unknown** → "hours unknown — call to confirm" badge + `tel:` handoff. Never guess open/closed.
- **No usable conversion for a category?** Omit the embodied-carbon tier; render mass-diversion only. Never fabricate a number.
- **Layer provenance is unambiguous.** Official-recovery anchors and community-repair anchors get distinct `LayerBadge` + colour + sources-ledger wording on every result.

## Conventions

- Planning artifacts: date-stamped `YYYY-MM-DD-*.md` with YAML frontmatter. Update cross-references when renaming.
- Every rendered fact + every estimate carries a single-sourced `Citation` via the `indexSources` ledger (forked from lab). Estimates additionally carry a visible "estimate" caveat.
- Don't build from `docs/planning/_archive/` (historical baseline only).
- All anchor data lives in `data/anchors/*`. Runtime never re-pulls; the offline `scripts/refresh-anchors.ts` is the only path that hits the live Opendatasoft API.

## Coding behavior

**Think first.** State assumptions before coding. If multiple interpretations exist, present them — don't pick silently. If something is unclear, ask rather than guess.

**Minimum code.** No features, abstractions, or error handling beyond what was asked. If 200 lines could be 50, rewrite it.

**Surgical edits.** Touch only what the request requires. Match existing style. Mention unrelated dead code but don't remove it. Remove only imports/variables that *your* changes orphaned.

**Verify completion.** For multi-step tasks, state a brief plan with a check per step (`[Step] → verify: [check]`). Don't declare done until each check passes.

## Git

- Remote: `https://github.com/ryannvijay/Antigravity.git` (monorepo — scope commits to `projects/claude-impact/`).
- Commit/push only when asked.
