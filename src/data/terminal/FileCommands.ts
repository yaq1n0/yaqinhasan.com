import type { Ref } from "vue";
import type { Command, AddOutputFn } from "./Command";
import type { SiteFile, SiteNode } from "../../site/tree";
import { dirs, type SectionId } from "../../site/paths";
import { completePath, listNode, lookup, nodeName, pwdPath, sectionForDir, treeLines } from "../../site/shell";

/** How the terminal moves the page; the composable implements these (scrolling honours reduced motion). */
export type Navigator = {
  /** The top of the home page */
  home: () => void;
  /** A home section (a folder's preview) */
  section: (id: SectionId) => void;
  /** A page in the app (`open`: shown beside the terminal, or instead of it on small screens) */
  route: (route: string) => void;
  /** A file shown in the agent view (a file with no page, like llms.txt) */
  agent: (path: string) => void;
  /** A file served as is (binary, no page) */
  url: (url: string) => void;
};

/** Where `open` goes for a file: its page, else its agent view, else (cv.pdf) the file itself */
export const openTarget = (file: SiteFile): { kind: "route" | "agent" | "url"; href: string } =>
  file.route ? { kind: "route", href: file.route } : file.content ? { kind: "agent", href: file.path } : { kind: "url", href: file.path };

/** The file system over siteTree(): ls, cd, pwd, tree, cat, open. `cwd` is a folder path ("/projects/"). */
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
      description: "List a folder (ls projects)",
      complete: anyPath,
      execute: (args) => {
        const node = find("ls", args[0] ?? ".");
        // Entries never break inside a name; the line wraps between them.
        if (node)
          addOutput(
            "output",
            listNode(node).flatMap((name, i) => [...(i ? ["  "] : []), { text: name, nowrap: true }])
          );
      }
    },
    {
      name: "cd",
      description: "Change folder; scrolls home to it (cd ~)",
      complete: dirPath,
      execute: (args) => {
        const arg = args[0] ?? "~";
        const node = find("cd", arg);
        if (!node) return;
        if (node.kind !== "dir") return addOutput("error", `cd: ${arg}: Not a directory`);
        cwd.value = node.path;
        const section = sectionForDir(node.path);
        if (section) go.section(section.id);
        else if (node.path === dirs.root) go.home();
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
      description: "Open a file's page (open cv.md)",
      complete: anyPath,
      execute: (args) => {
        const arg = args[0];
        if (!arg) return addOutput("error", "open: missing file operand");
        const node = find("open", arg);
        if (!node) return;
        if (node.kind === "dir") return addOutput("error", `open: ${arg}: Is a directory (try cd ${arg})`);
        const target = openTarget(node);
        addOutput("dim", `Opening ${target.href}`);
        if (target.kind === "route") go.route(target.href);
        else if (target.kind === "agent") go.agent(target.href);
        else go.url(target.href);
      }
    }
  ];
}
