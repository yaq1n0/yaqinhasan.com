/**
 * Reads the neutral theme from its single source, the `:root` block in `src/styles/tailwind.css`,
 * where each token is written as `--token: light-dark(<light hex>, <dark hex>);`.
 */

import { THEME_CONFIG, type ColorMode, type TokenSet } from "./ThemeConfig";
import { isHex } from "./color";

export function parseNeutralTokens(css: string): Record<ColorMode, TokenSet> {
  const light: Partial<TokenSet> = {};
  const dark: Partial<TokenSet> = {};
  for (const token of THEME_CONFIG.tokens) {
    const match = new RegExp(`^\\s*${token}:\\s*light-dark\\(\\s*([^,\\s]+)\\s*,\\s*([^)\\s]+)\\s*\\)\\s*;`, "m").exec(css);
    if (!match) throw new Error(`Neutral theme: ${token} is not defined as light-dark(<hex>, <hex>) in tailwind.css`);
    const [, l, d] = match;
    if (!isHex(l) || !isHex(d)) throw new Error(`Neutral theme: ${token} must use hex colours, got ${l} / ${d}`);
    light[token] = l;
    dark[token] = d;
  }
  return { light: light as TokenSet, dark: dark as TokenSet };
}
