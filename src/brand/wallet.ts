import type { BrandConfig } from "./types";

/**
 * Demo wallet shared by the lobby and the game, kept in localStorage per brand.
 * Holds virtual credits only. Storage can be unavailable (private mode, embeds),
 * so every access is guarded and falls back to the brand's starting balance.
 */
const key = (brand: BrandConfig) => `${brand.id}:demo-balance`;

export function loadBalance(brand: BrandConfig): number {
  try {
    const raw = localStorage.getItem(key(brand));
    const n = raw === null ? NaN : Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : brand.game.startingBalance;
  } catch {
    return brand.game.startingBalance;
  }
}

export function saveBalance(brand: BrandConfig, balance: number): void {
  try {
    localStorage.setItem(key(brand), String(balance));
  } catch {
    /* storage unavailable: balance lives for this page only */
  }
}

export function resetBalance(brand: BrandConfig): number {
  saveBalance(brand, brand.game.startingBalance);
  return brand.game.startingBalance;
}
