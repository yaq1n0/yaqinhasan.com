import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { siteFiles, type SiteFile } from "@/site/tree";

export type View = "human" | "agent";

const STORAGE_KEY = "view";

/**
 * Who is reading: the sidebar's human / agent toggle and the terminal's `view` command share this.
 * Module state, so every caller sees one view. It starts as "human" everywhere, including the
 * prerender; the stored choice is applied after mount (SiteLayout calls restore()), so hydration
 * matches the prerendered human HTML.
 */
const view = ref<View>("human");

/** A file picked in the agent view that has no page of its own (llms.txt, cv.json); cleared on navigation */
const picked = ref<string | null>(null);

/** The site's files; the tree is fixed for the life of the page */
const files = siteFiles();

let restored = false;

const store = (value: View) => {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for the visit.
  }
};

/** Applies the stored choice; call once, after mount */
const restore = () => {
  if (restored) return;
  restored = true;
  try {
    if (localStorage.getItem(STORAGE_KEY) === "agent") view.value = "agent";
  } catch {
    // No storage: stay on the human view.
  }
  watch(view, store);
};

/** The file each page shows in the agent view: the file whose route is the page */
const fileForRoute = (path: string): SiteFile | undefined => {
  const bare = path.length > 1 ? path.replace(/\/$/, "") : path;
  return files.find((f) => f.route === bare);
};

export function useView() {
  const route = useRoute();

  /** The file the agent view shows: one picked from the tree, else the current page's */
  const agentFile = computed<SiteFile | undefined>(() => {
    return (picked.value ? files.find((f) => f.path === picked.value) : undefined) ?? fileForRoute(route.path);
  });

  /** The current page's own file, if it has one */
  const pageFile = computed(() => fileForRoute(route.path));

  /** Shows a file in the agent view without leaving the page (files with no page of their own) */
  const showFile = (path: string) => {
    picked.value = path;
    view.value = "agent";
  };

  return { view, agentFile, pageFile, picked, showFile, restore };
}

/** Clears a picked file; the layout calls this when the route changes */
export const clearPicked = () => (picked.value = null);
