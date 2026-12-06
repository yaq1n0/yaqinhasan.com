import { useMounted, useStorage } from "@vueuse/core";
import { computed, effectScope, ref, watch, type Ref } from "vue";

/** Mirrors dev mode as the `dev-mode` class on `<html>` */
const applyDevMode = (value: boolean) => document.documentElement.classList.toggle("dev-mode", value);

function createDevMode(): Ref<boolean> {
  const isDevMode = useStorage("devMode", false, sessionStorage);
  watch(isDevMode, applyDevMode, { immediate: true });
  return isDevMode;
}

let shared: Ref<boolean> | undefined;

/**
 * Dev mode (the terminal's `dev` command): kept in sessionStorage under `devMode`, so it lasts for
 * the tab, and mirrored as the `dev-mode` class on `<html>`. Module state, so every caller sees one
 * value. Off in the prerender; it is known only on the client.
 *
 * `shown` is what a template should render from: dev mode, but only once the calling component has
 * mounted, so hydration matches the prerendered HTML (where dev mode is always off).
 */
export function useDevMode() {
  if (import.meta.env.SSR) return { isDevMode: ref(false), shown: computed(() => false) };
  // A detached scope, so the watcher outlives whichever component asked first.
  shared ??= effectScope(true).run(createDevMode)!;
  const isDevMode = shared;
  const mounted = useMounted();
  return { isDevMode, shown: computed(() => mounted.value && isDevMode.value) };
}
