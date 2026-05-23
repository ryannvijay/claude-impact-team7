import { describe, it, expect } from "vitest";
import { routeDestinations, openNowOrUnknown } from "../src/routing.js";
import type { Anchor } from "../src/types.js";

const brunswick = { lat: -37.7670, lon: 144.9612 };

const reuseFar: Anchor = {
  id: "reuse-far", name: "Reuse far", layer: "community",
  coords: { lat: -37.7405, lon: 145.0091 }, suburb: "Preston",
  acceptedCategories: ["ewaste.small-appliance"],
  canPatTest: true, pathwaysOffered: ["reuse", "repair"],
  sourceUrl: "x"
};
const recycleNear: Anchor = {
  id: "recycle-near", name: "Recycle near", layer: "official",
  coords: { lat: -37.7671, lon: 144.9608 }, suburb: "Brunswick",
  acceptedCategories: ["ewaste.small-appliance"],
  canPatTest: false, pathwaysOffered: ["recycle"],
  sourceUrl: "x"
};
const wrongCat: Anchor = {
  id: "wrong-cat", name: "Wrong category", layer: "community",
  coords: { lat: -37.7672, lon: 144.9577 }, suburb: "Brunswick",
  acceptedCategories: ["goods.furniture"],
  canPatTest: false, pathwaysOffered: ["reuse"],
  sourceUrl: "x"
};

describe("routeDestinations", () => {
  it("ranks reuse-far ABOVE recycle-near (tier-first beats proximity)", () => {
    const { destinations } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: brunswick,
      radiusMeters: 10_000,
      anchors: [recycleNear, reuseFar],
      now: new Date("2026-05-23T18:00:00+10:00")
    });
    expect(destinations.map((d) => d.id)).toEqual(["reuse-far", "recycle-near"]);
    expect(destinations[0]!.pathwayTier).toBe("reuse");
  });

  it("filters anchors that don't accept the category", () => {
    const { destinations } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: brunswick, radiusMeters: 10_000,
      anchors: [wrongCat]
    });
    expect(destinations).toEqual([]);
  });

  it("requirePatTest filters out non-PAT-capable anchors", () => {
    const { destinations } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: brunswick, radiusMeters: 10_000,
      anchors: [recycleNear, reuseFar],
      requirePatTest: true
    });
    expect(destinations.map((d) => d.id)).toEqual(["reuse-far"]);
  });

  it("widen-radius fallback when nothing in radius (edge case 1)", () => {
    const { destinations, fallback } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: brunswick, radiusMeters: 100,
      anchors: [reuseFar]
    });
    expect(destinations).toEqual([]);
    expect(fallback).toBe("widen-radius");
  });

  it("no-pat-nearby fallback (edge case 3)", () => {
    const { destinations, fallback } = routeDestinations({
      category: "ewaste.small-appliance",
      origin: brunswick, radiusMeters: 10_000,
      anchors: [recycleNear],
      requirePatTest: true
    });
    expect(destinations).toEqual([]);
    expect(fallback).toBe("no-pat-nearby");
  });
});

describe("openNowOrUnknown (edge case 2)", () => {
  it("returns 'unknown' when hours absent — never fabricates", () => {
    expect(openNowOrUnknown(new Date("2026-05-23T14:00:00+10:00"), undefined)).toBe("unknown");
  });
  it("returns 'open' when within hours", () => {
    const hours = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: { open: "10:00", close: "13:00" }, sun: null };
    // 2026-05-23 is a Saturday AEST
    expect(openNowOrUnknown(new Date("2026-05-23T11:00:00+10:00"), hours)).toBe("open");
  });
  it("returns 'closed' when outside hours", () => {
    const hours = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: { open: "10:00", close: "13:00" }, sun: null };
    expect(openNowOrUnknown(new Date("2026-05-23T15:00:00+10:00"), hours)).toBe("closed");
  });
});
