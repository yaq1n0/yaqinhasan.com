import { THEME_CONFIG, type TokenSet } from "./themeConfig";
import { contrast } from "./color";

export type ContrastCheck = {
  context: string;
  foreground: string;
  background: string;
  ratio: number;
  aa: boolean;
  aaa: boolean;
};

/** Checks a resolved token set against every pair in `THEME_CONFIG.contrastPairs`. */
export function checkContrast(tokens: TokenSet): ContrastCheck[] {
  return THEME_CONFIG.contrastPairs.map(({ foreground, background, context }) => {
    const ratio = contrast(tokens[foreground], tokens[background]);
    return {
      context,
      foreground,
      background,
      ratio,
      aa: ratio >= THEME_CONFIG.wcag.aa.normal,
      aaa: ratio >= THEME_CONFIG.wcag.aaa.normal
    };
  });
}
