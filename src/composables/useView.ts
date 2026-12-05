import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { siteFiles, siteFolders, type SiteDir, type SiteFile } from "@/site/tree";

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

/** The site's files and folder pages; the tree is fixed for the life of the page */
const files = siteFiles();
const folders = siteFolders();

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

const bare = (path: string) => (path.length > 1 ? path.replace(/\/$/, "") : path);

/** The file each page shows in the agent view: the file whose route is the page */
const fileForRoute = (path: string): SiteFile | undefined => files.find((f) => f.route === bare(path));

/** The folder whose page this is (/projects); its agent view lists the folder */
const folderForRoute = (path: string): SiteDir | undefined => folders.find((d) => d.route === bare(path));

/** Whether a node has something to show in the agent view: a file's text, or a folder's listing (cv.pdf has neither) */
export const hasAgentView = (node: SiteFile | SiteDir | undefined): node is SiteFile | SiteDir => !!node && (node.kind === "dir" || !!node.content);

export function useView() {
  const route = useRoute();

  /** What the agent view shows: a file picked from the tree, else the current page's file, else (a folder page) its folder */
  const agentNode = computed<SiteFile | SiteDir | undefined>(
    () => (picked.value ? files.find((f) => f.path === picked.value) : undefined) ?? fileForRoute(route.path) ?? folderForRoute(route.path)
  );

  /** The current page's own file, if it has one */
  const pageFile = computed(() => fileForRoute(route.path));

  /** Shows a file in the agent view without leaving the page (files with no page of their own) */
  const showFile = (path: string) => {
    picked.value = path;
    view.value = "agent";
  };

  return { view, agentNode, pageFile, picked, showFile, restore };
}

/** Clears a picked file; the layout calls this when the route changes */
export const clearPicked = () => (picked.value = null);
