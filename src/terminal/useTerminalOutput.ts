import { ref, nextTick, type Ref } from "vue";
import type { AddOutputFn, OutputLine } from "@/terminal/commands/command";

export function useTerminalOutput(terminalBody: Ref<HTMLElement | null>) {
  const outputLines = ref<OutputLine[]>([]);

  function scrollToBottom() {
    if (terminalBody.value) {
      terminalBody.value.scrollTop = terminalBody.value.scrollHeight;
    }
  }

  function push(line: OutputLine) {
    outputLines.value.push(line);
    nextTick(scrollToBottom);
  }

  const addOutput: AddOutputFn = (type, content, row) => push({ type, parts: typeof content === "string" ? [content] : content, ...(row && { row }) });

  /** Echoes a command line with the prompt it ran under */
  const addCommand = (prompt: string, input: string) => push({ type: "command", prompt, parts: [input] });

  function clear() {
    outputLines.value = [];
  }

  return {
    outputLines,
    addOutput,
    addCommand,
    clear
  };
}
