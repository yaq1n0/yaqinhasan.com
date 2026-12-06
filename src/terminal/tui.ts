/**
 * TUI mode, the pure parts: which mode the terminal is in, how events move between modes, and the
 * terminal pane's width. No Vue or DOM here, so the tests drive it directly; `useTui.ts` holds the
 * state and SiteLayout.vue renders it.
 *
 * Modes:
 * - `off`: the normal site.
 * - `split` (wide screens): terminal pane | divider | the page. On narrow screens (≤ NARROW_MAX px)
 *   there is no room for two panes, so `split` shows the page with a "Back to terminal" button.
 * - `full`: the terminal fills the viewport (always the case when the terminal shows on a narrow screen).
 *
 * The router alone decides which page is shown; nothing here knows about pages.
 */

export type TuiMode = "off" | "split" | "full";

/**
 * What moves the terminal between modes:
 * - `toggle`: the sidebar's terminal icon (off ↔ on)
 * - `escape`: the Esc ladder, one step out (full → split → off)
 * - `close`: `exit` or the header's close button
 * - `fullscreen`: the `fullscreen` command or the header's button (split ↔ full)
 * - `navigate`: `open` or a link clicked in the output, which shows the page
 * - `back`: the "Back to terminal" button on narrow screens
 */
export type TuiEvent = "toggle" | "escape" | "close" | "fullscreen" | "navigate" | "back";

/** Widths up to this (px) are narrow: no split, the terminal is full screen when shown. Matches the layout's 900px breakpoint. */
export const NARROW_MAX = 900;

export const isNarrow = (viewportWidth: number): boolean => viewportWidth <= NARROW_MAX;

/** The next mode after `event`, on a narrow or wide screen */
export function nextMode(mode: TuiMode, event: TuiEvent, narrow: boolean): TuiMode {
  switch (event) {
    case "toggle":
      return mode === "off" ? (narrow ? "full" : "split") : "off";
    case "close":
      return "off";
    case "escape":
      // On a narrow screen the page view (split) is a step out of the terminal, not into it, so Esc leaves.
      return mode === "full" && !narrow ? "split" : "off";
    case "fullscreen":
      if (mode === "off" || narrow) return mode;
      return mode === "full" ? "split" : "full";
    case "navigate":
      return mode === "off" ? "off" : "split";
    case "back":
      return mode === "off" ? "off" : "full";
  }
}

/** The terminal pane's width in split mode, in px. The maximum is a share of the viewport. */
export const PANE = {
  default: 400,
  min: 280,
  /** Largest share of the viewport width the pane may take */
  maxShare: 0.6,
  /** Arrow-key step, and with Shift (PageUp/PageDown step as far) */
  step: 16,
  bigStep: 80
} as const;

/** The localStorage key for the width the visitor chose: a whole number of px, as a string */
export const PANE_STORAGE_KEY = "terminal-width";

/** The widest the pane may be in a viewport (never below the minimum) */
export const maxWidth = (viewportWidth: number): number => Math.max(PANE.min, Math.floor(viewportWidth * PANE.maxShare));

/** A width kept between the minimum and the viewport's maximum, in whole pixels */
export const clampWidth = (width: number, viewportWidth: number): number => Math.round(Math.min(Math.max(width, PANE.min), maxWidth(viewportWidth)));

/**
 * Reads a stored width. Anything that isn't a plain positive number of pixels falls back to the
 * default; the viewport clamp happens where the width is used, so a width chosen on a wide screen
 * survives a visit on a smaller one.
 */
export function parseWidth(raw: string | null | undefined): number {
  if (!raw || !/^\d{1,5}$/.test(raw.trim())) return PANE.default;
  const width = Number(raw);
  return width >= PANE.min ? width : PANE.default;
}

/**
 * The width after a key press on the divider, or null if the key doesn't resize. As for any
 * separator: arrows step (Shift steps further), PageUp/PageDown step further too, Home and End go to
 * the minimum and maximum. Double-click resets to the default (PaneDivider.vue).
 */
export function keyWidth(key: string, shift: boolean, width: number, viewportWidth: number): number | null {
  const step = shift ? PANE.bigStep : PANE.step;
  switch (key) {
    case "ArrowLeft":
      return clampWidth(width - step, viewportWidth);
    case "ArrowRight":
      return clampWidth(width + step, viewportWidth);
    case "PageDown":
      return clampWidth(width - PANE.bigStep, viewportWidth);
    case "PageUp":
      return clampWidth(width + PANE.bigStep, viewportWidth);
    case "Home":
      return PANE.min;
    case "End":
      return maxWidth(viewportWidth);
    default:
      return null;
  }
}
