/** Escapes a string for use inside a JS template literal: backslashes, backticks and `${`. */
export const escapeTemplateLiteral = (str: string): string => str.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
