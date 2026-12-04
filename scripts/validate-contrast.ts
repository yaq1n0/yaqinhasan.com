#!/usr/bin/env tsx
/**
 * WCAG contrast validation: checks the neutral theme (parsed from tailwind.css) and every palette
 * theme (derived by deriveTokens) in both modes against the pairs in THEME_CONFIG.contrastPairs.
 * Exits non-zero if any pair fails AA for normal text.
 * Run via: npm run validate:contrast
 */

import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { THEME_CONFIG, type ColorMode, type TokenSet } from "../src/theme/ThemeConfig";
import { PALETTES } from "../src/theme/palettes";
import { deriveTokens } from "../src/theme/tokens";
import { parseNeutralTokens } from "../src/theme/neutral";
import { checkContrast } from "../src/theme/contrast";

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MODES: readonly ColorMode[] = ["light", "dark"];

function main() {
  const neutral = parseNeutralTokens(readFileSync(join(PROJECT_ROOT, "src/styles/tailwind.css"), "utf-8"));
  const themes: { name: string; tokens: (mode: ColorMode) => TokenSet }[] = [
    { name: THEME_CONFIG.neutral, tokens: (mode) => neutral[mode] },
    ...PALETTES.map((palette) => ({ name: palette.slug, tokens: (mode: ColorMode) => deriveTokens(palette, mode) }))
  ];

  let total = 0;
  let aaa = 0;
  const failures: string[] = [];

  for (const theme of themes) {
    for (const mode of MODES) {
      const checks = checkContrast(theme.tokens(mode));
      const worst = Math.min(...checks.map((c) => c.ratio));
      console.log(`${checks.every((c) => c.aa) ? "✅" : "❌"} ${`${theme.name} (${mode})`.padEnd(24)} lowest ${worst.toFixed(2)}:1`);
      for (const check of checks) {
        total++;
        if (check.aaa) aaa++;
        if (!check.aa) failures.push(`${theme.name} (${mode}): ${check.context} ${check.ratio.toFixed(2)}:1, needs ${THEME_CONFIG.wcag.aa.normal}:1`);
      }
    }
  }

  console.log(`\n${total} checks over ${themes.length} themes × ${MODES.length} modes; AAA: ${aaa}/${total}`);

  if (failures.length > 0) {
    console.log("\n❌ WCAG AA contrast failures:");
    failures.forEach((f) => console.log(`   ${f}`));
    process.exit(1);
  }
  console.log("✅ Every theme passes WCAG AA in both modes");
}

main();
