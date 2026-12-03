import { describe, expect, it } from "vitest";
import { DIFFICULTIES, DIFFICULTY_ORDER, laneMultiplier, multiplierTable } from "../src/core/difficulty";

describe("difficulty tables", () => {
  it("multipliers grow strictly lane by lane", () => {
    for (const id of DIFFICULTY_ORDER) {
      const t = multiplierTable(DIFFICULTIES[id]);
      expect(t).toHaveLength(DIFFICULTIES[id].lanes);
      for (let i = 1; i < t.length; i++) expect(t[i]!).toBeGreaterThan(t[i - 1]!);
    }
  });

  it("harder levels pay more on the same lane", () => {
    const lane = 5;
    const m = DIFFICULTY_ORDER.map((id) => laneMultiplier(DIFFICULTIES[id], lane));
    for (let i = 1; i < m.length; i++) expect(m[i]!).toBeGreaterThan(m[i - 1]!);
  });

  it("expected value of any cash-out point stays at or below RTP", () => {
    for (const id of DIFFICULTY_ORDER) {
      const d = DIFFICULTIES[id];
      for (let lane = 1; lane <= d.lanes; lane++) {
        const ev = Math.pow(1 - d.risk, lane) * laneMultiplier(d, lane);
        expect(ev).toBeLessThanOrEqual(0.97 + 1e-9);
        expect(ev).toBeGreaterThan(0.95);
      }
    }
  });

  it("rejects lanes outside the board", () => {
    expect(() => laneMultiplier(DIFFICULTIES.easy, 0)).toThrow(RangeError);
    expect(() => laneMultiplier(DIFFICULTIES.easy, 25)).toThrow(RangeError);
  });
});
