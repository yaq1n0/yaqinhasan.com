import { describe, it, expect } from "vitest";
import { contrast, hexToOklch, hexToRgb, isHex, mix, oklchToHex } from "./color";

describe("color", () => {
  it("parses short and long hex", () => {
    expect(hexToRgb("#111")).toEqual({ r: 17, g: 17, b: 17 });
    expect(hexToRgb("#0057FF")).toEqual({ r: 0, g: 87, b: 255 });
    expect(() => hexToRgb("red")).toThrow();
  });

  it("computes WCAG contrast", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#777777")).toBe(1);
  });

  it("mixes in sRGB", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mix("#fcfcfc", "#161616", 0)).toBe("#fcfcfc");
  });

  it("round-trips OKLCH", () => {
    for (const hex of ["#0057ff", "#e76c28", "#7aa7ff", "#111111", "#ffffff"]) {
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    }
    expect(hexToOklch("#ffffff").l).toBeCloseTo(1, 3);
    expect(hexToOklch("#808080").c).toBeCloseTo(0, 3);
  });

  it("keeps out-of-gamut OKLCH in gamut by reducing chroma", () => {
    expect(isHex(oklchToHex({ l: 0.9, c: 0.4, h: 140 }))).toBe(true);
  });
});
