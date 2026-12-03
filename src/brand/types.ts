import type { DifficultyId } from "../core/difficulty";

/**
 * Everything that differs between brands lives here. A new brand is a new JSON
 * file in /brands — no code changes.
 */
export interface BrandConfig {
  id: string;
  name: string;
  tagline: string;
  /** Shown in the game header, e.g. "Robo Delivery". */
  gameTitle: string;
  colors: {
    bg: string;
    surface: string;
    surfaceAlt: string;
    text: string;
    textMuted: string;
    primary: string;
    primaryText: string;
    accent: string;
    danger: string;
    success: string;
  };
  /** `display` is used for headings; `url` may load both families. */
  font: { family: string; display?: string; url?: string };
  logo: { text: string; mark?: string };
  game: {
    character: "robot";
    defaultDifficulty: DifficultyId;
    startingBalance: number;
    quickStakes: number[];
    minStake: number;
    maxStake: number;
    rtp: number;
    bonusAfterRounds: number;
    bonusAmount: number;
    /** Optional scripted demo: lane where the robot is hit per round, null = clear road. */
    demoScript?: (number | null)[];
  };
  /** Optional overrides for the game street colours (see src/game/palette.ts). */
  scene?: Partial<Record<"road" | "roadLine" | "sidewalk" | "sidewalkLine" | "pad" | "padText", string>>;
  currencyLabel: string;
  demoNotice: string;
}
