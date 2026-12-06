import { describe, it, expect } from "vitest";
import { PALETTES } from "./palettes";
import { luminance } from "./color";
import { DIAL, GREY_CHROMA, NEUTRAL_WHEEL, STEP, WEDGES, WHEEL, WHEEL_CONIC, hexHsl, placePopover, sector, wheelIndex } from "./wheel";

const mostSaturated = (slug: string) => {
  const p = PALETTES.find((x) => x.slug === slug)!;
  return hexHsl(p.stops.reduce((best, x) => (hexHsl(x).c > hexHsl(best).c ? x : best)));
};

describe("hexHsl", () => {
  it("gives hue in degrees and chroma 0–1", () => {
    expect(hexHsl("#ff0000")).toEqual({ h: 0, c: 1 });
    expect(hexHsl("#00ff00")).toEqual({ h: 120, c: 1 });
    expect(hexHsl("#0000ff")).toEqual({ h: 240, c: 1 });
    expect(hexHsl("#808080")).toEqual({ h: 0, c: 0 });
  });
});

describe("WHEEL", () => {
  it("holds Neutral and every palette once, Neutral at the top", () => {
    expect(WHEEL).toHaveLength(PALETTES.length + 1);
    expect(WHEEL[0]).toBe(NEUTRAL_WHEEL);
    expect(new Set(WHEEL.map((t) => t.slug))).toEqual(new Set(["neutral", ...PALETTES.map((p) => p.slug)]));
  });

  it("sorts each theme's stops darkest first (hub to rim)", () => {
    for (const t of WHEEL) {
      const l = t.stops.map(luminance);
      expect(l, t.slug).toEqual([...l].sort((a, b) => a - b));
    }
  });

  it("orders colourful palettes by hue, then the near-greys by falling chroma, closing the circle beside Neutral", () => {
    const rest = WHEEL.slice(1).map((t) => ({ slug: t.slug, ...mostSaturated(t.slug) }));
    const firstGrey = rest.findIndex((t) => t.c < GREY_CHROMA);
    const colourful = rest.slice(0, firstGrey);
    const greys = rest.slice(firstGrey);
    expect(colourful.length).toBeGreaterThan(0);
    expect(greys.length).toBeGreaterThan(0);
    expect(greys.every((t) => t.c < GREY_CHROMA)).toBe(true);
    expect(colourful.map((t) => t.h)).toEqual(colourful.map((t) => t.h).sort((a, b) => a - b));
    expect(greys.map((t) => t.c)).toEqual(greys.map((t) => t.c).sort((a, b) => b - a));
  });

  it("matches the approved sketch's order", () => {
    expect(WHEEL.map((t) => t.slug)).toEqual([
      "neutral",
      "plum-ember",
      "shrine-gate",
      "harbor-dawn",
      "persimmon-haze",
      "kyoto-dusk",
      "autumn-ridge",
      "tottori-dunes",
      "indigo-hour",
      "kelp-forest",
      "yuzu-grove",
      "low-tide",
      "sage-horizon",
      "aurora-field",
      "fuji-morning",
      "red-horizon",
      "lantern-dusk",
      "moss-light",
      "cedar-smoke",
      "moon-haze",
      "snow-country"
    ]);
  });

  it("finds a theme's wedge", () => {
    expect(wheelIndex("neutral")).toBe(0);
    expect(wheelIndex("kyoto-dusk")).toBe(5);
    expect(wheelIndex("nope")).toBe(-1);
  });
});

describe("geometry", () => {
  it("splits the circle evenly, Neutral centred at 12 o'clock", () => {
    expect(STEP).toBeCloseTo(360 / 21, 10);
    expect(WHEEL_CONIC.startsWith(`conic-gradient(from ${-STEP / 2}deg, #8e8e8e 0deg ${STEP}deg, `)).toBe(true);
    expect(WHEEL_CONIC.match(/#[0-9a-f]{6}/g)).toHaveLength(WHEEL.length);
  });

  it("draws an annular sector clockwise from 12 o'clock", () => {
    expect(sector(10, 20, 0, 90)).toBe("M130.00 110.00A20 20 0 0 1 150.00 130.00L140.00 130.00A10 10 0 0 0 130.00 120.00Z");
  });

  it("gives each wedge five bands from hub to rim, a gap, and an outward unit vector", () => {
    expect(WEDGES).toHaveLength(WHEEL.length);
    const w = (DIAL.r1 - DIAL.r0) / DIAL.bands;
    WEDGES.forEach((wedge, i) => {
      expect(wedge.bands.map((b) => b.fill)).toEqual(wedge.theme.stops);
      const a = i * STEP;
      const [a0, a1] = [a - STEP / 2 + DIAL.gap / 2, a + STEP / 2 - DIAL.gap / 2];
      expect(wedge.edge).toBe(sector(DIAL.r0, DIAL.r1, a0, a1));
      expect(wedge.bands[0].d).toBe(sector(DIAL.r0, DIAL.r0 + w, a0, a1));
      expect(wedge.bands[4].d).toBe(sector(DIAL.r0 + 4 * w - 0.3, DIAL.r1, a0, a1));
      expect(Math.hypot(+wedge.dx, +wedge.dy)).toBeCloseTo(1, 2);
    });
    expect([WEDGES[0].dx, WEDGES[0].dy]).toEqual(["0.000", "-1.000"]);
  });
});

describe("placePopover", () => {
  const size = { width: 272, height: 330 };
  const viewport = { width: 1280, height: 800 };
  const trigger = (left: number, top: number) => ({ left, top, bottom: top + 32, width: 32 });

  it("opens below the trigger, 14px left of it, scaling from the trigger's centre", () => {
    expect(placePopover(trigger(100, 200), size, viewport)).toEqual({ left: 86, top: 242, originX: 30, originY: 0 });
  });

  it("flips above when there is no room below but room above", () => {
    expect(placePopover(trigger(100, 600), size, viewport)).toEqual({ left: 86, top: 600 - 10 - 330, originX: 30, originY: 330 });
  });

  it("stays below, clamped, when there is room on neither side", () => {
    const small = { width: 390, height: 500 };
    const p = placePopover(trigger(300, 200), size, small);
    expect(p.top).toBe(500 - 330 - 8);
    expect(p.originY).toBe(0);
  });

  it("keeps 8px from the left and right edges", () => {
    expect(placePopover(trigger(0, 100), size, viewport).left).toBe(8);
    const right = placePopover(trigger(1270, 100), size, viewport);
    expect(right.left).toBe(1280 - 272 - 8);
    expect(right.originX).toBe(1270 + 16 - right.left);
  });
});
