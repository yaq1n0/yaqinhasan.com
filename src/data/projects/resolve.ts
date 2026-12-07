import { githubProjects } from "./githubProjects";
import { projectSiteOverrides } from "./siteOverrides";
import { projectCvOverrides } from "./cvOverrides";
import type { FullProject, CVProject } from "@/data/types/Project";

// create a map once, so that all subsequent findMatchedRepo by id calls are O(1) instead of O(n)
const githubProjectsById = new Map(githubProjects.map((p) => [p.id, p]));
const findMatchedRepo = (id: string) => githubProjectsById.get(id);

/** [] | undefined -> undefined */
const normalizeEmptyArray = <T>(arr?: T[]): T[] | undefined => (arr && arr.length > 0 ? arr : undefined);

/**
 * Projects with no public GitHub repo to sync from (no repo, a private one, or not picked up by the
 * sync): resolved from overrides alone. Their name, description and url must come from the override.
 */
const virtualProjectIds = new Set(["opensona", "ClassiForge", "voidapply.com", "DownloadBetterGPU"]);
const isVirtualProject = (id: string) => virtualProjectIds.has(id);

/** Resolve a project for the site */
const resolveFullProject = (id: string): FullProject | undefined => {
  const gh = findMatchedRepo(id);
  if (!gh && !isVirtualProject(id)) {
    console.warn(`[projects/resolve] Override references unknown repo: "${id}"`);
    return undefined;
  }

  const override = projectSiteOverrides[id];
  return {
    id,
    name: override.name ?? gh?.name ?? id, // id = repo name
    description: override.description ?? gh?.description ?? undefined,
    htmlDescription: override.htmlDescription ?? gh?.htmlDescription ?? undefined,
    url: override.url ?? gh?.url,
    keywords: normalizeEmptyArray(override.keywords) ?? normalizeEmptyArray(gh?.topics),
    category: override.category,
    status: override.status ?? (gh?.archived ? "Archived" : undefined),
    order: override.order ?? 999
  };
};

/** All projects with category attached, in definition order (src/site/models picks the curated ones for the site) */
const getFullProjects = (): FullProject[] =>
  Object.keys(projectSiteOverrides)
    .map(resolveFullProject)
    .filter((p): p is FullProject => !!p);

export const fullProjects = getFullProjects();

/** Resolve a project for the CV */
const resolveCVProject = (id: string): CVProject | undefined => {
  const gh = findMatchedRepo(id);

  if (!gh && !isVirtualProject(id)) {
    console.warn(`[projects/resolve] CV override references unknown repo: "${id}"`);
    return undefined;
  }

  const overrides = projectCvOverrides[id];
  return {
    name: overrides?.name ?? gh?.name,
    description: overrides?.description ?? gh?.description ?? undefined,
    keywords: normalizeEmptyArray(overrides?.keywords) ?? normalizeEmptyArray(gh?.topics),
    url: gh?.url
  };
};

/** For CV rendering and cv.json — projects listed in projectCvOverrides, in array order */
const getCvProjects = (): CVProject[] =>
  Object.keys(projectCvOverrides)
    .map(resolveCVProject)
    .filter((p): p is CVProject => !!p);

export const cvProjects = getCvProjects();
