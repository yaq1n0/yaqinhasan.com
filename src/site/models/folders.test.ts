/**
 * Folder pages (/experience, /projects, /blog): siteTree() folders, listing the folder's files from
 * the same models as home, and listed `ls -l` style in the agent view. Their routes: src/router.test.ts.
 */
import { describe, it, expect } from "vitest";
import { siteFiles, siteFolders, siteTree } from "@/site/tree";
import { dirPage, isRoute, longListing, nodeName } from "@/site/shell";
import { dirRoute, dirs, routes, sections } from "@/site/paths";
import { folderDescription, type FolderModel } from "./folders";
import { homeModel } from "./home";
import { experienceModel } from "./pages";

const hrefs = (model: FolderModel): string[] => model.items.map((i) => i.href ?? "");

describe("folder nodes", () => {
  it("gives every top-level folder a page, titled by its home section", () => {
    expect(siteFolders().map((d) => [d.path, d.route, d.title])).toEqual([
      ["/experience/", "/experience", "Experience"],
      ["/projects/", "/projects", "Projects"],
      ["/blog/", "/blog", "Blog"]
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

  it("keeps the root without a page of its own (home is llms.txt's)", () => {
    expect(siteTree().route).toBeUndefined();
    expect(dirPage(siteTree())).toBe(routes.home);
    expect(dirRoute(dirs.root)).toBe(routes.home);
  });
});

describe("folder models", () => {
  const home = homeModel();
  const folder = (path: string) => siteFolders().find((d) => d.path === path)!.model!();

  it("/experience: home's entries, each with an overview of its page (focus, stack, a headline and a count of its bullets)", () => {
    const model = folder(dirs.experience);
    if (model.kind !== "experience") throw new Error("not experience");
    const homeFields = (item: object) => Object.fromEntries(Object.entries(item).filter(([k]) => !["focus", "stack", "headline", "more"].includes(k)));
    expect(model.items.map(homeFields)).toEqual(home.experience.map(homeFields));
    for (const item of model.items) {
      const page = experienceModel(item.href.slice(dirs.experience.length))!;
      if (page.kind === "role") {
        expect(item.focus).toEqual(page.focus);
        expect(item.stack).toEqual(page.stack);
        expect(item.headline).toBeTruthy();
        expect(item.more).toBe(`${page.bullets.length} highlights`);
      } else {
        expect([item.focus, item.stack, item.headline]).toEqual([[], [], undefined]);
        expect(item.more).toBe(`${page.courses.length} highlight courses`);
      }
    }
    expect(model.items.every((i) => i.focus.length <= 4)).toBe(true);
  });

  it("/projects: featured then more, together", () => {
    const model = folder(dirs.projects);
    expect(model.kind).toBe("projects");
    expect(model.items).toEqual([...home.projects.featured, ...home.projects.more]);
  });

  it("/projects: dev mode's joke projects are home's, kept apart from the list and the description", () => {
    const model = folder(dirs.projects);
    if (model.kind !== "projects") throw new Error("not projects");
    expect(model.joke).toEqual(home.projects.joke);
    expect(model.joke.length).toBeGreaterThan(0);
    for (const joke of model.joke) {
      expect(model.items.map((i) => i.name)).not.toContain(joke.name);
      expect(model.description).not.toContain(joke.name);
    }
  });

  it("/blog: every post with its date and summary", () => {
    const model = folder(dirs.blog);
    if (model.kind !== "posts") throw new Error("not posts");
    expect(model.items).toEqual(home.posts);
    for (const post of model.items) expect(post.date && post.description).toBeTruthy();
  });
});

describe("folder pages in the app", () => {
  it("treats folder routes as in-app pages", () => {
    for (const dir of siteFolders()) expect(isRoute(dir.route)).toBe(true);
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
    expect(folderDescription(dirs.blog, ["One post"])).toBe("Blog: One post");
  });
});

describe("ls -l listing", () => {
  it.each(siteFolders())("lists $path: one line per entry with its name and title", (dir) => {
    const lines = longListing(dir.children);
    expect(lines).toHaveLength(dir.children.length);
    dir.children.forEach((child, i) => {
      expect(lines[i].startsWith(`${nodeName(child)}  `)).toBe(true);
      expect(lines[i].endsWith(`  ${child.title}`)).toBe(true);
    });
  });

  it("aligns its columns", () => {
    const dir = siteFolders()[0];
    const lines = longListing(dir.children);
    const titleCol = (l: string, i: number) => l.lastIndexOf(dir.children[i].title ?? "");
    expect(new Set(lines.map(titleCol)).size).toBe(1);
  });

  it("is byte-stable", () => {
    const root = siteTree().children;
    const lines = longListing(root);
    expect(lines.find((l) => l.startsWith("cv.json"))).toMatch(/^cv\.json\s+CV as JSON Resume$/);
    expect(lines.find((l) => l.startsWith("projects/"))).toMatch(/^projects\/\s+Projects$/);
    expect(longListing(root)).toEqual(lines);
  });
});
