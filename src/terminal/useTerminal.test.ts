import { describe, it, expect, beforeEach, vi } from "vitest";
import { defineComponent, h, nextTick, ref } from "vue";
import { mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import type { OutputLine } from "./commands/command";

// useTerminal shares the site's module state (TUI mode, dev mode, theme): each test loads it fresh.
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});

/** A terminal at `path`, as TerminalPane.vue sets it up */
async function terminalAt(path = "/") {
  const { useTerminal } = await import("./useTerminal");
  const page = { render: () => null };
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: page },
      { path: "/projects", component: page },
      { path: "/blog", component: page }
    ]
  });
  await router.push(path);
  let terminal!: ReturnType<typeof useTerminal>;
  mount(
    defineComponent({
      setup() {
        terminal = useTerminal(ref(null));
        return () => h("div");
      }
    }),
    { global: { plugins: [router] } }
  );
  return { terminal, router };
}

/** The output as text, one string per line; a command line keeps its prompt */
const text = (lines: OutputLine[]) =>
  lines.map((l) => (l.prompt ? `${l.prompt} ` : "") + l.parts.map((p) => (typeof p === "string" ? p : p.text)).join(l.row ? "|" : ""));

describe("useTerminal", () => {
  it("echoes each line under its prompt, and points an unknown command to help", async () => {
    const { terminal } = await terminalAt();
    terminal.run("  ");
    terminal.run("Nope arg");
    expect(text(terminal.lines.value)).toEqual(["guest@yaqin:~$   ", "guest@yaqin:~$ Nope arg", "Nope: command not found", "Type 'help' for commands"]);
    expect(terminal.lines.value[2].type).toBe("error");
  });

  it("finds commands by name or alias, in any case", async () => {
    const { terminal } = await terminalAt();
    terminal.run("ECHO hello   world");
    terminal.run("man echo");
    expect(text(terminal.lines.value).slice(1)).toEqual(["hello world", "guest@yaqin:~$ man echo", "echo|Print arguments"]);
  });

  it("help lists every group's commands, its own included", async () => {
    const { terminal } = await terminalAt();
    terminal.run("help");
    const out = text(terminal.lines.value);
    for (const name of ["ls", "theme", "fullscreen", "exit", "whoami", "help (man, ?)", "dev"]) expect(out.some((l) => l.startsWith(`  ${name}|`))).toBe(true);
  });

  it("clear empties the output", async () => {
    const { terminal } = await terminalAt();
    terminal.run("pwd");
    terminal.run("clear");
    expect(terminal.lines.value).toEqual([]);
  });

  it("the prompt follows the page shown, and dev mode", async () => {
    const { terminal, router } = await terminalAt("/projects");
    expect(terminal.identity.value).toBe("guest@yaqin:~/projects");
    terminal.run("dev --enable");
    expect(terminal.prompt.value).toBe("dev@yaqin:~/projects$");
    terminal.run("cd ../blog");
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe("/blog"));
    await nextTick();
    expect(terminal.prompt.value).toBe("dev@yaqin:~/blog$");
  });

  it("browses the history: up to the oldest, down past the newest to a blank line", async () => {
    const { terminal } = await terminalAt();
    expect(terminal.browse("up")).toBe("");
    terminal.run(" pwd ");
    terminal.run("");
    terminal.run("whoami");
    expect(terminal.browse("up")).toBe("whoami");
    expect(terminal.browse("up")).toBe("pwd");
    expect(terminal.browse("up")).toBe("pwd");
    expect(terminal.browse("down")).toBe("whoami");
    expect(terminal.browse("down")).toBe("");
    expect(terminal.browse("down")).toBe("");
    expect(terminal.browse("up")).toBe("whoami");
  });

  it("Tab completes one match in place, and lists several under the line as typed", async () => {
    const { terminal } = await terminalAt();
    expect(terminal.complete("wh")).toBe("whoami ");
    expect(terminal.lines.value).toEqual([]);
    expect(terminal.complete("zz")).toBe("zz");
    expect(terminal.complete("")).toBe("");
    expect(terminal.complete("c")).toBe("c");
    expect(text(terminal.lines.value)).toEqual(["guest@yaqin:~$ c", "clear  cd  cat"]);
  });
});
