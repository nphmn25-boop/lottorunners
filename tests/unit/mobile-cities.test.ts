import { describe, expect, it } from "vitest";
import { CITIES, nearestCity } from "../../apps/mobile/src/cities";

describe("mobile cities", () => {
  it("picks Rundu for a fix near Rundu, not Windhoek", () => {
    expect(nearestCity({ lat: -17.92, lng: 19.75 }).name).toBe("Rundu");
  });
  it("picks Oshakati for a fix in Oshakati", () => {
    expect(nearestCity({ lat: -17.79, lng: 15.7 }).name).toBe("Oshakati");
  });
  it("picks Windhoek for a Windhoek fix (Maerua Mall)", () => {
    expect(nearestCity({ lat: -22.5726, lng: 17.0899 }).name).toBe("Windhoek");
  });
  it("lists each town once with valid Namibian coordinates", () => {
    expect(new Set(CITIES.map((c) => c.name)).size).toBe(CITIES.length);
    for (const c of CITIES) {
      expect(c.point.lat).toBeLessThan(-16.9);
      expect(c.point.lat).toBeGreaterThan(-29);
      expect(c.point.lng).toBeGreaterThan(11);
      expect(c.point.lng).toBeLessThan(26);
    }
  });
});
