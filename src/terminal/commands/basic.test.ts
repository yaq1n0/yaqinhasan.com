import { describe, it, expect } from "vitest";
import { ref } from "vue";
import { createSimpleCommands } from "./basic";
import { helpCopy } from "@/data/copy/terminal";
import type { Command, OutputPart } from "./command";

const setup = () => {
  const lines: { type: string; parts: OutputPart[]; row?: boolean }[] = [];
  const all = ref<Command[]>([]);
  all.value = [
    ...createSimpleCommands(
      (type, content, row) => lines.push({ type, parts: typeof content === "string" ? [content] : content, row }),
      all,
      () => {}
    ),
    { name: "ls", description: "List a folder", execute: () => {} }
  ];
  const help = all.value.find((c) => c.name === "help")!;
  return { lines, help };
};

describe("help", () => {
  it("groups the commands under Files, This site and Other, leaving out commands that don't exist", () => {
    const { lines, help } = setup();
    void help.execute([]);
    const text = lines.map((l) => (l.row ? `${l.parts[0]}|${l.parts[1]}` : l.parts.join("")));
    expect(text[0]).toBe(helpCopy.intro);
    expect(text).toContain("Files");
    expect(text).toContain("  ls|List a folder");
    expect(text.indexOf("This site")).toBeGreaterThan(text.indexOf("Files"));
    expect(text.indexOf("Other")).toBeGreaterThan(text.indexOf("This site"));
    expect(text.some((t) => t.startsWith("  theme"))).toBe(false);
    expect(text.slice(-2)).toEqual(helpCopy.hints);
  });

  it("describes one command, or says there is none", () => {
    const one = setup();
    void one.help.execute(["LS"]);
    expect(one.lines).toEqual([{ type: "output", parts: ["ls", "List a folder"], row: true }]);
    const none = setup();
    void none.help.execute(["nope"]);
    expect(none.lines).toEqual([{ type: "error", parts: ["help: no help for nope"], row: undefined }]);
  });
});
