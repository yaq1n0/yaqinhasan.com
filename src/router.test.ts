import { describe, it, expect } from "vitest";
import { routeRecords } from "@/router";
import { siteFiles, siteFolders } from "@/site/tree";
import { cvPageModel } from "@/site/models";
import { routes } from "@/site/paths";

const record = (path: string) => routeRecords.find((r) => r.path === path);
const componentName = (path: string) => (record(path)?.component as { __name?: string } | undefined)?.__name;
const props = (path: string) => (record(path)!.props as () => Record<string, unknown>)();

describe("file routes", () => {
  it.each(siteFiles().filter((f) => f.route))("routes $route to its page with its model and file path", (file) => {
    expect(props(file.route!)).toEqual({ model: file.model!(), file: file.path });
  });

  it("routes /cv to the CV page with the CV page's model", () => {
    expect(componentName(routes.cv)).toBe("CVPage");
    expect(props(routes.cv)).toEqual({ model: cvPageModel(), file: "/cv.json" });
  });
});

describe("folder routes", () => {
  it.each(siteFolders())("routes $route to the folder page with its model, path and title", (dir) => {
    expect(componentName(dir.route)).toBe("FolderPage");
    expect(props(dir.route)).toEqual({ model: dir.model!(), dir: dir.path, title: dir.title });
  });
});

describe("unknown paths", () => {
  it("fall through to the not-found page", () => {
    expect(routeRecords.at(-1)).toMatchObject({ path: "/:pathMatch(.*)*", name: "not-found" });
    expect((routeRecords.at(-1)?.component as { __name?: string }).__name).toBe("NotFoundPage");
  });
});
