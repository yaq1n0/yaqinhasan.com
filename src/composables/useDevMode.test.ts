import { describe, it, expect, beforeEach, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { mount } from "@vue/test-utils";

// useDevMode keeps module state, so each test loads it fresh after seeding storage.
beforeEach(() => {
  sessionStorage.clear();
  document.documentElement.classList.remove("dev-mode");
  vi.resetModules();
});

const load = async () => (await import("@/composables/useDevMode")).useDevMode;

describe("useDevMode", () => {
  it("reads the stored flag and mirrors it as html.dev-mode", async () => {
    sessionStorage.setItem("devMode", "true");
    const { isDevMode } = (await load())();
    expect(isDevMode.value).toBe(true);
    expect(document.documentElement.classList.contains("dev-mode")).toBe(true);

    isDevMode.value = false;
    await nextTick();
    expect(document.documentElement.classList.contains("dev-mode")).toBe(false);
  });

  it("shares one value between callers", async () => {
    const useDevMode = await load();
    const a = useDevMode();
    const b = useDevMode();
    a.isDevMode.value = true;
    expect(b.isDevMode.value).toBe(true);
  });

  it("shows dev mode only once the calling component has mounted, so hydration matches the prerender", async () => {
    sessionStorage.setItem("devMode", "true");
    const useDevMode = await load();
    const seen: boolean[] = [];
    const Probe = defineComponent({
      setup() {
        const { shown } = useDevMode();
        return () => {
          seen.push(shown.value);
          return h("p", shown.value ? "dev" : "");
        };
      }
    });
    const wrapper = mount(Probe);
    await nextTick();
    expect(seen[0]).toBe(false); // the first render, the one hydration compares
    expect(wrapper.text()).toBe("dev");

    useDevMode().isDevMode.value = false;
    await nextTick();
    expect(wrapper.text()).toBe("");
  });
});
