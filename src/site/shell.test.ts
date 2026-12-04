import { describe, it, expect } from "vitest";
import { completePath, completeWord, findNode, listNode, lookup, nodeName, promptPath, pwdPath, resolvePath, treeLines } from "./shell";
import { siteFiles, siteTree, walkTree } from "./tree";
import { projectIds } from "./models";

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

  it("refuses to climb above the root", () => {
    expect(resolvePath("/", "..")).toBeNull();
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
    expect(nodeName(findNode("/cv.md")!)).toBe("cv.md");
    expect(promptPath("/")).toBe("~");
    expect(promptPath("/projects/")).toBe("~/projects");
    expect(pwdPath("/projects/")).toBe("/projects");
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
    expect(completeWord("cv.", ["cv.md", "cv.json", "cv.pdf"]).word).toBe("cv.");
    expect(completeWord("x", ["theme"])).toEqual({ word: "x", matches: [] });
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
