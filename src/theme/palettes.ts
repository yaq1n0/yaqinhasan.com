/**
 * The palette themes, as data: five colour stops each, as sampled. Stops are not guaranteed to run
 * dark to light (Moon haze runs dark → light → dark); `deriveTokens()` sorts them by luminance.
 */

export type Palette = {
  readonly slug: string;
  readonly name: string;
  readonly stops: readonly [string, string, string, string, string];
};

export const PALETTES: readonly Palette[] = [
  { slug: "indigo-hour", name: "Indigo hour", stops: ["#23284e", "#403c6e", "#826897", "#dca29e", "#f4c99e"] },
  { slug: "cedar-smoke", name: "Cedar smoke", stops: ["#1e1a17", "#3a312a", "#685c50", "#a09486", "#cec6b9"] },
  { slug: "moon-haze", name: "Moon haze", stops: ["#3a404e", "#a19e99", "#e1d8c7", "#747883", "#222836"] },
  { slug: "kyoto-dusk", name: "Kyoto dusk", stops: ["#0b1634", "#1e3c6e", "#8294a8", "#ebae7f", "#e76c28"] },
  { slug: "harbor-dawn", name: "Harbor dawn", stops: ["#0f1a30", "#253952", "#61687b", "#b18886", "#d9ab9e"] },
  { slug: "moss-light", name: "Moss light", stops: ["#dfe3d4", "#a7b79c", "#5e765e", "#223225", "#080d09"] },
  { slug: "yuzu-grove", name: "Yuzu grove", stops: ["#f3efd2", "#e8dea1", "#cec76f", "#99a455", "#5c6e3c"] },
  { slug: "aurora-field", name: "Aurora field", stops: ["#89aedb", "#9ac79e", "#487f48", "#0f271a", "#060807"] },
  { slug: "sage-horizon", name: "Sage horizon", stops: ["#0e1a32", "#2b4872", "#7ca0c4", "#9dbb87", "#6f9558"] },
  { slug: "kelp-forest", name: "Kelp forest", stops: ["#08130f", "#15342f", "#52664d", "#a5a46e", "#e3d7a3"] },
  { slug: "low-tide", name: "Low tide", stops: ["#c9d5c7", "#87b1ad", "#3d767d", "#173d4a", "#091a24"] },
  { slug: "fuji-morning", name: "Fuji morning", stops: ["#f4eae1", "#ecc8b8", "#c0b6be", "#7a89a8", "#3e4f7a"] },
  { slug: "snow-country", name: "Snow country", stops: ["#d6d9de", "#c6cdd5", "#9ba2ac", "#595f6b", "#252932"] },
  { slug: "lantern-dusk", name: "Lantern dusk", stops: ["#28334f", "#656379", "#c1ac99", "#bea6a4", "#8f939e"] },
  { slug: "tottori-dunes", name: "Tottori dunes", stops: ["#1a2b49", "#486285", "#b2b4af", "#cda371", "#a8733f"] },
  { slug: "autumn-ridge", name: "Autumn ridge", stops: ["#24150e", "#5d2e1c", "#a45630", "#d38d5c", "#eac18d"] },
  { slug: "persimmon-haze", name: "Persimmon haze", stops: ["#c3ccd3", "#d3bfb8", "#e0a690", "#e28157", "#d55530"] },
  { slug: "plum-ember", name: "Plum ember", stops: ["#290e15", "#8f302a", "#bc866c", "#8cbbc3", "#d9d3dd"] },
  { slug: "shrine-gate", name: "Shrine gate", stops: ["#10121e", "#2d1827", "#7c2d32", "#c57b72", "#e2d3ce"] },
  { slug: "red-horizon", name: "Red horizon", stops: ["#0b0b0b", "#7a2721", "#d7585f", "#eeb0bd", "#c2c7cd"] }
];

export function findPalette(slug: string): Palette | undefined {
  return PALETTES.find((p) => p.slug === slug);
}
