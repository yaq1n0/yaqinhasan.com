/**
 * Derives a theme's tokens from a palette: a tinted ground plus one accent. Pure and
 * deterministic, so the same palette always yields the same colours (see tokens.test.ts).
 */

import { THEME_CONFIG, type ColorMode, type ThemeToken, type TokenSet } from "./ThemeConfig";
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
/** Target contrast of `rule` (hairlines) against `bg`. */
export const RULE_CONTRAST = 1.25;

const AA = THEME_CONFIG.wcag.aa.normal;
const STEPS = 100;

/** The first colour along `t` = 0…1 (in 1/STEPS increments) that satisfies `ok`. */
function firstAlong(along: (t: number) => string, ok: (hex: string) => boolean, what: string): string {
  for (let i = 0; i <= STEPS; i++) {
    const hex = along(i / STEPS);
    if (ok(hex)) return hex;
  }
  throw new Error(`deriveTokens: no ${what} meets its contrast target`);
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

export function deriveTokens(palette: Palette, mode: ColorMode): TokenSet {
  const sorted = [...palette.stops].sort((a, b) => luminance(a) - luminance(b));
  const darkest = sorted[0];
  const lightest = sorted[sorted.length - 1];

  const bg = mode === "light" ? mix(lightest, "#ffffff", BG_MIX) : mix(darkest, DARK_GROUND, BG_MIX);
  const ink = firstAlong(
    (t) => (mode === "light" ? mix(darkest, "#000000", t) : mix(lightest, "#ffffff", t)),
    (hex) => contrast(hex, bg) >= INK_MIN_CONTRAST,
    "ink"
  );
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

  return { "--bg": bg, "--surface": surface, "--ink": ink, "--mute": mute, "--rule": rule, "--accent": accent };
}

/** The CSS variables a palette sets on `<html>`: each token as `light-dark(<light>, <dark>)`, so mode `auto` needs no script. */
export function paletteVars(palette: Palette): Record<ThemeToken, string> {
  const light = deriveTokens(palette, "light");
  const dark = deriveTokens(palette, "dark");
  return Object.fromEntries(THEME_CONFIG.tokens.map((token) => [token, `light-dark(${light[token]}, ${dark[token]})`])) as Record<ThemeToken, string>;
}
