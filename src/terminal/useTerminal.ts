import { computed, nextTick, ref, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDevMode } from "@/composables/useDevMode";
import { useView } from "@/composables/useView";
import { cwdForRoute, promptPath } from "@/site/shell";
import { useTheme } from "@/theme/useTheme";
import { createBasicCommands } from "./commands/basic";
import { findCommand, nameList, type AddOutputFn, type Command, type OutputLine } from "./commands/command";
import { createDevCommands } from "./commands/dev";
import { createFileCommands, type Navigator } from "./commands/files";
import { createThemeCommands } from "./commands/theme";
import { createViewCommands } from "./commands/view";
import { createWindowCommands } from "./commands/window";
import { completeLine } from "./complete";
import { useTui } from "./useTui";

/**
 * The terminal's state and behaviour, for TerminalPane.vue: the output, the prompt, the commands,
 * history and Tab completion. `body` is the scrolling element, kept at the bottom as output arrives.
 * Each terminal has its own output and history; the cwd, theme, view and dev mode are the site's.
 */
export function useTerminal(body: Readonly<Ref<HTMLElement | null>>) {
  const router = useRouter();
  const route = useRoute();
  const tui = useTui();
  const { isDevMode } = useDevMode();

  // The prompt

  /**
   * The current folder, a path from siteTree() ("/" is home, `~`): the folder of the page shown. The
   * router is its only source, so Back/Forward and links move it too; `cd` navigates and it follows.
   */
  const cwd = computed(() => cwdForRoute(route.path));

  /** guest@yaqin:~/projects, the header strip's text; dev mode swaps the user for `dev` */
  const identity = computed(() => `${isDevMode.value ? "dev" : "guest"}@yaqin:${promptPath(cwd.value)}`);
  const prompt = computed(() => `${identity.value}$`);

  // Output

  const lines = ref<OutputLine[]>([]);

  const push = (line: OutputLine) => {
    lines.value.push(line);
    void nextTick(() => {
      if (body.value) body.value.scrollTop = body.value.scrollHeight;
    });
  };

  const addOutput: AddOutputFn = (type, content, row) => push({ type, parts: typeof content === "string" ? [content] : content, ...(row && { row }) });

  /** Echoes a line as typed, under the prompt it was typed at (the cwd changes) */
  const echo = (input: string) => push({ type: "command", prompt: prompt.value, parts: [input] });

  // The commands

  // `open` and `cd` navigate: the router alone decides the page. Showing it drops full screen to
  // split (on narrow screens, the page with a way back).
  const go: Navigator = {
    route: (to) => {
      tui.send("navigate");
      void router.push(to);
    },
    url: (url) => window.location.assign(url)
  };

  const commands: Command[] = [
    ...createBasicCommands(addOutput, { commands: () => commands, clear: () => void (lines.value = []) }),
    ...createFileCommands(addOutput, cwd, go),
    ...createThemeCommands(addOutput, useTheme()),
    ...createViewCommands(addOutput, useView().view),
    ...createDevCommands(addOutput, isDevMode),
    ...createWindowCommands(addOutput, {
      exit: () => void tui.send("close"),
      fullscreen: () => {
        const before = tui.mode.value;
        return tui.send("fullscreen") !== before;
      }
    })
  ];

  // History: the commands run, oldest first; `at` is the one shown, or past the end for a blank line

  const history: string[] = [];
  let at = 0;

  /** The history entry above or below the one shown ("" past the newest) */
  function browse(direction: "up" | "down"): string {
    if (!history.length) return "";
    if (direction === "up") {
      if (at > 0) at--;
      return history[at];
    }
    if (at < history.length - 1) return history[++at];
    at = history.length;
    return "";
  }

  /** Runs a line as typed: echoes it, keeps it in the history, then runs its command */
  function run(input: string): void {
    echo(input);
    const [name, ...args] = input.trim().split(/\s+/);
    if (!name) return;
    history.push(input.trim());
    at = history.length;

    const command = findCommand(commands, name.toLowerCase());
    if (command) return void command.execute(args);
    addOutput("error", `${name}: command not found`);
    addOutput("dim", "Type 'help' for commands");
  }

  /**
   * Tab: the line with its last word completed. Several candidates are listed as a shell does: the
   * line as typed, echoed under its prompt, then the candidates as one block; the line keeps their
   * common prefix.
   */
  function complete(input: string): string {
    const done = completeLine(commands, input);
    if (!done) return input;
    if (done.matches.length) {
      echo(input);
      addOutput("output", nameList(done.matches));
    }
    return done.line;
  }

  return { lines, identity, prompt, run, complete, browse };
}
