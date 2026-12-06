#!/usr/bin/env tsx
/**
 * WCAG contrast validation of what the site ships: the neutral theme (parsed from tailwind.css) and
 * every palette theme as `paletteVars()` sets it on <html> (`deriveBold()`), in both modes.
 * Every theme must pass the pairs in THEME_CONFIG.contrastPairs at AA for normal text; palette themes
 * must also meet Bold's own floors: ink ≥ INK_MIN_CONTRAST and rules ≥ BOLD.rule against bg.
 * Exits non-zero on any failure.
 * Run via: npm run validate:contrast
 */

import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { THEME_CONFIG, type ColorMode, type TokenSet } from "../src/theme/ThemeConfig";
import { PALETTES, type Palette } from "../src/theme/palettes";
import { BOLD, INK_MIN_CONTRAST, paletteVars } from "../src/theme/tokens";
import { parseNeutralTokens } from "../src/theme/neutral";
import { checkContrast } from "../src/theme/contrast";
import { contrast } from "../src/theme/color";

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MODES: readonly ColorMode[] = ["light", "dark"];

/** The shipped values: each `light-dark(<light>, <dark>)` from paletteVars(), split by mode. */
function shipped(palette: Palette): Record<ColorMode, TokenSet> {
  const vars = paletteVars(palette);
  const light: Partial<TokenSet> = {};
  const dark: Partial<TokenSet> = {};
  for (const token of THEME_CONFIG.tokens) {
    const match = /^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/i.exec(vars[token]);
    if (!match) throw new Error(`${palette.slug}: ${token} is not light-dark(<hex>, <hex>): ${vars[token]}`);
    light[token] = match[1];
    dark[token] = match[2];
  }
  return { light: light as TokenSet, dark: dark as TokenSet };
}

type Floor = { context: string; ratio: number; min: number };

/** Bold's floors beyond AA, for palette themes. */
function boldFloors(tokens: TokenSet): Floor[] {
  return [
    { context: "Ink on background (Bold floor)", ratio: contrast(tokens["--ink"], tokens["--bg"]), min: INK_MIN_CONTRAST },
    { context: "Rules on background (Bold floor)", ratio: contrast(tokens["--rule"], tokens["--bg"]), min: BOLD.rule }
  ];
}

function main() {
  const neutral = parseNeutralTokens(readFileSync(join(PROJECT_ROOT, "src/styles/tailwind.css"), "utf-8"));
  const themes: { name: string; tokens: Record<ColorMode, TokenSet>; floors: (t: TokenSet) => Floor[] }[] = [
    { name: THEME_CONFIG.neutral, tokens: neutral, floors: () => [] },
    ...PALETTES.map((palette) => ({ name: palette.slug, tokens: shipped(palette), floors: boldFloors }))
  ];

  let total = 0;
  let aaa = 0;
  const failures: string[] = [];

  for (const theme of themes) {
    for (const mode of MODES) {
      const tokens = theme.tokens[mode];
      const pairs = checkContrast(tokens);
      aaa += pairs.filter((c) => c.aaa).length;
      const checks: Floor[] = [...pairs.map((c) => ({ context: c.context, ratio: c.ratio, min: THEME_CONFIG.wcag.aa.normal })), ...theme.floors(tokens)];
      const failed = checks.filter((c) => c.ratio < c.min);
      total += checks.length;
      const worst = Math.min(...pairs.map((c) => c.ratio));
      console.log(`${failed.length === 0 ? "✅" : "❌"} ${`${theme.name} (${mode})`.padEnd(24)} lowest AA pair ${worst.toFixed(2)}:1`);
      for (const c of failed) failures.push(`${theme.name} (${mode}): ${c.context} ${c.ratio.toFixed(2)}:1, needs ${c.min}:1`);
    }
  }

  console.log(`\n${total} checks over ${themes.length} themes × ${MODES.length} modes; AA pairs also at AAA: ${aaa}`);

  if (failures.length > 0) {
    console.log("\n❌ Contrast failures:");
    failures.forEach((f) => console.log(`   ${f}`));
    process.exit(1);
  }
  console.log("✅ Every theme passes WCAG AA and its floors in both modes");
}

main();
