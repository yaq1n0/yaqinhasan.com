import { readFileSync } from "fs";
import { join } from "path";
import { describe, it, expect } from "vitest";
import { THEME_CONFIG, type ColorMode } from "./themeConfig";
import { PALETTES, findPalette, type Palette } from "./palettes";
import { BG_MIX, BOLD, DARK_GROUND, INK_MIN_CONTRAST, JOKE, RULE_CONTRAST, SURFACE_MIX, deriveBold, deriveJoke, deriveTokens, paletteVars } from "./tokens";
import { contrast, hexToOklch, isHex, luminance, mix } from "./color";
import { parseNeutralTokens } from "./neutral";
import { checkContrast } from "./contrast";

const MODES: readonly ColorMode[] = ["light", "dark"];
const AA = THEME_CONFIG.wcag.aa.normal;
const palette = (slug: string): Palette => findPalette(slug)!;
const neutral = parseNeutralTokens(readFileSync(join(process.cwd(), "src/styles/tailwind.css"), "utf-8"));

describe("palettes", () => {
  it("has 20 palettes with unique slugs and five hex stops each", () => {
    expect(PALETTES).toHaveLength(20);
    expect(new Set(PALETTES.map((p) => p.slug)).size).toBe(PALETTES.length);
    for (const p of PALETTES) {
      expect(p.stops).toHaveLength(5);
      p.stops.forEach((stop) => expect(isHex(stop)).toBe(true));
      expect(p.slug).not.toBe(THEME_CONFIG.neutral);
    }
  });
});

describe("deriveTokens (Bold's fallback)", () => {
  it("returns exactly the configured tokens, as hex", () => {
    const tokens = deriveTokens(palette("indigo-hour"), "light");
    expect(Object.keys(tokens).sort()).toEqual([...THEME_CONFIG.tokens].sort());
    Object.values(tokens).forEach((v) => expect(isHex(v)).toBe(true));
  });

  it("is deterministic and ignores stop order (Moon haze runs dark → light → dark)", () => {
    const moon = palette("moon-haze");
    const reordered: Palette = { ...moon, stops: [...moon.stops].reverse() as unknown as Palette["stops"] };
    for (const mode of MODES) {
      expect(deriveTokens(moon, mode)).toEqual(deriveTokens(moon, mode));
      expect(deriveTokens(reordered, mode)).toEqual(deriveTokens(moon, mode));
    }
    // The lightest stop is the middle one, not the last.
    expect(deriveTokens(moon, "light")["--bg"]).toBe(mix("#e1d8c7", "#ffffff", BG_MIX));
    expect(deriveTokens(moon, "dark")["--bg"]).toBe(mix("#222836", DARK_GROUND, BG_MIX));
  });

  it("pins one palette's output", () => {
    expect(deriveTokens(palette("kyoto-dusk"), "light")).toEqual({
      "--bg": "#fdf5f0",
      "--surface": "#f6eeea",
      "--ink": "#0b1634",
      "--mute": "#676b7b",
      "--rule": "#e2dcdb",
      "--accent": "#bc4e00",
      "--joke": "#af4486"
    });
    // Already AA on the dark ground, so the most chromatic stop is used as is.
    expect(deriveTokens(palette("kyoto-dusk"), "dark")["--accent"]).toBe("#e76c28");
  });

  it("picks the accent from the stop at sorted index 1–3 with the highest OKLCH chroma", () => {
    for (const p of PALETTES) {
      const sorted = [...p.stops].sort((a, b) => luminance(a) - luminance(b));
      const chromas = sorted.map((s) => hexToOklch(s).c);
      const best = sorted[1 + chromas.slice(1, 4).indexOf(Math.max(...chromas.slice(1, 4)))];
      for (const mode of MODES) {
        const accent = hexToOklch(deriveTokens(p, mode)["--accent"]);
        const base = hexToOklch(best);
        if (base.c > 0.02 && accent.c > 0.02) {
          const dh = Math.abs(accent.h - base.h);
          expect(Math.min(dh, 360 - dh), `${p.slug} ${mode} accent hue`).toBeLessThan(15);
        }
      }
    }
  });

  for (const p of PALETTES) {
    for (const mode of MODES) {
      it(`${p.slug} (${mode}) meets every target`, () => {
        const t = deriveTokens(p, mode);
        expect(contrast(t["--ink"], t["--bg"])).toBeGreaterThanOrEqual(INK_MIN_CONTRAST);
        expect(contrast(t["--mute"], t["--bg"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--mute"], t["--surface"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--accent"], t["--bg"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--rule"], t["--bg"])).toBeGreaterThanOrEqual(RULE_CONTRAST);
        expect(contrast(t["--rule"], t["--bg"])).toBeLessThan(1.5);
        expect(t["--surface"]).toBe(mix(t["--bg"], t["--ink"], SURFACE_MIX));
        // A tinted ground on the right side of the mode.
        if (mode === "light") expect(luminance(t["--bg"])).toBeGreaterThan(luminance(t["--ink"]));
        else expect(luminance(t["--bg"])).toBeLessThan(luminance(t["--ink"]));
        expect(checkContrast(t).every((c) => c.aa)).toBe(true);
      });
    }
  }
});

describe("deriveBold (what the site ships)", () => {
  it("returns exactly the configured tokens, as hex", () => {
    for (const mode of MODES) {
      const tokens = deriveBold(palette("indigo-hour"), mode);
      expect(Object.keys(tokens).sort()).toEqual([...THEME_CONFIG.tokens].sort());
      Object.values(tokens).forEach((v) => expect(isHex(v)).toBe(true));
    }
  });

  it("ignores stop order", () => {
    const moon = palette("moon-haze");
    const reordered: Palette = { ...moon, stops: [...moon.stops].reverse() as unknown as Palette["stops"] };
    for (const mode of MODES) expect(deriveBold(reordered, mode)).toEqual(deriveBold(moon, mode));
  });

  it("pins kyoto-dusk's tokens in both modes", () => {
    expect(deriveBold(palette("kyoto-dusk"), "light")).toEqual({
      "--bg": "#f7dfcc",
      "--surface": "#f1d3bc",
      "--ink": "#0b1634",
      "--mute": "#7e5542",
      "--rule": "#e0b18f",
      "--accent": "#aa4600",
      "--joke": "#9b3976"
    });
    expect(deriveBold(palette("kyoto-dusk"), "dark")).toEqual({
      "--bg": "#0d121f",
      "--surface": "#1e1920",
      "--ink": "#f1c8a8",
      "--mute": "#b17655",
      "--rule": "#4c2c22",
      "--accent": "#e76c28",
      "--joke": "#ff89ce"
    });
  });

  it("keeps more of the palette in the ground than deriveTokens, for every palette (none falls back)", () => {
    for (const p of PALETTES) {
      for (const mode of MODES) {
        const bold = deriveBold(p, mode);
        const plain = deriveTokens(p, mode);
        expect(bold, `${p.slug} ${mode}`).not.toEqual(plain);
        const ground = mode === "light" ? "#ffffff" : DARK_GROUND;
        expect(contrast(bold["--bg"], ground), `${p.slug} ${mode}`).toBeGreaterThanOrEqual(contrast(plain["--bg"], ground));
      }
    }
  });

  for (const p of PALETTES) {
    for (const mode of MODES) {
      it(`${p.slug} (${mode}) meets every floor`, () => {
        const t = deriveBold(p, mode);
        expect(contrast(t["--ink"], t["--bg"])).toBeGreaterThanOrEqual(INK_MIN_CONTRAST);
        expect(contrast(t["--mute"], t["--bg"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--mute"], t["--surface"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--accent"], t["--bg"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--joke"], t["--bg"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--joke"], t["--surface"])).toBeGreaterThanOrEqual(AA);
        expect(contrast(t["--rule"], t["--bg"])).toBeGreaterThanOrEqual(BOLD.rule);
        expect(t["--surface"]).toBe(mix(t["--bg"], t["--accent"], BOLD.surface));
        if (mode === "light") expect(luminance(t["--bg"])).toBeGreaterThan(luminance(t["--ink"]));
        else expect(luminance(t["--bg"])).toBeLessThan(luminance(t["--ink"]));
        expect(checkContrast(t).every((c) => c.aa)).toBe(true);
      });
    }
  }
});

/** The smaller of the two angles between two hues, in degrees */
const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe("deriveJoke (dev mode's --joke)", () => {
  it("turns the accent's hue by JOKE.hueShift, so it reads apart from the links, in every palette and mode", () => {
    for (const p of PALETTES) {
      for (const mode of MODES) {
        const t = deriveBold(p, mode);
        const joke = hexToOklch(t["--joke"]);
        const target = (hexToOklch(t["--accent"]).h + JOKE.hueShift + 360) % 360;
        // Gamut clipping and 8-bit rounding move the hue a little; it stays well clear of the accent.
        expect(hueGap(joke.h, target), `${p.slug} ${mode}`).toBeLessThan(15);
        expect(hueGap(joke.h, hexToOklch(t["--accent"]).h), `${p.slug} ${mode}`).toBeGreaterThan(40);
      }
    }
  });

  it("reaches AA on bg and surface, starting from black or white grounds alike", () => {
    expect(contrast(deriveJoke("#888888", "#ffffff", "#ffffff", "light"), "#ffffff")).toBeGreaterThanOrEqual(AA);
    expect(contrast(deriveJoke("#888888", "#000000", "#000000", "dark"), "#000000")).toBeGreaterThanOrEqual(AA);
  });
});

describe("paletteVars", () => {
  it("sets every token as light-dark(<light>, <dark>), from deriveBold", () => {
    const p = palette("low-tide");
    const vars = paletteVars(p);
    const light = deriveBold(p, "light");
    const dark = deriveBold(p, "dark");
    expect(Object.keys(vars)).toEqual([...THEME_CONFIG.tokens]);
    for (const token of THEME_CONFIG.tokens) expect(vars[token]).toBe(`light-dark(${light[token]}, ${dark[token]})`);
  });
});

describe("neutral theme (tailwind.css)", () => {
  it("defines every token for both modes", () => {
    for (const mode of MODES) expect(Object.keys(neutral[mode]).sort()).toEqual([...THEME_CONFIG.tokens].sort());
  });

  it("uses the sanctioned light mute (#6f6f6f; the design's #787878 fails AA)", () => {
    expect(neutral.light["--mute"]).toBe("#6f6f6f");
    expect(contrast("#787878", neutral.light["--bg"])).toBeLessThan(AA);
  });

  it("derives surface as bg moved 3% toward ink", () => {
    for (const mode of MODES) expect(neutral[mode]["--surface"]).toBe(mix(neutral[mode]["--bg"], neutral[mode]["--ink"], SURFACE_MIX));
  });

  it("passes AA in both modes", () => {
    for (const mode of MODES) expect(checkContrast(neutral[mode]).filter((c) => !c.aa)).toEqual([]);
  });

  it("derives --joke from its accent, as palettes do", () => {
    for (const mode of MODES) {
      const t = neutral[mode];
      expect(t["--joke"]).toBe(deriveJoke(t["--accent"], t["--bg"], t["--surface"], mode));
    }
  });
});
