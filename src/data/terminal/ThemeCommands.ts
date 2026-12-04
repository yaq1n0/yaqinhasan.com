import type { useTheme } from "@/theme/useTheme";
import type { Command, AddOutputFn } from "./Command";

type ThemeComposable = ReturnType<typeof useTheme>;

const USAGE = "Usage: theme [list | <name> | mode light|dark|auto | reset]";

function showStatus(theme: ThemeComposable, addOutput: AddOutputFn): void {
  addOutput("info", `Theme: <strong>${theme.palette.value}</strong> | Mode: <strong>${theme.mode.value}</strong>`);
  addOutput("output", USAGE);
}

function listThemes(theme: ThemeComposable, addOutput: AddOutputFn): void {
  const names = [{ slug: "neutral", name: "Neutral" }, ...theme.palettes];
  names.forEach(({ slug, name }) => {
    const marker = slug === theme.palette.value ? " (active)" : "";
    addOutput("output", `  ${slug.padEnd(16)}${name}${marker}`);
  });
}

function setMode(mode: string | undefined, theme: ThemeComposable, addOutput: AddOutputFn): void {
  if (!mode || !theme.setMode(mode)) {
    addOutput("error", "Valid modes: light, dark, auto");
    return;
  }
  addOutput("success", `✓ Mode set to <strong>${mode}</strong>`);
}

function setPalette(name: string, theme: ThemeComposable, addOutput: AddOutputFn): void {
  if (!theme.setPalette(name)) {
    addOutput("error", `Unknown theme: ${name}. Use 'theme list' to see options.`);
    return;
  }
  addOutput("success", `✓ Theme set to <strong>${name}</strong>`);
}

export function createThemeCommands(addOutput: AddOutputFn, theme: ThemeComposable): Command[] {
  return [
    {
      name: "theme",
      description: "Change the theme (list, <name>, mode light|dark|auto, reset)",
      aliases: ["th"],
      execute: (args) => {
        const [subcommand, value] = args.map((a) => a.toLowerCase());
        if (!subcommand) return showStatus(theme, addOutput);
        if (subcommand === "list") return listThemes(theme, addOutput);
        if (subcommand === "mode") return setMode(value, theme, addOutput);
        if (subcommand === "reset") {
          theme.reset();
          addOutput("success", "✓ Theme reset to neutral, mode auto");
          return;
        }
        setPalette(subcommand, theme, addOutput);
      }
    }
  ];
}
