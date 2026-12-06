/**
 * The site as a file system: the single list of every file the site serves and every file page.
 * Built from the models, never hand-listed. Anything that enumerates files or routes (build
 * outputs, llms.txt, agent-view nav, terminal, router, prerendered routes) walks this tree.
 * Folders are pages too (/projects lists the folder's files); they are not files, so the build
 * writes nothing for them.
 */
import {
  cvJsonText,
  cvPageModel,
  experienceFolderModel,
  experienceIds,
  experienceModel,
  homeModel,
  postModel,
  postsFolderModel,
  postSlugs,
  projectIds,
  projectModel,
  projectsFolderModel,
  type FolderModel,
  type PageModel
} from "./models";
import { experienceMd, llmsTxt, postMd, projectMd } from "./markdown";
import { dirRoute, dirs, dirTitle, fileLabels, files, mediaType, routes } from "./paths";

export type SiteFile = {
  kind: "file";
  /** Where the file is served, e.g. "/experience/portswigger.md" */
  path: string;
  /** What the file is, for listings (llms.txt): "CV", "Product Engineer, PortSwigger" */
  title: string;
  /** A one-line note on the file, for listings */
  description?: string;
  /** The human page showing this file, if any */
  route?: string;
  /** The model behind the file's page (the router's props for `route`) */
  model?: () => PageModel;
  /** The file's contents (Markdown, JSON, text). Every file has one except cv.pdf, a binary rendered by `render:cv`. */
  content?: () => string;
};

export type SiteDir = {
  kind: "dir";
  /** e.g. "/experience/"; the root is "/" */
  path: string;
  /** The folder's title, its home section's label ("Blog" for /blog/); the root has none */
  title?: string;
  /** The folder's page ("/experience"); the root has none (its page is llms.txt's, home) */
  route?: string;
  /** The folder page's model; the root has none */
  model?: () => FolderModel;
  children: SiteNode[];
};

export type SiteNode = SiteFile | SiteDir;

const dir = (path: string, children: SiteNode[]): SiteDir => ({ kind: "dir", path, children });

/** A folder with a page of its own: its title is its home section's label */
const folder = (path: string, children: SiteNode[], model: () => FolderModel): SiteDir => {
  const title = dirTitle(path);
  if (!title) throw new Error(`[tree] No home section for ${path}`);
  return { kind: "dir", path, title, route: dirRoute(path), model, children };
};

/** A model that must exist: the ids come from the same data, so a miss is a bug */
const must = <T>(model: T | undefined, what: string): T => {
  if (model === undefined) throw new Error(`[tree] No model for ${what}`);
  return model;
};

const experienceFile = (id: string): SiteFile => {
  const model = () => must(experienceModel(id), files.experience(id));
  const m = model();
  return {
    kind: "file",
    path: files.experience(id),
    title: m.kind === "role" ? `${m.role}, ${m.company}` : `${m.degree}, ${m.institution}`,
    description: m.kind === "role" ? [[m.product, m.period].filter(Boolean).join(", "), m.summary].filter(Boolean).join(". ") : m.period,
    route: routes.experience(id),
    model,
    content: () => experienceMd(model())
  };
};

const projectFile = (id: string): SiteFile => {
  const model = () => must(projectModel(id), files.project(id));
  const m = model();
  return {
    kind: "file",
    path: files.project(id),
    title: m.name,
    description: [m.description, m.url && `(${m.url})`].filter(Boolean).join(" ") || undefined,
    route: routes.project(id),
    model,
    content: () => projectMd(model())
  };
};

const postFile = (slug: string): SiteFile => {
  const model = () => must(postModel(slug), files.post(slug));
  const m = model();
  return {
    kind: "file",
    path: files.post(slug),
    title: m.title,
    description: `${m.description} (${m.date})`,
    route: routes.post(slug),
    model,
    content: () => postMd(model())
  };
};

export const siteTree = (): SiteDir =>
  dir(dirs.root, [
    // Home's file is llms.txt, and /cv's is cv.json: one machine-readable file per page, no Markdown twins.
    { kind: "file", path: files.llms, title: fileLabels.llms, route: routes.home, model: homeModel, content: () => llmsTxt(siteTree(), homeModel()) },
    { kind: "file", path: files.cvJson, title: fileLabels.cvJson, route: routes.cv, model: cvPageModel, content: cvJsonText },
    // Rendered from /cv by `render:cv` and committed under public/.
    { kind: "file", path: files.cvPdf, title: fileLabels.cvPdf },
    folder(dirs.experience, experienceIds().map(experienceFile), experienceFolderModel),
    folder(dirs.projects, projectIds().map(projectFile), projectsFolderModel),
    folder(dirs.blog, postSlugs().map(postFile), postsFolderModel)
  ]);

/** Every node in the tree, depth first (directories before their children) */
export const walkTree = (node: SiteNode = siteTree()): SiteNode[] =>
  node.kind === "dir" ? [node, ...node.children.flatMap((child) => walkTree(child))] : [node];

/** Every file in the tree */
export const siteFiles = (): SiteFile[] => walkTree().filter((n): n is SiteFile => n.kind === "file");

/** Every folder with a page of its own */
export const siteFolders = (): (SiteDir & { route: string })[] => walkTree().filter((n): n is SiteDir & { route: string } => n.kind === "dir" && !!n.route);

/**
 * The file the tree generates at a URL path ("/projects/opl-py.md"), as served: its media type and
 * contents. Undefined for anything else, cv.pdf included (a static file in public/). The build writes
 * these files (scripts/generate-agent-files.ts); the dev server serves them from here (vite.config.mjs).
 */
export const generatedFile = (path: string): { type: string; body: string } | undefined => {
  const file = siteFiles().find((f) => f.path === path);
  return file?.content ? { type: `${mediaType(file.path)}; charset=utf-8`, body: file.content() } : undefined;
};
