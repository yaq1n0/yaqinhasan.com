/**
 * File pages: one model per experience, project and post page (/experience/<id>, /projects/<id>,
 * /blog/<slug>), and the ids that have one. The Markdown renderers turn the same models into the
 * pages' .md files.
 */
import { cvData } from "@/data/cvData";
import { fullExperiences, cvExperiencesById } from "@/data/experience/resolve";
import { fullProjects } from "@/data/projects/resolve";
import { curated } from "@/data/projects/curated";
import { blogPosts, blogPostsBySlug } from "@/data/blog/blogPosts";
import type { CV } from "@/data/types/CV";
import type { FullExperience } from "@/data/types/Experience";
import { buildTime, fullPeriod, monthPeriod, nowOr, roleTitle, yearPeriod } from "./format";

// --- Entries shared with the home and folder models ---------------------------------------

export type Education = NonNullable<CV["education"]>[number];

export const education = (): Education[] => cvData.education ?? [];

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Education entries have no id in the data; derive a stable one from the institution. */
export const educationId = (edu: Education): string => slugify(edu.institution ?? "education");

/** A role's full bullets: the CV's, matched by id; roles not on the CV fall back to their website highlights. */
export const roleBullets = (role: FullExperience): string[] => cvExperiencesById[role.id]?.highlights ?? role.highlights.map((h) => h.text);

export const fullProjectsById = new Map(fullProjects.map((p) => [p.id, p]));

// --- Experience ----------------------------------------------------------------------------

export type RoleModel = {
  kind: "role";
  company: string;
  role: string;
  /** "Burp AT & Burp Suite" */
  product?: string;
  /** "Jun 2026 – now" */
  period: string;
  /** "June 2026 – now" */
  dates: string;
  summary?: string;
  /** The full CV bullets */
  bullets: string[];
};

export type EducationModel = {
  kind: "education";
  institution: string;
  degree: string;
  /** "2020 – 2023" */
  period: string;
  courses: string[];
};

export type ExperienceModel = RoleModel | EducationModel;

/** Experience ids with a page: website roles, then education */
export const experienceIds = (): string[] => [...fullExperiences.map((e) => e.id), ...education().map(educationId)];

export const experienceModel = (id: string): ExperienceModel | undefined => {
  const role = fullExperiences.find((e) => e.id === id);
  if (role) {
    return {
      kind: "role",
      company: role.company,
      role: roleTitle(role.title),
      product: role.product,
      period: nowOr(monthPeriod(role.startDate, role.endDate), buildTime()),
      dates: nowOr(fullPeriod(role.startDate, role.endDate), buildTime()),
      summary: role.summary,
      bullets: roleBullets(role)
    };
  }

  const edu = education().find((e) => educationId(e) === id);
  if (edu) {
    return {
      kind: "education",
      institution: edu.institution ?? "",
      degree: edu.studyType ?? "",
      period: yearPeriod(String(edu.startDate ?? ""), String(edu.endDate ?? "")),
      courses: edu.courses ?? []
    };
  }

  return undefined;
};

// --- Projects ------------------------------------------------------------------------------

export type ProjectModel = {
  name: string;
  description: string;
  url?: string;
  /** README (or override) HTML */
  htmlDescription?: string;
};

/** Curated project ids, featured then more: the only projects with a page */
export const projectIds = (): string[] => [...curated.featured, ...curated.more];

export const projectModel = (id: string): ProjectModel | undefined => {
  if (!projectIds().includes(id)) return undefined;
  const p = fullProjectsById.get(id);
  if (!p) return undefined;
  return { name: p.name, description: p.description ?? "", url: p.url, htmlDescription: p.htmlDescription };
};

// --- Posts ---------------------------------------------------------------------------------

export type PostModel = {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  readingTime: number;
  coverImage?: string;
  /** Raw Markdown body */
  content: string;
  htmlContent: string;
};

export const postSlugs = (): string[] => blogPosts.map((p) => p.slug);

export const postModel = (slug: string): PostModel | undefined => {
  const p = blogPostsBySlug[slug];
  if (!p) return undefined;
  return {
    slug: p.slug,
    title: p.title,
    date: p.date,
    description: p.description,
    tags: p.tags,
    readingTime: p.readingTime,
    coverImage: p.coverImage,
    content: p.content,
    htmlContent: p.htmlContent
  };
};
