import { describe, it, expect } from "vitest";
import { PANE, clampWidth, isNarrow, keyWidth, maxWidth, nextMode, parseWidth, type TuiEvent, type TuiMode } from "./tui";

describe("nextMode, wide screens", () => {
  const wide = (mode: TuiMode, event: TuiEvent) => nextMode(mode, event, false);

  it("the terminal icon toggles off ↔ split, and closes from full", () => {
    expect(wide("off", "toggle")).toBe("split");
    expect(wide("split", "toggle")).toBe("off");
    expect(wide("full", "toggle")).toBe("off");
  });

  it("Esc steps out: full → split → off", () => {
    expect(wide("full", "escape")).toBe("split");
    expect(wide("split", "escape")).toBe("off");
    expect(wide("off", "escape")).toBe("off");
  });

  it("exit and the close button go straight to off", () => {
    for (const mode of ["off", "split", "full"] as const) expect(wide(mode, "close")).toBe("off");
  });

  it("fullscreen toggles split ↔ full and does nothing when off", () => {
    expect(wide("split", "fullscreen")).toBe("full");
    expect(wide("full", "fullscreen")).toBe("split");
    expect(wide("off", "fullscreen")).toBe("off");
  });

  it("opening a page drops full to split and keeps split", () => {
    expect(wide("full", "navigate")).toBe("split");
    expect(wide("split", "navigate")).toBe("split");
    expect(wide("off", "navigate")).toBe("off");
  });
});

describe("nextMode, narrow screens", () => {
  const narrow = (mode: TuiMode, event: TuiEvent) => nextMode(mode, event, true);

  it("the terminal icon opens the terminal full screen", () => {
    expect(narrow("off", "toggle")).toBe("full");
    expect(narrow("full", "toggle")).toBe("off");
  });

  it("opening a page shows it (split), and Back to terminal returns to full", () => {
    expect(narrow("full", "navigate")).toBe("split");
    expect(narrow("split", "back")).toBe("full");
    expect(narrow("off", "back")).toBe("off");
  });

  it("Esc leaves the terminal from either state", () => {
    expect(narrow("full", "escape")).toBe("off");
    expect(narrow("split", "escape")).toBe("off");
  });

  it("fullscreen is a no-op: the terminal is already full screen", () => {
    expect(narrow("full", "fullscreen")).toBe("full");
    expect(narrow("split", "fullscreen")).toBe("split");
  });

  it("900px is narrow, 901px is wide", () => {
    expect(isNarrow(900)).toBe(true);
    expect(isNarrow(901)).toBe(false);
  });
});

describe("pane width", () => {
  it("the maximum is 60% of the viewport, never below the minimum", () => {
    expect(maxWidth(1440)).toBe(864);
    expect(maxWidth(1000)).toBe(600);
    expect(maxWidth(300)).toBe(PANE.min);
  });

  it("clamps between the minimum and the viewport's maximum, in whole pixels", () => {
    expect(clampWidth(400, 1440)).toBe(400);
    expect(clampWidth(100, 1440)).toBe(PANE.min);
    expect(clampWidth(5000, 1440)).toBe(864);
    expect(clampWidth(400.6, 1440)).toBe(401);
    expect(clampWidth(700, 1000)).toBe(600);
  });

  it("parses a stored width, falling back to the default for anything broken", () => {
    expect(parseWidth("520")).toBe(520);
    expect(parseWidth(" 520 ")).toBe(520);
    // Above the maximum is kept: the clamp is applied for the viewport at hand.
    expect(parseWidth("2000")).toBe(2000);
    for (const raw of [null, undefined, "", "abc", "12.5", "-400", "1e3", "NaN", "Infinity", "100", "999999", '"400"'])
      expect(parseWidth(raw)).toBe(PANE.default);
  });

  it("arrow keys step, Shift and PageUp/PageDown step further, Home/End go to the ends; other keys don't resize", () => {
    expect(keyWidth("ArrowRight", false, 400, 1440)).toBe(400 + PANE.step);
    expect(keyWidth("ArrowLeft", false, 400, 1440)).toBe(400 - PANE.step);
    expect(keyWidth("ArrowRight", true, 400, 1440)).toBe(400 + PANE.bigStep);
    expect(keyWidth("ArrowLeft", true, 300, 1440)).toBe(PANE.min);
    expect(keyWidth("ArrowRight", true, 850, 1440)).toBe(864);
    expect(keyWidth("PageUp", false, 400, 1440)).toBe(400 + PANE.bigStep);
    expect(keyWidth("PageDown", false, 400, 1440)).toBe(400 - PANE.bigStep);
    expect(keyWidth("PageDown", false, 300, 1440)).toBe(PANE.min);
    expect(keyWidth("PageUp", false, 850, 1440)).toBe(864);
    expect(keyWidth("Home", false, 700, 1440)).toBe(PANE.min);
    expect(keyWidth("End", false, 400, 1440)).toBe(864);
    expect(keyWidth("End", false, 400, 300)).toBe(PANE.min);
    expect(keyWidth("Enter", false, 400, 1440)).toBeNull();
  });
});
