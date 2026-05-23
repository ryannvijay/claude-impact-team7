import { describe, it, expect } from "vitest";
import { loadAnchors, routeDestinations, estimateImpact } from "../src/index.js";

describe("integration — hero flow over real seed", () => {
  it("power drill near Brunswick: tool library ranks above RRC (tier-first), impact has keptInUse + rightToRepairAU basis", async () => {
    const { official, community } = await loadAnchors();
    const all = [...official, ...community];
    const brunswick = { lat: -37.7670, lon: 144.9612 };

    const { destinations, fallback } = routeDestinations({
      category: "tools.power-tool",
      origin: brunswick,
      radiusMeters: 8000,
      anchors: all
    });

    expect(fallback).toBeUndefined();
    expect(destinations.length).toBeGreaterThan(0);

    const top = destinations[0]!;
    expect(["reuse", "repair"]).toContain(top.pathwayTier);

    const impact = estimateImpact({ category: "tools.power-tool", pathway: top.pathwayTier, qty: 1 });
    expect(impact.keptInUse).toBeDefined();
    expect(impact.basis.some((b) => b.id === "rightToRepairAU")).toBe(true);
  });

  it("microwave near Brunswick: returns capable destination, reuse/repair beats recycle, impact has both tiers", async () => {
    const { official, community, meta } = await loadAnchors();
    const all = [...official, ...community];
    const brunswick = { lat: -37.7670, lon: 144.9612 };

    const { destinations, fallback } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: brunswick,
      radiusMeters: 8000,
      anchors: all
    });

    expect(fallback).toBeUndefined();
    expect(destinations.length).toBeGreaterThan(0);

    const top = destinations[0]!;
    expect(["reuse", "repair"]).toContain(top.pathwayTier);

    const impact = estimateImpact({ category: "ewaste.small-appliance", pathway: top.pathwayTier, qty: 1 });
    expect(impact.keptInUse).toBeDefined();
    expect(impact.materialRecovered).toBeDefined();
    expect(impact.basis.length).toBeGreaterThan(0);
    expect(meta.officialAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("PAT-required microwave query: returns PAT-capable destination only", async () => {
    const { official, community } = await loadAnchors();
    const all = [...official, ...community];
    const { destinations } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: { lat: -37.7670, lon: 144.9612 },
      radiusMeters: 8000,
      anchors: all,
      requirePatTest: true
    });
    expect(destinations.length).toBeGreaterThan(0);
    expect(destinations.every((d) => d.canPatTest)).toBe(true);
  });
});
