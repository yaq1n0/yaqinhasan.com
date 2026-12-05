import { describe, it, expect } from "vitest";
import { completePath, completeWord, cwdForRoute, findNode, listNode, lookup, nodeName, parseArgs, promptPath, resolvePath, treeLines } from "./shell";
import { siteFiles, siteFolders, siteTree, walkTree } from "./tree";
import { experienceIds, postSlugs, projectIds } from "./models";

const project = projectIds()[0];

describe("shell paths", () => {
  it.each([
    ["/", "projects", "/projects"],
    ["/", "~/projects/", "/projects"],
    ["/projects/", "..", "/"],
    ["/projects/", "../blog", "/blog"],
    ["/projects/", "~", "/"],
    ["/projects/", "/", "/"],
    ["/projects/", ".", "/projects"],
    ["/projects/", `./${project}.md`, `/projects/${project}.md`]
  ])("resolves %s + %s → %s", (cwd, arg, path) => {
    expect(resolvePath(cwd, arg)).toBe(path);
  });

  it("stays at the root when climbing above it, as a shell does", () => {
    expect(resolvePath("/", "..")).toBe("/");
    expect(resolvePath("/", "../..")).toBe("/");
    expect(resolvePath("/projects/", "../../..")).toBe("/");
    expect(resolvePath("/", "../projects")).toBe("/projects");
    expect(lookup("/", "../..")?.path).toBe("/");
  });

  it("finds folders with or without the trailing slash, and every file", () => {
    expect(findNode("/projects")?.kind).toBe("dir");
    expect(findNode("/projects/")?.kind).toBe("dir");
    for (const file of siteFiles()) expect(lookup("/", file.path)?.path).toBe(file.path);
    expect(lookup("/", "nope.md")).toBeUndefined();
  });

  it("names nodes and prompts like a shell", () => {
    expect(nodeName(siteTree())).toBe("~");
    expect(nodeName(findNode("/projects")!)).toBe("projects/");
    expect(nodeName(findNode("/cv.json")!)).toBe("cv.json");
    expect(promptPath("/")).toBe("~");
    expect(promptPath("/projects/")).toBe("~/projects");
  });
});

describe("cwd from the route", () => {
  it("is a file page's folder", () => {
    expect(cwdForRoute(`/experience/${experienceIds()[0]}`)).toBe("/experience/");
    expect(cwdForRoute(`/projects/${projectIds()[0]}`)).toBe("/projects/");
    expect(cwdForRoute(`/PROJECTS/${projectIds()[0].toLowerCase()}/`)).toBe("/projects/");
    expect(cwdForRoute(`/blog/${postSlugs()[0]}`)).toBe("/blog/");
    for (const file of siteFiles().filter((f) => f.route && f.path.split("/").length > 2))
      expect(cwdForRoute(file.route!)).toBe(file.path.slice(0, file.path.lastIndexOf("/") + 1));
  });

  it("is a folder page's own folder, with or without a trailing slash", () => {
    for (const dir of siteFolders()) {
      expect(cwdForRoute(dir.route)).toBe(dir.path);
      expect(cwdForRoute(`${dir.route}/`)).toBe(dir.path);
    }
  });

  it("is ~ for home, /cv and anything outside the tree", () => {
    for (const route of ["/", "/cv", "/nope", "/projects/nope", ""]) expect(cwdForRoute(route)).toBe("/");
  });
});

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

describe("ls and tree", () => {
  it("lists the root from the tree", () => {
    expect(listNode(siteTree())).toEqual(siteTree().children.map(nodeName));
    expect(listNode(siteTree())).toContain("projects/");
  });

  it("draws every node once", () => {
    const lines = treeLines(siteTree());
    expect(lines[0]).toBe("~");
    expect(lines).toHaveLength(walkTree().length);
    expect(lines.at(-1)).toMatch(/^ {4}└── /);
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
