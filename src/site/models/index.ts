/**
 * View models: plain data, already in display shape, built from src/data. The Vue components
 * (human view) and the Markdown/JSON renderers (agent view, build outputs) both read these, so
 * every fact has one source. No Vite-only APIs, and one clock: a current role's "now" (buildTime, nowOr).
 *
 * format: display rules · entries: entries the models share · home: the home page and its list entries ·
 * pages: experience, project and post pages · folders: folder pages · cv: the CV.
 * This barrel exports what the app and the tree use; tests import from the defining file.
 */
import type { CvPageModel } from "./cv";
import type { HomeModel } from "./home";
import type { ExperienceModel, PostModel, ProjectModel } from "./pages";

export { longDate, nowOr } from "./format";
export { homeModel, personJsonLd, siteDescription, type HomeExperienceItem, type HomeModel, type HomePostItem, type HomeProjectItem } from "./home";
export {
  experienceIds,
  experienceModel,
  postModel,
  postSlugs,
  projectIds,
  projectModel,
  type ExperienceModel,
  type PostModel,
  type ProjectModel
} from "./pages";
export { experienceFolderModel, postsFolderModel, projectsFolderModel, type ExperienceFolderItem, type FolderModel } from "./folders";
export { cvJsonText, cvPageModel, type CvPageModel } from "./cv";

/** The model behind any file's page: what the router passes the page component */
export type PageModel = HomeModel | CvPageModel | ExperienceModel | ProjectModel | PostModel;
