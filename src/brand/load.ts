import type { BrandConfig } from "./types";

const brands = import.meta.glob<BrandConfig>("../../brands/*.json", { eager: true, import: "default" });

const DEFAULT_BRAND = "alee";

/** All brands bundled with the build, keyed by id. */
export function listBrands(): BrandConfig[] {
  return Object.values(brands);
}

/** Brand from ?brand=<id>, else VITE_BRAND, else the default. */
export function loadBrand(): BrandConfig {
  const requested = new URLSearchParams(location.search).get("brand") ?? import.meta.env.VITE_BRAND ?? DEFAULT_BRAND;
  const all = listBrands();
  return all.find((b) => b.id === requested) ?? all.find((b) => b.id === DEFAULT_BRAND) ?? all[0]!;
}

/** Push brand colours and font into CSS custom properties. */
export function applyTheme(brand: BrandConfig): void {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(brand.colors)) {
    root.style.setProperty(`--c-${kebab(key)}`, value);
  }
  root.style.setProperty("--font", brand.font.family);
  root.style.setProperty("--font-display", brand.font.display ?? brand.font.family);
  if (brand.font.url && !document.querySelector(`link[data-brand-font]`)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = brand.font.url;
    link.dataset.brandFont = "";
    document.head.appendChild(link);
  }
}

/** Keeps the URL's ?brand= when linking between pages. */
export function withBrand(path: string): string {
  const b = new URLSearchParams(location.search).get("brand");
  return b ? `${path}?brand=${encodeURIComponent(b)}` : path;
}

export function formatCredits(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
