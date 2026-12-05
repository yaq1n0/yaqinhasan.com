/**
 * The terminal's view of the site's file system: path resolution, listings, `tree` and Tab
 * completion over siteTree(). Pure (no Vue, no DOM), so tests drive it directly; the terminal
 * commands in src/data/terminal/FileCommands.ts call these and do the navigation.
 *
 * Paths: the tree's root `/` is the visitor's home, so `~` and `/` name the same folder. A cwd is
 * always a folder path from the tree ("/" or "/projects/"), and it is never stored: cwdForRoute()
 * derives it from the page the router shows, so the prompt can't drift from the page.
 */
import { siteFiles, siteFolders, siteTree, walkTree, type SiteDir, type SiteNode } from "./tree";
import { dirs, routes } from "./paths";

/** A node's own name: "/projects/opl-py.md" → "opl-py.md", "/projects/" → "projects/" */
export const nodeName = (node: SiteNode): string => {
  if (node.path === dirs.root) return "~";
  const trimmed = node.kind === "dir" ? node.path.slice(0, -1) : node.path;
  return trimmed.slice(trimmed.lastIndexOf("/") + 1) + (node.kind === "dir" ? "/" : "");
};

/** A folder as the prompt and `pwd` show it: "/" → "~", "/projects/" → "~/projects" (the site's paths read `~/…` everywhere) */
export const promptPath = (dir: string): string => (dir === dirs.root ? "~" : `~${dir.replace(/\/$/, "")}`);

/**
 * The folder a page sits in, which is the terminal's cwd: a file page's folder ("/projects/opl-py" →
 * "/projects/"), a folder page's own folder ("/projects" → "/projects/"), and the root for home, /cv
 * and anything that isn't in the tree (a 404). A trailing slash and letter case are ignored, as the
 * router ignores them.
 */
export const cwdForRoute = (route: string, root: SiteDir = siteTree()): string => {
  const path = (route.length > 1 ? route.replace(/\/+$/, "") : route).toLowerCase();
  const same = (r: string | undefined) => r?.toLowerCase() === path;
  const search = (dir: SiteDir): string | undefined => {
    if (same(dir.route)) return dir.path;
    for (const child of dir.children) {
      if (child.kind === "file" && same(child.route)) return dir.path;
      const found = child.kind === "dir" ? search(child) : undefined;
      if (found) return found;
    }
    return undefined;
  };
  return search(root) ?? dirs.root;
};

/**
 * Resolves `arg` against `cwd` to a normalised path. `~`, `~/x`, `/x` start at the root; `.` and
 * `..` work as usual, and `..` at the root stays there (as `cd /..` does in a shell). The result has
 * no trailing slash (except the root itself); findNode() matches it against files and folders alike.
 */
export const resolvePath = (cwd: string, arg: string): string => {
  const absolute = arg === "~" || arg.startsWith("~/") || arg.startsWith("/");
  const rest = arg.startsWith("~") ? arg.slice(1) : arg;
  const parts: string[] = absolute ? [] : cwd.split("/").filter(Boolean);
  for (const part of rest.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return "/" + parts.join("/");
};

/** The node at a resolved path ("/projects" or "/projects/" finds the folder), if any */
export const findNode = (path: string, root: SiteDir = siteTree()): SiteNode | undefined => {
  const bare = path.replace(/\/$/, "");
  return walkTree(root).find((n) => n.path === path || (n.kind === "dir" && n.path === `${bare}/`));
};

/** The node `arg` names from `cwd` */
export const lookup = (cwd: string, arg: string, root: SiteDir = siteTree()): SiteNode | undefined => findNode(resolvePath(cwd, arg), root);

/** `ls`: a folder's entries (folders end in "/"), or a file's own name */
export const listNode = (node: SiteNode): string[] => (node.kind === "dir" ? node.children.map(nodeName) : [nodeName(node)]);

/**
 * `ls -l`: one line per node, in columns: its name and its title (a page's URL is its path, so it isn't
 * repeated). A folder page's agent view shows this for the folder's entries. Byte-stable: derived from the tree alone.
 */
export const longListing = (nodes: SiteNode[]): string[] => {
  const rows = nodes.map((c) => [nodeName(c), c.title ?? ""]);
  const name = Math.max(0, ...rows.map(([n]) => n.length));
  return rows.map(([n, t]) => (t ? `${n.padEnd(name)}  ${t}` : n));
};

/** The page a folder opens: its own, or home for the root */
export const dirPage = (dir: SiteDir): string => dir.route ?? routes.home;

/** `tree`: the folder and everything under it, drawn like tree(1) */
export const treeLines = (dir: SiteDir): string[] => {
  const lines = [dir.path === dirs.root ? "~" : nodeName(dir)];
  const draw = (node: SiteDir, indent: string) =>
    node.children.forEach((child, i) => {
      const last = i === node.children.length - 1;
      lines.push(`${indent}${last ? "└── " : "├── "}${nodeName(child)}`);
      if (child.kind === "dir") draw(child, indent + (last ? "    " : "│   "));
    });
  draw(dir, "");
  return lines;
};

/** Whether an href is one of the site's pages (the tree's file and folder routes): in-app links navigate with the router. */
export const isRoute = (href: string): boolean => href === routes.home || [...siteFiles(), ...siteFolders()].some((n) => n.route === href);

/** The longest prefix the strings share */
export const commonPrefix = (words: string[]): string =>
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
