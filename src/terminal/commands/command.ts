import type { Completion } from "@/terminal/complete";

/**
 * A piece of an output line: plain text, or a span that is a link (`route`: an in-app page, which
 * navigates with the router; otherwise a file or URL loaded as is) or kept on one line (`nowrap`).
 */
export type OutputPart = string | { text: string; href?: string; route?: boolean; nowrap?: boolean };

export type OutputLine = {
  /** command: an echoed command line; dim: hints and secondary text; error: failures */
  type: "command" | "output" | "dim" | "error";
  parts: OutputPart[];
  /** The prompt in force when a command line ran (the cwd changes) */
  prompt?: string;
  /**
   * A two-column row (`help`): the first part is the term, the rest describes it and wraps under its
   * own column, not back at the term's; on a narrow pane the term sits above its description.
   */
  row?: boolean;
};

export type Command = {
  name: string;
  description: string;
  aliases?: string[];
  execute: (args: string[]) => void | Promise<void>;
  /** Tab completion for the last argument (`args` so far, the last one partial) */
  complete?: (args: string[]) => Completion;
};

/** Prints a line (`row`: a two-column row, see OutputLine). Output is text, never HTML. */
export type AddOutputFn = (type: Exclude<OutputLine["type"], "command">, content: string | OutputPart[], row?: boolean) => void;

/** Names on one line, two spaces apart, each kept whole: the line wraps between them, never inside one */
export const nameList = (names: readonly string[]): OutputPart[] => names.flatMap((name, i) => [...(i ? ["  "] : []), { text: name, nowrap: true }]);

/** Finds a command by name or alias */
export const findCommand = (commands: readonly Command[], name: string): Command | undefined =>
  commands.find((cmd) => cmd.name === name || cmd.aliases?.includes(name));
