import { readFileSync } from "fs";
import { join } from "path";
import { describe, it, expect, beforeEach } from "vitest";
import { THEME_CONFIG } from "./ThemeConfig";
import { findPalette } from "./palettes";
import { paletteVars } from "./tokens";
import { DEFAULT_THEME, applyTheme, cacheVars, nextMode, parseThemeState, serializeThemeState, themeVars } from "./state";

const { state: STATE_KEY, vars: VARS_KEY } = THEME_CONFIG.storageKeys;

describe("parseThemeState", () => {
  it("defaults to neutral, auto", () => {
    expect(DEFAULT_THEME).toEqual({ palette: "neutral", mode: "auto" });
    expect(parseThemeState(null)).toEqual(DEFAULT_THEME);
    expect(parseThemeState("")).toEqual(DEFAULT_THEME);
  });

  it("reads what it writes", () => {
    const state = { palette: "kyoto-dusk", mode: "dark" } as const;
    expect(parseThemeState(serializeThemeState(state))).toEqual(state);
  });

  it("migrates old theme ids to neutral, keeping their mode", () => {
    expect(parseThemeState("default-dark")).toEqual({ palette: "neutral", mode: "dark" });
    expect(parseThemeState("futuristic-light")).toEqual({ palette: "neutral", mode: "light" });
    expect(parseThemeState("pastel-dark")).toEqual({ palette: "neutral", mode: "dark" });
    // The old inline script tried JSON.parse first, so a JSON-quoted id is possible too.
    expect(parseThemeState('"default-light"')).toEqual({ palette: "neutral", mode: "light" });
  });

  it("falls back per field on unknown values", () => {
    expect(parseThemeState('{"palette":"no-such-palette","mode":"dark"}')).toEqual({ palette: "neutral", mode: "dark" });
    expect(parseThemeState('{"palette":"moss-light","mode":"sepia"}')).toEqual({ palette: "moss-light", mode: "auto" });
    expect(parseThemeState("{not json")).toEqual(DEFAULT_THEME);
    expect(parseThemeState("42")).toEqual(DEFAULT_THEME);
    expect(parseThemeState("null")).toEqual(DEFAULT_THEME);
  });
});

describe("applyTheme", () => {
  const root = () => document.documentElement;

  beforeEach(() => {
    localStorage.clear();
    root().removeAttribute("style");
    root().removeAttribute("data-mode");
  });

  it("sets a palette's variables as light-dark() and caches them, tagged with the format and palette", () => {
    applyTheme({ palette: "shrine-gate", mode: "auto" }, root(), localStorage);
    const vars = paletteVars(findPalette("shrine-gate")!);
    for (const token of THEME_CONFIG.tokens) expect(root().style.getPropertyValue(token)).toBe(vars[token]);
    expect(JSON.parse(localStorage.getItem(VARS_KEY)!)).toEqual({ v: THEME_CONFIG.varsVersion, palette: "shrine-gate", vars });
    expect(root().getAttribute("data-mode")).toBe("auto");
    expect(root().style.getPropertyValue("color-scheme")).toBe("light dark");
  });

  it("neutral clears the inline variables and the cache", () => {
    applyTheme({ palette: "shrine-gate", mode: "dark" }, root(), localStorage);
    applyTheme({ palette: "neutral", mode: "light" }, root(), localStorage);
    for (const token of THEME_CONFIG.tokens) expect(root().style.getPropertyValue(token)).toBe("");
    expect(localStorage.getItem(VARS_KEY)).toBeNull();
    expect(root().getAttribute("data-mode")).toBe("light");
    expect(root().style.getPropertyValue("color-scheme")).toBe("light");
    expect(themeVars({ palette: "neutral", mode: "auto" })).toBeNull();
  });

  it("without storage (a preview) leaves the cache alone", () => {
    applyTheme({ palette: "shrine-gate", mode: "auto" }, root(), localStorage);
    const cached = localStorage.getItem(VARS_KEY);
    applyTheme({ palette: "low-tide", mode: "auto" }, root());
    expect(localStorage.getItem(VARS_KEY)).toBe(cached);
    expect(root().style.getPropertyValue("--bg")).toBe(paletteVars(findPalette("low-tide")!)["--bg"]);
  });
});

describe("nextMode", () => {
  it("cycles auto → light → dark → auto", () => {
    expect(nextMode("auto")).toBe("light");
    expect(nextMode("light")).toBe("dark");
    expect(nextMode("dark")).toBe("auto");
  });
});

describe("index.html pre-paint script", () => {
  const html = readFileSync(join(process.cwd(), "index.html"), "utf-8");
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const script = inline.find((s) => s.includes(STATE_KEY))!;

  const snapshot = () => {
    const root = document.documentElement;
    const props = ["color-scheme", ...THEME_CONFIG.tokens];
    return { mode: root.getAttribute("data-mode"), style: Object.fromEntries(props.map((p) => [p, root.style.getPropertyValue(p)])) };
  };
  const resetRoot = () => {
    document.documentElement.removeAttribute("style");
    document.documentElement.removeAttribute("data-mode");
  };

  const stored = [
    null,
    "default-dark",
    "pastel-light",
    '"futuristic-dark"',
    "{broken",
    serializeThemeState({ palette: "neutral", mode: "auto" }),
    serializeThemeState({ palette: "neutral", mode: "dark" }),
    serializeThemeState({ palette: "kyoto-dusk", mode: "auto" }),
    serializeThemeState({ palette: "moss-light", mode: "light" }),
    serializeThemeState({ palette: "red-horizon", mode: "dark" })
  ];

  it("exists in index.html", () => {
    expect(script).toBeDefined();
  });

  for (const raw of stored) {
    it(`agrees with applyTheme() for stored theme ${raw}`, () => {
      // What a previous visit left behind: the state, and the variables applyTheme() cached for it.
      localStorage.clear();
      if (raw !== null) localStorage.setItem(STATE_KEY, raw);
      const state = parseThemeState(raw);
      const vars = themeVars(state);
      if (vars) localStorage.setItem(VARS_KEY, JSON.stringify(cacheVars(state.palette, vars)));

      resetRoot();
      new Function(script)();
      const fromScript = snapshot();

      resetRoot();
      applyTheme(parseThemeState(raw), document.documentElement);
      expect(fromScript).toEqual(snapshot());
    });
  }

  it("uses the same cache format version as THEME_CONFIG", () => {
    expect(script).toContain(`cached.v === ${THEME_CONFIG.varsVersion}`);
  });

  // A cache the current derivation did not write: paint neutral (in the stored mode) rather than stale colours.
  const stale = {
    "a cache from before the format was versioned (the old derivation)": JSON.stringify(paletteVars(findPalette("kyoto-dusk")!)),
    "a cache from an older format version": JSON.stringify({ ...cacheVars("kyoto-dusk", themeVars({ palette: "kyoto-dusk", mode: "dark" })!), v: 1 }),
    "a cache for another palette": JSON.stringify(cacheVars("low-tide", themeVars({ palette: "low-tide", mode: "dark" })!))
  };
  for (const [what, cached] of Object.entries(stale)) {
    it(`ignores ${what}`, () => {
      localStorage.clear();
      localStorage.setItem(STATE_KEY, serializeThemeState({ palette: "kyoto-dusk", mode: "dark" }));
      localStorage.setItem(VARS_KEY, cached);
      resetRoot();
      new Function(script)();
      expect(snapshot()).toEqual({
        mode: "dark",
        style: Object.fromEntries([["color-scheme", "dark"], ...THEME_CONFIG.tokens.map((t) => [t, ""])])
      });
    });
  }
});
