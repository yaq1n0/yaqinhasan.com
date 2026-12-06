/**
 * The CV: the public cv.json document, and the /cv page (printed to cv.pdf by `render:cv`).
 * Contact details (email, phone) only ever reach the page's `details`, and only while `looking`.
 */
import { cvData } from "@/data/cvData";
import { looking } from "@/data/featureFlags";
import type { CV } from "@/data/types/CV";
import { displayUrl } from "@/site/paths";

/** The CV without contact details (email, phone), whatever the environment. Every agent-facing output goes through this. */
export const publicCv = (cv: CV): CV => {
  if (!cv.basics) return { ...cv };
  const basics = { ...cv.basics };
  delete basics.email;
  delete basics.phone;
  return { ...cv, basics };
};

/** The public cv.json document */
export const cvJson = (): CV => publicCv(cvData);

/** cv.json as served at /cv.json */
export const cvJsonText = (): string => JSON.stringify(cvJson(), null, 2);

/** One item of the CV header's contact lines: a link, or plain text */
export type CvContactItem = { text: string; href?: string };

export type CvPageModel = {
  /** The public CV: no email or phone, whatever the environment */
  cv: CV;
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

  return { cv: publicCv(cv), links: urls.map((url) => ({ text: displayUrl(url), href: url })), details };
};
