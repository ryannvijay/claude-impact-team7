import { describe, it, expect } from "vitest";
import { loadAnchors } from "../src/anchors.js";

describe("loadAnchors", () => {
  it("returns both layers with at least one anchor each", async () => {
    const { official, community } = await loadAnchors();
    expect(official.length).toBeGreaterThan(0);
    expect(community.length).toBeGreaterThan(0);
    expect(official.every((a) => a.layer === "official")).toBe(true);
    expect(community.every((a) => a.layer === "community")).toBe(true);
  });

  it("Brunswick Tool Library is loaded with canPatTest=true", async () => {
    const { community } = await loadAnchors();
    const btl = community.find((a) => a.id === "brunswick-tool-library");
    expect(btl).toBeDefined();
    expect(btl!.canPatTest).toBe(true);
    expect(btl!.pathwaysOffered).toContain("repair");
  });

  it("freshness meta is loaded", async () => {
    const { meta } = await loadAnchors();
    expect(meta.officialAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(meta.communityAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
