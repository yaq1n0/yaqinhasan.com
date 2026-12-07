/**
 * The storage contract: the keys and formats the site keeps in the visitor's browser. A returning
 * visitor's stored choices must keep working, so these are spelled out literally here rather than
 * read from the code under test. Change them only on purpose (with a migration).
 *
 * localStorage:   theme          {"palette","mode"} as JSON
 *                 theme-vars     {"v":2,"palette","vars"} as JSON (read by the inline script in index.html)
 *                 view           "agent" (anything else is the human view)
 *                 terminal-width a whole number of px, as a string
 * sessionStorage: devMode        "true" / "false"
 *
 * Every composable keeps module state, so each test loads fresh modules after seeding storage.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});

/** Calls a composable inside a component's setup, with a router, and returns what it returned */
async function inSetup<T>(use: () => T): Promise<T> {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/", component: { render: () => null } }] });
  await router.push("/");
  let result!: T;
  mount(
    defineComponent({
      setup() {
        result = use();
        return () => h("div");
      }
    }),
    { global: { plugins: [router] } }
  );
  return result;
}

describe("storage contract", () => {
  it("theme: reads and writes {palette, mode} as JSON under `theme`", async () => {
    localStorage.setItem("theme", JSON.stringify({ palette: "kyoto-dusk", mode: "dark" }));
    const { useTheme } = await import("@/theme/useTheme");
    const theme = useTheme();
    expect(theme.state.value).toEqual({ palette: "kyoto-dusk", mode: "dark" });

    theme.setPalette("shrine-gate");
    theme.setMode("light");
    await nextTick();
    expect(localStorage.getItem("theme")).toBe('{"palette":"shrine-gate","mode":"light"}');
  });

  it("theme-vars: caches {v: 2, palette, vars} for a palette, and nothing for neutral", async () => {
    const { useTheme } = await import("@/theme/useTheme");
    const theme = useTheme();
    theme.setPalette("shrine-gate");
    await nextTick();
    const cached = JSON.parse(localStorage.getItem("theme-vars")!);
    expect(Object.keys(cached)).toEqual(["v", "palette", "vars"]);
    expect(cached.v).toBe(2);
    expect(cached.palette).toBe("shrine-gate");
    expect(Object.keys(cached.vars).sort()).toEqual(["--accent", "--bg", "--ink", "--joke", "--mute", "--rule", "--surface"]);

    theme.setPalette("neutral");
    await nextTick();
    expect(localStorage.getItem("theme-vars")).toBeNull();
  });

  it('view: "agent" under `view` restores the agent view, and choosing a view stores it', async () => {
    localStorage.setItem("view", "agent");
    const { useView } = await import("@/composables/useView");
    const { view, restore } = await inSetup(useView);
    restore();
    expect(view.value).toBe("agent");

    view.value = "human";
    await nextTick();
    expect(localStorage.getItem("view")).toBe("human");
    view.value = "agent";
    await nextTick();
    expect(localStorage.getItem("view")).toBe("agent");
  });

  it("terminal-width: a whole number of px, as a string", async () => {
    window.innerWidth = 1280;
    localStorage.setItem("terminal-width", "500");
    const { useTui } = await import("@/terminal/useTui");
    const tui = useTui();
    tui.send("close"); // first use reads the stored width
    expect(tui.paneWidth.value).toBe(500);

    tui.setWidth(432.4);
    expect(localStorage.getItem("terminal-width")).toBe("432");
  });

  it('devMode: "true" / "false" in sessionStorage', async () => {
    sessionStorage.setItem("devMode", "true");
    const { useDevMode } = await import("@/composables/useDevMode");
    const { isDevMode } = useDevMode();
    expect(isDevMode.value).toBe(true);

    isDevMode.value = false;
    await nextTick();
    expect(sessionStorage.getItem("devMode")).toBe("false");
    isDevMode.value = true;
    await nextTick();
    expect(sessionStorage.getItem("devMode")).toBe("true");
  });
});
