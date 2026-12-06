import { describe, it, expect } from "vitest";
import { cwdForRoute, findNode, listNode, lookup, nodeName, promptPath, resolvePath, treeLines } from "./shell";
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
