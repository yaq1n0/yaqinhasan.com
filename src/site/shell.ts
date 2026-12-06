/**
 * The terminal's view of the site's file system: path resolution, listings and `tree` over
 * siteTree(). Pure (no Vue, no DOM), so tests drive it directly; the terminal commands in
 * src/terminal/commands/files.ts call these and do the navigation (Tab completion is in
 * src/terminal/complete.ts).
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
