import type { Ref } from "vue";
import type { Command, AddOutputFn } from "./command";
import type { SiteNode } from "@/site/tree";
import { dirPage, listNode, longListing, lookup, nodeName, promptPath, treeLines } from "@/site/shell";
import { completePath } from "@/terminal/complete";
import { parseArgs } from "@/terminal/args";

/** How the terminal moves the page; the composable implements these. */
export type Navigator = {
  /** A page in the app (`open`, `cd`: shown beside the terminal, or instead of it on small screens) */
  route: (route: string) => void;
  /** A file served as is (binary, no page) */
  url: (url: string) => void;
};

/** Where `open` goes: a folder's page; a file's page, else (cv.pdf) the file itself */
export const openTarget = (node: SiteNode): { kind: "route" | "url"; href: string } =>
  node.kind === "dir" ? { kind: "route", href: dirPage(node) } : node.route ? { kind: "route", href: node.route } : { kind: "url", href: node.path };

/** `ls`'s flags: -l long listing, -a all (there are no hidden files, so it changes nothing) */
const LS_FLAGS = "al";

/**
 * The file system over siteTree(): ls, cd, pwd, tree, cat, open. `cwd` is a folder path ("/projects/")
 * derived from the page shown (cwdForRoute()), so it is read-only here: `cd` and `open` navigate, and
 * the cwd follows the page. Folders are pages too.
 */
export function createFileCommands(addOutput: AddOutputFn, cwd: Readonly<Ref<string>>, go: Navigator): Command[] {
  /** The node an argument names, or an error printed as `cmd: arg: No such file or directory` */
  const find = (cmd: string, arg: string): SiteNode | undefined => {
    const node = lookup(cwd.value, arg);
    if (!node) addOutput("error", `${cmd}: ${arg}: No such file or directory`);
    return node;
  };

  const anyPath = (args: string[]) => completePath(cwd.value, args.at(-1) ?? "");
  const dirPath = (args: string[]) => completePath(cwd.value, args.at(-1) ?? "", "dir");

  return [
    {
      name: "ls",
      description: "List a folder (ls projects, ls -l projects)",
      complete: anyPath,
      execute: (args) => {
        // Flags may come before or after the path, alone or combined (-la)
        const { flags, operands, invalid } = parseArgs(args, LS_FLAGS);
        if (invalid) {
          addOutput("error", invalid.startsWith("--") ? `ls: unrecognized option '${invalid}'` : `ls: invalid option -- '${invalid}'`);
          return addOutput("dim", `usage: ls [-${LS_FLAGS}] [path]`);
        }
        const node = find("ls", operands[0] ?? ".");
        if (!node) return;
        // -l: one line per entry with its title (a folder page's agent view shows the same)
        if (flags.has("l")) {
          for (const line of longListing(node.kind === "dir" ? node.children : [node])) addOutput("output", line);
          return;
        }
        // Entries never break inside a name; the line wraps between them.
        addOutput(
          "output",
          listNode(node).flatMap((name, i) => [...(i ? ["  "] : []), { text: name, nowrap: true }])
        );
      }
    },
    {
      name: "cd",
      description: "Change folder and show its page (cd projects, cd ~)",
      complete: dirPath,
      execute: (args) => {
        const arg = args[0] ?? "~";
        const node = find("cd", arg);
        if (!node) return;
        if (node.kind !== "dir") return addOutput("error", `cd: ${arg}: Not a directory`);
        // The folder's page; the cwd follows the page
        go.route(dirPage(node));
      }
    },
    {
      name: "pwd",
      description: "Print the current folder",
      execute: () => addOutput("output", promptPath(cwd.value))
    },
    {
      name: "tree",
      description: "Show the files under a folder",
      complete: dirPath,
      execute: (args) => {
        const arg = args[0] ?? ".";
        const node = find("tree", arg);
        if (!node) return;
        if (node.kind !== "dir") return addOutput("output", nodeName(node));
        for (const line of treeLines(node)) addOutput("output", line);
      }
    },
    {
      name: "cat",
      description: "Print a file (cat cv.json)",
      complete: anyPath,
      execute: (args) => {
        const arg = args[0];
        if (!arg) return addOutput("error", "cat: missing file operand");
        const node = find("cat", arg);
        if (!node) return;
        if (node.kind === "dir") return addOutput("error", `cat: ${arg}: Is a directory`);
        if (node.content) {
          for (const line of node.content().replace(/\n$/, "").split("\n")) addOutput("output", line);
          return;
        }
        // Only binary files (cv.pdf) have no text: link to the file instead.
        addOutput("dim", `cat: ${arg}: binary file, see`);
        addOutput("dim", ["  ", { text: node.path, href: node.path }]);
      }
    },
    {
      name: "open",
      description: "Open a file's or folder's page (open cv.json)",
      complete: anyPath,
      execute: (args) => {
        const arg = args[0];
        if (!arg) return addOutput("error", "open: missing file operand");
        const node = find("open", arg);
        if (!node) return;
        // A folder opens its page too (as `cd` does); the cwd follows the page shown.
        const target = openTarget(node);
        addOutput("dim", `Opening ${target.href}`);
        if (target.kind === "route") go.route(target.href);
        else go.url(target.href);
      }
    }
  ];
}
