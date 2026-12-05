import { computed, ref, type Ref } from "vue";
import { useRouter } from "vue-router";
import { useDevMode } from "@/composables/UseDevMode";
import { useTheme } from "@/theme/useTheme";
import type { Command, AddOutputFn } from "@/data/terminal/Command";
import { createSimpleCommands } from "@/data/terminal/SimpleCommands";
import { createFileCommands, type Navigator } from "@/data/terminal/FileCommands";
import { createDevCommands } from "@/data/terminal/DevCommands";
import { createThemeCommands } from "@/data/terminal/ThemeCommands";
import { createViewCommands } from "@/data/terminal/ViewCommands";
import { createTuiCommands } from "@/data/terminal/TuiCommands";
import { useView } from "@/composables/useView";
import { dirs } from "@/site/paths";
import { useTui } from "./useTui";

export function useTerminalCommands(addOutput: AddOutputFn, clear: () => void) {
  const router = useRouter();
  const tui = useTui();
  /** `open` and `cd` show the page: full screen drops to split (on narrow screens, the page with a way back) */
  const shown = () => void tui.send("navigate");
  const { isDevMode } = useDevMode();
  const theme = useTheme();
  const { view, showFile } = useView();

  /** The current folder, a path from siteTree() ("/" is home, `~`) */
  const cwd = ref<string>(dirs.root);

  // `open` and `cd` navigate: the router alone decides the page.
  const go: Navigator = {
    route: (route) => {
      shown();
      void router.push(route);
    },
    agent: (path) => {
      shown();
      showFile(path);
    },
    url: (url) => window.location.assign(url)
  };

  const commands: Ref<Command[]> = computed(() => [
    ...createSimpleCommands(addOutput, commands, clear),
    ...createFileCommands(addOutput, cwd, go),
    ...createThemeCommands(addOutput, theme),
    ...createViewCommands(addOutput, view),
    ...createDevCommands(addOutput, isDevMode),
    ...createTuiCommands(addOutput, {
      exit: () => void tui.send("close"),
      fullscreen: () => {
        const before = tui.mode.value;
        return tui.send("fullscreen") !== before;
      }
    })
  ]);

  return { commands, cwd, isDevMode };
}
