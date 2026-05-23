import type { Anchor, Category, Coords, Pathway, WeeklyHours } from "./types.js";
import { haversineMeters } from "./geo.js";

export type OpenNowState = "open" | "closed" | "unknown";

export type RankedDestination = {
  id: string;
  name: string;
  layer: Anchor["layer"];
  suburb: string;
  coords?: Coords;
  distanceM: number;
  pathwayTier: Pathway;       // best tier this anchor offers for the requested item
  tierLabel: string;          // human label e.g. "Repair — keeps it in use"
  openNow: OpenNowState;
  canPatTest: boolean;
  phone?: string;
  sourceUrl: string;
};

export type RouteFallback = "widen-radius" | "no-pat-nearby" | "outside-bbox";

export type RouteInput = {
  category: Category;
  origin: Coords;
  radiusMeters?: number;       // default 8000
  requireOpenNow?: boolean;    // default false (show open/closed/unknown, don't exclude)
  requirePatTest?: boolean;    // default false; if true and category electrical, filter
  anchors: Anchor[];           // pass all anchors (official + community concatenated)
  now?: Date;                  // injected for tests
};

export type RouteOutput = {
  destinations: RankedDestination[];
  fallback?: RouteFallback;
};

const TIER_RANK: Record<Pathway, number> = { reuse: 0, repair: 1, recycle: 2 };
const TIER_LABEL: Record<Pathway, string> = {
  reuse:   "Reuse — keeps it in use",
  repair:  "Repair — keeps it in use",
  recycle: "Recycle — recovers materials"
};

function bestTier(p: Pathway[]): Pathway {
  return p.slice().sort((a, b) => TIER_RANK[a] - TIER_RANK[b])[0] ?? "recycle";
}

function parseHHMM(s: string): number {
  const [h, m] = s.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

const DAY_KEYS: (keyof WeeklyHours)[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export function openNowOrUnknown(now: Date, hours: WeeklyHours | undefined): OpenNowState {
  if (!hours) return "unknown";
  const dayKey = DAY_KEYS[now.getDay()]!;
  const today = hours[dayKey];
  if (!today) return "closed";
  const mins = now.getHours() * 60 + now.getMinutes();
  return mins >= parseHHMM(today.open) && mins < parseHHMM(today.close) ? "open" : "closed";
}

export function routeDestinations(input: RouteInput): RouteOutput {
  const radius = input.radiusMeters ?? 8000;
  const now = input.now ?? new Date();
  const ELECTRICAL_CATEGORIES: Category[] = [
    "ewaste.phone", "ewaste.battery", "ewaste.large-appliance",
    "ewaste.small-appliance", "ewaste.cables",
    "tools.power-tool", "tools.cleaning-appliance"
  ];
  const isElectrical = ELECTRICAL_CATEGORIES.includes(input.category);

  // 1. accepts-this-category filter
  const accepts = input.anchors.filter((a) => a.acceptedCategories.includes(input.category));

  // 2. within-distance filter
  const withDist = accepts
    .map((a) => ({ a, distanceM: a.coords ? haversineMeters(input.origin, a.coords) : Infinity }))
    .filter((x) => x.distanceM <= radius);

  // 3. PAT-capable filter when requested
  const patFiltered = (input.requirePatTest ?? false)
    ? withDist.filter((x) => x.a.canPatTest)
    : withDist;

  // 4. open-now filter (only when requireOpenNow)
  const finalSet = (input.requireOpenNow ?? false)
    ? patFiltered.filter((x) => openNowOrUnknown(now, x.a.hours) !== "closed")
    : patFiltered;

  if (finalSet.length === 0) {
    // Distinguish fallback reason for honest UI copy
    if (input.requirePatTest && isElectrical && withDist.length > 0) {
      return { destinations: [], fallback: "no-pat-nearby" };
    }
    return { destinations: [], fallback: "widen-radius" };
  }

  // 5. tier-first then distance ranking
  const ranked = finalSet
    .map(({ a, distanceM }) => {
      const tier = bestTier(a.pathwaysOffered);
      const rd: RankedDestination = {
        id: a.id,
        name: a.name,
        layer: a.layer,
        suburb: a.suburb,
        coords: a.coords,
        distanceM,
        pathwayTier: tier,
        tierLabel: TIER_LABEL[tier],
        openNow: openNowOrUnknown(now, a.hours),
        canPatTest: a.canPatTest,
        phone: a.phone,
        sourceUrl: a.sourceUrl
      };
      return rd;
    })
    .sort((x, y) => {
      const t = TIER_RANK[x.pathwayTier] - TIER_RANK[y.pathwayTier];
      return t !== 0 ? t : x.distanceM - y.distanceM;
    });

  return { destinations: ranked };
}
