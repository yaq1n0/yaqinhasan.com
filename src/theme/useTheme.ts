import { useStorage } from "@vueuse/core";
import { computed, effectScope, ref, watch, type Ref } from "vue";
import { THEME_CONFIG, type ThemeMode } from "./ThemeConfig";
import { PALETTES } from "./palettes";
import { DEFAULT_THEME, applyTheme, isPaletteName, isThemeMode, nextMode, parseThemeState, serializeThemeState, type ThemeState } from "./state";

function createTheme() {
  const key = THEME_CONFIG.storageKeys.state;
  const state: Ref<ThemeState> = import.meta.env.SSR
    ? ref({ ...DEFAULT_THEME })
    : useStorage<ThemeState>(key, { ...DEFAULT_THEME }, localStorage, {
        listenToStorageChanges: true,
        serializer: { read: parseThemeState, write: serializeThemeState }
      });

  // A palette shown on the page but not chosen (the theme wheel's hover and arrow-key preview).
  const preview = ref<string | null>(null);
  const shown = computed<ThemeState>(() => (preview.value ? { ...state.value, palette: preview.value } : state.value));

  if (!import.meta.env.SSR) {
    // Persist a migrated or corrected value (e.g. the old "default-dark") in the new format.
    const serialized = serializeThemeState(state.value);
    if (localStorage.getItem(key) !== serialized) localStorage.setItem(key, serialized);

    // Only the chosen theme is cached for the next visit's first paint; a preview never is.
    const apply = () => applyTheme(shown.value, document.documentElement, preview.value ? undefined : localStorage);
    apply();
    watch(shown, apply, { deep: true });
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

  /** Shows a palette on the page without choosing it; `endPreview()` goes back to the chosen one. */
  const previewPalette = (palette: string): boolean => {
    if (!isPaletteName(palette)) return false;
    preview.value = palette;
    return true;
  };

  const endPreview = () => {
    preview.value = null;
  };

  /** auto → light → dark → auto. */
  const cycleMode = () => setMode(nextMode(state.value.mode));

  return {
    state,
    palette: computed(() => state.value.palette),
    mode: computed<ThemeMode>(() => state.value.mode),
    /** The palette being previewed, or `null`. */
    preview: computed(() => preview.value),
    palettes: PALETTES,
    setPalette,
    setMode,
    cycleMode,
    previewPalette,
    endPreview
  };
}

let shared: ReturnType<typeof createTheme> | undefined;

/**
 * The visitor's theme: `{ palette: "neutral" | <slug>, mode: "auto" | "light" | "dark" }`, persisted
 * in localStorage under `theme` and applied to `<html>` (or a previewed palette in its place, which
 * is never persisted). One shared instance on the client; App.vue
 * calls it at startup so the stored theme (migrated if needed) is applied.
 */
export function useTheme() {
  if (import.meta.env.SSR) return createTheme();
  // A detached scope, so the watcher outlives whichever component asked first.
  shared ??= effectScope(true).run(createTheme)!;
  return shared;
}
