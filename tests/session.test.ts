import { describe, expect, it, vi } from "vitest";
import { createSeededRng, DIFFICULTIES, GameSession, laneMultiplier, randomOutcomes, scriptedOutcomes } from "../src/core";

const never = () => scriptedOutcomes([null, null, null, null, null], randomOutcomes(createSeededRng(1)));

function session(script: (number | null)[], opts: Partial<ConstructorParameters<typeof GameSession>[0]> = {}) {
  return new GameSession({ outcomes: scriptedOutcomes(script, randomOutcomes(createSeededRng(42))), ...opts });
}

describe("GameSession", () => {
  it("takes the stake on start and pays stake × multiplier on cash-out", () => {
    const s = session([null]);
    s.configure("medium", 10);
    s.start();
    expect(s.snapshot().balance).toBe(990);
    s.step();
    s.step();
    const payout = s.cashOut();
    expect(payout).toBe(Math.round(10 * laneMultiplier(DIFFICULTIES.medium, 2) * 100) / 100);
    expect(s.snapshot().balance).toBeCloseTo(990 + payout, 2);
    expect(s.snapshot().round.status).toBe("cashed");
  });

  it("loses the stake when the robot is hit", () => {
    const s = session([3]);
    s.configure("hard", 20);
    s.start();
    expect(s.step()).toBe(true);
    expect(s.step()).toBe(true);
    expect(s.step()).toBe(false);
    const snap = s.snapshot();
    expect(snap.round.status).toBe("lost");
    expect(snap.round.hitLane).toBe(3);
    expect(snap.balance).toBe(980);
  });

  it("pays out automatically on the last lane", () => {
    const s = new GameSession({ outcomes: never() });
    s.configure("extreme", 1);
    s.start();
    for (let i = 0; i < DIFFICULTIES.extreme.lanes; i++) s.step();
    expect(s.snapshot().round.status).toBe("cashed");
    expect(s.snapshot().round.lane).toBe(DIFFICULTIES.extreme.lanes);
  });

  it("refuses invalid actions", () => {
    const s = session([null]);
    expect(() => s.step()).toThrow();
    expect(() => s.cashOut()).toThrow();
    s.start();
    expect(() => s.cashOut()).toThrow(/at least one lane/);
    expect(() => s.configure("easy", 5)).toThrow();
    expect(() => s.start()).toThrow();
  });

  it("refuses a stake above the demo balance", () => {
    const s = session([null], { startingBalance: 5 });
    s.configure("easy", 10);
    expect(() => s.start()).toThrow(/demo credits/);
  });

  it("clamps the stake to min/max", () => {
    const s = session([], { minStake: 1, maxStake: 50 });
    expect(s.clampStake(0)).toBe(1);
    expect(s.clampStake(999)).toBe(50);
    expect(s.clampStake(Number.NaN)).toBe(1);
  });

  it("offers the simulated bonus once, after two completed rounds", () => {
    const s = session([1, null, null]);
    const onBonus = vi.fn();
    s.on("bonus", onBonus);

    s.start();
    s.step(); // hit on lane 1 → round 1 lost
    expect(onBonus).not.toHaveBeenCalled();

    s.start();
    s.step();
    s.cashOut(); // round 2 cashed
    expect(onBonus).toHaveBeenCalledTimes(1);
    expect(onBonus).toHaveBeenCalledWith({ amount: 500 });

    s.start();
    s.step();
    s.cashOut(); // round 3: no second offer
    expect(onBonus).toHaveBeenCalledTimes(1);

    const before = s.snapshot().balance;
    expect(s.claimBonus()).toBe(500);
    expect(s.claimBonus()).toBe(0);
    expect(s.snapshot().balance).toBeCloseTo(before + 500, 2);
  });

  it("random outcomes hit at roughly the configured rate", () => {
    const outcomes = randomOutcomes(createSeededRng(7));
    outcomes.beginRound(DIFFICULTIES.hard);
    let hits = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) if (outcomes.isHit(1)) hits++;
    expect(hits / n).toBeGreaterThan(0.16);
    expect(hits / n).toBeLessThan(0.2);
  });

  it("long-run return of a fixed strategy is close to RTP", () => {
    const s = new GameSession({ outcomes: randomOutcomes(createSeededRng(2026)), startingBalance: 1e9, bonusAfterRounds: 0 });
    s.configure("medium", 1);
    let staked = 0;
    let returned = 0;
    for (let i = 0; i < 40000; i++) {
      s.start();
      staked += 1;
      let alive = true;
      for (let lane = 0; lane < 3 && alive; lane++) alive = s.step();
      if (alive) returned += s.cashOut();
    }
    expect(returned / staked).toBeGreaterThan(0.93);
    expect(returned / staked).toBeLessThan(1.01);
  });
});
