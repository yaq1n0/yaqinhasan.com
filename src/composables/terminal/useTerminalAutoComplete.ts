import type { Ref } from "vue";
import type { Command, AddOutputFn } from "@/data/terminal/Command";
import { completeWord } from "@/site/shell";
import { findCommand } from "./useTerminalLogic";

/**
 * Tab completion: the first word completes against the command names, later words through the
 * command's own `complete` (paths relative to the cwd, theme names, flags). Several matches are
 * listed and the word extends to their common prefix.
 */
export function useTerminalAutoComplete(commands: Ref<Command[]>, addOutput: AddOutputFn) {
  function autoComplete(input: string): string | null {
    if (!input.trim()) return null;
    const words = input.replace(/^\s+/, "").split(/\s+/);

    const done =
      words.length === 1
        ? completeWord(
            words[0].toLowerCase(),
            commands.value.map((c) => c.name)
          )
        : findCommand(commands.value, words[0].toLowerCase())?.complete?.(words.slice(1));
    if (!done) return null;

    if (done.matches.length) addOutput("dim", done.matches.join("  "));
    return [...words.slice(0, -1), done.word].join(" ");
  }

  return { autoComplete };
}
