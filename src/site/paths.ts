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
  index: "/index.md",
  llms: "/llms.txt",
  cvMd: "/cv.md",
  cvJson: "/cv.json",
  cvPdf: "/cv.pdf",
  experience: (id: string) => `${dirs.experience}${id}.md`,
  project: (id: string) => `${dirs.projects}${id}.md`,
  post: (slug: string) => `${dirs.blog}${slug}.md`
} as const;

/** What the fixed files are, as named in llms.txt and index.md's links */
export const fileLabels = {
  index: "Home",
  llms: "Site index for LLMs",
  cvMd: "CV",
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

/** The home page's sections, in order: the sidebar index and the home page read this; a folder's title is its section's label. */
export const sections = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience", dir: dirs.experience },
  { id: "projects", label: "Projects", dir: dirs.projects },
  { id: "writing", label: "Writing", dir: dirs.blog }
] as const;

export type Section = (typeof sections)[number];
export type SectionId = Section["id"];

/** A home section's URL, e.g. "/#projects" */
export const sectionRoute = (id: SectionId): string => `${routes.home}#${id}`;

/** A folder as shown to people: "/experience/" → "~/experience/" */
export const displayPath = (path: string): string => `~${path}`;

/** A folder's page ("/projects/" → "/projects"); the root's page is home */
export const dirRoute = (dir: string): string => (dir === dirs.root ? routes.home : dir.replace(/\/$/, ""));

/** The section that holds a page's folder ("/projects/opl-py" → projects, and the folder's own page "/projects"), if any */
export const sectionForRoute = (route: string): Section | undefined =>
  sections.find((s) => "dir" in s && (route.startsWith(s.dir) || route === dirRoute(s.dir)));

/** A folder's title, its home section's label ("/blog/" → "Writing"), if it has one */
export const dirTitle = (dir: string): string | undefined => sections.find((s) => "dir" in s && s.dir === dir)?.label;
