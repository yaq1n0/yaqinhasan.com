/**
 * The terminal's view of the site's file system: path resolution, listings, `tree` and Tab
 * completion over siteTree(). Pure (no Vue, no DOM), so tests drive it directly; the terminal
 * commands in src/data/terminal/FileCommands.ts call these and do the navigation.
 *
 * Paths: the tree's root `/` is the visitor's home, so `~` and `/` name the same folder. A cwd is
 * always a folder path from the tree ("/" or "/projects/").
 */
import { siteFiles, siteFolders, siteTree, walkTree, type SiteDir, type SiteNode } from "./tree";
import { dirs, routes } from "./paths";

/** A node's own name: "/projects/opl-py.md" → "opl-py.md", "/projects/" → "projects/" */
export const nodeName = (node: SiteNode): string => {
  if (node.path === dirs.root) return "~";
  const trimmed = node.kind === "dir" ? node.path.slice(0, -1) : node.path;
  return trimmed.slice(trimmed.lastIndexOf("/") + 1) + (node.kind === "dir" ? "/" : "");
};

/** A folder as the prompt shows it: "/" → "~", "/projects/" → "~/projects" */
export const promptPath = (dir: string): string => (dir === dirs.root ? "~" : `~${dir.replace(/\/$/, "")}`);

/** A folder as `pwd` prints it: "/" → "/", "/projects/" → "/projects" */
export const pwdPath = (dir: string): string => (dir === dirs.root ? dir : dir.replace(/\/$/, ""));

/**
 * Resolves `arg` against `cwd` to a normalised path, or null if it climbs above the root.
 * `~`, `~/x`, `/x` start at the root; `.` and `..` work as usual. The result has no trailing slash
 * (except the root itself); findNode() matches it against files and folders alike.
 */
export const resolvePath = (cwd: string, arg: string): string | null => {
  const absolute = arg === "~" || arg.startsWith("~/") || arg.startsWith("/");
  const rest = arg.startsWith("~") ? arg.slice(1) : arg;
  const parts: string[] = absolute ? [] : cwd.split("/").filter(Boolean);
  for (const part of rest.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(part);
  }
  return "/" + parts.join("/");
};

/** The node at a resolved path ("/projects" or "/projects/" finds the folder), if any */
export const findNode = (path: string | null, root: SiteDir = siteTree()): SiteNode | undefined => {
  if (path === null) return undefined;
  const bare = path.replace(/\/$/, "");
  return walkTree(root).find((n) => n.path === path || (n.kind === "dir" && n.path === `${bare}/`));
};

/** The node `arg` names from `cwd` */
export const lookup = (cwd: string, arg: string, root: SiteDir = siteTree()): SiteNode | undefined => findNode(resolvePath(cwd, arg), root);

/** `ls`: a folder's entries (folders end in "/"), or a file's own name */
export const listNode = (node: SiteNode): string[] => (node.kind === "dir" ? node.children.map(nodeName) : [nodeName(node)]);

/**
 * `ls -l`: one line per node, in columns: its name, its title and its page (or "-"). A folder page's
 * agent view shows this for the folder's entries. Byte-stable: derived from the tree alone.
 */
export const longListing = (nodes: SiteNode[]): string[] => {
  const rows = nodes.map((c) => [nodeName(c), c.title ?? "", c.route ?? "-"]);
  const width = (i: number) => Math.max(0, ...rows.map((r) => r[i].length));
  const [name, title] = [width(0), width(1)];
  return rows.map(([n, t, r]) => `${n.padEnd(name)}  ${t.padEnd(title)}  ${r}`);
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
 */
export const completeWord = (word: string, candidates: readonly string[], suffix = " "): Completion => {
  const matches = candidates.filter((c) => c.startsWith(word));
  if (matches.length === 1) return { word: matches[0].endsWith("/") ? matches[0] : matches[0] + suffix, matches: [] };
  if (matches.length > 1) return { word: commonPrefix(matches), matches };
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
