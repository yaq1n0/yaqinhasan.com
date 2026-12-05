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
  const go = { route: vi.fn(), url: vi.fn() } satisfies Navigator;
  const commands = createFileCommands(addOutput, cwd, go);
  const run = (line: string) => {
    const [name, ...args] = line.split(" ");
    commands.find((c) => c.name === name)!.execute(args);
  };
  return { out, cwd, go, run };
};

describe("cd", () => {
  it.each([
    ["../projects", "/projects"],
    ["~/experience/", "/experience"],
    ["../blog", "/blog"],
    ["~", "/"],
    ["/", "/"],
    ["../..", "/"]
  ])("cd %s from ~/blog shows %s (the cwd follows the page)", (arg, route) => {
    const t = setup("/blog/");
    t.run(`cd ${arg}`);
    expect(t.go.route).toHaveBeenCalledWith(route);
    // Only the router moves the cwd
    expect(t.cwd.value).toBe("/blog/");
  });

  it("cd .. and cd ../.. at ~ stay at ~", () => {
    const t = setup();
    t.run("cd ..");
    t.run("cd ../..");
    expect(t.go.route).toHaveBeenNthCalledWith(1, "/");
    expect(t.go.route).toHaveBeenNthCalledWith(2, "/");
    expect(t.out).toEqual([]);
  });

  it("cd projects from home shows /projects", () => {
    const t = setup();
    t.run("cd projects");
    expect(t.go.route).toHaveBeenCalledWith("/projects");
  });

  it("goes home with no argument, and refuses files and missing paths", () => {
    const t = setup("/blog/");
    t.run("cd");
    expect(t.go.route).toHaveBeenLastCalledWith("/");
    t.run("cd cv.json");
    t.run("cd nope");
    expect(t.go.route).toHaveBeenCalledTimes(1);
    expect(t.out.map(([type]) => type)).toEqual(["error", "error"]);
  });
});

describe("pwd", () => {
  it("prints the cwd as the prompt shows it", () => {
    for (const [cwd, shown] of [
      ["/", "~"],
      ["/projects/", "~/projects"]
    ]) {
      const t = setup(cwd);
      t.run("pwd");
      expect(t.out).toEqual([["output", shown]]);
    }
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

  it("opens a folder's page", () => {
    const t = setup();
    t.run("open projects");
    expect(t.go.route).toHaveBeenCalledWith("/projects");
    expect(openTarget(findNode("/")!)).toEqual({ kind: "route", href: "/" });
  });
});

describe("ls -l", () => {
  it("prints one line per entry", () => {
    const t = setup();
    t.run("ls -l projects");
    expect(t.out).toHaveLength(projectIds().length);
    expect(String(t.out[0][1])).toMatch(new RegExp(`^${projectIds()[0]}\\.md\\s+\\S.*$`));
  });

  it("accepts -a, -la and -al (no hidden files: -a changes nothing)", () => {
    const long = setup();
    long.run("ls -l projects");
    for (const flags of ["-la", "-al", "-l -a"]) {
      const t = setup();
      t.run(`ls ${flags} projects`);
      expect(t.out).toEqual(long.out);
    }
    const plain = setup();
    plain.run("ls projects");
    const all = setup();
    all.run("ls -a projects");
    expect(all.out).toEqual(plain.out);
  });

  it("rejects unknown flags like a shell", () => {
    const t = setup();
    t.run("ls -x");
    t.run("ls --long");
    expect(t.out).toEqual([
      ["error", "ls: invalid option -- 'x'"],
      ["dim", "usage: ls [-al] [path]"],
      ["error", "ls: unrecognized option '--long'"],
      ["dim", "usage: ls [-al] [path]"]
    ]);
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
