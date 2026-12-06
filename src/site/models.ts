/**
 * View models: plain data, already in display shape, built from src/data. The Vue components
 * (human view) and the Markdown/JSON renderers (agent view, build outputs) both read these, so
 * every fact has one source. No Vite-only APIs, and one clock: a current role's "now" (buildTime, nowOr).
 * Use relative imports so tsx scripts can load this module outside Vite.
 */
import { cvData } from "../data/cvData";
import { profile } from "../data/profile";
import { looking } from "../data/featureFlags";
import { fullExperiences, cvExperiencesById } from "../data/experience/experienceHelpers";
import { currentRoleEnds } from "../data/experience/experiences";
import { fullProjects, CVProjects } from "../data/projects/projectHelpers";
import { curated } from "../data/projects/curated";
import { blogPosts, blogPostsBySlug } from "../data/blog/blogPosts";
import { dirs, dirTitle, fileLabels, files, routes } from "./paths";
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

/** A CV date with its month cut to three letters: "June 2026" → "Jun 2026", "2020" → "2020" */
const shortDate = (date: string): string => date.replace(/^([A-Z][a-z]{2})[a-z]*\.? (\d{4})$/, "$1 $2");

/** Months and years: "Jun 2026 – now", "May 2024 – Jan 2026" */
export const monthPeriod = (start: string, end: string): string => `${shortDate(start)} – ${end === PRESENT ? "now" : shortDate(end)}`;

/**
 * A period that ends in "now", once the current role has ended: from the January after `ends` (UTC),
 * "now" reads as that month ("Jun 2026 – now" → "Jun 2026 – Dec 2026"). Pure: the caller passes the clock.
 */
export const nowOr = (period: string, now: number, ends: string | null = currentRoleEnds ?? null): string => {
  const year = Number(ends?.match(/\d{4}/)?.[0]);
  return ends && year && now >= Date.UTC(year + 1, 0, 1) ? period.replace(/now$/, ends) : period;
};

declare const __BUILD_TIME__: number | undefined;

/**
 * When the site was built (ms). Vite defines __BUILD_TIME__ (vite.config.mjs), so the browser builds the same
 * models the prerendered HTML came from and hydration matches; where Vite didn't compile this module (the tsx
 * scripts that write llms.txt and the .md files right after the build, and the tests) it is the current time.
 */
const buildTime = (): number => (typeof __BUILD_TIME__ === "number" ? __BUILD_TIME__ : Date.now());

/** Dates as written in the data: "June 2026 – now", "May 2024 – January 2026" */
const fullPeriod = (start: string, end: string): string => `${start} – ${end === PRESENT ? "now" : end}`;

/** A post's date in words: "2026-03-30" → "30 March 2026", the same on the server and in every time zone */
export const longDate = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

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
  /** The product worked on ("Burp AT & Burp Suite"); none for education */
  product?: string;
  /** Roles: "Jun 2026 – now"; education: "2020 – 2023" */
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
  /** The current job title, "Product Engineer" (the sidebar adds the city) */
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
  tagline: string;
  about: string[];
  /** Under About: what I do, in one sentence */
  lede: string;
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
  product: e.product,
  period: nowOr(monthPeriod(e.startDate, e.endDate), buildTime()),
  summary: e.summary,
  href: routes.experience(e.id)
});

/** A role's full bullets: the CV's, matched by id; roles not on the CV fall back to their website highlights. */
const roleBullets = (role: FullExperience): string[] => cvExperiencesById[role.id]?.highlights ?? role.highlights.map((h) => h.text);

const educationItem = (edu: Education): HomeExperienceItem => ({
  company: edu.institution ?? "",
  role: edu.studyType ?? "",
  period: yearPeriod(String(edu.startDate ?? ""), String(edu.endDate ?? "")),
  href: routes.experience(educationId(edu))
});

const postItem = (p: (typeof blogPosts)[number]): HomePostItem => ({ title: p.title, description: p.description, date: p.date, href: routes.post(p.slug) });

export const homeModel = (): HomeModel => {
  const current = currentExperience();
  const title = roleTitle(current.title);
  const { city, countryCode } = profile.location;

  return {
    name: profile.name,
    role: title,
    title,
    company: current.company,
    url: profile.url,
    location: `${city}, ${countryCode}`,
    address: { city, countryCode },
    profiles: profile.profiles,
    blurb: profile.blurb,
    tagline: profile.tagline,
    about: profile.about({ title, city }),
    lede: profile.lede,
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
    posts: blogPosts.map(postItem),
    links: [
      { label: fileLabels.cv, href: routes.cv },
      { label: fileLabels.cvPdf, href: files.cvPdf },
      ...profile.profiles.map((p) => ({ label: p.network, href: p.url })),
      { label: fileLabels.cvJson, href: files.cvJson }
    ]
  };
};

/** The site's meta description: who, what and where, then the blurb and tagline. Derived, so it can't drift from the data. */
export const siteDescription = (home: HomeModel): string => `${home.name}, ${home.role}, ${home.location}. ${home.blurb} ${home.tagline}`;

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

// --- Folder pages --------------------------------------------------------------------------

/** A role or education entry as the home page lists it, plus a role's full CV bullets (none for education) */
export type ExperienceFolderItem = HomeExperienceItem & { bullets: string[] };

/**
 * A folder's page (/experience, /projects, /blog): home's section for that folder, expanded. Every
 * file in the folder, in the tree's order, each linking to its page.
 */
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
