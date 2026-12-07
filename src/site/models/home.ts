/**
 * The home page: who I am, then a list entry per role, education, project and post. The folder
 * pages reuse the entries (folders.ts).
 */
import { profile } from "@/data/profile";
import { looking } from "@/data/featureFlags";
import { fullExperiences } from "@/data/experience/resolve";
import { fullProjects } from "@/data/projects/resolve";
import { curated } from "@/data/projects/curated";
import { blogPosts } from "@/data/blog/blogPosts";
import type { FullExperience } from "@/data/types/Experience";
import type { FullProject } from "@/data/types/Project";
import type { ProfileLink } from "@/data/profile";
import { fileLabels, files, routes } from "@/site/paths";
import { buildTime, monthPeriod, nowOr, PRESENT, roleTitle, yearPeriod } from "./format";
import { education, educationId, fullProjectsById, type Education } from "./entries";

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

/** A run of text, linked when it has an href */
export type TextPart = { text: string; href?: string };

/** Splits text into runs, linking each phrase where it first occurs; a phrase not found is skipped */
export function linkPhrases(text: string, links: { phrase: string; url: string }[]): TextPart[] {
  const found = links
    .map((link) => ({ ...link, at: text.indexOf(link.phrase) }))
    .filter((link) => link.at >= 0)
    .sort((a, b) => a.at - b.at);
  const parts: TextPart[] = [];
  let from = 0;
  for (const { phrase, url, at } of found) {
    if (at < from) continue;
    if (at > from) parts.push({ text: text.slice(from, at) });
    parts.push({ text: phrase, href: url });
    from = at + phrase.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from) });
  return parts;
}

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
  /** The tagline in runs, some linked (profile.taglineLinks), for the sidebar */
  taglineParts: TextPart[];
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

// --- Entries -------------------------------------------------------------------------------

export const projectItem = (p: FullProject, withPage: boolean): HomeProjectItem => ({
  name: p.name,
  description: p.description ?? "",
  url: p.url,
  href: withPage ? routes.project(p.id) : undefined
});

export const curatedProjects = (ids: readonly string[]): FullProject[] =>
  ids.map((id) => {
    const p = fullProjectsById.get(id);
    if (!p) throw new Error(`[models] Curated project "${id}" doesn't resolve (not a projectSiteOverrides key?)`);
    return p;
  });

/** Dev mode's joke projects (category "Joke"), in their order; they link to GitHub, with no page of their own */
export const jokeProjects = (): HomeProjectItem[] =>
  fullProjects
    .filter((p) => p.category === "Joke")
    .sort((a, b) => a.order - b.order)
    .map((p) => projectItem(p, false));

export const experienceItem = (e: FullExperience): HomeExperienceItem => ({
  company: e.company,
  role: roleTitle(e.title),
  product: e.product,
  period: nowOr(monthPeriod(e.startDate, e.endDate), buildTime()),
  summary: e.summary,
  href: routes.experience(e.id)
});

export const educationItem = (edu: Education): HomeExperienceItem => ({
  company: edu.institution ?? "",
  role: edu.studyType ?? "",
  period: yearPeriod(String(edu.startDate ?? ""), String(edu.endDate ?? "")),
  href: routes.experience(educationId(edu))
});

export const postItem = (p: (typeof blogPosts)[number]): HomePostItem => ({
  title: p.title,
  description: p.description,
  date: p.date,
  href: routes.post(p.slug)
});

// --- Home ----------------------------------------------------------------------------------

/** The current role is the one still running (`endDate: "Present"`), with website overrides applied. */
const currentExperience = (): FullExperience => {
  const current = fullExperiences.find((e) => e.endDate === PRESENT);
  if (!current) throw new Error('[models] No experience with endDate "Present"');
  return current;
};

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
    taglineParts: linkPhrases(profile.tagline, profile.taglineLinks),
    about: profile.about({ title, city }),
    lede: profile.lede,
    looking: looking ? profile.lookingLine : null,
    experience: [...fullExperiences.map(experienceItem), ...education().map(educationItem)],
    projects: {
      featured: curatedProjects(curated.featured).map((p) => projectItem(p, true)),
      more: curatedProjects(curated.more).map((p) => projectItem(p, true)),
      joke: jokeProjects()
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
