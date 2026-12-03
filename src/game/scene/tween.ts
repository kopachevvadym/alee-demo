import type { Ticker } from "pixi.js";

export type Ease = (t: number) => number;

export const ease = {
  linear: (t: number) => t,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inQuad: (t: number) => t * t,
  outBack: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
} satisfies Record<string, Ease>;

/**
 * Promise-based tween driven by the Pixi ticker.
 * `update` receives eased progress 0..1.
 */
export function tween(ticker: Ticker, ms: number, update: (t: number) => void, easing: Ease = ease.outCubic): Promise<void> {
  return new Promise((resolve) => {
    let elapsed = 0;
    const tick = (t: Ticker) => {
      elapsed += t.deltaMS;
      const p = Math.min(1, elapsed / ms);
      update(easing(p));
      if (p >= 1) {
        ticker.remove(tick);
        resolve();
      }
    };
    ticker.add(tick);
  });
}

export function wait(ticker: Ticker, ms: number): Promise<void> {
  return tween(ticker, ms, () => {}, ease.linear);
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
