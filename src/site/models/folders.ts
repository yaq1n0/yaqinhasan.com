/**
 * Folder pages (/experience, /projects, /blog): home's section for the folder, expanded. Every
 * file in the folder, in the tree's order, each linking to its page.
 */
import { fullExperiences } from "@/data/experience/resolve";
import { blogPosts } from "@/data/blog/blogPosts";
import { dirs, dirTitle } from "@/site/paths";
import {
  curatedProjects,
  educationItem,
  experienceItem,
  postItem,
  projectItem,
  type HomeExperienceItem,
  type HomePostItem,
  type HomeProjectItem
} from "./home";
import { education, roleBullets } from "./entries";
import { projectIds } from "./pages";

/** A role or education entry as the home page lists it, plus a role's full CV bullets (none for education) */
export type ExperienceFolderItem = HomeExperienceItem & { bullets: string[] };

export type FolderModel = { /** The page's meta description, from the folder's title and its entries' names */ description: string } & (
  | { kind: "experience"; items: ExperienceFolderItem[] }
  | { kind: "projects"; items: HomeProjectItem[] }
  | { kind: "posts"; items: HomePostItem[] }
);

/** The longest a folder page's meta description gets (search snippets show about this much) */
const DESCRIPTION_MAX = 160;

/**
 * A folder page's meta description: its title, then its entries' names ("Projects: opl-py, CryptIt, …").
 * Derived, so no new prose; cut at a whole name, ending in "…", to stay within DESCRIPTION_MAX.
 */
export const folderDescription = (dir: string, names: string[]): string => {
  const head = `${dirTitle(dir) ?? dir}: `;
  let text = head + names.join(", ");
  for (let n = names.length - 1; text.length > DESCRIPTION_MAX && n > 0; n--) text = `${head}${names.slice(0, n).join(", ")}, …`;
  return text;
};

/** /experience: every role with its full CV bullets, then education */
export const experienceFolderModel = (): FolderModel => {
  const items = [
    ...fullExperiences.map((e) => ({ ...experienceItem(e), bullets: roleBullets(e) })),
    ...education().map((e) => ({ ...educationItem(e), bullets: [] }))
  ];
  return {
    kind: "experience",
    items,
    description: folderDescription(
      dirs.experience,
      items.map((i) => i.company)
    )
  };
};

/** /projects: every curated project, featured then more, with no disclosure */
export const projectsFolderModel = (): FolderModel => {
  const items = curatedProjects(projectIds()).map((p) => projectItem(p, true));
  return {
    kind: "projects",
    items,
    description: folderDescription(
      dirs.projects,
      items.map((i) => i.name)
    )
  };
};

/** /blog: every post, newest first */
export const postsFolderModel = (): FolderModel => {
  const items = blogPosts.map(postItem);
  return {
    kind: "posts",
    items,
    description: folderDescription(
      dirs.blog,
      items.map((i) => i.title)
    )
  };
};
