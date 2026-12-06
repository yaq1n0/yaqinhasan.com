/** A command's arguments split into its single-letter flags and its operands */
export type ParsedArgs = {
  /** Every flag letter given (`-la` gives l and a) */
  flags: Set<string>;
  operands: string[];
  /** The first flag the command doesn't know, as the shell names it: "x" for `-x`, "--long" for `--long` */
  invalid?: string;
};

/**
 * Splits `args` into flags and operands, like a shell utility: `-la`, `-al` and `-l -a` are the same
 * flags, a lone `-` is an operand, `--` ends the flags. Flags outside `known` are reported in `invalid`.
 */
export const parseArgs = (args: readonly string[], known: string): ParsedArgs => {
  const flags = new Set<string>();
  const operands: string[] = [];
  let invalid: string | undefined;
  let ended = false;
  for (const arg of args) {
    if (ended || arg === "-" || !arg.startsWith("-")) operands.push(arg);
    else if (arg === "--") ended = true;
    else if (arg.startsWith("--")) invalid ??= arg;
    else
      for (const letter of arg.slice(1)) {
        if (known.includes(letter)) flags.add(letter);
        else invalid ??= letter;
      }
  }
  return { flags, operands, invalid };
};
