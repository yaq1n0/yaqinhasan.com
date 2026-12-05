import { describe, it, expect } from "vitest";
import { generatedFile, siteFiles, siteTree, walkTree } from "./tree";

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

  it("generates every file with content at its path, with its media type (the dev server serves these)", () => {
    for (const file of siteFiles().filter((f) => f.content)) expect(generatedFile(file.path)?.body).toBe(file.content?.());
    expect(generatedFile("/llms.txt")?.type).toBe("text/plain; charset=utf-8");
    expect(generatedFile("/cv.json")?.type).toBe("application/json; charset=utf-8");
    const md = siteFiles().find((f) => f.path.endsWith(".md"));
    expect(generatedFile(md!.path)?.type).toBe("text/markdown; charset=utf-8");
  });

  it("generates nothing for cv.pdf, folders, pages or unknown paths", () => {
    for (const path of ["/cv.pdf", "/projects/", "/projects", "/cv", "/", "/nope.md", "/projects/nope.md"]) expect(generatedFile(path)).toBeUndefined();
  });
});
