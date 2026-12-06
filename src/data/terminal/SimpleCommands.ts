import type { Ref } from "vue";
import { findCommand, type Command, type AddOutputFn } from "./Command";
import { homeModel } from "../../site/models";
import { isRoute } from "../../site/shell";

/** help's text: a line on the site, the commands in groups (any not listed are left out), then the keys */
export const helpCopy = {
  intro: "This site is a file system: folders are pages, files are what agents read.",
  groups: [
    ["Files", ["ls", "cd", "pwd", "tree", "cat", "open"]],
    ["This site", ["theme", "view", "fullscreen", "exit"]],
    ["Other", ["whoami", "echo", "date", "clear", "help", "dev"]]
  ] as const,
  hints: ["↑/↓ for history, Tab to complete commands, paths and themes", "Esc steps back: full screen → split → closed (small screens: closes)"]
};

export function createSimpleCommands(addOutput: AddOutputFn, allCommands: Ref<Command[]>, clear: () => void): Command[] {
  return [
    {
      name: "help",
      description: "Show the commands, or one command (help ls)",
      aliases: ["man", "?"],
      execute: (args) => {
        const row = (cmd: Command, indent = "") =>
          addOutput("output", [`${indent}${cmd.aliases ? `${cmd.name} (${cmd.aliases.join(", ")})` : cmd.name}`, cmd.description], true);
        if (args[0]) {
          const cmd = findCommand(allCommands.value, args[0].toLowerCase());
          return cmd ? row(cmd) : addOutput("error", `help: no help for ${args[0]}`);
        }
        addOutput("dim", helpCopy.intro);
        // Two columns, grouped; a description wraps under its own column (the terminal lays the rows out)
        for (const [title, names] of helpCopy.groups) {
          addOutput("dim", "");
          addOutput("dim", title);
          for (const name of names) {
            const cmd = findCommand(allCommands.value, name);
            if (cmd) row(cmd, "  ");
          }
        }
        addOutput("dim", "");
        for (const hint of helpCopy.hints) addOutput("dim", hint);
      }
    },
    {
      name: "clear",
      description: "Clear the screen",
      aliases: ["cls"],
      execute: clear
    },
    {
      name: "whoami",
      description: "Who runs this site",
      execute: () => {
        const home = homeModel();
        addOutput("output", home.name);
        addOutput("dim", `${home.role}, ${home.location}`);
        for (const link of home.links)
          addOutput("output", [
            `  ${`${link.label} `.padEnd(12)}`,
            { text: link.href.replace(/^https?:\/\//, ""), href: link.href, route: isRoute(link.href) }
          ]);
      }
    },
    {
      name: "echo",
      description: "Print arguments",
      execute: (args) => {
        addOutput("output", args.join(" "));
      }
    },
    {
      name: "date",
      description: "Display current date and time",
      execute: () => {
        const now = new Date();
        addOutput(
          "output",
          now.toLocaleString("en-GB", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
          })
        );
      }
    }
  ];
}
