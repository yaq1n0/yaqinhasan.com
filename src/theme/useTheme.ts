import { useStorage } from "@vueuse/core";
import { computed, effectScope, ref, watch, type Ref } from "vue";
import { THEME_CONFIG, type ThemeMode } from "./ThemeConfig";
import { PALETTES } from "./palettes";
import { DEFAULT_THEME, applyTheme, isPaletteName, isThemeMode, parseThemeState, serializeThemeState, type ThemeState } from "./state";

function createTheme() {
  const key = THEME_CONFIG.storageKeys.state;
  const state: Ref<ThemeState> = import.meta.env.SSR
    ? ref({ ...DEFAULT_THEME })
    : useStorage<ThemeState>(key, { ...DEFAULT_THEME }, localStorage, {
        listenToStorageChanges: true,
        serializer: { read: parseThemeState, write: serializeThemeState }
      });

  if (!import.meta.env.SSR) {
    // Persist a migrated or corrected value (e.g. the old "default-dark") in the new format.
    const serialized = serializeThemeState(state.value);
    if (localStorage.getItem(key) !== serialized) localStorage.setItem(key, serialized);

    applyTheme(state.value, document.documentElement, localStorage);
    watch(state, (next) => applyTheme(next, document.documentElement, localStorage), { deep: true });
  }

  const setPalette = (palette: string): boolean => {
    if (!isPaletteName(palette)) return false;
    state.value = { ...state.value, palette };
    return true;
  };

  const setMode = (mode: string): boolean => {
    if (!isThemeMode(mode)) return false;
    state.value = { ...state.value, mode };
    return true;
  };

  const reset = () => {
    state.value = { ...DEFAULT_THEME };
  };

  return {
    state,
    palette: computed(() => state.value.palette),
    mode: computed<ThemeMode>(() => state.value.mode),
    palettes: PALETTES,
    setPalette,
    setMode,
    reset
  };
}

let shared: ReturnType<typeof createTheme> | undefined;

/**
 * The visitor's theme: `{ palette: "neutral" | <slug>, mode: "auto" | "light" | "dark" }`, persisted
 * in localStorage under `theme` and applied to `<html>`. One shared instance on the client; App.vue
 * calls it at startup so the stored theme (migrated if needed) is applied.
 */
export function useTheme() {
  if (import.meta.env.SSR) return createTheme();
  // A detached scope, so the watcher outlives whichever component asked first.
  shared ??= effectScope(true).run(createTheme)!;
  return shared;
}
