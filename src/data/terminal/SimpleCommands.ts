import type { Ref } from "vue";
import type { Command, AddOutputFn } from "./Command";
import { files } from "../../site/paths";
import { cvData } from "../cvData";
import { profile } from "../profile";

export function createSimpleCommands(addOutput: AddOutputFn, allCommands: Ref<Command[]>): Command[] {
  return [
    {
      name: "help",
      description: "Display available commands",
      aliases: ["man", "?"],
      execute: () => {
        addOutput("info", "<strong>Available Commands:</strong>");
        addOutput("output", "");

        allCommands.value.forEach((cmd) => {
          const cmdName = cmd.aliases ? `${cmd.name} (${cmd.aliases.join(", ")})` : cmd.name;
          addOutput("output", `  <strong>${cmdName.padEnd(25)}</strong> ${cmd.description}`);
        });

        addOutput("output", "");
        addOutput("info", "Use arrow keys (↑/↓) to navigate command history");
        addOutput("info", "Press TAB for command suggestions");
      }
    },
    {
      name: "clear",
      description: "Clear the terminal screen",
      aliases: ["cls"],
      execute: () => {
        addOutput("info", "__CLEAR__");
      }
    },
    {
      name: "whoami",
      description: "Display site owner information + contact details",
      execute: () => {
        addOutput("output", `<strong>${profile.name}</strong>`);
        addOutput("output", "");
        // Email only shows when contact info is present (see cvData / .env.local).
        const email = cvData.basics?.email;
        if (email) {
          addOutput("output", `  Email:    <a href="mailto:${email}" style="color: var(--color-accent);">${email}</a>`);
        }
        for (const p of profile.profiles) {
          addOutput(
            "output",
            `  ${(p.network + ":").padEnd(9)} <a href="${p.url}" style="color: var(--color-accent);">${p.url.replace(/^https?:\/\//, "")}</a>`
          );
        }
        addOutput("output", `  CV: <a href="${files.cvPdf}" style="color: var(--color-accent);">Download CV</a>`);
      }
    },
    {
      name: "echo",
      description: "Print arguments to the terminal",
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
