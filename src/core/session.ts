import { DEFAULT_RTP, DIFFICULTIES, laneMultiplier, type Difficulty, type DifficultyId } from "./difficulty";
import { Emitter } from "./emitter";
import type { OutcomeProvider } from "./outcomes";

/**
 * Demo game session. Holds a balance of DEMO CREDITS only — there is no
 * concept of real money, deposits or withdrawals anywhere in the engine.
 */
export type RoundStatus = "idle" | "running" | "lost" | "cashed";

export interface RoundState {
  status: RoundStatus;
  difficulty: Difficulty;
  stake: number;
  /** Lanes crossed safely so far (0 = still on the sidewalk). */
  lane: number;
  /** Multiplier currently secured (1 before the first lane). */
  multiplier: number;
  /** Lane where the robot was hit, if lost. */
  hitLane: number | null;
  payout: number;
}

export interface SessionEvents {
  [key: string]: unknown;
  change: SessionSnapshot;
  step: { lane: number; multiplier: number };
  hit: { lane: number; stake: number };
  cashout: { lane: number; multiplier: number; payout: number };
  roundEnd: { status: "lost" | "cashed"; completedRounds: number };
  bonus: { amount: number };
}

export interface SessionSnapshot {
  balance: number;
  completedRounds: number;
  bonusClaimed: boolean;
  bonusOffered: boolean;
  round: RoundState;
}

export interface SessionOptions {
  outcomes: OutcomeProvider;
  startingBalance?: number;
  rtp?: number;
  minStake?: number;
  maxStake?: number;
  /** Offer the simulated bonus after this many completed rounds. 0 disables it. */
  bonusAfterRounds?: number;
  bonusAmount?: number;
}

export class GameSession extends Emitter<SessionEvents> {
  readonly minStake: number;
  readonly maxStake: number;
  readonly rtp: number;
  readonly bonusAfterRounds: number;
  readonly bonusAmount: number;

  private outcomes: OutcomeProvider;
  private balance: number;
  private completedRounds = 0;
  private bonusOffered = false;
  private bonusClaimed = false;
  private round: RoundState;

  constructor(opts: SessionOptions) {
    super();
    this.outcomes = opts.outcomes;
    this.balance = round2(opts.startingBalance ?? 1000);
    this.rtp = opts.rtp ?? DEFAULT_RTP;
    this.minStake = opts.minStake ?? 0.1;
    this.maxStake = opts.maxStake ?? 200;
    this.bonusAfterRounds = opts.bonusAfterRounds ?? 2;
    this.bonusAmount = opts.bonusAmount ?? 500;
    this.round = idleRound(DIFFICULTIES.medium, 1);
  }

  snapshot(): SessionSnapshot {
    return {
      balance: this.balance,
      completedRounds: this.completedRounds,
      bonusOffered: this.bonusOffered,
      bonusClaimed: this.bonusClaimed,
      round: { ...this.round },
    };
  }

  get isRunning(): boolean {
    return this.round.status === "running";
  }

  /** Multiplier the robot would secure on the next lane, or null at the end. */
  nextMultiplier(): number | null {
    const r = this.round;
    if (r.lane >= r.difficulty.lanes) return null;
    return laneMultiplier(r.difficulty, r.lane + 1, this.rtp);
  }

  /** Change difficulty / stake between rounds. */
  configure(difficultyId: DifficultyId, stake: number): void {
    if (this.isRunning) throw new Error("Cannot change settings during a round");
    const d = DIFFICULTIES[difficultyId];
    this.round = idleRound(d, this.clampStake(stake));
    this.emitChange();
  }

  clampStake(stake: number): number {
    if (!Number.isFinite(stake)) return this.minStake;
    return round2(Math.min(this.maxStake, Math.max(this.minStake, stake)));
  }

  /** Start a round: takes the stake from the demo balance. */
  start(): void {
    if (this.isRunning) throw new Error("Round already running");
    const { difficulty, stake } = this.round;
    if (stake > this.balance) throw new Error("Not enough demo credits");
    this.balance = round2(this.balance - stake);
    this.round = { ...idleRound(difficulty, stake), status: "running" };
    this.outcomes.beginRound(difficulty);
    this.emitChange();
  }

  /** Move the robot one lane forward. Returns true if it survived. */
  step(): boolean {
    const r = this.round;
    if (r.status !== "running") throw new Error("No round running");
    if (r.lane >= r.difficulty.lanes) throw new Error("Already at the last lane");

    const lane = r.lane + 1;
    if (this.outcomes.isHit(lane)) {
      this.round = { ...r, lane, status: "lost", hitLane: lane, payout: 0 };
      this.emit("hit", { lane, stake: r.stake });
      this.finishRound("lost");
      return false;
    }

    const multiplier = laneMultiplier(r.difficulty, lane, this.rtp);
    this.round = { ...r, lane, multiplier };
    this.emit("step", { lane, multiplier });
    if (lane === r.difficulty.lanes) {
      this.cashOut(); // reached the far side: pay out automatically
    } else {
      this.emitChange();
    }
    return true;
  }

  /** Take the current multiplier. Only possible after at least one lane. */
  cashOut(): number {
    const r = this.round;
    if (r.status !== "running") throw new Error("No round running");
    if (r.lane === 0) throw new Error("Cross at least one lane before cashing out");
    const payout = round2(r.stake * r.multiplier);
    this.balance = round2(this.balance + payout);
    this.round = { ...r, status: "cashed", payout };
    this.emit("cashout", { lane: r.lane, multiplier: r.multiplier, payout });
    this.finishRound("cashed");
    return payout;
  }

  /** Credit the simulated bonus. Can be claimed once per session. */
  claimBonus(): number {
    if (!this.bonusOffered || this.bonusClaimed) return 0;
    this.bonusClaimed = true;
    this.balance = round2(this.balance + this.bonusAmount);
    this.emitChange();
    return this.bonusAmount;
  }

  /** Reset the demo balance (the "top up demo credits" button). */
  resetBalance(amount = 1000): void {
    if (this.isRunning) throw new Error("Cannot reset during a round");
    this.balance = round2(amount);
    this.emitChange();
  }

  private finishRound(status: "lost" | "cashed"): void {
    this.completedRounds += 1;
    this.emit("roundEnd", { status, completedRounds: this.completedRounds });
    if (this.bonusAfterRounds > 0 && !this.bonusOffered && this.completedRounds >= this.bonusAfterRounds) {
      this.bonusOffered = true;
      this.emit("bonus", { amount: this.bonusAmount });
    }
    this.emitChange();
  }

  private emitChange(): void {
    this.emit("change", this.snapshot());
  }
}

function idleRound(difficulty: Difficulty, stake: number): RoundState {
  return { status: "idle", difficulty, stake, lane: 0, multiplier: 1, hitLane: null, payout: 0 };
}

function round2(x: number): number {
  return Math.round(x * 100) / 100;
}
