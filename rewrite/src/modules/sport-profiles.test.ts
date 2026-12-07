import { describe, expect, it } from "vitest";
import { VNEXT_SPORT_PROFILES, vNextSportProfile } from "./sport-profiles";

describe("VNext sport profile migration", () => {
  it("covers all six VNext sports without moving Firebase identity into Rewrite", () => {
    expect(Object.keys(VNEXT_SPORT_PROFILES).sort()).toEqual([
      "cooking", "football", "handmade", "running", "shuttle", "volleyball"
    ]);
    expect(JSON.stringify(VNEXT_SPORT_PROFILES)).not.toMatch(/projectId|databaseURL|AUTH_ROOT|topkey-badminton/);
  });

  it("preserves football and volleyball competition constraints", () => {
    expect(vNextSportProfile("football").rules.minRestMinutes).toBe(120);
    expect(vNextSportProfile("football").categories).toContain("NAM_S11");
    expect(vNextSportProfile("volleyball").rules.bestOf).toBe(5);
    expect(vNextSportProfile("volleyball").profile?.playersOnCourt).toBe(6);
  });

  it("preserves running, shuttle and judged activity profiles", () => {
    expect(vNextSportProfile("running").categories).toContain("RELAY_4X400");
    expect(vNextSportProfile("shuttle").categories).toContain("DOI_NAM_NU");
    expect(vNextSportProfile("handmade").rubric?.reduce((sum, row) => sum + row.weight, 0)).toBe(100);
    expect(vNextSportProfile("cooking").rubric?.reduce((sum, row) => sum + row.weight, 0)).toBe(100);
  });
});
