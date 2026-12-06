/**
 * The site's file paths and page routes, defined once. siteTree() lays these out as the file
 * system; models and links derive their hrefs from here. No imports, so anything (src/data
 * included) can use it without an import cycle.
 */

/** Folders of the site tree */
export const dirs = {
  root: "/",
  experience: "/experience/",
  projects: "/projects/",
  blog: "/blog/"
} as const;

/** Files served at a fixed path */
export const files = {
  llms: "/llms.txt",
  cvJson: "/cv.json",
  cvPdf: "/cv.pdf",
  experience: (id: string) => `${dirs.experience}${id}.md`,
  project: (id: string) => `${dirs.projects}${id}.md`,
  post: (slug: string) => `${dirs.blog}${slug}.md`
} as const;

/** What the fixed files and pages are, as named in llms.txt and the site's links */
export const fileLabels = {
  llms: "Site index for LLMs",
  cv: "CV",
  cvJson: "CV as JSON Resume",
  cvPdf: "CV as PDF"
} as const;

/** The media type a file is served as, from its extension (the agent view's request line shows it) */
export const mediaType = (path: string): string => {
  const ext = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  const types: Record<string, string> = { md: "text/markdown", txt: "text/plain", json: "application/json", pdf: "application/pdf" };
  return types[ext] ?? "application/octet-stream";
};

/** Human page routes */
export const routes = {
  home: "/",
  cv: "/cv",
  experience: (id: string) => `${dirs.experience}${id}`,
  project: (id: string) => `${dirs.projects}${id}`,
  post: (slug: string) => `${dirs.blog}${slug}`
} as const;

/** The home page's sections, in order (HomePage.vue); a folder's title, and its nav link, are its section's label. */
export const sections = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience", dir: dirs.experience },
  { id: "projects", label: "Projects", dir: dirs.projects },
  { id: "writing", label: "Blog", dir: dirs.blog }
] as const;

export type Section = (typeof sections)[number];
export type SectionId = Section["id"];

/** A folder as shown to people: "/experience/" → "~/experience/" */
export const displayPath = (path: string): string => `~${path}`;

/** A URL as shown to people, without its scheme: "https://github.com/x" → "github.com/x" */
export const displayUrl = (url: string): string => url.replace(/^https?:\/\//, "");

/** A folder's page ("/projects/" → "/projects"); the root's page is home */
export const dirRoute = (dir: string): string => (dir === dirs.root ? routes.home : dir.replace(/\/$/, ""));

/** A folder's title, its home section's label ("/blog/" → "Blog"), if it has one */
export const dirTitle = (dir: string): string | undefined => sections.find((s) => "dir" in s && s.dir === dir)?.label;

/** The sidebar's nav: pages, not sections of home (the CV link gets its download icon beside it) */
export const nav = [
  { label: "Home", href: routes.home },
  ...sections.flatMap((s) => ("dir" in s ? [{ label: s.label, href: dirRoute(s.dir) }] : [])),
  { label: "CV", href: routes.cv }
];

/** Whether a nav link is the current page's: home only on "/", a folder on itself and its files */
export const navOn = (href: string, path: string): boolean => {
  const p = (path.length > 1 ? path.replace(/\/+$/, "") : path).toLowerCase();
  return href === routes.home ? p === routes.home : p === href || p.startsWith(`${href}/`);
};
