import { describe, expect, it } from "vitest";
import { bonusSvg, brandKitSvg, motifSvg, robotSvg } from "../src/art/illustrations";
import { GAMES } from "../src/lobby/games";

const theme = { primary: "#C6FF3D", accent: "#FF3DA6" };
const covers = () => GAMES.map((game) => game.motif === "robot" ? robotSvg(320, theme) : motifSvg(game.motif, theme));

describe("original arcade artwork", () => {
  it("renders an SVG cover for each catalogue game and the promotional assets", () => {
    const svgs = [...covers(), robotSvg(), bonusSvg(), brandKitSvg()];
    expect(svgs).toHaveLength(GAMES.length + 3);
    for (const svg of svgs) {
      expect(svg).toMatch(/^<svg /);
      expect(svg).toMatch(/<\/svg>$/);
      expect(svg).toContain('viewBox="0 0 320 260"');
      expect(svg).not.toContain("undefined");
      // Every paint server is defined locally; there are no external image requests.
      const ids = new Set([...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
      for (const [,ref] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids.has(ref)).toBe(true);
      expect(svg).not.toMatch(/(?:href|src)\s*=\s*["']https?:/);
    }
  });

  it("gives duplicated game covers independent gradient IDs", () => {
    const svgs = [...covers(), ...covers(), bonusSvg(), bonusSvg()];
    const ids = svgs.flatMap((svg) => [...svg.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("recolours the mascot artwork using the selected brand", () => {
    const svg = robotSvg(320, theme);
    expect(svg).toContain(theme.primary);
    expect(svg).toContain(theme.accent);
  });
});
