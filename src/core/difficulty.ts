/**
 * Difficulty tables.
 *
 * Each lane has an independent chance of being "blocked" (the robot gets hit).
 * The multiplier after surviving k lanes is the fair payout for that risk,
 * scaled by the return-to-player factor:
 *
 *   multiplier(k) = rtp / (1 - risk)^k
 *
 * So the expected value of cashing out at any lane equals `rtp` times the stake,
 * whatever lane the player stops at.
 */
export type DifficultyId = "easy" | "medium" | "hard" | "extreme";

export interface Difficulty {
  id: DifficultyId;
  label: string;
  lanes: number;
  /** Probability the robot is hit when stepping into a lane, 0..1. */
  risk: number;
}

export const DIFFICULTIES: Record<DifficultyId, Difficulty> = {
  easy: { id: "easy", label: "Easy", lanes: 24, risk: 0.04 },
  medium: { id: "medium", label: "Medium", lanes: 20, risk: 0.1 },
  hard: { id: "hard", label: "Hard", lanes: 16, risk: 0.18 },
  extreme: { id: "extreme", label: "Extreme", lanes: 12, risk: 0.3 },
};

export const DIFFICULTY_ORDER: DifficultyId[] = ["easy", "medium", "hard", "extreme"];

export const DEFAULT_RTP = 0.97;

/** Multiplier shown on lane `lane` (1-based): what you get if you cash out after reaching it. */
export function laneMultiplier(d: Difficulty, lane: number, rtp = DEFAULT_RTP): number {
  if (lane < 1 || lane > d.lanes) throw new RangeError(`lane ${lane} out of 1..${d.lanes}`);
  const raw = rtp / Math.pow(1 - d.risk, lane);
  return roundMultiplier(raw);
}

/** All lane multipliers for a difficulty, index 0 = lane 1. */
export function multiplierTable(d: Difficulty, rtp = DEFAULT_RTP): number[] {
  return Array.from({ length: d.lanes }, (_, i) => laneMultiplier(d, i + 1, rtp));
}

/** Two decimals, rounded down so the displayed value never overpays. */
export function roundMultiplier(x: number): number {
  return Math.floor(x * 100 + 1e-9) / 100;
}
