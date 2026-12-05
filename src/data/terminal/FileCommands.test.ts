import { describe, it, expect, vi } from "vitest";
import { ref } from "vue";
import { createFileCommands, openTarget, type Navigator } from "./FileCommands";
import type { AddOutputFn } from "./Command";
import { findNode } from "../../site/shell";
import { projectIds } from "../../site/models";

const setup = (start = "/") => {
  const out: [string, unknown][] = [];
  const addOutput: AddOutputFn = (type, content) => void out.push([type, content]);
  const cwd = ref(start);
  const go = { route: vi.fn(), agent: vi.fn(), url: vi.fn() } satisfies Navigator;
  const commands = createFileCommands(addOutput, cwd, go);
  const run = (line: string) => {
    const [name, ...args] = line.split(" ");
    commands.find((c) => c.name === name)!.execute(args);
  };
  return { out, cwd, go, run };
};

describe("cd", () => {
  it.each([
    ["../projects", "/projects/", "/projects"],
    ["~/experience/", "/experience/", "/experience"],
    ["../blog", "/blog/", "/blog"],
    ["~", "/", "/"],
    ["/", "/", "/"]
  ])("cd %s from ~/blog sets the cwd to %s and shows %s", (arg, cwd, route) => {
    const t = setup("/blog/");
    t.run(`cd ${arg}`);
    expect(t.cwd.value).toBe(cwd);
    expect(t.go.route).toHaveBeenCalledWith(route);
  });

  it("cd projects from home shows /projects", () => {
    const t = setup();
    t.run("cd projects");
    expect(t.go.route).toHaveBeenCalledWith("/projects");
  });

  it("goes home with no argument, and refuses files and missing paths", () => {
    const t = setup("/blog/");
    t.run("cd");
    expect(t.cwd.value).toBe("/");
    expect(t.go.route).toHaveBeenLastCalledWith("/");
    t.run("cd cv.md");
    t.run("cd nope");
    expect(t.cwd.value).toBe("/");
    expect(t.out.map(([type]) => type)).toEqual(["error", "error"]);
  });
});

describe("open", () => {
  it("needs a file's full name", () => {
    const t = setup("/projects/");
    t.run(`open ${projectIds()[0]}`);
    expect(t.go.route).not.toHaveBeenCalled();
    t.run(`open ${projectIds()[0]}.md`);
    expect(t.go.route).toHaveBeenCalledWith(`/projects/${projectIds()[0]}`);
  });

  it("opens a folder's page without moving the cwd", () => {
    const t = setup();
    t.run("open projects");
    expect(t.go.route).toHaveBeenCalledWith("/projects");
    expect(t.cwd.value).toBe("/");
    expect(openTarget(findNode("/")!)).toEqual({ kind: "route", href: "/" });
  });
});

describe("ls -l", () => {
  it("prints one line per entry", () => {
    const t = setup();
    t.run("ls -l projects");
    expect(t.out).toHaveLength(projectIds().length);
    expect(String(t.out[0][1])).toMatch(new RegExp(`^${projectIds()[0]}\\.md\\s+\\S.*\\s+/projects/${projectIds()[0]}$`));
  });

  it("accepts -l before or after the path, and alone for the cwd", () => {
    const before = setup();
    before.run("ls -l projects");
    const after = setup();
    after.run("ls projects -l");
    const here = setup("/projects/");
    here.run("ls -l");
    expect(after.out).toEqual(before.out);
    expect(here.out).toEqual(before.out);
  });
});
