import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mount, type VueWrapper } from "@vue/test-utils";
import { nextTick } from "vue";
import ThemeWheel from "./ThemeWheel.vue";
import { useTheme } from "@/theme/useTheme";
import { THEME_CONFIG } from "@/theme/ThemeConfig";
import { themeVars } from "@/theme/state";
import { WHEEL, wheelIndex } from "@/theme/wheel";

const { state: STATE_KEY, vars: VARS_KEY } = THEME_CONFIG.storageKeys;
const root = document.documentElement;
const bgOf = (palette: string) => themeVars({ palette, mode: "auto" })?.["--bg"] ?? "";
const stored = () => JSON.parse(localStorage.getItem(STATE_KEY)!);

let wrapper: VueWrapper;
const trigger = () => wrapper.get("button.twb").element as HTMLButtonElement;
const popover = () => document.body.querySelector<HTMLElement>(".tw");
const segs = () => [...document.body.querySelectorAll<SVGGElement>(".tw .seg")];
const seg = (slug: string) => segs()[wheelIndex(slug)];
const hint = () => document.body.querySelector(".tw-hint")?.textContent;
const name = () => document.body.querySelector(".tw-name")?.textContent;

const fire = async (el: EventTarget, event: Event) => {
  el.dispatchEvent(event);
  await nextTick();
};
const pointer = (type: string, pointerType = "mouse") => new PointerEvent(type, { bubbles: true, pointerType });
const key = (k: string) => new KeyboardEvent("keydown", { key: k, bubbles: true });
const open = async () => {
  await wrapper.get("button.twb").trigger("click");
  await nextTick();
};

beforeEach(async () => {
  localStorage.clear();
  const theme = useTheme();
  theme.endPreview();
  theme.setPalette("neutral");
  theme.setMode("auto");
  await nextTick();
  wrapper = mount(ThemeWheel, { attachTo: document.body });
});

afterEach(() => {
  wrapper.unmount();
  document.body.innerHTML = "";
});

describe("ThemeWheel", () => {
  it("renders only its trigger until opened", () => {
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(trigger().getAttribute("aria-label")).toBeTruthy();
    expect(popover()).toBeNull();
  });

  it("opens a radiogroup of every theme, the current one checked and focused", async () => {
    useTheme().setPalette("kyoto-dusk");
    await open();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    expect(popover()!.getAttribute("role")).toBe("dialog");
    expect(document.body.querySelector(".tw [role=radiogroup]")!.contains(segs()[0])).toBe(true);
    expect(document.body.querySelector(".tw svg")!.hasAttribute("role")).toBe(false);
    expect(segs()).toHaveLength(WHEEL.length);
    expect(segs().map((g) => g.getAttribute("aria-checked") === "true")).toEqual(WHEEL.map((t) => t.slug === "kyoto-dusk"));
    expect(segs().filter((g) => g.getAttribute("tabindex") === "0")).toEqual([seg("kyoto-dusk")]);
    expect(document.activeElement).toBe(seg("kyoto-dusk"));
    expect(name()).toBe("Kyoto dusk");
    expect(hint()).toBe("current theme");
    // The focused radio is announced already; a live caption would say it twice
    expect(document.body.querySelector(".tw-cap")!.hasAttribute("aria-live")).toBe(false);
  });

  it("previews on hover without saving, and reverts when the pointer leaves", async () => {
    await open();
    await fire(seg("low-tide"), pointer("pointerover"));
    expect(root.style.getPropertyValue("--bg")).toBe(bgOf("low-tide"));
    expect(stored().palette).toBe("neutral");
    expect(localStorage.getItem(VARS_KEY)).toBeNull();
    expect(seg("low-tide").classList.contains("hot")).toBe(true);
    expect(popover()!.classList.contains("browsing")).toBe(true);
    expect(name()).toBe("Low tide");
    expect(hint()).toBe("click to keep");

    await fire(document.body.querySelector(".tw [role=radiogroup]")!, new PointerEvent("pointerleave"));
    expect(root.style.getPropertyValue("--bg")).toBe("");
    expect(popover()!.classList.contains("browsing")).toBe(false);
    expect(name()).toBe("Neutral");
  });

  it("does not preview on touch", async () => {
    await open();
    await fire(seg("low-tide"), pointer("pointerover", "touch"));
    expect(root.style.getPropertyValue("--bg")).toBe("");
  });

  it("keeps a theme on click, and caches it for the next first paint", async () => {
    await open();
    await fire(seg("low-tide"), pointer("pointerover"));
    await fire(seg("low-tide"), new MouseEvent("click", { bubbles: true }));
    expect(stored().palette).toBe("low-tide");
    expect(JSON.parse(localStorage.getItem(VARS_KEY)!).palette).toBe("low-tide");
    expect(seg("low-tide").getAttribute("aria-checked")).toBe("true");
    expect(hint()).toBe("current theme");
    expect(popover()).not.toBeNull();
  });

  it("roves with the arrow keys, previewing; Enter keeps", async () => {
    await open();
    await fire(seg("neutral"), key("ArrowLeft"));
    const last = WHEEL[WHEEL.length - 1].slug;
    expect(document.activeElement).toBe(seg(last));
    expect(root.style.getPropertyValue("--bg")).toBe(bgOf(last));
    expect(hint()).toBe("Enter to keep");
    expect(seg(last).getAttribute("tabindex")).toBe("0");

    await fire(seg(last), key("ArrowRight"));
    await fire(seg("neutral"), key("ArrowDown"));
    const second = WHEEL[1].slug;
    expect(document.activeElement).toBe(seg(second));
    expect(stored().palette).toBe("neutral");

    await fire(seg(second), key("Enter"));
    expect(stored().palette).toBe(second);
  });

  it("Space keeps too", async () => {
    await open();
    await fire(seg("neutral"), key("ArrowUp"));
    await fire(document.activeElement!, key(" "));
    expect(stored().palette).toBe(WHEEL[WHEEL.length - 1].slug);
  });

  it("reverts a preview when focus leaves the wedges", async () => {
    await open();
    await fire(seg("neutral"), key("ArrowRight"));
    expect(root.style.getPropertyValue("--bg")).toBe(bgOf(WHEEL[1].slug));
    document.body.querySelector<HTMLButtonElement>(".tw-mode")!.focus();
    await nextTick();
    expect(root.style.getPropertyValue("--bg")).toBe("");
  });

  it("closes on Esc, reverting a preview and returning focus to the trigger", async () => {
    await open();
    await fire(seg("neutral"), key("ArrowRight"));
    expect(root.style.getPropertyValue("--bg")).not.toBe("");
    await fire(document, key("Escape"));
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(root.style.getPropertyValue("--bg")).toBe("");
    expect(document.activeElement).toBe(trigger());
    expect(stored().palette).toBe("neutral");
  });

  it("closes on a pointerdown outside, but not inside", async () => {
    await open();
    await fire(document.body.querySelector(".tw-name")!, pointer("pointerdown"));
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    await fire(document.body, pointer("pointerdown"));
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("closes when focus moves elsewhere on the page", async () => {
    const elsewhere = document.body.appendChild(document.createElement("button"));
    await open();
    elsewhere.focus();
    await nextTick();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("stays open when focus leaves for nowhere (a click on the popover's background)", async () => {
    await open();
    (document.activeElement as HTMLElement).blur();
    await nextTick();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
  });

  it("Shift+Tab from the wedges closes it onto the trigger; Tab from the hub closes it and moves on from the trigger", async () => {
    await open();
    const shiftTab = new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true });
    await fire(seg("neutral"), shiftTab);
    expect(shiftTab.defaultPrevented).toBe(true);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger());

    await open();
    const hub = document.body.querySelector<HTMLButtonElement>(".tw-mode")!;
    hub.focus();
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    await fire(hub, tab);
    expect(tab.defaultPrevented).toBe(false);
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger());
  });

  it("closes when a scroll moves the trigger, not when it stays put", async () => {
    let top = 100;
    trigger().getBoundingClientRect = () => ({ left: 10, top, right: 42, bottom: top + 32, width: 32, height: 32, x: 10, y: top, toJSON: () => ({}) });
    await open();
    await fire(window, new Event("scroll"));
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    top = 40;
    await fire(window, new Event("scroll"));
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("toggles from the trigger", async () => {
    await open();
    await open();
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
  });

  it("cycles the mode from the hub, keeping it", async () => {
    await open();
    const hub = document.body.querySelector<HTMLButtonElement>(".tw-mode")!;
    expect(hub.textContent!.trim()).toBe("auto");
    for (const mode of ["light", "dark", "auto"]) {
      await fire(hub, new MouseEvent("click", { bubbles: true }));
      expect(stored().mode).toBe(mode);
      expect(root.getAttribute("data-mode")).toBe(mode);
      expect(hub.textContent!.trim()).toBe(mode);
    }
  });
});
