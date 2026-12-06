import { useStorage } from "@vueuse/core";
import { effectScope, ref, watch, type Ref } from "vue";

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
 */
export function useDevMode() {
  if (import.meta.env.SSR) return { isDevMode: ref(false) };
  // A detached scope, so the watcher outlives whichever component asked first.
  shared ??= effectScope(true).run(createDevMode)!;
  return { isDevMode: shared };
}
