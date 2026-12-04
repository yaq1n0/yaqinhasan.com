/**
 * View models: plain data, already in display shape, built from src/data. The Vue components
 * (human view) and the Markdown/JSON renderers (agent view, build outputs) both read these, so
 * every fact has one source. Pure and byte-stable: no Vite-only APIs, no clocks.
 * Use relative imports so tsx scripts can load this module outside Vite.
 */
import { cvData } from "../data/cvData";
import { profile } from "../data/profile";
import { looking } from "../data/featureFlags";
import { fullExperiences, cvExperiencesById } from "../data/experience/experienceHelpers";
import { fullProjects, CVProjects } from "../data/projects/projectHelpers";
import { curated } from "../data/projects/curated";
import { blogPosts, blogPostsBySlug } from "../data/blog/blogPosts";
import { fileLabels, files, routes } from "./paths";
import type { CV } from "../data/models/CV";
import type { FullExperience } from "../data/models/Experience";
import type { FullProject } from "../data/models/Project";
import type { ProfileLink } from "../data/profile";

// --- Display rules -------------------------------------------------------------------------

/** "Product Engineer | Burp AT" → "Product Engineer"; "Software Engineer (Full Stack)" → "Software Engineer" */
export const roleTitle = (title: string): string =>
  title
    .split(" | ")[0]
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();

const PRESENT = "Present";

/** The year in a CV date ("June 2026", "2020") */
const yearOf = (date: string): string => date.match(/\d{4}/)?.[0] ?? date;

/** Years only: "2024 – 2026", "2026 – now" */
export const yearPeriod = (start: string, end: string): string => `${yearOf(start)} – ${end === PRESENT ? "now" : yearOf(end)}`;

/** Dates as written in the data: "June 2026 – now", "May 2024 – January 2026" */
const fullPeriod = (start: string, end: string): string => `${start} – ${end === PRESENT ? "now" : end}`;

/** A one-liner fit for a list: non-empty, trimmed, at most 120 characters and not shouting. */
export const isUsableDescription = (text: string | undefined): text is string =>
  !!text && text === text.trim() && text.length > 0 && text.length <= 120 && text !== text.toUpperCase();

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

type Education = NonNullable<CV["education"]>[number];

/** Education entries have no id in the data; derive a stable one from the institution. */
export const educationId = (edu: Education): string => slugify(edu.institution ?? "education");

const education = (): Education[] => cvData.education ?? [];

// --- Routes (human pages) -----------------------------------------------------------------

export { routes } from "./paths";

// --- Current role --------------------------------------------------------------------------

/** The current role is the one still running (`endDate: "Present"`), with website overrides applied. */
const currentExperience = (): FullExperience => {
  const current = fullExperiences.find((e) => e.endDate === PRESENT);
  if (!current) throw new Error('[models] No experience with endDate "Present"');
  return current;
};

// --- Home ----------------------------------------------------------------------------------

export type HomeExperienceItem = {
  company: string;
  role: string;
  period: string;
  summary?: string;
  href: string;
};

export type HomeProjectItem = {
  name: string;
  description: string;
  /** GitHub (or the project's own) URL */
  url?: string;
  /** The project's page; Joke projects have none. */
  href?: string;
};

export type HomePostItem = {
  title: string;
  description: string;
  date: string;
  href: string;
};

export type HomeLink = { label: string; href: string };

export type HomeModel = {
  name: string;
  /** "Product Engineer at PortSwigger" */
  role: string;
  /** For JSON-LD: the current job title and employer */
  title: string;
  company: string;
  url: string;
  /** "London, UK" */
  location: string;
  /** For JSON-LD `address` */
  address: { city: string; countryCode: string };
  profiles: ProfileLink[];
  blurb: string;
  about: string[];
  /** The looking line while the `looking` flag is on, else null */
  looking: string | null;
  experience: HomeExperienceItem[];
  projects: {
    featured: HomeProjectItem[];
    more: HomeProjectItem[];
    /** Dev mode only */
    joke: HomeProjectItem[];
  };
  posts: HomePostItem[];
  links: HomeLink[];
};

const fullProjectsById = new Map(fullProjects.map((p) => [p.id, p]));

const projectItem = (p: FullProject, withPage: boolean): HomeProjectItem => ({
  name: p.name,
  description: p.description ?? "",
  url: p.url,
  href: withPage ? routes.project(p.id) : undefined
});

const curatedProjects = (ids: readonly string[]): FullProject[] =>
  ids.map((id) => {
    const p = fullProjectsById.get(id);
    if (!p) throw new Error(`[models] Curated project "${id}" doesn't resolve (not a projectOverrides key?)`);
    return p;
  });

const experienceItem = (e: FullExperience): HomeExperienceItem => ({
  company: e.company,
  role: roleTitle(e.title),
  period: yearPeriod(e.startDate, e.endDate),
  summary: e.summary,
  href: routes.experience(e.id)
});

const educationItem = (edu: Education): HomeExperienceItem => ({
  company: edu.institution ?? "",
  role: edu.studyType ?? "",
  period: yearPeriod(String(edu.startDate ?? ""), String(edu.endDate ?? "")),
  href: routes.experience(educationId(edu))
});

export const homeModel = (): HomeModel => {
  const current = currentExperience();
  const title = roleTitle(current.title);
  const { city, countryCode } = profile.location;

  return {
    name: profile.name,
    role: `${title} at ${current.company}`,
    title,
    company: current.company,
    url: profile.url,
    location: `${city}, ${countryCode}`,
    address: { city, countryCode },
    profiles: profile.profiles,
    blurb: profile.blurb,
    about: profile.about({ title, company: current.company, city }),
    looking: looking ? profile.lookingLine : null,
    experience: [...fullExperiences.map(experienceItem), ...education().map(educationItem)],
    projects: {
      featured: curatedProjects(curated.featured).map((p) => projectItem(p, true)),
      more: curatedProjects(curated.more).map((p) => projectItem(p, true)),
      joke: fullProjects
        .filter((p) => p.category === "Joke")
        .sort((a, b) => a.order - b.order)
        .map((p) => projectItem(p, false))
    },
    posts: blogPosts.map((p) => ({ title: p.title, description: p.description, date: p.date, href: routes.post(p.slug) })),
    links: [
      { label: fileLabels.cvMd, href: routes.cv },
      { label: fileLabels.cvPdf, href: files.cvPdf },
      ...profile.profiles.map((p) => ({ label: p.network, href: p.url })),
      { label: fileLabels.cvJson, href: files.cvJson }
    ]
  };
};

/** The site's meta description: who, what and where, then the blurb. Derived, so it can't drift from the data. */
export const siteDescription = (home: HomeModel): string => `${home.name}, ${home.role}, ${home.location}. ${home.blurb}`;

/** ISO 3166-1 alpha-2 for a country code as written in the data: the CV says "UK", ISO says "GB". */
const isoCountry = (code: string): string => ({ UK: "GB" })[code] ?? code;

/** schema.org Person for the home page's JSON-LD, from the home model */
export const personJsonLd = (home: HomeModel) => ({
  "@context": "https://schema.org",
  "@type": "Person",
  name: home.name,
  url: home.url,
  jobTitle: home.title,
  worksFor: { "@type": "Organization", name: home.company },
  address: { "@type": "PostalAddress", addressLocality: home.address.city, addressCountry: isoCountry(home.address.countryCode) },
  sameAs: home.profiles.map((p) => p.url)
});

// --- File pages ----------------------------------------------------------------------------

export type RoleModel = {
  kind: "role";
  company: string;
  role: string;
  /** "2026 – now" */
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
      period: yearPeriod(role.startDate, role.endDate),
      dates: fullPeriod(role.startDate, role.endDate),
      summary: role.summary,
      // The CV bullets, matched by id; roles not on the CV fall back to their website highlights.
      bullets: cvExperiencesById[id]?.highlights ?? role.highlights.map((h) => h.text)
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

// --- CV ------------------------------------------------------------------------------------

/** The CV without contact details (email, phone), whatever the environment. Every agent-facing output goes through this. */
export const publicCv = (cv: CV): CV => {
  if (!cv.basics) return { ...cv };
  const basics = { ...cv.basics };
  delete basics.email;
  delete basics.phone;
  return { ...cv, basics };
};

/** The public cv.json document (also served at /cv.json) */
export const cvJson = (): CV => publicCv({ ...cvData, projects: CVProjects });

/** cv.json as served: the build writes this to public/cv.json */
export const cvJsonText = (): string => JSON.stringify(cvJson(), null, 2);
