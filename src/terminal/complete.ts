import { findCommand, type Command } from "@/terminal/commands/command";
import { lookup, nodeName } from "@/site/shell";
import { siteTree, type SiteDir } from "@/site/tree";

/** The longest prefix the strings share */
const commonPrefix = (words: string[]): string =>
  words.reduce((prefix, w) => {
    let i = 0;
    while (i < prefix.length && i < w.length && prefix[i] === w[i]) i++;
    return prefix.slice(0, i);
  }, words[0] ?? "");

export type Completion = {
  /** The completed word, or the word extended to the matches' common prefix */
  word: string;
  /** Every match, when there is more than one */
  matches: string[];
};

/**
 * Completes a word from candidates: one match completes fully (with `suffix` unless the match ends
 * in "/"), several extend to their common prefix and are listed, none leaves the word as it is.
 * Case matters, unless nothing matches with it: then `cr` finds `CryptIt.md`.
 */
export const completeWord = (word: string, candidates: readonly string[], suffix = " "): Completion => {
  const exact = candidates.filter((c) => c.startsWith(word));
  const matches = exact.length ? exact : candidates.filter((c) => c.toLowerCase().startsWith(word.toLowerCase()));
  if (matches.length === 1) return { word: matches[0].endsWith("/") ? matches[0] : matches[0] + suffix, matches: [] };
  if (matches.length > 1) {
    // Matched ignoring case, the common prefix may be shorter than what was typed: keep the typed word then.
    const prefix = commonPrefix(matches);
    return { word: prefix.length >= word.length ? prefix : word, matches };
  }
  return { word, matches: [] };
};

/**
 * Completes a command's first argument from `options`; later arguments are left as they are. For
 * commands that take one word (`dev --enable`, `view agent`).
 */
export const completeFirstArg = (args: readonly string[], options: readonly string[]): Completion =>
  args.length === 1 ? completeWord(args[0], options) : { word: args.at(-1) ?? "", matches: [] };

/**
 * Completes a path relative to `cwd`: the part up to the last "/" picks the folder, the rest is
 * matched against its entries. `only: "dir"` offers folders alone (for `cd`).
 */
export const completePath = (cwd: string, word: string, only?: "dir", root: SiteDir = siteTree()): Completion => {
  const cut = word.lastIndexOf("/") + 1;
  const base = word.slice(0, cut);
  const stem = word.slice(cut);
  const dir = base ? lookup(cwd, base, root) : lookup(cwd, ".", root);
  if (dir?.kind !== "dir") return { word, matches: [] };
  const names = dir.children.filter((c) => !only || c.kind === only).map(nodeName);
  const done = completeWord(stem, names);
  return { word: base + done.word, matches: done.matches };
};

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
