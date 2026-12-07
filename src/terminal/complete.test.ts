import { describe, it, expect } from "vitest";
import { ref } from "vue";
import { completeFirstArg, completeLine, completePath, completeWord } from "./complete";
import type { Command } from "@/terminal/commands/command";
import { createFileCommands } from "@/terminal/commands/files";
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

describe("completion", () => {
  it("completes a unique word with a space, several to their common prefix", () => {
    expect(completeWord("th", ["theme", "tree"])).toEqual({ word: "theme ", matches: [] });
    expect(completeWord("t", ["theme", "tree"])).toEqual({ word: "t", matches: ["theme", "tree"] });
    expect(completeWord("cv.", ["cv.json", "cv.pdf"]).word).toBe("cv.");
    expect(completeWord("x", ["theme"])).toEqual({ word: "x", matches: [] });
  });

  it("falls back to ignoring case when nothing matches with it", () => {
    expect(completeWord("cr", ["CryptIt.md", "cv.json"])).toEqual({ word: "CryptIt.md ", matches: [] });
    expect(completeWord("C", ["cv.json", "Cv.md"]).word).toBe("Cv.md ");
    // Several case-insensitive matches take the candidates' case, but never shorten what was typed
    expect(completeWord("x", ["Xa", "XB"])).toEqual({ word: "X", matches: ["Xa", "XB"] });
    expect(completeWord("xb", ["Xbc", "XBd"])).toEqual({ word: "xb", matches: ["Xbc", "XBd"] });
  });

  it("completes nested paths from anywhere", () => {
    const crypt = projectIds().find((id) => id.startsWith("Cr"));
    if (crypt) {
      expect(completePath("/", "projects/Cr").word).toBe(`projects/${crypt}.md `);
      expect(completePath("/blog/", "../projects/Cr").word).toBe(`../projects/${crypt}.md `);
    }
    const exp = experienceIds()[0];
    expect(completePath("/", `experience/${exp.slice(0, 2)}`).word.startsWith("experience/")).toBe(true);
    expect(completePath("/", "~/experience/").matches.length).toBe(experienceIds().length);
    // cd offers folders only, so a file under a folder doesn't complete
    expect(completePath("/", `projects/${projectIds()[0].slice(0, 2)}`, "dir").word).toBe(`projects/${projectIds()[0].slice(0, 2)}`);
  });

  it("completes paths relative to the cwd; folders keep their slash", () => {
    const project = projectIds()[0];
    expect(completePath("/", "proj").word).toBe("projects/");
    expect(completePath("/", "~/proj").word).toBe("~/projects/");
    expect(completePath("/projects/", "../bl").word).toBe("../blog/");
    expect(completePath("/projects/", project).word).toBe(`${project}.md `);
    expect(completePath("/", `projects/${project}`).word).toBe(`projects/${project}.md `);
  });

  it("offers only folders to cd", () => {
    expect(completePath("/", "", "dir").matches).toEqual(["experience/", "projects/", "blog/"]);
  });
});

describe("completeFirstArg", () => {
  it("completes the first argument from the options", () => {
    expect(completeFirstArg(["--e"], ["--enable", "--disable"])).toEqual({ word: "--enable ", matches: [] });
    expect(completeFirstArg(["--"], ["--enable", "--disable"])).toEqual({ word: "--", matches: ["--enable", "--disable"] });
  });

  it("leaves later arguments as they are", () => {
    expect(completeFirstArg(["--enable", "--d"], ["--enable", "--disable"])).toEqual({ word: "--d", matches: [] });
  });
});
