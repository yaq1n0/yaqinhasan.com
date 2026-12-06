/**
 * View models: plain data, already in display shape, built from src/data. The Vue components
 * (human view) and the Markdown/JSON renderers (agent view, build outputs) both read these, so
 * every fact has one source. No Vite-only APIs, and one clock: a current role's "now" (buildTime, nowOr).
 *
 * format: display rules · home: the home page and its list entries · pages: experience, project and
 * post pages · folders: folder pages · cv: the CV.
 */
import type { CvPageModel } from "./cv";
import type { HomeModel } from "./home";
import type { ExperienceModel, PostModel, ProjectModel } from "./pages";

export { isUsableDescription, longDate, monthPeriod, nowOr, roleTitle, yearPeriod } from "./format";
export {
  homeModel,
  personJsonLd,
  siteDescription,
  type HomeExperienceItem,
  type HomeLink,
  type HomeModel,
  type HomePostItem,
  type HomeProjectItem
} from "./home";
export {
  experienceIds,
  experienceModel,
  postModel,
  postSlugs,
  projectIds,
  projectModel,
  type EducationModel,
  type ExperienceModel,
  type PostModel,
  type ProjectModel,
  type RoleModel
} from "./pages";
export { experienceFolderModel, folderDescription, postsFolderModel, projectsFolderModel, type ExperienceFolderItem, type FolderModel } from "./folders";
export { cvJson, cvJsonText, cvPageModel, publicCv, type CvContactItem, type CvPageModel } from "./cv";

/** The model behind any file's page: what the router passes the page component */
export type PageModel = HomeModel | CvPageModel | ExperienceModel | ProjectModel | PostModel;
