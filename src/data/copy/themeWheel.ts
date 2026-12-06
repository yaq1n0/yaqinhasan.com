import type { ThemeMode } from "@/theme/ThemeConfig";

/**
 * The theme wheel's words (ThemeWheel.vue): what its controls are called, and the caption's hint under the shown
 * theme. The hint follows the input that is previewing: a pointer clicks to keep, a keyboard presses Enter.
 */
export const themeWheelCopy = {
  trigger: "Choose a theme",
  triggerTitle: "Theme",
  dialog: "Theme",
  group: "Themes",
  mode: (mode: ThemeMode) => `Mode: ${mode}. Change mode`,
  modeTitle: "Light, dark or match your system",
  current: "current theme",
  keep: { pointer: "click to keep", keyboard: "Enter to keep" }
} as const;
