import type { Ref } from "vue";
import type { Command, AddOutputFn } from "./Command";
import type { SiteNode } from "../../site/tree";
import { completePath, dirPage, listNode, longListing, lookup, nodeName, pwdPath, treeLines } from "../../site/shell";

/** How the terminal moves the page; the composable implements these. */
export type Navigator = {
  /** A page in the app (`open`, `cd`: shown beside the terminal, or instead of it on small screens) */
  route: (route: string) => void;
  /** A file shown in the agent view (a file with no page, like llms.txt) */
  agent: (path: string) => void;
  /** A file served as is (binary, no page) */
  url: (url: string) => void;
};

/** Where `open` goes: a folder's page; a file's page, else its agent view, else (cv.pdf) the file itself */
export const openTarget = (node: SiteNode): { kind: "route" | "agent" | "url"; href: string } =>
  node.kind === "dir"
    ? { kind: "route", href: dirPage(node) }
    : node.route
      ? { kind: "route", href: node.route }
      : node.content
        ? { kind: "agent", href: node.path }
        : { kind: "url", href: node.path };

/** The file system over siteTree(): ls, cd, pwd, tree, cat, open. `cwd` is a folder path ("/projects/"); folders are pages too. */
export function createFileCommands(addOutput: AddOutputFn, cwd: Ref<string>, go: Navigator): Command[] {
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
        // -l may come before or after the path
        const long = args.includes("-l");
        const node = find("ls", args.find((a) => a !== "-l") ?? ".");
        if (!node) return;
        // -l: one line per entry with its title and page (a folder page's agent view shows the same)
        if (long) {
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
        cwd.value = node.path;
        go.route(dirPage(node));
      }
    },
    {
      name: "pwd",
      description: "Print the current folder",
      execute: () => addOutput("output", pwdPath(cwd.value))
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
      description: "Open a file's or folder's page (open cv.md)",
      complete: anyPath,
      execute: (args) => {
        const arg = args[0];
        if (!arg) return addOutput("error", "open: missing file operand");
        const node = find("open", arg);
        if (!node) return;
        // A folder opens its page too; unlike `cd`, the cwd stays.
        const target = openTarget(node);
        addOutput("dim", `Opening ${target.href}`);
        if (target.kind === "route") go.route(target.href);
        else if (target.kind === "agent") go.agent(target.href);
        else go.url(target.href);
      }
    }
  ];
}
