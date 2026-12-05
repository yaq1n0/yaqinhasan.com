import type { Command, AddOutputFn } from "./Command";

/** What the terminal's own window commands drive; the composable maps these onto TUI mode (src/composables/terminal/tui.ts). */
export type TuiControls = {
  /** Closes the terminal (TUI mode off); focus returns to the sidebar's terminal icon */
  exit: () => void;
  /** Toggles split ↔ full screen; false if nothing changed (narrow screens are always full screen) */
  fullscreen: () => boolean;
};

/** `fullscreen` and `exit`. Esc steps out one level instead: full screen → split → closed (on small screens it closes). */
export function createTuiCommands(addOutput: AddOutputFn, tui: TuiControls): Command[] {
  return [
    {
      name: "fullscreen",
      description: "Toggle full screen (Esc steps back)",
      execute: () => {
        if (!tui.fullscreen()) addOutput("dim", "fullscreen: small screens are always full screen");
      }
    },
    { name: "exit", description: "Close the terminal", execute: tui.exit }
  ];
}
