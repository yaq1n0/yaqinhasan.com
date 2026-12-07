/**
 * Theme system constants: the single source for token names, modes, storage keys and the
 * contrast pairs that `validate:contrast` and the tests check.
 *
 * The neutral theme's values live in `src/styles/tailwind.css` (`:root`); palette themes are
 * derived from `palettes.ts` by `deriveBold()` in `tokens.ts`.
 */

export const THEME_CONFIG = {
  /** The theme tokens, as CSS custom properties. Every theme defines exactly these. `--joke` is dev mode's colour. */
  tokens: ["--bg", "--surface", "--ink", "--mute", "--rule", "--accent", "--joke"] as const,

  /** `auto` follows the system `prefers-color-scheme`. */
  modes: ["auto", "light", "dark"] as const,

  /** The default theme: the design's greys, not a palette. */
  neutral: "neutral",

  /** localStorage keys: the chosen `{ palette, mode }`, and the cached CSS variables for a palette. */
  storageKeys: {
    state: "theme",
    vars: "theme-vars"
  },

  /**
   * The format of the cached `theme-vars`: `{ v, palette, vars }`. Bump it whenever the derivation
   * changes (as it did for Bold), and in the inline script in `index.html`, so a stale cache is never
   * painted. A visitor with a stale cache sees neutral for the first paint, then their palette.
   * Adding `--joke` needed no bump: the colours a v2 cache paints are unchanged, and `--joke` is used only after
   * mount (dev mode), by which time `useTheme()` has applied the full set.
   */
  varsVersion: 2,

  /** Colour combinations that must pass WCAG AA for normal text, in every theme and both modes. */
  contrastPairs: [
    { foreground: "--ink", background: "--bg", context: "Body text on background" },
    { foreground: "--mute", background: "--bg", context: "Secondary text on background" },
    { foreground: "--accent", background: "--bg", context: "Links and focus on background" },
    { foreground: "--ink", background: "--surface", context: "Text on terminal and code" },
    { foreground: "--mute", background: "--surface", context: "Secondary text on terminal and code" },
    { foreground: "--joke", background: "--bg", context: "Dev mode's joke projects on background" },
    { foreground: "--joke", background: "--surface", context: "Dev mode's joke banner label on its card" }
  ] as const,

  /** WCAG contrast ratio requirements. */
  wcag: {
    aa: { normal: 4.5, large: 3.0 },
    aaa: { normal: 7.0, large: 4.5 }
  } as const
} as const;

export type ThemeToken = (typeof THEME_CONFIG.tokens)[number];
export type ThemeMode = (typeof THEME_CONFIG.modes)[number];
/** A resolved mode: what `auto` becomes once the system preference is known. */
export type ColorMode = Exclude<ThemeMode, "auto">;
export type TokenSet = Record<ThemeToken, string>;
