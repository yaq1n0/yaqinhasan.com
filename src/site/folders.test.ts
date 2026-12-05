/**
 * Folder pages (/experience, /projects, /blog): routed from siteTree() folders, listing the folder's
 * files from the same models as home, and listed `ls -l` style in the agent view.
 */
import { describe, it, expect } from "vitest";
import { siteFiles, siteFolders, siteTree } from "./tree";
import { experienceModel, folderDescription, homeModel, type FolderModel } from "./models";
import { dirPage, isRoute, longListing, nodeName } from "./shell";
import { dirRoute, dirs, routes, sectionForRoute, sections } from "./paths";
import { routes as routerRoutes } from "../router";

const hrefs = (model: FolderModel): string[] => model.items.map((i) => i.href ?? "");

describe("folder nodes", () => {
  it("gives every top-level folder a page, titled by its home section", () => {
    expect(siteFolders().map((d) => [d.path, d.route, d.title])).toEqual([
      ["/experience/", "/experience", "Experience"],
      ["/projects/", "/projects", "Projects"],
      ["/blog/", "/blog", "Writing"]
    ]);
    for (const s of sections) if ("dir" in s) expect(siteFolders().find((d) => d.path === s.dir)?.title).toBe(s.label);
  });

  it("adds no file: folders are pages, not files", () => {
    expect(siteFiles().some((f) => f.path.endsWith("/"))).toBe(false);
    expect(siteFiles().map((f) => f.route)).not.toContain("/projects");
  });

  it.each(siteFolders())("$route lists exactly its folder's files, in tree order, each linking to its page", (dir) => {
    const model = dir.model!();
    expect(hrefs(model)).toEqual(dir.children.map((c) => c.route));
  });

  it("keeps the root without a page of its own (home is index.md's)", () => {
    expect(siteTree().route).toBeUndefined();
    expect(dirPage(siteTree())).toBe(routes.home);
    expect(dirRoute(dirs.root)).toBe(routes.home);
  });
});

describe("folder models", () => {
  const home = homeModel();
  const folder = (path: string) => siteFolders().find((d) => d.path === path)!.model!();

  it("/experience: home's entries, each role with its full CV bullets (as its own page shows)", () => {
    const model = folder(dirs.experience);
    if (model.kind !== "experience") throw new Error("not experience");
    expect(model.items.map((item) => ({ ...item, bullets: undefined }))).toEqual(home.experience.map((item) => ({ ...item, bullets: undefined })));
    for (const item of model.items) {
      const page = experienceModel(item.href.slice(dirs.experience.length))!;
      expect(item.bullets).toEqual(page.kind === "role" ? page.bullets : []);
    }
    expect(model.items.some((i) => i.bullets.length > 0)).toBe(true);
  });

  it("/projects: featured then more, together", () => {
    const model = folder(dirs.projects);
    expect(model.kind).toBe("projects");
    expect(model.items).toEqual([...home.projects.featured, ...home.projects.more]);
  });

  it("/blog: every post with its date and summary", () => {
    const model = folder(dirs.blog);
    if (model.kind !== "posts") throw new Error("not posts");
    expect(model.items).toEqual(home.posts);
    for (const post of model.items) expect(post.date && post.description).toBeTruthy();
  });
});

describe("folder routes", () => {
  it.each(siteFolders())("routes $route to the folder page with its model, path and title", (dir) => {
    const record = routerRoutes.find((r) => r.path === dir.route);
    expect(record).toBeDefined();
    expect((record!.component as { __name?: string }).__name).toBe("FolderPage");
    const props = (record!.props as () => Record<string, unknown>)();
    expect(props).toEqual({ model: dir.model!(), dir: dir.path, title: dir.title });
  });

  it("has no redirects left", () => {
    expect(routerRoutes.some((r) => "redirect" in r && r.redirect)).toBe(false);
  });

  it("treats folder routes as in-app pages, under their home section", () => {
    for (const dir of siteFolders()) {
      expect(isRoute(dir.route)).toBe(true);
      const section = sectionForRoute(dir.route);
      expect(section && "dir" in section && section.dir).toBe(dir.path);
    }
    expect(sectionForRoute(routes.cv)).toBeUndefined();
  });
});

describe("folder meta descriptions", () => {
  it.each(siteFolders())("$route: its title, then its entries' names, at most 160 characters", (dir) => {
    const { description } = dir.model!();
    expect(description.startsWith(`${dir.title}: `)).toBe(true);
    expect(description.length).toBeLessThanOrEqual(160);
  });

  it("cuts at a whole name", () => {
    const names = Array.from({ length: 40 }, (_, i) => `name${i}`);
    const text = folderDescription(dirs.projects, names);
    expect(text.length).toBeLessThanOrEqual(160);
    expect(text).toMatch(/^Projects: name0, name1, .*name\d+, …$/);
    expect(folderDescription(dirs.blog, ["One post"])).toBe("Writing: One post");
  });
});

describe("ls -l listing", () => {
  it.each(siteFolders())("lists $path: one line per entry with its name, title and page", (dir) => {
    const lines = longListing(dir.children);
    expect(lines).toHaveLength(dir.children.length);
    dir.children.forEach((child, i) => {
      expect(lines[i].startsWith(`${nodeName(child)}  `)).toBe(true);
      expect(lines[i]).toContain(`  ${child.title}  `);
      expect(lines[i].endsWith(`  ${child.route}`)).toBe(true);
    });
  });

  it("aligns its columns", () => {
    const lines = longListing(siteFolders()[0].children);
    const routeCol = (l: string) => l.lastIndexOf("  /") + 2;
    expect(new Set(lines.map(routeCol)).size).toBe(1);
  });

  it("marks entries without a page and is byte-stable", () => {
    const root = siteTree().children;
    const lines = longListing(root);
    expect(lines.find((l) => l.startsWith("cv.json"))).toMatch(/^cv\.json\s+CV as JSON Resume\s+-$/);
    expect(lines.find((l) => l.startsWith("projects/"))).toMatch(/^projects\/\s+Projects\s+\/projects$/);
    expect(longListing(root)).toEqual(lines);
  });
});
