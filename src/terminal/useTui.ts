import { computed, ref } from "vue";
import { THEME_CONFIG } from "@/theme/ThemeConfig";
import { PANE, clampWidth, isNarrow, maxWidth, nextMode, parseWidth, type TuiEvent, type TuiMode } from "./tui";

/**
 * TUI mode state: the terminal's mode and its pane width. Module state, so the layout, the terminal
 * and the divider share one copy. The mode always starts `off` (also in the prerender) and is not
 * stored, so hydration matches the prerendered HTML; the width is stored under
 * THEME_CONFIG.storageKeys.paneWidth. Which page is shown is the router's business, never this one's.
 */
const mode = ref<TuiMode>("off");
/** The width the visitor chose; what's shown is clamped to the viewport */
const width = ref<number>(PANE.default);
const viewport = ref<number>(1280);

const KEY = THEME_CONFIG.storageKeys.paneWidth;

let started = false;

/** Reads the stored width and follows the viewport's width; client only, on first use */
const start = () => {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    width.value = parseWidth(localStorage.getItem(KEY));
  } catch {
    // No storage: the default width.
  }
  viewport.value = window.innerWidth;
  window.addEventListener("resize", () => (viewport.value = window.innerWidth));
};

const store = (value: number) => {
  try {
    localStorage.setItem(KEY, String(value));
  } catch {
    // Storage can be full or blocked; the width then lasts for the visit.
  }
};

export function useTui() {
  /** Moves to the next mode (tui.ts decides which); returns it */
  const send = (event: TuiEvent): TuiMode => {
    start();
    mode.value = nextMode(mode.value, event, isNarrow(window.innerWidth));
    return mode.value;
  };

  /** Sets the pane width, clamped to the viewport; `persist` stores it (a drag stores once, on release) */
  const setWidth = (value: number, persist = true) => {
    start();
    width.value = clampWidth(value, viewport.value);
    if (persist) store(width.value);
  };

  return {
    mode,
    send,
    setWidth,
    /** The pane width as shown, in px */
    paneWidth: computed(() => clampWidth(width.value, viewport.value)),
    maxPaneWidth: computed(() => maxWidth(viewport.value)),
    /** Whether the viewport is narrow (no split); updated on resize once TUI mode has been used */
    narrow: computed(() => isNarrow(viewport.value))
  };
}
