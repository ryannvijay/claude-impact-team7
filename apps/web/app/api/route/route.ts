import { NextResponse } from "next/server";
import {
  loadAnchors, routeDestinations, geocode, isInGreaterMelbourne,
  type Category, type Coords
} from "@loop/core";

type Body = {
  category: Category;
  location: { address?: string; lat?: number; lon?: number };
  radiusMeters?: number;
  requireOpenNow?: boolean;
  requirePatTest?: boolean;
};

async function resolveOrigin(loc: Body["location"]): Promise<Coords | { error: string }> {
  if (typeof loc.lat === "number" && typeof loc.lon === "number") {
    if (!isInGreaterMelbourne(loc.lat, loc.lon)) return { error: "Location outside Greater Melbourne" };
    return { lat: loc.lat, lon: loc.lon };
  }
  if (loc.address) {
    try {
      const g = await geocode(loc.address);
      if (!isInGreaterMelbourne(g.lat, g.lon)) return { error: "Address outside Greater Melbourne" };
      return { lat: g.lat, lon: g.lon };
    } catch {
      return { error: `Could not geocode "${loc.address}"` };
    }
  }
  return { error: "Provide either address or lat/lon" };
}

export async function POST(req: Request) {
  const body = (await req.json()) as Body;
  const origin = await resolveOrigin(body.location);
  if ("error" in origin) {
    return NextResponse.json({ error: origin.error, suggestion: "Brunswick" }, { status: 422 });
  }

  const { official, community, meta } = await loadAnchors();
  const all = [...official, ...community];
  const result = routeDestinations({
    category: body.category,
    origin,
    radiusMeters: body.radiusMeters ?? 8000,
    requireOpenNow: body.requireOpenNow,
    requirePatTest: body.requirePatTest,
    anchors: all
  });

  return NextResponse.json({
    destinations: result.destinations,
    fallback: result.fallback,
    query: { category: body.category, origin, radiusMeters: body.radiusMeters ?? 8000 },
    dataAsOf: meta
  });
}
