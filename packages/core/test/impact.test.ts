import { describe, it, expect } from "vitest";
import { estimateImpact } from "../src/impact.js";

describe("estimateImpact", () => {
  it("small-appliance reuse returns keptInUse range and material recovered range", () => {
    const r = estimateImpact({ category: "ewaste.small-appliance", pathway: "reuse", qty: 1 });
    expect(r.keptInUse).toBeDefined();
    expect(r.keptInUse!.low).toBeLessThanOrEqual(r.keptInUse!.high);
    expect(r.keptInUse!.unit).toBe("kg CO2e");
    expect(r.materialRecovered).toBeDefined();
    expect(r.confidence).toBe("indicative");
    expect(r.basis.length).toBeGreaterThan(0);
  });

  it("recycle-only pathway returns no keptInUse tier", () => {
    const r = estimateImpact({ category: "ewaste.small-appliance", pathway: "recycle", qty: 1 });
    expect(r.keptInUse).toBeUndefined();
    expect(r.materialRecovered).toBeDefined();
  });

  it("non-electrical goods (furniture) — mass-only line, omits both tiers (edge case 6)", () => {
    const r = estimateImpact({ category: "goods.furniture", pathway: "reuse", qty: 1 });
    expect(r.keptInUse).toBeUndefined();
    expect(r.materialRecovered).toBeUndefined();
    expect(r.massKg).toBeGreaterThan(0);
  });

  it("qty scales linearly", () => {
    const one = estimateImpact({ category: "ewaste.phone", pathway: "reuse", qty: 1 });
    const ten = estimateImpact({ category: "ewaste.phone", pathway: "reuse", qty: 10 });
    expect(ten.keptInUse!.low).toBeCloseTo(one.keptInUse!.low * 10);
    expect(ten.massKg).toBeCloseTo(one.massKg * 10);
  });
});
