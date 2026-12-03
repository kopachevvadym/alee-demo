import type { BrandConfig } from "../brand/types";
import type { ScenePalette } from "./scene/Scene";

/** Derive the street palette from brand colours; brands may override any street colour. */
export function scenePalette(brand: BrandConfig): ScenePalette {
  const c = brand.colors;
  return {
    bg: c.bg,
    body: c.primary,
    bodyDark: shade(c.primary, -0.35),
    accent: c.accent,
    screen: "#0d2036",
    eye: tint(c.primary, 0.55),
    road: "#283345",
    roadLine: "#73839b",
    sidewalk: "#506476",
    sidewalkLine: "#32465b",
    pad: "#344761",
    padText: "#ffedbf",
    passed: c.primary,
    passedText: c.primaryText,
    danger: c.danger,
    text: c.text,
    ...brand.scene,
  };
}

function shade(hex: string, amount: number): string {
  const [r, g, b] = rgb(hex);
  const f = (v: number) => Math.round(Math.max(0, Math.min(255, v * (1 + amount))));
  return toHex(f(r), f(g), f(b));
}

function tint(hex: string, amount: number): string {
  const [r, g, b] = rgb(hex);
  const f = (v: number) => Math.round(v + (255 - v) * amount);
  return toHex(f(r), f(g), f(b));
}

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
