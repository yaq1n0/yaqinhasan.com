/**
 * Derives a theme's tokens from a palette. Pure and deterministic, so the same palette always
 * yields the same colours (see tokens.test.ts).
 *
 * `deriveBold()` is what the site ships: a ground that keeps more of the palette, with surface,
 * mute and rules leaning toward the accent. `deriveTokens()` is the plainer derivation (a lightly
 * tinted ground, grey mute and rules); Bold steps back toward it, and falls back to it outright if
 * no Bold ground passes. Both add dev mode's `--joke` (`deriveJoke()`).
 */

import { THEME_CONFIG, type ColorMode, type ThemeToken, type TokenSet } from "./themeConfig";
import type { Palette } from "./palettes";
import { contrast, hexToOklch, luminance, mix, oklchToHex } from "./color";

/** How far the palette's lightest (light mode) or darkest (dark mode) stop is mixed toward the ground. */
export const BG_MIX = 0.88;
/** The dark-mode ground that the darkest stop is mixed toward. */
export const DARK_GROUND = "#0e0e0e";
/** `surface` is `bg` moved this far toward `ink`; the neutral theme follows the same rule. */
export const SURFACE_MIX = 0.03;
/** Minimum contrast of `ink` against `bg`. */
export const INK_MIN_CONTRAST = 12;
/** Target contrast of `rule` (hairlines) against `bg` in `deriveTokens()`. */
export const RULE_CONTRAST = 1.25;

/**
 * Bold: how far the lightest (light mode) or darkest (dark mode) stop is first mixed toward the
 * ground, and how far each step moves toward plain when ink cannot reach `INK_MIN_CONTRAST`;
 * `surface` is `bg` moved `surface` toward the accent; mute starts from ink mixed `muteTint` toward
 * the accent; `rule` is the first colour from bg toward the accent with this contrast against `bg`.
 */
export const BOLD = { bgLight: 0.6, bgDark: 0.55, bgStep: 0.04, surface: 0.08, muteTint: 0.5, rule: 1.5 } as const;

/**
 * Dev mode's joke colour (`--joke`): the accent's OKLCH hue turned `hueShift` degrees, at least `minChroma` so
 * even a grey palette gets a colour, starting at lightness `light` (light mode) or `dark` (dark mode) and moved
 * away from the ground until it reaches AA on both bg and surface. Distinct from the accent, but of the palette.
 */
export const JOKE = { hueShift: -60, minChroma: 0.13, light: 0.62, dark: 0.78 } as const;

const AA = THEME_CONFIG.wcag.aa.normal;
const STEPS = 100;

/** The first colour along `t` = 0…1 (in 1/STEPS increments) that satisfies `ok`. */
function firstAlong(along: (t: number) => string, ok: (hex: string) => boolean, what: string): string {
  for (let i = 0; i <= STEPS; i++) {
    const hex = along(i / STEPS);
    if (ok(hex)) return hex;
  }
  throw new Error(`derive: no ${what} meets its contrast target`);
}

/** The stop at sorted index 1–3 with the highest OKLCH chroma, with its lightness moved until it reaches AA on `bg`. */
function deriveAccent(sorted: readonly string[], bg: string, mode: ColorMode): string {
  const candidates = sorted.slice(1, 4);
  const base = candidates.reduce((best, hex) => (hexToOklch(hex).c > hexToOklch(best).c ? hex : best));
  const lch = hexToOklch(base);
  const direction = mode === "light" ? -1 : 1;
  return firstAlong(
    (t) => (t === 0 ? base : oklchToHex({ ...lch, l: Math.min(1, Math.max(0, lch.l + direction * t)) })),
    (hex) => contrast(hex, bg) >= AA,
    "accent"
  );
}

/** The joke colour for an accent on bg and surface (see `JOKE`); also how the neutral theme's `--joke` was chosen. */
export function deriveJoke(accent: string, bg: string, surface: string, mode: ColorMode): string {
  const { c, h } = hexToOklch(accent);
  const hue = (h + JOKE.hueShift + 360) % 360;
  const chroma = Math.max(c, JOKE.minChroma);
  return firstAlong(
    (t) => oklchToHex({ l: mode === "light" ? JOKE.light * (1 - t) : JOKE.dark + t * (1 - JOKE.dark), c: chroma, h: hue }),
    (hex) => contrast(hex, bg) >= AA && contrast(hex, surface) >= AA,
    "joke"
  );
}

/** The palette's stops, darkest first. */
const byLuminance = (palette: Palette): string[] => [...palette.stops].sort((a, b) => luminance(a) - luminance(b));

/** The ground for a mix `m` toward white (light) or `DARK_GROUND` (dark), and the first ink with `INK_MIN_CONTRAST` on it. */
function groundAndInk(sorted: readonly string[], mode: ColorMode, m: number): { bg: string; ink: string } {
  const darkest = sorted[0];
  const lightest = sorted[sorted.length - 1];
  const bg = mode === "light" ? mix(lightest, "#ffffff", m) : mix(darkest, DARK_GROUND, m);
  const ink = firstAlong(
    (t) => (mode === "light" ? mix(darkest, "#000000", t) : mix(lightest, "#ffffff", t)),
    (hex) => contrast(hex, bg) >= INK_MIN_CONTRAST,
    "ink"
  );
  return { bg, ink };
}

/**
 * The shipped derivation. Same floors as `deriveTokens()` (ink ≥ 12:1, mute AA on bg and surface,
 * accent AA), and rules at `BOLD.rule` against bg. If a palette's ground is too strong for one of
 * them, the ground steps back toward white or `DARK_GROUND` until every floor holds.
 */
export function deriveBold(palette: Palette, mode: ColorMode): TokenSet {
  const ground = boldGround(palette, mode);
  if (!ground) return deriveTokens(palette, mode);
  // Outside the ground's search, so a joke colour can never move the ground (and the site's look with it).
  return { ...ground, "--joke": deriveJoke(ground["--accent"], ground["--bg"], ground["--surface"], mode) };
}

/** Bold's tokens but `--joke`, for the first ground that meets every floor; none if no ground does. */
function boldGround(palette: Palette, mode: ColorMode): Omit<TokenSet, "--joke"> | undefined {
  const sorted = byLuminance(palette);
  // `m += step` (not `start + i * step`): the float steps are part of the output tokens.test.ts pins.
  for (let m: number = mode === "light" ? BOLD.bgLight : BOLD.bgDark; m <= 1; m += BOLD.bgStep) {
    try {
      const { bg, ink } = groundAndInk(sorted, mode, m);
      const accent = deriveAccent(sorted, bg, mode);
      const surface = mix(bg, accent, BOLD.surface);
      const tinted = mix(ink, accent, BOLD.muteTint);
      // From bg toward the accent-tinted ink, then plain ink for the last stretch.
      const mute = firstAlong(
        (t) => (t < 0.9 ? mix(bg, tinted, t / 0.9) : ink),
        (hex) => contrast(hex, bg) >= AA && contrast(hex, surface) >= AA,
        "mute"
      );
      const rule = firstAlong(
        (t) => mix(bg, accent, t),
        (hex) => contrast(hex, bg) >= BOLD.rule,
        "rule"
      );
      return { "--bg": bg, "--surface": surface, "--ink": ink, "--mute": mute, "--rule": rule, "--accent": accent };
    } catch {
      // This ground is too strong for one of the floors: step back toward plain.
    }
  }
  return undefined;
}

/** The plainer derivation: `deriveBold()`'s fallback. */
export function deriveTokens(palette: Palette, mode: ColorMode): TokenSet {
  const sorted = byLuminance(palette);
  const { bg, ink } = groundAndInk(sorted, mode, BG_MIX);
  const surface = mix(bg, ink, SURFACE_MIX);
  // Walk from bg toward ink: the quietest grey that still reads on both grounds.
  const mute = firstAlong(
    (t) => mix(bg, ink, t),
    (hex) => contrast(hex, bg) >= AA && contrast(hex, surface) >= AA,
    "mute"
  );
  const rule = firstAlong(
    (t) => mix(bg, ink, t),
    (hex) => contrast(hex, bg) >= RULE_CONTRAST,
    "rule"
  );
  const accent = deriveAccent(sorted, bg, mode);
  const joke = deriveJoke(accent, bg, surface, mode);

  return { "--bg": bg, "--surface": surface, "--ink": ink, "--mute": mute, "--rule": rule, "--accent": accent, "--joke": joke };
}

/**
 * The CSS variables a palette sets on `<html>`, from `deriveBold()`: each token as
 * `light-dark(<light>, <dark>)`, so mode `auto` needs no script.
 */
export function paletteVars(palette: Palette): Record<ThemeToken, string> {
  const light = deriveBold(palette, "light");
  const dark = deriveBold(palette, "dark");
  return Object.fromEntries(THEME_CONFIG.tokens.map((token) => [token, `light-dark(${light[token]}, ${dark[token]})`])) as Record<ThemeToken, string>;
}
