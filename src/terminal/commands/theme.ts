import type { useTheme } from "@/theme/useTheme";
import { THEME_CONFIG } from "@/theme/themeConfig";
import { NEUTRAL_WHEEL } from "@/theme/wheel";
import { completeFirstArg, completeWord } from "@/terminal/complete";
import type { Command, AddOutputFn } from "./command";

type ThemeComposable = ReturnType<typeof useTheme>;

const USAGE = "usage: theme list | <name> | neutral | [mode] light|dark|auto";

/** Whether a word is a mode: `theme dark` is short for `theme mode dark` (no palette is named after one) */
const isMode = (word: string): boolean => (THEME_CONFIG.modes as readonly string[]).includes(word);

/** The neutral theme, then every palette from palettes.ts */
const themeNames = (theme: ThemeComposable) => [{ slug: THEME_CONFIG.neutral, name: NEUTRAL_WHEEL.name }, ...theme.palettes];

/** The theme engine (src/theme): the `theme` command switches palettes and modes, as the sidebar's theme wheel does (ThemeWheel.vue); the choice persists. */
export function createThemeCommands(addOutput: AddOutputFn, theme: ThemeComposable): Command[] {
  const status = () => {
    addOutput("output", `theme ${theme.palette.value}, mode ${theme.mode.value}`);
    addOutput("dim", USAGE);
  };

  const list = () => {
    for (const { slug, name } of themeNames(theme)) addOutput("output", `${slug === theme.palette.value ? "*" : " "} ${slug.padEnd(16)}${name}`);
  };

  const setMode = (mode: string | undefined) => {
    if (!mode || !theme.setMode(mode)) return addOutput("error", `theme: mode must be one of ${THEME_CONFIG.modes.join(", ")}`);
    addOutput("output", `Mode set to ${mode}`);
  };

  const setPalette = (name: string) => {
    if (!theme.setPalette(name)) {
      addOutput("error", `theme: ${name}: no such theme`);
      return addOutput("dim", "Type 'theme list' for the themes");
    }
    addOutput("output", `Theme set to ${name}`);
  };

  return [
    {
      name: "theme",
      description: "Themes: list, <name>, light|dark|auto",
      // Subcommands and names are lowercase, so what's typed is lowercased to match them
      complete: (args) => {
        const [first, ...rest] = args;
        if (rest.length === 1 && first.toLowerCase() === "mode") return completeWord(rest[0].toLowerCase(), THEME_CONFIG.modes);
        return completeFirstArg([first.toLowerCase(), ...rest], ["list", "mode", ...THEME_CONFIG.modes, ...themeNames(theme).map((t) => t.slug)]);
      },
      execute: (args) => {
        const [subcommand, value] = args.map((a) => a.toLowerCase());
        if (!subcommand) return status();
        if (subcommand === "list") return list();
        if (subcommand === "mode") return setMode(value);
        if (isMode(subcommand)) return setMode(subcommand);
        setPalette(subcommand);
      }
    }
  ];
}
