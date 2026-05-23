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
