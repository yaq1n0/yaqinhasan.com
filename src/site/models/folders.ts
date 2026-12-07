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
  jokeProjects,
  experienceItem,
  postItem,
  projectItem,
  type HomeExperienceItem,
  type HomePostItem,
  type HomeProjectItem
} from "./home";
import { education, roleBullets, roleStack } from "./entries";
import { experienceCopy } from "@/data/copy/experience";
import { projectIds } from "./pages";

/**
 * A role or education entry as the home page lists it, plus an overview of its page: a role's focus, stack and
 * standout result (none for education), and the link to the page, counting what it lists ("5 highlights").
 */
export type ExperienceFolderItem = HomeExperienceItem & {
  focus: string[];
  stack: string[];
  headline?: string;
  /** "5 highlights", "4 highlight courses"; none when the page lists nothing */
  more?: string;
};

export type FolderModel = { /** The page's meta description, from the folder's title and its entries' names */ description: string } & (
  | { kind: "experience"; items: ExperienceFolderItem[] }
  | { kind: "projects"; items: HomeProjectItem[]; /** Dev mode only, listed first */ joke: HomeProjectItem[] }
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

/** /experience: an overview of every role, then education; the full bullets are on each one's page */
export const experienceFolderModel = (): FolderModel => {
  const items: ExperienceFolderItem[] = [
    ...fullExperiences.map((e) => ({
      ...experienceItem(e),
      focus: e.focus ?? [],
      stack: roleStack(e),
      headline: e.headline,
      more: roleBullets(e).length ? experienceCopy.more(roleBullets(e).length, "role") : undefined
    })),
    ...education().map((e) => ({
      ...educationItem(e),
      focus: [],
      stack: [],
      more: e.courses?.length ? experienceCopy.more(e.courses.length, "education") : undefined
    }))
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

/** /projects: every curated project, featured then more, with no disclosure; dev mode adds the joke projects first */
export const projectsFolderModel = (): FolderModel => {
  const items = curatedProjects(projectIds()).map((p) => projectItem(p, true));
  return {
    kind: "projects",
    items,
    joke: jokeProjects(),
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
