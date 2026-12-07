/**
 * The CV: the public cv.json document, and the /cv page (printed to cv.pdf by `render:cv`).
 * Of these models, only the page's `details` carries contact details (email, phone), and only while `looking`.
 * They come from build-time env (see cvData): a build that sets them inlines them into the site's JS bundle,
 * which every page loads, so setting them makes them public whatever this model shows.
 */
import { cvData } from "@/data/cvData";
import { looking } from "@/data/featureFlags";
import type { CV } from "@/data/types/CV";
import { displayUrl } from "@/site/paths";
import { buildTime, monthPeriod, nowOr, PRESENT, splitPosition, yearPeriod } from "./format";

type Basics = NonNullable<CV["basics"]>;

/** The `basics` fields that are public. Anything else (email, phone, or a field added later) is dropped. */
const publicBasicsFields = new Set<string>(["name", "url", "location", "profiles"] satisfies (keyof Basics)[]);

/**
 * The CV without contact details (email, phone), whatever the environment: `basics` keeps only the
 * allowlisted fields, in the source's key order. Every agent-facing output goes through this.
 */
export const publicCv = (cv: CV): CV => {
  if (!cv.basics) return { ...cv };
  const basics: Basics = Object.fromEntries(Object.entries(cv.basics).filter(([key]) => publicBasicsFields.has(key)));
  return { ...cv, basics };
};

/** The public cv.json document */
export const cvJson = (): CV => publicCv(cvData);

/** cv.json as served at /cv.json */
export const cvJsonText = (): string => JSON.stringify(cvJson(), null, 2);

/** One item of the CV header's contact lines: a link, or plain text */
export type CvContactItem = { text: string; href?: string };

/** How a CV role reads on screen (print keeps the CV's own text): the site's dates, and the skills under the role */
export type CvWorkLine = {
  /** "Jun 2026 – now" */
  period: string;
  /** "Product Engineer | Burp AT & Burp Suite" */
  role?: string;
  /** "AI Agents, Guardrails … • Python (Strands Agents), …" */
  skills?: string;
};

export type CvPageModel = {
  /** The public CV: no email or phone, whatever the environment */
  cv: CV;
  /** On screen, one per `cv.work` entry, in order */
  work: CvWorkLine[];
  /** On screen, each `cv.education` entry's years ("2020 – 2023"), in order */
  educationPeriods: string[];
  /** The site and profiles, shown without their scheme */
  links: CvContactItem[];
  /** Email, phone and location while looking; empty otherwise */
  details: CvContactItem[];
};

/**
 * /cv. `cv` and `showContact` default to the real CV (whose email and phone come from the
 * environment, see cvData) and the `looking` flag; tests pass their own.
 */
export const cvPageModel = (cv: CV = cvData, showContact: boolean = looking): CvPageModel => {
  const basics = cv.basics ?? {};
  const urls = [basics.url, ...(basics.profiles ?? []).map((p) => p.url)].filter((url): url is string => !!url);

  const details: CvContactItem[] = [];
  if (showContact) {
    if (basics.email) details.push({ text: basics.email, href: `mailto:${basics.email}` });
    if (basics.phone) details.push({ text: basics.phone });
    const place = [basics.location?.city, basics.location?.countryCode].filter(Boolean).join(", ");
    if (place) details.push({ text: place });
  }

  const work = (cv.work ?? []).map((job) => ({
    period: nowOr(monthPeriod(job.startDate ?? "", job.endDate || PRESENT), buildTime()),
    ...(job.position ? splitPosition(job.position) : {})
  }));
  const educationPeriods = (cv.education ?? []).map((edu) => yearPeriod(String(edu.startDate ?? ""), String(edu.endDate ?? "")));

  return { cv: publicCv(cv), work, educationPeriods, links: urls.map((url) => ({ text: displayUrl(url), href: url })), details };
};
