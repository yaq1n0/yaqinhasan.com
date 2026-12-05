import { describe, it, expect } from "vitest";
import { ref } from "vue";
import { completeLine } from "./complete";
import type { Command } from "@/data/terminal/Command";
import { createFileCommands } from "@/data/terminal/FileCommands";
import { experienceIds, projectIds } from "@/site/models";

const commands = (cwd = "/"): Command[] => [
  ...createFileCommands(() => {}, ref(cwd), { route: () => {}, url: () => {} }),
  { name: "clear", description: "", execute: () => {} }
];

describe("completeLine", () => {
  it("does nothing on an empty line", () => {
    expect(completeLine(commands(), "  ")).toBeNull();
  });

  it("completes command names, listing several", () => {
    expect(completeLine(commands(), "pw")).toEqual({ line: "pwd ", matches: [] });
    expect(completeLine(commands(), "c")).toEqual({ line: "c", matches: ["cd", "cat", "clear"] });
  });

  it("completes nested paths for cat, open and ls", () => {
    const project = projectIds()[0];
    const exp = experienceIds()[0];
    expect(completeLine(commands(), `cat projects/${project.slice(0, -1)}`)?.line).toMatch(new RegExp(`^cat projects/${project}`));
    expect(completeLine(commands(), `open experience/${exp}`)?.line).toBe(`open experience/${exp}.md `);
    expect(completeLine(commands(), `ls -l proj`)?.line).toBe("ls -l projects/");
  });

  it("completes relative to the cwd, and cd only to folders", () => {
    expect(completeLine(commands("/projects/"), "cd ../bl")?.line).toBe("cd ../blog/");
    expect(completeLine(commands(), "cd cv")).toEqual({ line: "cd cv", matches: [] });
  });

  it("returns the candidates for a listing, the line keeping their common prefix", () => {
    const done = completeLine(commands(), "cat cv.");
    expect(done).toEqual({ line: "cat cv.", matches: ["cv.json", "cv.pdf"] });
  });

  it("leaves unknown commands alone", () => {
    expect(completeLine(commands(), "nope x")).toBeNull();
  });
});
