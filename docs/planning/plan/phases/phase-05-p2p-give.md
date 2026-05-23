---
artifact: phase
project_name: the-loop
project_type: technical
created: 2026-05-23
last_updated: 2026-05-23
upstream: ../../2026-05-23-prd.md
phase_number: 05
phase_slug: p2p-give
status: not_started
depends_on: [phase-02]
estimated_tasks: 8
---

# Phase 05 — P2P give board

> **For the executing session:** This document is self-contained. You do not need to read the upstream PRD to complete this phase. Reference paths are below if you need deeper context.

## Goal

Ship the lightweight peer-to-peer "Give" lane: a file-backed listings store with create/claim/collect operations, a `/api/p2p` route, and a `/give` page with a `P2PBoard` that lists open items, lets a resident post a new one, claim a posted one (revealing the poster's contact), and mark it collected. No accounts. The board must be **seeded with ≥2 real demo items** so it is never empty on first view.

## Prerequisites

- **Files this phase assumes exist** *(from Phase 02):*
  - `packages/core/src/p2pStore.ts` — type surface only (`P2PListing`, `P2PStatus`, `ClaimRaceError`, plus the `ListAllP2P` / `CreateP2P` / `ClaimP2P` / `CollectP2P` function types).
  - `data/p2p/listings.json` — empty `[]` file.
  - Phase 03 broadsheet + masthead + atoms available; we'll reuse `LayerBadge`'s typography but use a P2P-specific badge.
- **Decisions locked upstream:**
  - **File-backed store, no DB.** A single JSON file with read-modify-write under a process-local mutex is enough for the demo. No SQLite, no Prisma.
  - **Contact revealed on claim, not before.** The list view shows the post but not the email/phone. Claiming flips status to `claimed` and the response body carries the contact. This is the privacy posture.
  - **First claim wins (409 on race).** `ClaimRaceError` → API returns `409 { error, currentStatus }`.
  - **Marking collected is open to anyone** — the demo doesn't have accounts, so we trust the user. The PATCH `collect` action just flips the listing to `collected` regardless of who calls it.
- **Reference paths if you need deeper context:**
  - `docs/planning/2026-05-23-prd.md` §2 (user story 3, feature 6, edge case 5), §4 (Schema, API Design)
  - `docs/planning/plan/phases/phase-02-keystone-engine.md` (where the type surface was scaffolded)

## Success Criteria (Definition of Done for this phase)

- [ ] `loadAllP2P`, `createP2P`, `claimP2P`, `collectP2P` implemented in `packages/core/src/p2pStore.ts` over `data/p2p/listings.json`, all typed against the existing types.
- [ ] `claimP2P` on an already-claimed listing throws `ClaimRaceError`.
- [ ] Unit tests cover: list-all, create, claim, claim-race (second claim 409), collect, collect-on-claimed-only.
- [ ] `GET /api/p2p` returns `{ listings }`. `POST /api/p2p` creates with `201`. `PATCH /api/p2p/:id` with `{ action: "claim" | "collect" }` returns `200 {listing}` on success or `409` on claim race / `404` on missing id.
- [ ] `data/p2p/listings.json` seeded with **≥2 real demo items** so the board is populated on first visit.
- [ ] `/give` page renders: a header, a "Post" form, and a `P2PBoard` listing of open items with claim buttons. Claiming reveals the poster's contact in the same row. The poster (or anyone) can mark collected.
- [ ] `pnpm -r test` still green.

## Tasks

### Task 1: Implement `p2pStore.ts`

**Files:**
- Modify: `packages/core/src/p2pStore.ts`
- Create: `packages/core/test/p2pStore.test.ts`

- [ ] **Step 1.1 — Write the failing test**

  ```ts
  import { describe, it, expect, beforeEach } from "vitest";
  import { writeFileSync, mkdirSync, existsSync } from "node:fs";
  import { resolve } from "node:path";
  import {
    loadAllP2P, createP2P, claimP2P, collectP2P, ClaimRaceError
  } from "../src/p2pStore.js";

  const FILE = resolve(process.cwd(), "data/p2p/listings.json");

  beforeEach(() => {
    if (!existsSync(resolve(process.cwd(), "data/p2p"))) mkdirSync(resolve(process.cwd(), "data/p2p"), { recursive: true });
    writeFileSync(FILE, "[]", "utf8");
  });

  describe("p2pStore", () => {
    it("create then list returns the listing as open", async () => {
      const l = await createP2P({ title: "Kettle", category: "ewaste.small-appliance", suburb: "Brunswick", contactEmail: "a@b.c" });
      const all = await loadAllP2P();
      expect(all.length).toBe(1);
      expect(all[0].id).toBe(l.id);
      expect(all[0].status).toBe("open");
    });

    it("claim flips status to claimed", async () => {
      const l = await createP2P({ title: "Toaster", category: "ewaste.small-appliance", suburb: "Brunswick", contactPhone: "0400000000" });
      const c = await claimP2P(l.id);
      expect(c.status).toBe("claimed");
      expect(c.claimedAt).toBeTruthy();
    });

    it("second claim throws ClaimRaceError (edge case 5)", async () => {
      const l = await createP2P({ title: "Lamp", category: "goods.misc", suburb: "Coburg" });
      await claimP2P(l.id);
      await expect(claimP2P(l.id)).rejects.toThrow(ClaimRaceError);
    });

    it("collect requires claimed-or-open and closes the listing", async () => {
      const l = await createP2P({ title: "Chair", category: "goods.furniture", suburb: "Brunswick" });
      await claimP2P(l.id);
      const c = await collectP2P(l.id);
      expect(c.status).toBe("collected");
    });
  });
  ```

- [ ] **Step 1.2 — Implement `packages/core/src/p2pStore.ts`** (replacing the Phase 02 scaffold with real impl while preserving the exported types/error class)

  ```ts
  import { readFile, writeFile } from "node:fs/promises";
  import { resolve } from "node:path";
  import type { Category, Coords } from "./types.js";

  export type P2PStatus = "open" | "claimed" | "collected";

  export type P2PListing = {
    id: string;
    title: string;
    category: Category;
    suburb: string;
    coords?: Coords;
    contactEmail?: string;
    contactPhone?: string;
    status: P2PStatus;
    createdAt: string;
    claimedAt?: string | null;
  };

  export class ClaimRaceError extends Error {
    constructor(public listingId: string) { super(`Listing ${listingId} already claimed`); this.name = "ClaimRaceError"; }
  }

  const FILE = () => resolve(process.cwd(), "data/p2p/listings.json");

  // Process-local mutex — JSON file is small, contention is low. Good enough for the demo.
  let chain: Promise<unknown> = Promise.resolve();
  function withLock<T>(fn: () => Promise<T>): Promise<T> {
    const next = chain.then(fn, fn);
    chain = next.catch(() => {});
    return next;
  }

  async function readAll(): Promise<P2PListing[]> {
    const text = await readFile(FILE(), "utf8");
    return JSON.parse(text) as P2PListing[];
  }
  async function writeAll(list: P2PListing[]): Promise<void> {
    await writeFile(FILE(), JSON.stringify(list, null, 2), "utf8");
  }

  export async function loadAllP2P(): Promise<P2PListing[]> {
    return readAll();
  }

  export async function createP2P(
    input: Omit<P2PListing, "id" | "status" | "createdAt" | "claimedAt">
  ): Promise<P2PListing> {
    return withLock(async () => {
      const all = await readAll();
      const listing: P2PListing = {
        ...input,
        id: `p2p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        status: "open",
        createdAt: new Date().toISOString(),
        claimedAt: null
      };
      all.push(listing);
      await writeAll(all);
      return listing;
    });
  }

  export async function claimP2P(id: string): Promise<P2PListing> {
    return withLock(async () => {
      const all = await readAll();
      const i = all.findIndex((l) => l.id === id);
      if (i === -1) throw new Error(`Listing ${id} not found`);
      const l = all[i]!;
      if (l.status !== "open") throw new ClaimRaceError(id);
      const updated: P2PListing = { ...l, status: "claimed", claimedAt: new Date().toISOString() };
      all[i] = updated;
      await writeAll(all);
      return updated;
    });
  }

  export async function collectP2P(id: string): Promise<P2PListing> {
    return withLock(async () => {
      const all = await readAll();
      const i = all.findIndex((l) => l.id === id);
      if (i === -1) throw new Error(`Listing ${id} not found`);
      const l = all[i]!;
      if (l.status === "collected") return l;
      const updated: P2PListing = { ...l, status: "collected" };
      all[i] = updated;
      await writeAll(all);
      return updated;
    });
  }
  ```

- [ ] **Step 1.3 — Run tests**

  Run: `pnpm --filter @loop/core test`
  Expected: PASS — 4 new tests + all carried tests green.

- [ ] **Step 1.4 — Commit**

  ```bash
  git add packages/core/src/p2pStore.ts packages/core/test/p2pStore.test.ts
  git commit -m "phase-05: p2pStore (file-backed CRUD + mutex + claim-race) green"
  ```

### Task 2: Seed listings.json with demo items

**Files:**
- Modify: `data/p2p/listings.json`

- [ ] **Step 2.1 — Replace contents with 3 demo items** (the test resets this file to `[]`, so this is what shows in dev/demo runs)

  ```json
  [
    {
      "id": "seed-bookshelf",
      "title": "Pine bookshelf — solid, 180cm",
      "category": "goods.furniture",
      "suburb": "Brunswick",
      "coords": { "lat": -37.7651, "lon": 144.9600 },
      "contactEmail": "demo-bookshelf@thelooop.local",
      "status": "open",
      "createdAt": "2026-05-20T09:00:00.000Z",
      "claimedAt": null
    },
    {
      "id": "seed-kettle",
      "title": "Working kettle, occasional drip",
      "category": "ewaste.small-appliance",
      "suburb": "Coburg",
      "coords": { "lat": -37.7420, "lon": 144.9612 },
      "contactPhone": "0400 000 001",
      "status": "open",
      "createdAt": "2026-05-22T13:30:00.000Z",
      "claimedAt": null
    },
    {
      "id": "seed-cables",
      "title": "Bag of cables — HDMI, USB-A, ethernet",
      "category": "ewaste.cables",
      "suburb": "Preston",
      "coords": { "lat": -37.7405, "lon": 145.0091 },
      "contactEmail": "demo-cables@thelooop.local",
      "status": "open",
      "createdAt": "2026-05-23T08:00:00.000Z",
      "claimedAt": null
    }
  ]
  ```

- [ ] **Step 2.2 — Commit**

  ```bash
  git add data/p2p/listings.json
  git commit -m "phase-05: seed P2P board with 3 demo items"
  ```

### Task 3: `GET /api/p2p`

**Files:**
- Create: `apps/web/app/api/p2p/route.ts`

- [ ] **Step 3.1 — Write `route.ts`**

  ```ts
  import { NextResponse } from "next/server";
  import { loadAllP2P, createP2P, type P2PListing } from "@loop/core";

  export async function GET() {
    const listings = await loadAllP2P();
    // GET hides contact for listings still open — only claimers see contact.
    const redacted = listings.map((l) =>
      l.status === "open"
        ? { ...l, contactEmail: undefined, contactPhone: undefined }
        : l
    );
    return NextResponse.json({ listings: redacted });
  }

  export async function POST(req: Request) {
    const body = (await req.json()) as Omit<P2PListing, "id" | "status" | "createdAt" | "claimedAt">;
    if (!body.title || !body.category || !body.suburb) {
      return NextResponse.json({ error: "title, category, and suburb required" }, { status: 400 });
    }
    if (!body.contactEmail && !body.contactPhone) {
      return NextResponse.json({ error: "provide at least one of contactEmail or contactPhone" }, { status: 400 });
    }
    const listing = await createP2P(body);
    // Don't echo contact in the response — the new listing is now public-redacted.
    return NextResponse.json({ ...listing, contactEmail: undefined, contactPhone: undefined }, { status: 201 });
  }
  ```

- [ ] **Step 3.2 — Commit**

  ```bash
  git add apps/web/app/api/p2p
  git commit -m "phase-05: GET/POST /api/p2p (redacts contact on open listings)"
  ```

### Task 4: `PATCH /api/p2p/[id]` (claim / collect)

**Files:**
- Create: `apps/web/app/api/p2p/[id]/route.ts`

- [ ] **Step 4.1 — Write `[id]/route.ts`**

  ```ts
  import { NextResponse } from "next/server";
  import { claimP2P, collectP2P, ClaimRaceError, loadAllP2P } from "@loop/core";

  export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
    const { id } = await ctx.params;
    const body = (await req.json()) as { action: "claim" | "collect" };

    try {
      if (body.action === "claim") {
        const listing = await claimP2P(id);
        // On claim the response carries the contact — that's the privacy reveal.
        return NextResponse.json(listing);
      }
      if (body.action === "collect") {
        const listing = await collectP2P(id);
        return NextResponse.json(listing);
      }
      return NextResponse.json({ error: "action must be 'claim' or 'collect'" }, { status: 400 });
    } catch (e) {
      if (e instanceof ClaimRaceError) {
        const all = await loadAllP2P();
        const current = all.find((l) => l.id === id);
        return NextResponse.json({ error: "already claimed", currentStatus: current?.status ?? "unknown" }, { status: 409 });
      }
      const message = e instanceof Error ? e.message : "unknown";
      return NextResponse.json({ error: message }, { status: message.includes("not found") ? 404 : 500 });
    }
  }
  ```

- [ ] **Step 4.2 — Commit**

  ```bash
  git add apps/web/app/api/p2p/[id]
  git commit -m "phase-05: PATCH /api/p2p/:id (claim 200 / race 409 / not-found 404)"
  ```

### Task 5: `P2PBoard` organism

**Files:**
- Create: `apps/web/components/loop/P2PBoard.tsx` + `.module.css`

- [ ] **Step 5.1 — `P2PBoard.tsx`**

  ```tsx
  "use client";
  import { useEffect, useState } from "react";
  import styles from "./P2PBoard.module.css";

  type Listing = {
    id: string; title: string; category: string; suburb: string;
    status: "open" | "claimed" | "collected";
    contactEmail?: string; contactPhone?: string;
  };

  export function P2PBoard() {
    const [listings, setListings] = useState<Listing[]>([]);
    const [busy, setBusy] = useState<string | null>(null);
    const [revealed, setRevealed] = useState<Record<string, Listing>>({});

    async function refresh() {
      const r = await fetch("/api/p2p", { cache: "no-store" });
      const j = await r.json();
      setListings(j.listings);
    }
    useEffect(() => { void refresh(); }, []);

    async function claim(id: string) {
      setBusy(id);
      const r = await fetch(`/api/p2p/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "claim" }) });
      if (r.status === 409) { alert("Already claimed by someone else."); await refresh(); setBusy(null); return; }
      const j = (await r.json()) as Listing;
      setRevealed((s) => ({ ...s, [id]: j }));
      await refresh();
      setBusy(null);
    }

    async function collect(id: string) {
      setBusy(id);
      await fetch(`/api/p2p/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "collect" }) });
      await refresh();
      setBusy(null);
    }

    const open      = listings.filter((l) => l.status === "open");
    const claimed   = listings.filter((l) => l.status === "claimed");
    const collected = listings.filter((l) => l.status === "collected");

    return (
      <section className={styles.board} aria-label="Give board">
        <h2 className={styles.h2}>Open ({open.length})</h2>
        {open.length === 0 && <p className={styles.empty}>No open listings right now. Be the first to post →</p>}
        <ul className={styles.list}>
          {open.map((l) => (
            <li key={l.id} className={styles.row}>
              <div className={styles.title}>{l.title}</div>
              <div className={styles.meta}>{l.suburb} · <code>{l.category}</code></div>
              <button disabled={busy === l.id} onClick={() => claim(l.id)} className={styles.btn}>
                {busy === l.id ? "Claiming…" : "Claim"}
              </button>
            </li>
          ))}
        </ul>

        <h2 className={styles.h2}>Claimed ({claimed.length})</h2>
        <ul className={styles.list}>
          {claimed.map((l) => (
            <li key={l.id} className={styles.row}>
              <div className={styles.title}>{l.title}</div>
              <div className={styles.meta}>{l.suburb} · <code>{l.category}</code></div>
              {revealed[l.id] && (
                <div className={styles.contact}>
                  Contact:&nbsp;
                  {revealed[l.id].contactEmail && <a href={`mailto:${revealed[l.id].contactEmail}`}>{revealed[l.id].contactEmail}</a>}
                  {revealed[l.id].contactPhone && <a href={`tel:${revealed[l.id].contactPhone}`}>{revealed[l.id].contactPhone}</a>}
                </div>
              )}
              <button disabled={busy === l.id} onClick={() => collect(l.id)} className={styles.btn}>
                {busy === l.id ? "Marking…" : "Mark collected"}
              </button>
            </li>
          ))}
        </ul>

        {collected.length > 0 && (
          <>
            <h2 className={styles.h2}>Collected ({collected.length})</h2>
            <ul className={styles.list}>
              {collected.map((l) => (
                <li key={l.id} className={`${styles.row} ${styles.done}`}>
                  <div className={styles.title}>{l.title}</div>
                  <div className={styles.meta}>{l.suburb} · <code>{l.category}</code> · closed</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    );
  }
  ```

- [ ] **Step 5.2 — `P2PBoard.module.css`**

  ```css
  .board { margin-top: 1.5rem; }
  .h2 { font-family: var(--font-fraunces); font-size: 1.2rem; margin: 1.2rem 0 0.5rem; border-bottom: 1px solid var(--rule); padding-bottom: 0.3rem; }
  .list { list-style: none; padding: 0; margin: 0; }
  .row { display: grid; grid-template-columns: 1fr auto; gap: 0.5rem 1rem; align-items: center; padding: 0.7rem 0; border-bottom: 1px solid var(--rule); }
  .title { font-family: var(--font-fraunces); font-weight: 500; font-size: 1.1rem; }
  .meta { font-family: var(--font-plex-mono); font-size: 0.74rem; color: var(--ink-muted); grid-column: 1; }
  .contact { grid-column: 1 / -1; font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--recovery-green); }
  .contact a { color: inherit; margin-right: 0.6rem; }
  .btn { grid-row: 1; grid-column: 2; font-family: var(--font-plex-mono); font-size: 0.78rem; padding: 0.4rem 0.7rem; border: 1px solid var(--rule); background: var(--paper); color: var(--ink); cursor: pointer; }
  .btn:hover { border-color: var(--accent); color: var(--accent); }
  .empty { font-family: var(--font-newsreader); font-style: italic; color: var(--ink-muted); }
  .done .title { color: var(--ink-muted); text-decoration: line-through; }
  ```

- [ ] **Step 5.3 — Commit**

  ```bash
  git add apps/web/components/loop/P2PBoard.tsx apps/web/components/loop/P2PBoard.module.css
  git commit -m "phase-05: P2PBoard organism (claim reveals contact, mark-collected closes)"
  ```

### Task 6: Post form + `/give` page

**Files:**
- Create: `apps/web/components/loop/P2PPostForm.tsx` + `.module.css`
- Create: `apps/web/app/give/page.tsx` + `apps/web/app/give/page.module.css`

- [ ] **Step 6.1 — `P2PPostForm.tsx`**

  ```tsx
  "use client";
  import { useState } from "react";
  import { TAXONOMY, type CategoryTop, type Category } from "@loop/core";
  import styles from "./P2PPostForm.module.css";

  export function P2PPostForm({ onPosted }: { onPosted: () => void }) {
    const [title, setTitle] = useState("");
    const [top, setTop] = useState<CategoryTop>("household-goods");
    const [leaf, setLeaf] = useState<Category>("goods.misc");
    const [suburb, setSuburb] = useState("Brunswick");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    async function submit(e: React.FormEvent) {
      e.preventDefault();
      setErr(null);
      if (!email && !phone) { setErr("Provide an email or a phone."); return; }
      setBusy(true);
      const r = await fetch("/api/p2p", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, category: leaf, suburb, contactEmail: email || undefined, contactPhone: phone || undefined })
      });
      setBusy(false);
      if (!r.ok) { setErr("Could not post. Try again."); return; }
      setTitle(""); setEmail(""); setPhone("");
      onPosted();
    }

    return (
      <form onSubmit={submit} className={styles.form}>
        <h2 className={styles.h2}>Post an item</h2>
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <label>Category
          <select value={top} onChange={(e) => { const t = e.target.value as CategoryTop; setTop(t); setLeaf(TAXONOMY[t].leaves[0].value); }}>
            {(Object.keys(TAXONOMY) as CategoryTop[]).map((k) => <option key={k} value={k}>{TAXONOMY[k].label}</option>)}
          </select>
        </label>
        <label>Type
          <select value={leaf} onChange={(e) => setLeaf(e.target.value as Category)}>
            {TAXONOMY[top].leaves.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <label>Suburb<input value={suburb} onChange={(e) => setSuburb(e.target.value)} required /></label>
        <label>Email <em>(or phone)</em><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Phone <em>(or email)</em><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        {err && <p className={styles.err}>{err}</p>}
        <button type="submit" disabled={busy} className={styles.submit}>{busy ? "Posting…" : "Post"}</button>
      </form>
    );
  }
  ```

- [ ] **Step 6.2 — `P2PPostForm.module.css`**

  ```css
  .form { display: flex; flex-direction: column; gap: 0.6rem; padding: 1rem; border: 1px solid var(--rule); background: var(--paper-soft); }
  .h2 { font-family: var(--font-fraunces); font-size: 1.2rem; margin: 0 0 0.4rem; }
  label { display: flex; flex-direction: column; gap: 0.2rem; font-family: var(--font-plex-mono); font-size: 0.78rem; color: var(--ink-muted); }
  label em { font-style: italic; }
  input, select { font-family: var(--font-newsreader); font-size: 1rem; padding: 0.4rem 0.6rem; border: 1px solid var(--rule); background: var(--paper); color: var(--ink); }
  .err { color: var(--loop-orange); font-family: var(--font-plex-mono); font-size: 0.78rem; }
  .submit { background: var(--accent); color: white; border: none; padding: 0.7rem 1rem; cursor: pointer; align-self: flex-start; font-family: var(--font-fraunces); }
  .submit:disabled { opacity: 0.5; }
  ```

- [ ] **Step 6.3 — `apps/web/app/give/page.tsx`** (Client Component because both children need state and we want them to share a refresh tick)

  ```tsx
  "use client";
  import { useState } from "react";
  import { Masthead } from "@/components/broadsheet/Masthead";
  import { P2PBoard } from "@/components/loop/P2PBoard";
  import { P2PPostForm } from "@/components/loop/P2PPostForm";
  import styles from "./page.module.css";

  export default function GivePage() {
    const [tick, setTick] = useState(0);
    return (
      <main className={styles.main}>
        <Masthead />
        <section className={styles.lede}>
          <h1 className={styles.h1}>Give &amp; claim</h1>
          <p>
            Have something still usable? Post it here. Someone nearby can claim it; their request reveals your contact so you can hand it over directly. Free, no accounts.
          </p>
        </section>
        <div className={styles.grid}>
          <P2PPostForm onPosted={() => setTick((t) => t + 1)} />
          <P2PBoard key={tick} />
        </div>
      </main>
    );
  }
  ```

- [ ] **Step 6.4 — `apps/web/app/give/page.module.css`**

  ```css
  .main { max-width: 80ch; margin: 0 auto; padding: 2rem 1.5rem 4rem; }
  .lede { margin: 1rem 0 1.5rem; font-family: var(--font-newsreader); font-size: 1.05rem; line-height: 1.6; }
  .h1 { font-family: var(--font-fraunces); font-size: 2rem; margin: 0 0 0.5rem; }
  .grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; }
  @media (min-width: 760px) {
    .grid { grid-template-columns: 320px 1fr; align-items: flex-start; }
  }
  ```

- [ ] **Step 6.5 — Commit**

  ```bash
  git add apps/web/components/loop/P2PPostForm.tsx apps/web/components/loop/P2PPostForm.module.css apps/web/app/give
  git commit -m "phase-05: /give page (post form + board) with shared refresh"
  ```

### Task 7: Cross-link from home + masthead nav

**Files:**
- Modify: `apps/web/components/broadsheet/Masthead.tsx` (add a "Give" link)

- [ ] **Step 7.1 — Edit `Masthead.tsx`** to add a small nav link beside the theme toggle:

  ```tsx
  import Link from "next/link";
  ```

  In the `.subline` div, replace the single span with:

  ```tsx
  <span>The reuse path, fast and legible.</span>
  <nav style={{ display: "flex", gap: "1rem", alignItems: "baseline" }}>
    <Link href="/">Find</Link>
    <Link href="/give">Give</Link>
    <ThemeToggle />
  </nav>
  ```

- [ ] **Step 7.2 — Commit**

  ```bash
  git add apps/web/components/broadsheet/Masthead.tsx
  git commit -m "phase-05: masthead nav (Find / Give / theme)"
  ```

### Task 8: Smoke + state.md update

- [ ] **Step 8.1 — Boot + walk the flow**

  Run: `pnpm --filter @loop/web dev`. Visit `/give`. Verify:
  1. Seed shows 3 open items.
  2. Post a new one (Title: "Wooden chair", category goods.furniture, suburb Brunswick, email demo@test.local). After posting, the board refreshes; the new item shows up under Open without your email visible.
  3. Click "Claim" on the seed kettle. The row moves to Claimed and the contact phone is revealed *in the row*. Re-fetch via `/api/p2p` — the open listings (the ones still open) still hide their contact.
  4. Open `/api/p2p/seed-kettle` via a `PATCH {action:"claim"}` curl/fetch from devtools console — it should `409`.
  5. Click "Mark collected" — listing moves to Collected with strike-through.

- [ ] **Step 8.2 — Run all tests**

  Run: `pnpm -r test`. Expected: all green.

- [ ] **Step 8.3 — Update `state.md`**: phase-05 → `done`, `current_phase: 06`, append handoff note + decision.

- [ ] **Step 8.4 — Commit**

  ```bash
  git add -A
  git commit -m "phase-05: smoke fixes + state.md to phase-06"
  ```

## Risks for this phase

- **Concurrent writes corrupting `listings.json`.** The process-local mutex (`withLock`) handles the demo's single-process case. Don't add a cross-process lock — we don't need it. If the demo grows to multi-process, that's a different phase.
- **Contact leaked via cache.** `GET /api/p2p` redacts open listings, so a stale CDN copy doesn't carry contact. The board calls with `cache: "no-store"` to be safe.
- **Vitest beforeEach truncating the real seed.** The p2pStore test rewrites `data/p2p/listings.json` to `[]` in `beforeEach`. **After running tests, re-seed the file** (Task 2's content) or your demo will show an empty board. *(Future improvement: scope the test to a temp file. Not now.)* — Note this loudly in `state.md`'s parking lot.
- **Cross-platform path issues.** `process.cwd()` is fine when scripts run from the repo root via `turbo` or `pnpm` filters. If you run tests from inside `packages/core`, the relative `data/p2p/...` path will miss. Use `pnpm -r test` (which runs each package's test in its own root) and the integration test (which runs at repo root via Turbo) — both pass under the convention.

## Handoff to next phase

- **State to update in `plan/state.md`:** mark phase 05 `done`, set `current_phase: 06`, append handoff note + a parking-lot entry about re-seeding `listings.json` after `pnpm -r test`.
- **Files that should exist after this phase:**
  - `packages/core/src/p2pStore.ts` (real impl, not stub) + test
  - `apps/web/app/api/p2p/route.ts`, `apps/web/app/api/p2p/[id]/route.ts`
  - `apps/web/components/loop/{P2PBoard, P2PPostForm}.tsx` (+ `.module.css`)
  - `apps/web/app/give/{page.tsx, page.module.css}`
  - Updated `apps/web/components/broadsheet/Masthead.tsx` with nav
- **What the NEXT phase assumes:**
  - `loadAllP2P()` is exported from `@loop/core` and returns the current listings. MCP's `browse_p2p_items` tool will call it directly.

- **5-line handoff note** to append to `state.md` on completion:

  > _Phase 05 done 2026-05-XX. Shipped: p2pStore + /api/p2p + /give page (post / claim / mark-collected); 3 seed items; masthead nav. Watch for: tests truncating listings.json — re-seed before demo. Next phase (06) starts at: `packages/mcp/src/server.ts`._
