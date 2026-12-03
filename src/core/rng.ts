/**
 * Random sources for the game.
 * The core never calls Math.random directly, so rounds are reproducible in tests
 * and a seed can be shown to the player for transparency.
 */
export interface Rng {
  /** Uniform float in [0, 1). */
  next(): number;
}

/** Mulberry32: small, fast, deterministic 32-bit PRNG. Not cryptographic — demo only. */
export function createSeededRng(seed: number): Rng {
  let a = seed >>> 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

export function randomSeed(): number {
  if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
    return crypto.getRandomValues(new Uint32Array(1))[0]!;
  }
  return Math.floor(Math.random() * 2 ** 32);
}
