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
import { useView } from "@/composables/useView";
import { dirs, routes, sectionRoute } from "@/site/paths";
import { KEEP_SCROLL } from "@/router";

const scrollBehavior = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

export function useTerminalCommands(addOutput: AddOutputFn, clear: () => void, exit: () => void) {
  const router = useRouter();
  const { isDevMode } = useDevMode();
  const theme = useTheme();
  const { view, showFile } = useView();

  /** The current folder, a path from siteTree() ("/" is home, `~`) */
  const cwd = ref<string>(dirs.root);

  const onHome = () => router.currentRoute.value.path === routes.home;

  // On the home page, scroll (smoothly unless reduced motion is preferred); elsewhere, navigate home.
  const go: Navigator = {
    home: async () => {
      if (!onHome()) return void router.push(routes.home);
      // Drop a section hash (#projects) from the URL; KEEP_SCROLL stops the router jumping, so the scroll can be smooth.
      if (router.currentRoute.value.hash) await router.replace({ path: routes.home, state: { [KEEP_SCROLL]: true } });
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    },
    section: (id) => {
      const el = onHome() ? document.getElementById(id) : null;
      if (el) el.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      else void router.push(sectionRoute(id));
    },
    route: (route) => void router.push(route),
    agent: showFile,
    url: (url) => window.location.assign(url)
  };

  const commands: Ref<Command[]> = computed(() => [
    ...createSimpleCommands(addOutput, commands, clear),
    ...createFileCommands(addOutput, cwd, go),
    ...createThemeCommands(addOutput, theme),
    ...createViewCommands(addOutput, view),
    ...createDevCommands(addOutput, isDevMode),
    { name: "exit", description: "Close the terminal", execute: exit }
  ]);

  return { commands, cwd, isDevMode };
}
