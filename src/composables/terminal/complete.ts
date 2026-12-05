import type { Command } from "@/data/terminal/Command";
import { completeWord } from "@/site/shell";
import { findCommand } from "./useTerminalLogic";

export type LineCompletion = {
  /** The input line with its last word completed (or extended to the matches' common prefix) */
  line: string;
  /** Every candidate, when there is more than one; the terminal lists them under the line as typed */
  matches: string[];
};

/**
 * Tab completion for a whole input line, pure: the first word completes against the command names,
 * later words through the command's own `complete` (paths relative to the cwd, nested ones included,
 * theme names, flags). Null when there is nothing to complete.
 */
export function completeLine(commands: readonly Command[], input: string): LineCompletion | null {
  if (!input.trim()) return null;
  const words = input.replace(/^\s+/, "").split(/\s+/);

  const done =
    words.length === 1
      ? completeWord(
          words[0].toLowerCase(),
          commands.map((c) => c.name)
        )
      : findCommand([...commands], words[0].toLowerCase())?.complete?.(words.slice(1));
  if (!done) return null;

  return { line: [...words.slice(0, -1), done.word].join(" "), matches: done.matches };
}
