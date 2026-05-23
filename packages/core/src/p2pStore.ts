import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Category, Coords } from "./types.js";

// packages/core/src/ → ../../../ → repo root → data/p2p/listings.json
const DATA_FILE = resolve(dirname(fileURLToPath(import.meta.url)), "../../../data/p2p/listings.json");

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
  constructor(public listingId: string) {
    super(`Listing ${listingId} already claimed`);
    this.name = "ClaimRaceError";
  }
}

export type ListAllP2P  = () => Promise<P2PListing[]>;
export type CreateP2P   = (input: Omit<P2PListing, "id" | "status" | "createdAt" | "claimedAt">) => Promise<P2PListing>;
export type ClaimP2P    = (id: string) => Promise<P2PListing>;
export type CollectP2P  = (id: string) => Promise<P2PListing>;

// Process-local mutex — JSON file is small; single-process demo.
let chain: Promise<unknown> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = chain.then(fn, fn);
  chain = next.catch(() => {});
  return next;
}

async function readAll(): Promise<P2PListing[]> {
  const text = await readFile(DATA_FILE, "utf8");
  return JSON.parse(text) as P2PListing[];
}
async function writeAll(list: P2PListing[]): Promise<void> {
  await writeFile(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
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
      claimedAt: null,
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
