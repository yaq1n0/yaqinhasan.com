import { describe, it, expect } from "vitest";
import { parseArgs } from "./args";

describe("flags", () => {
  it("splits combined and separate flags from operands, in any order", () => {
    for (const args of [
      ["-la", "projects"],
      ["-al", "projects"],
      ["projects", "-l", "-a"],
      ["-l", "-a", "projects"]
    ]) {
      const parsed = parseArgs(args, "al");
      expect([...parsed.flags].sort()).toEqual(["a", "l"]);
      expect(parsed.operands).toEqual(["projects"]);
      expect(parsed.invalid).toBeUndefined();
    }
  });

  it("names the first unknown flag; a lone - is an operand and -- ends the flags", () => {
    expect(parseArgs(["-lx"], "al").invalid).toBe("x");
    expect(parseArgs(["--long"], "al").invalid).toBe("--long");
    expect(parseArgs(["-"], "al")).toEqual({ flags: new Set(), operands: ["-"], invalid: undefined });
    expect(parseArgs(["--", "-l"], "al").operands).toEqual(["-l"]);
  });
});
