import { describe, it, expect } from "vitest";
import { siteFiles, siteTree, walkTree } from "./tree";

describe("siteTree", () => {
  const nodes = walkTree(siteTree());

  it("has unique paths", () => {
    const paths = nodes.map((n) => n.path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("has unique routes", () => {
    const routes = siteFiles()
      .map((f) => f.route)
      .filter((r) => r !== undefined);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("puts every child under its directory", () => {
    for (const node of nodes) {
      if (node.kind !== "dir") continue;
      for (const child of node.children) expect(child.path.startsWith(node.path)).toBe(true);
    }
  });

  it.each(siteFiles().filter((f) => f.route !== undefined))("$path (route $route) resolves to a model", (file) => {
    expect(file.model).toBeDefined();
    expect(file.model?.()).toBeDefined();
  });

  it("lists the expected top-level files and folders", () => {
    expect(siteTree().children.filter((n) => n.kind === "file" && n.content && !n.route)).toEqual([]);
    expect(siteTree().children.map((n) => n.path)).toEqual(["/llms.txt", "/cv.json", "/cv.pdf", "/experience/", "/projects/", "/blog/"]);
  });

  it("serves cv.json with the same bytes the build writes", async () => {
    const { cvJsonText } = await import("./models");
    expect(
      siteFiles()
        .find((f) => f.path === "/cv.json")
        ?.content?.()
    ).toBe(cvJsonText());
  });
});
