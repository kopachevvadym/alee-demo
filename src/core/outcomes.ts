import type { Difficulty } from "./difficulty";
import type { Rng } from "./rng";

/**
 * Decides whether the robot gets hit when it steps into a lane.
 * Swappable so the same engine can run a fair random game or a scripted
 * demonstration (always labelled as such in the UI).
 */
export interface OutcomeProvider {
  /** Called once per round before the first step. */
  beginRound(difficulty: Difficulty): void;
  /** true = robot is hit in this lane (1-based). */
  isHit(lane: number): boolean;
  readonly kind: "random" | "scripted";
}

/** Independent trial per lane with the difficulty's risk. */
export function randomOutcomes(rng: Rng): OutcomeProvider {
  let risk = 0;
  return {
    kind: "random",
    beginRound(d) {
      risk = d.risk;
    },
    isHit() {
      return rng.next() < risk;
    },
  };
}

/**
 * Scripted demonstration: each entry is the lane where the robot gets hit in that
 * round (null = no hit, the robot can reach the end). Rounds beyond the script
 * fall back to `fallback`.
 */
export function scriptedOutcomes(script: (number | null)[], fallback: OutcomeProvider): OutcomeProvider {
  let round = -1;
  let hitLane: number | null = null;
  let usingFallback = false;
  return {
    kind: "scripted",
    beginRound(d) {
      round += 1;
      usingFallback = round >= script.length;
      if (usingFallback) fallback.beginRound(d);
      else hitLane = script[round] ?? null;
    },
    isHit(lane) {
      if (usingFallback) return fallback.isHit(lane);
      return hitLane !== null && lane >= hitLane;
    },
  };
}
