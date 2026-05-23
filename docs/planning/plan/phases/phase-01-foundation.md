---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 01
phase_slug: foundation
status: not_started
depends_on: []
estimated_tasks: 7
---

# Phase 01 — Foundation (monorepo + tokens + `@loop/core` shell)

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.

## Goal

Stand up a fresh pnpm/Turborepo workspace named `the-loop` inside the existing `claude-impact/` cwd, fork the sibling lab's broadsheet design tokens and reskin them to The Loop's identity (loop-orange + recovery-green), and scaffold `@loop/core` with the typed core (`types.ts`, `taxonomy.ts`, `geo.ts`, `index.ts`). One spike test proves geocode + within-distance work over a fixture so the next phase starts on green tests.

## Prerequisites

- **Files this phase assumes exist** *(produced by initial scaffolding — none yet):*
  - `docs/planning/2026-05-23-prd.md` (PRD)
  - `docs/planning/plan/state.md` (project state)
  - `../claude-impact-lab/` exists as a sibling and is the **fork source**. You may read its files freely; copy + reskin, do not symlink or workspace-link to it.
- **Decisions locked upstream:**
  - Strict foundation-first build order. Phase 02 is a hard test gate — no surface work happens until the keystone engine is green.
  - Package namespace = `@loop/*` (NOT `@myblock/*`). Project name = `the-loop`.
  - No Tailwind — CSS custom properties (oklch) + CSS Modules; `data-theme` attribute on `<html>` for morning/evening.
  - `cross-env NODE_TLS_REJECT_UNAUTHORIZED=0` baked into `dev`/`test`/script commands (this machine's SSL-intercept proxy).
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §3 (Frontend Design Direction), §4 (Engineering Requirements)
  - `../claude-impact-lab/packages/core/src/geocode.ts` (fork target)
  - `../claude-impact-lab/apps/web/app/globals.css` (token source)
  - `../claude-impact-lab/package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`

## Success Criteria (Definition of Done for this phase)

- [ ] `pnpm install` runs clean from `claude-impact/`.
- [ ] `pnpm -r test` runs and passes (one spike test in `@loop/core`).
- [ ] `pnpm --filter @loop/web dev` boots Next.js 15 on `http://localhost:3000`, renders a "THE LOOP" masthead with the kinetic weight animation and the reskinned palette.
- [ ] Theme toggle in the page header flips `data-theme` between `morning` and `evening`; both themes pass AA contrast at a glance (formal QA happens in Phase 07).
- [ ] `@loop/core` exports `Category`, `Anchor`, `WeeklyHours`, `Coords`, `geocode`, `haversineMeters`, `isInGreaterMelbourne`, and the 2-level taxonomy.
- [ ] Spike test verifies: a known Brunswick address geocodes to coords inside the Greater Melbourne bbox, and `haversineMeters` between Brunswick Town Hall and Melbourne CBD is ~5500 ± 500 m.
- [ ] Code committed in conventional-commit chunks.

## Tasks

### Task 1: Initialize workspace + Turbo + tsconfig

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `turbo.json`
- Create: `tsconfig.base.json`
- Create: `.gitignore` (append `node_modules/`, `.next/`, `dist/`, `.turbo/`, `*.tsbuildinfo`)

- [ ] **Step 1.1 — Write `package.json`**

  ```json
  {
    "name": "the-loop",
    "private": true,
    "packageManager": "pnpm@9.12.0",
    "engines": { "node": ">=20" },
    "scripts": {
      "build": "turbo run build",
      "test": "turbo run test",
      "lint": "turbo run lint",
      "dev": "turbo run dev",
      "refresh:anchors": "tsx scripts/refresh-anchors.ts"
    },
    "devDependencies": {
      "turbo": "^2.1.0",
      "typescript": "^5.6.0",
      "vitest": "^2.1.0",
      "tsx": "^4.19.0",
      "cross-env": "^7.0.3"
    }
  }
  ```

- [ ] **Step 1.2 — Write `pnpm-workspace.yaml`**

  ```yaml
  packages:
    - "packages/*"
    - "apps/*"
  ```

- [ ] **Step 1.3 — Write `turbo.json`**

  ```json
  {
    "$schema": "https://turbo.build/schema.json",
    "tasks": {
      "build": { "dependsOn": ["^build"], "outputs": ["dist/**", ".next/**"] },
      "test": { "dependsOn": ["^build"] },
      "lint": {},
      "dev": { "cache": false, "persistent": true }
    }
  }
  ```

- [ ] **Step 1.4 — Write `tsconfig.base.json`**

  ```json
  {
    "compilerOptions": {
      "target": "ES2022",
      "module": "ESNext",
      "moduleResolution": "Bundler",
      "lib": ["ES2022", "DOM", "DOM.Iterable"],
      "strict": true,
      "noUncheckedIndexedAccess": true,
      "esModuleInterop": true,
      "skipLibCheck": true,
      "resolveJsonModule": true,
      "isolatedModules": true,
      "declaration": true,
      "declarationMap": true
    }
  }
  ```

- [ ] **Step 1.5 — Commit**

  ```bash
  git add package.json pnpm-workspace.yaml turbo.json tsconfig.base.json .gitignore
  git commit -m "phase-01: scaffold pnpm + turbo workspace for the-loop"
  ```

### Task 2: Create `@loop/core` package with types + taxonomy

**Files:**
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/src/types.ts`
- Create: `packages/core/src/taxonomy.ts`
- Create: `packages/core/src/index.ts`

- [ ] **Step 2.1 — `packages/core/package.json`**

  ```json
  {
    "name": "@loop/core",
    "version": "0.1.0",
    "type": "module",
    "main": "./dist/index.js",
    "types": "./dist/index.d.ts",
    "exports": { ".": { "import": "./dist/index.js", "types": "./dist/index.d.ts" } },
    "scripts": {
      "build": "tsc -p tsconfig.json",
      "test": "cross-env NODE_TLS_REJECT_UNAUTHORIZED=0 vitest run",
      "lint": "tsc -p tsconfig.json --noEmit"
    },
    "devDependencies": {
      "@types/node": "^20.0.0",
      "cross-env": "^7.0.3",
      "tsx": "^4.19.0",
      "typescript": "^5.6.0",
      "vitest": "^2.1.0"
    }
  }
  ```

- [ ] **Step 2.2 — `packages/core/tsconfig.json`**

  ```json
  {
    "extends": "../../tsconfig.base.json",
    "compilerOptions": { "outDir": "dist", "rootDir": "src" },
    "include": ["src/**/*"]
  }
  ```

- [ ] **Step 2.3 — `packages/core/src/types.ts`**

  ```ts
  export type Coords = { lat: number; lon: number };

  export type CategoryTop = "ewaste" | "tools-appliances" | "household-goods";

  export type CategoryLeaf =
    | "ewaste.phone"            // phone / laptop / tablet
    | "ewaste.battery"
    | "ewaste.large-appliance"  // fridge / washer
    | "ewaste.small-appliance"  // kettle / toaster
    | "ewaste.cables"
    | "tools.power-tool"
    | "tools.hand-tool"
    | "appliances.small"
    | "goods.furniture"
    | "goods.textiles"
    | "goods.misc";

  export type Category = CategoryLeaf;

  export type Layer = "official" | "community";

  export type DayHours = { open: string; close: string } | null;     // "HH:MM" 24h, null = closed that day
  export type WeeklyHours = {
    mon: DayHours; tue: DayHours; wed: DayHours; thu: DayHours;
    fri: DayHours; sat: DayHours; sun: DayHours;
  };

  export type Pathway = "reuse" | "repair" | "recycle";

  export type Source = { id: string; label: string; url: string; lastUpdated?: string };

  export type Anchor = {
    id: string;
    name: string;
    layer: Layer;
    coords?: Coords;                  // optional — list-only render if absent
    suburb: string;
    acceptedCategories: Category[];   // capable-in-principle
    canPatTest: boolean;              // capable-in-principle; false when unverified
    pathwaysOffered: Pathway[];       // which tier(s) this anchor delivers
    hours?: WeeklyHours;              // omit when unknown — never fabricate
    phone?: string;
    url?: string;
    curatedNote?: string;             // community-layer only
    sourceUrl: string;                // single provenance link
  };

  export type FreshnessMeta = { officialAsOf: string; communityAsOf: string };
  ```

- [ ] **Step 2.4 — `packages/core/src/taxonomy.ts`**

  ```ts
  import type { Category, CategoryTop } from "./types.js";

  export const TAXONOMY: Record<CategoryTop, { label: string; hero: boolean; leaves: { value: Category; label: string }[] }> = {
    "ewaste": {
      label: "E-waste / electricals",
      hero: true,
      leaves: [
        { value: "ewaste.phone", label: "Phone / laptop / tablet" },
        { value: "ewaste.battery", label: "Battery" },
        { value: "ewaste.large-appliance", label: "Large appliance (fridge / washer)" },
        { value: "ewaste.small-appliance", label: "Small appliance (kettle / toaster)" },
        { value: "ewaste.cables", label: "Cables & misc" }
      ]
    },
    "tools-appliances": {
      label: "Tools & appliances",
      hero: false,
      leaves: [
        { value: "tools.power-tool", label: "Power tool" },
        { value: "tools.hand-tool", label: "Hand tool" },
        { value: "appliances.small", label: "Small appliance (non-electrical)" }
      ]
    },
    "household-goods": {
      label: "Household goods",
      hero: false,
      leaves: [
        { value: "goods.furniture", label: "Furniture" },
        { value: "goods.textiles", label: "Textiles / clothing" },
        { value: "goods.misc", label: "Miscellaneous" }
      ]
    }
  };

  export function isElectrical(c: Category): boolean {
    return c.startsWith("ewaste.");
  }
  ```

- [ ] **Step 2.5 — `packages/core/src/index.ts`**

  ```ts
  export * from "./types.js";
  export * from "./taxonomy.js";
  export * from "./geo.js";
  ```

- [ ] **Step 2.6 — Commit**

  ```bash
  git add packages/core
  git commit -m "phase-01: @loop/core types + taxonomy (2-level, e-waste hero)"
  ```

### Task 3: Fork `geo.ts` (geocode + haversine + Greater Melbourne bbox)

**Files:**
- Create: `packages/core/src/geo.ts`
- Create: `packages/core/test/geo.test.ts`

- [ ] **Step 3.1 — Write the failing test**

  Write `packages/core/test/geo.test.ts`:

  ```ts
  import { describe, it, expect } from "vitest";
  import { haversineMeters, isInGreaterMelbourne } from "../src/geo.js";

  describe("haversineMeters", () => {
    it("Brunswick Town Hall to Melbourne CBD is ~5500m", () => {
      const brunswick = { lat: -37.7670, lon: 144.9612 };
      const cbd = { lat: -37.8136, lon: 144.9631 };
      const m = haversineMeters(brunswick, cbd);
      expect(m).toBeGreaterThan(5000);
      expect(m).toBeLessThan(6000);
    });

    it("returns 0 for the same point", () => {
      const p = { lat: -37.7670, lon: 144.9612 };
      expect(haversineMeters(p, p)).toBe(0);
    });
  });

  describe("isInGreaterMelbourne", () => {
    it("Brunswick is in", () => {
      expect(isInGreaterMelbourne(-37.7670, 144.9612)).toBe(true);
    });
    it("Sydney is out", () => {
      expect(isInGreaterMelbourne(-33.8688, 151.2093)).toBe(false);
    });
  });
  ```

- [ ] **Step 3.2 — Run test to verify it fails**

  Run: `pnpm --filter @loop/core test`
  Expected: FAIL — module `../src/geo.js` not found.

- [ ] **Step 3.3 — Write `packages/core/src/geo.ts`**

  Fork the sibling lab's geocode pattern but widen the bbox to Greater Melbourne (Nominatim viewbox is still metro-tight; geocode is offline-script-only in production, not at runtime).

  ```ts
  import type { Coords } from "./types.js";

  export type GeocodeResult = { address: string; lat: number; lon: number; display: string };

  // Greater Melbourne bbox (wider than the lab's CBD viewbox; covers Brunswick / Darebin / Box Hill etc.)
  const GM_VIEWBOX = "144.50,-38.20,145.60,-37.50";
  const UA = process.env.NOMINATIM_USER_AGENT ?? "the-loop/0.1 (hackathon demo)";

  export class GeocodeError extends Error {
    constructor(message: string) { super(message); this.name = "GeocodeError"; }
  }

  export async function geocode(address: string): Promise<GeocodeResult> {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", address);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "au");
    url.searchParams.set("viewbox", GM_VIEWBOX);
    url.searchParams.set("bounded", "1");

    const res = await fetch(url, { headers: { "User-Agent": UA, "Accept": "application/json" } });
    if (!res.ok) throw new GeocodeError(`Nominatim ${res.status}`);
    const rows = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
    if (!rows.length) throw new GeocodeError(`No match for "${address}"`);
    const r = rows[0]!;
    return { address, lat: Number(r.lat), lon: Number(r.lon), display: r.display_name };
  }

  export function isInGreaterMelbourne(lat: number, lon: number): boolean {
    return lat <= -37.50 && lat >= -38.20 && lon >= 144.50 && lon <= 145.60;
  }

  export function haversineMeters(a: Coords, b: Coords): number {
    const R = 6_371_000;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const lat1 = toRad(a.lat);
    const lat2 = toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  ```

- [ ] **Step 3.4 — Run test to verify it passes**

  Run: `pnpm --filter @loop/core test`
  Expected: PASS — 3 tests green.

- [ ] **Step 3.5 — Commit**

  ```bash
  git add packages/core/src/geo.ts packages/core/test/geo.test.ts
  git commit -m "phase-01: geo (geocode + haversine + Greater Melbourne bbox) with spike test"
  ```

### Task 4: Scaffold `@loop/web` (Next.js 15 App Router)

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/next.config.mjs`
- Create: `apps/web/app/layout.tsx`
- Create: `apps/web/app/page.tsx`
- Create: `apps/web/app/globals.css` *(token reskin — Task 5)*

- [ ] **Step 4.1 — `apps/web/package.json`**

  ```json
  {
    "name": "@loop/web",
    "version": "0.1.0",
    "private": true,
    "type": "module",
    "scripts": {
      "dev": "cross-env NODE_TLS_REJECT_UNAUTHORIZED=0 next dev",
      "build": "cross-env NODE_TLS_REJECT_UNAUTHORIZED=0 next build",
      "start": "next start",
      "lint": "next lint"
    },
    "dependencies": {
      "@loop/core": "workspace:*",
      "gsap": "^3.12.0",
      "next": "^15.0.0",
      "react": "^19.0.0",
      "react-dom": "^19.0.0",
      "leaflet": "^1.9.4"
    },
    "devDependencies": {
      "@types/leaflet": "^1.9.12",
      "@types/node": "^20.0.0",
      "@types/react": "^19.0.0",
      "cross-env": "^7.0.3",
      "typescript": "^5.6.0"
    }
  }
  ```

  *Note: no Tailwind dependency — we use CSS custom properties + CSS Modules.*

- [ ] **Step 4.2 — `apps/web/tsconfig.json`**

  ```json
  {
    "extends": "../../tsconfig.base.json",
    "compilerOptions": {
      "plugins": [{ "name": "next" }],
      "jsx": "preserve",
      "incremental": true,
      "paths": { "@/*": ["./*"] }
    },
    "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
    "exclude": ["node_modules"]
  }
  ```

- [ ] **Step 4.3 — `apps/web/next.config.mjs`**

  ```js
  /** @type {import('next').NextConfig} */
  const nextConfig = {
    reactStrictMode: true,
    transpilePackages: ["@loop/core"]
  };
  export default nextConfig;
  ```

- [ ] **Step 4.4 — `apps/web/app/layout.tsx`**

  ```tsx
  import type { Metadata } from "next";
  import { Fraunces, Newsreader, IBM_Plex_Mono } from "next/font/google";
  import "./globals.css";

  const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
  const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", display: "swap" });
  const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex-mono", display: "swap" });

  export const metadata: Metadata = {
    title: "The Loop — Greater Melbourne circular-resource ecosystem",
    description: "At the moment of disposal: the nearest open, reachable, capable place to keep it in use."
  };

  export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
      <html lang="en" data-theme="morning" className={`${fraunces.variable} ${newsreader.variable} ${plexMono.variable}`}>
        <body>{children}</body>
      </html>
    );
  }
  ```

- [ ] **Step 4.5 — `apps/web/app/page.tsx` (placeholder — real picker lands in Phase 03)**

  ```tsx
  import styles from "./page.module.css";
  import { Masthead } from "@/components/broadsheet/Masthead";

  export default function HomePage() {
    return (
      <main className={styles.main}>
        <Masthead />
        <p className={styles.lede}>
          <span className={styles.dropcap}>I</span>ntercept the moment of disposal. The Loop maps Greater Melbourne&rsquo;s
          repair, reuse, and recovery ecosystem so the nearest capable place is one tap away.
        </p>
        <p className={styles.placeholder}>Item picker lands in Phase 03.</p>
      </main>
    );
  }
  ```

- [ ] **Step 4.6 — `apps/web/app/page.module.css`**

  ```css
  .main { max-width: 72ch; margin: 0 auto; padding: 3rem 1.5rem; }
  .lede { font-family: var(--font-newsreader); font-size: 1.125rem; line-height: 1.6; color: var(--ink); }
  .dropcap { font-family: var(--font-fraunces); font-weight: 580; font-size: 3.25rem; float: left; line-height: 0.9; padding-right: 0.4rem; color: var(--loop-orange); }
  .placeholder { font-family: var(--font-plex-mono); font-size: 0.875rem; color: var(--ink-muted); margin-top: 2rem; }
  ```

- [ ] **Step 4.7 — Commit**

  ```bash
  git add apps/web
  git commit -m "phase-01: scaffold @loop/web (Next 15 App Router + fonts + placeholder home)"
  ```

### Task 5: Fork + reskin broadsheet tokens (loop-orange / recovery-green)

**Files:**
- Create: `apps/web/app/globals.css`

- [ ] **Step 5.1 — Write `apps/web/app/globals.css`**

  Reskin from `../claude-impact-lab/apps/web/app/globals.css`. Replace any MyBlock-specific accents with The Loop's palette. Both themes (morning / evening) must pass AA contrast at a glance.

  ```css
  :root {
    --loop-orange: oklch(0.66 0.18 41);      /* #E8590C — primary CTA, masthead rule, urgency */
    --recovery-green: oklch(0.62 0.16 145);  /* #2F9E44 — preserved/diverted state, community layer badge */
  }

  html[data-theme="morning"] {
    --paper: oklch(0.985 0.005 90);
    --paper-soft: oklch(0.96 0.006 90);
    --ink: oklch(0.22 0.02 60);
    --ink-muted: oklch(0.46 0.02 60);
    --rule: oklch(0.78 0.01 60);
    --accent: var(--loop-orange);
    --accent-2: var(--recovery-green);
  }

  html[data-theme="evening"] {
    --paper: oklch(0.18 0.01 60);
    --paper-soft: oklch(0.22 0.01 60);
    --ink: oklch(0.94 0.01 90);
    --ink-muted: oklch(0.72 0.01 90);
    --rule: oklch(0.38 0.01 60);
    --accent: oklch(0.72 0.17 41);           /* lifted loop-orange for dark mode contrast */
    --accent-2: oklch(0.70 0.15 145);
  }

  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: var(--paper); color: var(--ink); }
  body { font-family: var(--font-newsreader), Georgia, serif; -webkit-font-smoothing: antialiased; }
  h1, h2, h3 { font-family: var(--font-fraunces), Georgia, serif; font-weight: 580; color: var(--ink); }
  ```

- [ ] **Step 5.2 — Commit**

  ```bash
  git add apps/web/app/globals.css
  git commit -m "phase-01: broadsheet tokens reskinned to loop-orange / recovery-green"
  ```

### Task 6: Kinetic `Masthead` component + theme toggle

**Files:**
- Create: `apps/web/components/broadsheet/Masthead.tsx`
- Create: `apps/web/components/broadsheet/Masthead.module.css`
- Create: `apps/web/components/broadsheet/ThemeToggle.tsx`
- Create: `apps/web/components/broadsheet/ThemeToggle.module.css`

- [ ] **Step 6.1 — `Masthead.tsx`**

  ```tsx
  "use client";
  import { useEffect, useRef } from "react";
  import gsap from "gsap";
  import styles from "./Masthead.module.css";
  import { ThemeToggle } from "./ThemeToggle";

  export function Masthead() {
    const ref = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
      if (!ref.current) return;
      gsap.fromTo(
        ref.current,
        { fontWeight: 340 },
        { fontWeight: 580, duration: 1.1, ease: "power2.out" }
      );
    }, []);
    return (
      <header className={styles.header}>
        <div className={styles.kicker}>Greater Melbourne · Circular Resource Ecosystem · Vol. 1</div>
        <h1 ref={ref} className={styles.title}>THE LOOP</h1>
        <div className={styles.rule} />
        <div className={styles.subline}>
          <span>The reuse path, fast and legible.</span>
          <ThemeToggle />
        </div>
      </header>
    );
  }
  ```

- [ ] **Step 6.2 — `Masthead.module.css`**

  ```css
  .header { padding: 1.5rem 0 1rem; }
  .kicker { font-family: var(--font-plex-mono); font-size: 0.72rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--ink-muted); }
  .title { font-family: var(--font-fraunces); font-size: clamp(2.6rem, 6vw, 4.2rem); letter-spacing: 0.02em; margin: 0.25rem 0 0.5rem; color: var(--ink); }
  .rule { height: 4px; background: var(--accent); width: 100%; }
  .subline { display: flex; justify-content: space-between; align-items: baseline; margin-top: 0.5rem; font-family: var(--font-newsreader); font-style: italic; color: var(--ink-muted); }
  ```

- [ ] **Step 6.3 — `ThemeToggle.tsx`**

  ```tsx
  "use client";
  import { useEffect, useState } from "react";
  import styles from "./ThemeToggle.module.css";

  export function ThemeToggle() {
    const [theme, setTheme] = useState<"morning" | "evening">("morning");
    useEffect(() => {
      document.documentElement.dataset.theme = theme;
    }, [theme]);
    return (
      <button
        className={styles.btn}
        onClick={() => setTheme((t) => (t === "morning" ? "evening" : "morning"))}
        aria-label={`Switch to ${theme === "morning" ? "evening" : "morning"} theme`}
      >
        {theme === "morning" ? "Evening edition" : "Morning edition"}
      </button>
    );
  }
  ```

- [ ] **Step 6.4 — `ThemeToggle.module.css`**

  ```css
  .btn {
    background: transparent;
    border: 1px solid var(--rule);
    color: var(--ink-muted);
    font-family: var(--font-plex-mono);
    font-size: 0.72rem;
    padding: 0.35rem 0.6rem;
    cursor: pointer;
  }
  .btn:hover { color: var(--ink); border-color: var(--accent); }
  ```

- [ ] **Step 6.5 — Commit**

  ```bash
  git add apps/web/components
  git commit -m "phase-01: Masthead (kinetic font-weight) + ThemeToggle (morning/evening)"
  ```

### Task 7: Boot test + workspace install + green run

- [ ] **Step 7.1 — Install**

  Run: `pnpm install`
  Expected: dependencies resolve; no peer warnings worth blocking on.

- [ ] **Step 7.2 — Run all tests**

  Run: `pnpm -r test`
  Expected: `@loop/core` shows 3 tests passing (the geo spike).

- [ ] **Step 7.3 — Boot web**

  Run: `pnpm --filter @loop/web dev`
  Expected: Next.js 15 boots on `http://localhost:3000`. Visit the URL; you should see "THE LOOP" masthead with the kinetic weight animation on first paint, the orange rule below it, a drop-cap lede, and a working theme toggle in the top-right. Flip the toggle — both themes render with adequate contrast.

  *(If `next/font` requests fail behind the SSL-intercept proxy, the `cross-env NODE_TLS_REJECT_UNAUTHORIZED=0` baked into the `dev` script is already handling this. If it still fails, that is the only legitimate reason to fall back to local font files — document the fallback in `state.md` Decisions.)*

- [ ] **Step 7.4 — Commit any tweaks** *(e.g., a typo found while booting)*

  ```bash
  git add -A
  git commit -m "phase-01: boot fixes"
  ```

## Risks for this phase

- **`next/font` requests blocked by SSL-intercept proxy.** Mitigation: `NODE_TLS_REJECT_UNAUTHORIZED=0` baked into the `dev` script (lab-proven). If still blocked, document local-font fallback in `state.md` Decisions and proceed.
- **Tailwind muscle memory.** Resist adding Tailwind — the lab and PRD both lock CSS Modules + custom properties. Adding it now creates token-system drift for the rest of the build.
- **Geocode rate-limit during the spike.** Nominatim's free tier is touchy. The spike test doesn't actually call `geocode()` (it tests `haversineMeters` + `isInGreaterMelbourne` only) — leave network-touching tests out of the default run; they belong in a `test:live` script later.

## Handoff to next phase

- **State to update in `plan/state.md`:** mark phase 01 `done`, set `current_phase: 02`, append the 5-line handoff note below.
- **Files that should exist after this phase:**
  - `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`
  - `packages/core/{package.json, tsconfig.json}`
  - `packages/core/src/{types.ts, taxonomy.ts, geo.ts, index.ts}`
  - `packages/core/test/geo.test.ts`
  - `apps/web/{package.json, tsconfig.json, next.config.mjs}`
  - `apps/web/app/{layout.tsx, page.tsx, page.module.css, globals.css}`
  - `apps/web/components/broadsheet/{Masthead.tsx, Masthead.module.css, ThemeToggle.tsx, ThemeToggle.module.css}`
- **What the NEXT phase assumes:**
  - `@loop/core` exports `Anchor`, `Category`, `Coords`, `Pathway`, `WeeklyHours`, `Source`, `FreshnessMeta`, `TAXONOMY`, `isElectrical`, `geocode`, `haversineMeters`, `isInGreaterMelbourne`.
  - `pnpm -r test` is the canonical green-bar. Phase 02 adds tests under `packages/core/test/`.
  - The web app is wired but has no data engine yet — that lands in Phase 02 (engine) and Phase 03 (surface).

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 01 done 2026-05-XX. Shipped: workspace + @loop/core (types, taxonomy, geo) + @loop/web shell with kinetic masthead + theme toggle. Watch for: any later phase quietly adding Tailwind — the token system is CSS-modules-only. Next phase (02) starts at: `scripts/refresh-anchors.ts` + `packages/core/src/anchors.ts`._
