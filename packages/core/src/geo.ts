import type { Coords } from "./types.js";

export type GeocodeResult = { address: string; lat: number; lon: number; display: string };

// Greater Melbourne bbox (wider than CBD viewbox; covers Brunswick / Darebin / Box Hill etc.)
const GM_VIEWBOX = "144.50,-38.20,145.60,-37.50";
const UA = process.env["NOMINATIM_USER_AGENT"] ?? "the-loop/0.1 (hackathon demo)";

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
