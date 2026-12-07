import type { Component } from "vue";
import type { RouteRecordRaw, RouterScrollBehavior } from "vue-router";
import HomePage from "@/pages/HomePage.vue";
import CVPage from "@/pages/CVPage.vue";
import ExperiencePage from "@/pages/ExperiencePage.vue";
import ProjectPage from "@/pages/ProjectPage.vue";
import BlogPostPage from "@/pages/BlogPostPage.vue";
import FolderPage from "@/pages/FolderPage.vue";
import NotFoundPage from "@/pages/NotFoundPage.vue";
import { siteFolders, siteTree, type SiteFile } from "@/site/tree";
import { dirs, routes as paths } from "@/site/paths";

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

/** One route per folder page (/experience, /projects, /blog), walked from siteTree() too */
const folderRoutes = (): RouteRecordRaw[] =>
  siteFolders().map((dir) => ({ path: dir.route, component: FolderPage, props: () => ({ model: dir.model?.(), dir: dir.path, title: dir.title }) }));

export const routeRecords: RouteRecordRaw[] = [
  ...fileRoutes(),
  ...folderRoutes(),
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

export const scrollBehavior: RouterScrollBehavior = (to, _from, savedPosition) => {
  if (savedPosition) return savedPosition;
  if (to.hash) {
    const top = hashTop(to.hash);
    if (top !== undefined) return { top };
  }
  return { top: 0 };
};
