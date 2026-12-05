import type { Ref } from "vue";
import type { Command, AddOutputFn } from "./Command";
import { homeModel } from "../../site/models";
import { isRoute } from "../../site/shell";

export function createSimpleCommands(addOutput: AddOutputFn, allCommands: Ref<Command[]>, clear: () => void): Command[] {
  return [
    {
      name: "help",
      description: "Display available commands",
      aliases: ["man", "?"],
      execute: () => {
        // Two columns; a description wraps under its own column (the terminal lays the rows out)
        allCommands.value.forEach((cmd) => {
          const cmdName = cmd.aliases ? `${cmd.name} (${cmd.aliases.join(", ")})` : cmd.name;
          addOutput("output", [cmdName, cmd.description], true);
        });
        addOutput("dim", "↑/↓ for history, Tab to complete commands, paths and themes");
        addOutput("dim", "Esc steps back: full screen → split → closed (small screens: closes)");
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
