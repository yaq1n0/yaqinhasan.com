/**
 * The theme wheel's pure parts: which theme sits where, the dial's geometry and where the popover
 * goes. `ThemeWheel.vue` renders them; `wheel.test.ts` pins them.
 */

import { THEME_CONFIG } from "./themeConfig";
import { PALETTES } from "./palettes";
import { hexToRgb, luminance } from "./color";

export type WheelTheme = {
  slug: string;
  name: string;
  /** The five stops, darkest first: hub to rim. */
  stops: readonly string[];
};

/** Neutral as the wheel draws it: the design's greys, darkest first. Its real values live in `tailwind.css`. */
export const NEUTRAL_WHEEL: WheelTheme = { slug: THEME_CONFIG.neutral, name: "Neutral", stops: ["#111111", "#3a3a3a", "#8e8e8e", "#d4d4d4", "#fcfcfc"] };

/** Below this HSL chroma (0–1), a palette's most saturated stop counts as grey. */
export const GREY_CHROMA = 0.22;

/** HSL hue (degrees) and chroma (0–1) of a hex colour. */
export function hexHsl(hex: string): { h: number; c: number } {
  const rgb = hexToRgb(hex);
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const c = max - Math.min(r, g, b);
  const hue = c === 0 ? 0 : max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return { h: hue * 60, c };
}

/**
 * Neutral at the top, then the colourful palettes round the wheel by the hue of their most saturated
 * stop, then the near-greys (most chromatic first), so they close the circle beside Neutral.
 */
export const WHEEL: readonly WheelTheme[] = [
  NEUTRAL_WHEEL,
  ...PALETTES.map((p) => {
    const { h, c } = hexHsl(p.stops.reduce((best, x) => (hexHsl(x).c > hexHsl(best).c ? x : best)));
    return { slug: p.slug, name: p.name, stops: [...p.stops].sort((a, b) => luminance(a) - luminance(b)), hue: h, chroma: c };
  })
    .sort((a, b) => {
      const greyA = a.chroma < GREY_CHROMA;
      const greyB = b.chroma < GREY_CHROMA;
      return Number(greyA) - Number(greyB) || (greyA ? b.chroma - a.chroma : a.hue - b.hue);
    })
    .map(({ slug, name, stops }) => ({ slug, name, stops }))
];

/** Degrees per wedge. */
export const STEP = 360 / WHEEL.length;

/** The trigger's mini wheel: each theme's middle stop, Neutral centred at the top. */
export const WHEEL_CONIC = `conic-gradient(from ${-STEP / 2}deg, ${WHEEL.map((p, i) => `${p.stops[2]} ${i * STEP}deg ${(i + 1) * STEP}deg`).join(", ")})`;

/** Dial geometry in its 260 × 260 viewBox: centre, hub and rim radii, the gap between wedges (degrees), bands per wedge. */
export const DIAL = { size: 260, centre: 130, r0: 58, r1: 120, gap: 1.1, bands: 5 } as const;

/** The point at radius `r` and angle `a` (degrees clockwise from 12 o'clock). */
function point(r: number, a: number): string {
  const t = (a * Math.PI) / 180;
  return `${(DIAL.centre + r * Math.sin(t)).toFixed(2)} ${(DIAL.centre - r * Math.cos(t)).toFixed(2)}`;
}

/** An annular sector from radius `r0` to `r1`, between angles `a0` and `a1`, as an SVG path. */
export function sector(r0: number, r1: number, a0: number, a1: number): string {
  return `M${point(r1, a0)}A${r1} ${r1} 0 0 1 ${point(r1, a1)}L${point(r0, a1)}A${r0} ${r0} 0 0 0 ${point(r0, a0)}Z`;
}

export type Wedge = {
  theme: WheelTheme;
  /** One band per stop, hub to rim: the path and its fill. */
  bands: { d: string; fill: string }[];
  /** The whole wedge's outline, for the chosen and focus rings. */
  edge: string;
  /** The unit vector out from the centre, for nudging the wedge outward. */
  dx: string;
  dy: string;
};

export const WEDGES: readonly Wedge[] = WHEEL.map((theme, i) => {
  const a = i * STEP;
  const a0 = a - STEP / 2 + DIAL.gap / 2;
  const a1 = a + STEP / 2 - DIAL.gap / 2;
  const t = (a * Math.PI) / 180;
  const w = (DIAL.r1 - DIAL.r0) / DIAL.bands;
  return {
    theme,
    // Each band but the first reaches 0.3 into the one inside it, so no hairline shows between them.
    bands: theme.stops.map((fill, k) => ({ d: sector(DIAL.r0 + k * w - (k ? 0.3 : 0), DIAL.r0 + (k + 1) * w, a0, a1), fill })),
    edge: sector(DIAL.r0, DIAL.r1, a0, a1),
    dx: Math.sin(t).toFixed(3),
    dy: (-Math.cos(t)).toFixed(3)
  };
});

/** The wedge index of a palette slug, or -1. */
export function wheelIndex(slug: string): number {
  return WHEEL.findIndex((p) => p.slug === slug);
}

type Rect = { left: number; top: number; bottom: number; width: number };

/** Space kept between the popover and the viewport edge, and between the popover and the trigger. */
const MARGIN = 8;
const OFFSET = 10;
/** The popover's left edge sits this far left of the trigger's. */
const INSET = 14;

/**
 * Where the popover goes (`position: fixed`): below the trigger, or above it if it does not fit
 * below and does fit above; clamped to the viewport. `originX`/`originY` (relative to the popover)
 * point at the trigger, so it scales in from there.
 */
export function placePopover(trigger: Rect, size: { width: number; height: number }, viewport: { width: number; height: number }) {
  const { width: w, height: h } = size;
  const left = Math.min(Math.max(MARGIN, trigger.left - INSET), viewport.width - w - MARGIN);
  const below = trigger.bottom + OFFSET + h <= viewport.height - MARGIN || trigger.top - OFFSET - h < MARGIN;
  const top = below ? Math.min(trigger.bottom + OFFSET, Math.max(MARGIN, viewport.height - h - MARGIN)) : trigger.top - OFFSET - h;
  return { left, top, originX: trigger.left + trigger.width / 2 - left, originY: below ? 0 : h };
}
