import type { Ref } from "vue";
import { findCommand, type Command, type AddOutputFn } from "@/data/terminal/Command";

export { findCommand };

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
