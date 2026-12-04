import type { Completion } from "../../site/shell";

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
};

export type Command = {
  name: string;
  description: string;
  aliases?: string[];
  execute: (args: string[]) => void | Promise<void>;
  /** Tab completion for the last argument (`args` so far, the last one partial) */
  complete?: (args: string[]) => Completion;
};

/** Prints a line. Output is text, never HTML. */
export type AddOutputFn = (type: Exclude<OutputLine["type"], "command">, content: string | OutputPart[]) => void;
