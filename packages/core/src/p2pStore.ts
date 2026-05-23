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
  createdAt: string;         // ISO
  claimedAt?: string | null;
};

// Phase 05 will implement these. Defined here so MCP (Phase 06) can type-import.
export type ListAllP2P = () => Promise<P2PListing[]>;
export type CreateP2P  = (input: Omit<P2PListing, "id" | "status" | "createdAt" | "claimedAt">) => Promise<P2PListing>;
export type ClaimP2P   = (id: string) => Promise<P2PListing>;
export type CollectP2P = (id: string) => Promise<P2PListing>;

export class ClaimRaceError extends Error {
  constructor(public listingId: string) { super(`Listing ${listingId} already claimed`); this.name = "ClaimRaceError"; }
}
