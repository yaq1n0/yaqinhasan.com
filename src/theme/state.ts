/**
 * Theme state: what the visitor chose (`{ palette, mode }`), how it is stored, and how it is
 * applied to `<html>`. No Vue here, so the tests can drive it directly.
 *
 * Before first paint, the inline script in `index.html` repeats `applyTheme()` from the cached
 * values; `state.test.ts` runs that script against these functions to keep the two in step.
 */

import { THEME_CONFIG, type ThemeMode } from "./themeConfig";
import { findPalette } from "./palettes";
import { paletteVars } from "./tokens";

export type ThemeState = {
  /** `"neutral"` or a palette slug from `palettes.ts`. */
  palette: string;
  mode: ThemeMode;
};

export const DEFAULT_THEME: ThemeState = { palette: THEME_CONFIG.neutral, mode: "auto" };

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === "string" && (THEME_CONFIG.modes as readonly string[]).includes(value);
}

/** The next mode in turn: auto → light → dark → auto (the theme wheel's hub). */
export function nextMode(mode: ThemeMode): ThemeMode {
  const { modes } = THEME_CONFIG;
  return modes[(modes.indexOf(mode) + 1) % modes.length];
}

export function isPaletteName(value: unknown): value is string {
  return value === THEME_CONFIG.neutral || (typeof value === "string" && findPalette(value) !== undefined);
}

/**
 * Reads the stored `theme` value. Unknown or broken values fall back to the default.
 * Values from the old theme system (`"default-dark"`, `"pastel-light"`, …, stored raw or
 * JSON-quoted) migrate to the neutral theme, keeping their mode.
 */
export function parseThemeState(raw: string | null | undefined): ThemeState {
  if (!raw) return { ...DEFAULT_THEME };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    value = raw;
  }
  if (typeof value === "string") {
    const legacy = /-(light|dark)$/.exec(value);
    return legacy ? { palette: THEME_CONFIG.neutral, mode: legacy[1] as ThemeMode } : { ...DEFAULT_THEME };
  }
  if (value && typeof value === "object") {
    const { palette, mode } = value as Record<string, unknown>;
    return {
      palette: isPaletteName(palette) ? palette : THEME_CONFIG.neutral,
      mode: isThemeMode(mode) ? mode : DEFAULT_THEME.mode
    };
  }
  return { ...DEFAULT_THEME };
}

export function serializeThemeState(state: ThemeState): string {
  return JSON.stringify({ palette: state.palette, mode: state.mode });
}

/** What `applyTheme()` caches under `theme-vars`: the variables, tagged with the format and the palette they belong to. */
export type CachedVars = { v: number; palette: string; vars: Record<string, string> };

export function cacheVars(palette: string, vars: Record<string, string>): CachedVars {
  return { v: THEME_CONFIG.varsVersion, palette, vars };
}

const varsByPalette = new Map<string, Record<string, string>>();

/** The CSS variables a state sets inline, or `null` for neutral (whose values live in `tailwind.css`). */
export function themeVars(state: ThemeState): Record<string, string> | null {
  const palette = findPalette(state.palette);
  if (!palette) return null;
  // Derived once per palette: the theme wheel applies one on every hover.
  let vars = varsByPalette.get(palette.slug);
  if (!vars) varsByPalette.set(palette.slug, (vars = paletteVars(palette)));
  return vars;
}

/**
 * Applies a state to `root`: the `data-mode` attribute, the matching `color-scheme` (which is what
 * `light-dark()` follows), and the palette's variables (cleared for neutral). With `storage`, caches
 * the variables under `theme-vars` so the inline script in `index.html` can apply them before first
 * paint; a preview passes no storage, so it never reaches the next visit.
 */
export function applyTheme(state: ThemeState, root: HTMLElement, storage?: Storage): void {
  const vars = themeVars(state);
  root.setAttribute("data-mode", state.mode);
  root.style.setProperty("color-scheme", state.mode === "auto" ? "light dark" : state.mode);
  for (const token of THEME_CONFIG.tokens) root.style.removeProperty(token);
  if (vars) for (const [token, value] of Object.entries(vars)) root.style.setProperty(token, value);

  if (!storage) return;
  try {
    if (vars) storage.setItem(THEME_CONFIG.storageKeys.vars, JSON.stringify(cacheVars(state.palette, vars)));
    else storage.removeItem(THEME_CONFIG.storageKeys.vars);
  } catch {
    // Storage can be full or blocked; the theme still applies for this page.
  }
}
