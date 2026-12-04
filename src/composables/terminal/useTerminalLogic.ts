import type { Ref } from "vue";
import type { Command, AddOutputFn } from "@/data/terminal/Command";

/** Finds a command by name or alias */
export const findCommand = (commands: Command[], name: string): Command | undefined => commands.find((cmd) => cmd.name === name || cmd.aliases?.includes(name));

export function useTerminalLogic(commands: Ref<Command[]>, addOutput: AddOutputFn) {
  function executeCommand(input: string): void {
    const [name, ...args] = input.trim().split(/\s+/);
    if (!name) return;

    const command = findCommand(commands.value, name.toLowerCase());
    if (command) {
      void command.execute(args);
    } else {
      addOutput("error", `${name}: command not found`);
      addOutput("dim", "Type 'help' for commands");
    }
  }

  return { executeCommand };
}
