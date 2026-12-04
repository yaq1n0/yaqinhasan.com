/**
 * The site as a file system: the single list of every file the site serves and every file page.
 * Built from the models, never hand-listed. Anything that enumerates files or routes (build
 * outputs, llms.txt, agent-view nav, terminal, router, prerendered routes) walks this tree.
 */
import { cvJson, cvJsonText, experienceIds, experienceModel, homeModel, postModel, postSlugs, projectIds, projectModel } from "./models";
import { dirs, files, routes } from "./paths";

export type SiteFile = {
  kind: "file";
  /** Where the file is served, e.g. "/experience/portswigger.md" */
  path: string;
  /** The human page showing this file, if any */
  route?: string;
  /** The view model behind the file and its page */
  model?: () => unknown;
  /** The file's contents, for files generated from the models */
  content?: () => string;
};

export type SiteDir = {
  kind: "dir";
  /** e.g. "/experience/"; the root is "/" */
  path: string;
  children: SiteNode[];
};

export type SiteNode = SiteFile | SiteDir;

const dir = (path: string, children: SiteNode[]): SiteDir => ({ kind: "dir", path, children });

export const siteTree = (): SiteDir =>
  dir(dirs.root, [
    { kind: "file", path: files.index, route: routes.home, model: homeModel },
    { kind: "file", path: files.llms },
    { kind: "file", path: files.cvMd, route: routes.cv, model: cvJson },
    { kind: "file", path: files.cvJson, model: cvJson, content: cvJsonText },
    // Rendered from /cv by `render:cv` and committed under public/.
    { kind: "file", path: files.cvPdf },
    dir(
      dirs.experience,
      experienceIds().map((id) => ({
        kind: "file",
        path: files.experience(id),
        route: routes.experience(id),
        model: () => experienceModel(id)
      }))
    ),
    dir(
      dirs.projects,
      projectIds().map((id) => ({
        kind: "file",
        path: files.project(id),
        route: routes.project(id),
        model: () => projectModel(id)
      }))
    ),
    dir(
      dirs.blog,
      postSlugs().map((slug) => ({
        kind: "file",
        path: files.post(slug),
        route: routes.post(slug),
        model: () => postModel(slug)
      }))
    )
  ]);

/** Every node in the tree, depth first (directories before their children) */
export const walkTree = (node: SiteNode = siteTree()): SiteNode[] =>
  node.kind === "dir" ? [node, ...node.children.flatMap((child) => walkTree(child))] : [node];

/** Every file in the tree */
export const siteFiles = (): SiteFile[] => walkTree().filter((n): n is SiteFile => n.kind === "file");
