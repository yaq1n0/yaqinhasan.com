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

/** Human page routes */
export const routes = {
  home: "/",
  cv: "/cv",
  experience: (id: string) => `${dirs.experience}${id}`,
  project: (id: string) => `${dirs.projects}${id}`,
  post: (slug: string) => `${dirs.blog}${slug}`
} as const;
