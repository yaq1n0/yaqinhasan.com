import type { Component } from "vue";
import type { RouteRecordRaw, RouterScrollBehavior } from "vue-router";
import HomePage from "@/pages/HomePage.vue";
import CVPage from "@/pages/CVPage.vue";
import ExperiencePage from "@/pages/ExperiencePage.vue";
import ProjectPage from "@/pages/ProjectPage.vue";
import BlogPostPage from "@/pages/BlogPostPage.vue";
import RedirectPage from "@/pages/RedirectPage.vue";
import NotFoundPage from "@/pages/NotFoundPage.vue";
import { siteTree, type SiteFile } from "@/site/tree";
import { dirRoute, dirs, routes as paths, sectionRoute, sections } from "@/site/paths";

/** The page component for each file route at the root, and for the files in each folder */
const rootPages: Record<string, Component> = { [paths.home]: HomePage, [paths.cv]: CVPage };
const dirPages: Record<string, Component> = { [dirs.experience]: ExperiencePage, [dirs.projects]: ProjectPage, [dirs.blog]: BlogPostPage };

const fileRoute = (file: SiteFile & { route: string }, component: Component | undefined): RouteRecordRaw => {
  if (!component) throw new Error(`[router] No page component for ${file.route} (${file.path})`);
  // The page gets its model and its file's path (for the breadcrumb) as props.
  return { path: file.route, component, props: () => ({ model: file.model?.(), file: file.path }) };
};

const hasRoute = (node: { kind: string; route?: string }): node is SiteFile & { route: string } => node.kind === "file" && !!node.route;

/** One route per file page, walked from siteTree(); vite-ssg prerenders every one of them. */
const fileRoutes = (): RouteRecordRaw[] =>
  siteTree().children.flatMap((node) =>
    node.kind === "dir"
      ? node.children.filter(hasRoute).map((file) => fileRoute(file, dirPages[node.path]))
      : hasRoute(node)
        ? [fileRoute(node, rootPages[node.route])]
        : []
  );

/** Folder URLs (/experience, /projects, /blog) redirect to their home section. */
const folderRedirects = (): RouteRecordRaw[] =>
  sections.flatMap((s) => ("dir" in s ? [{ path: dirRoute(s.dir), component: RedirectPage, props: { to: sectionRoute(s.id), label: s.label } }] : []));

export const routes: RouteRecordRaw[] = [
  ...fileRoutes(),
  ...folderRedirects(),
  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: NotFoundPage
  }
];

/** Where an element sits once scrolled to, honouring its CSS scroll-margin-top (window.scrollTo ignores it) */
const hashTop = (hash: string): number | undefined => {
  const el = document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!el) return undefined;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return el.getBoundingClientRect().top + window.scrollY - margin;
};

/** History state flag: the navigation leaves the scroll to the caller (the terminal's `cd ~` scrolls smoothly itself) */
export const KEEP_SCROLL = "keepScroll";

export const scrollBehavior: RouterScrollBehavior = (to, _from, savedPosition) => {
  if (savedPosition) return savedPosition;
  if ((window.history.state as Record<string, unknown> | null)?.[KEEP_SCROLL]) return false;
  if (to.hash) {
    const top = hashTop(to.hash);
    if (top !== undefined) return { top };
  }
  return { top: 0 };
};
