import type { Command, AddOutputFn } from "./command";

/** What the terminal's own window commands drive; useTerminal maps them onto TUI mode (tui.ts). */
export type WindowControls = {
  /** Closes the terminal (TUI mode off); focus returns to the sidebar's terminal icon */
  exit: () => void;
  /** Toggles split ↔ full screen; false if nothing changed (narrow screens are always full screen) */
  fullscreen: () => boolean;
};

/** `fullscreen` and `exit`. Esc steps out one level instead: full screen → split → closed (on small screens it closes). */
export function createWindowCommands(addOutput: AddOutputFn, controls: WindowControls): Command[] {
  return [
    {
      name: "fullscreen",
      description: "Toggle full screen (Esc steps back)",
      execute: () => {
        if (!controls.fullscreen()) addOutput("dim", "fullscreen: small screens are always full screen");
      }
    },
    { name: "exit", description: "Close the terminal", execute: controls.exit }
  ];
}
