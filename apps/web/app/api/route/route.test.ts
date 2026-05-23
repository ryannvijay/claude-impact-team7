import { describe, it, expect } from "vitest";
import { POST } from "./route";

function makeReq(body: unknown): Request {
  return new Request("http://localhost/api/route", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}

describe("POST /api/route", () => {
  it("returns 422 when address is outside Greater Melbourne", async () => {
    const res = await POST(makeReq({ category: "ewaste.small-appliance", location: { lat: -33.87, lon: 151.21 } }));
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.suggestion).toBe("Brunswick");
  });

  it("returns ranked destinations for the Brunswick microwave query", async () => {
    const res = await POST(makeReq({
      category: "ewaste.small-appliance",
      location: { lat: -37.7670, lon: 144.9612 },
      radiusMeters: 8000
    }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.destinations.length).toBeGreaterThan(0);
    expect(json.dataAsOf.officialAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(["reuse", "repair"]).toContain(json.destinations[0].pathwayTier);
  });
});
