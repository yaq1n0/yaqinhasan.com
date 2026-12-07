/**
 * Facts about me that have no other home in src/data. `cvData.basics` picks name, url, location
 * and profiles from here; the prose (blurb, tagline, about, lede) is site-only and must not reach cv.json.
 * Prose must not retype facts that live elsewhere (employer, city): interpolate them instead.
 * `about` takes those facts as arguments (homeModel derives and passes them), so this module
 * imports nothing and can't form an import cycle with the data it describes.
 */

export type ProfileLink = { network: string; username: string; url: string };

/** Facts the prose mentions, derived elsewhere and passed in */
export type ProfileFacts = {
  /** Current job title, e.g. "Product Engineer" */
  title: string;
  /** e.g. "London" */
  city: string;
};

/** "a" or "an" for a phrase, by its first letter ("an AI Engineer"). (Vowel letter only: titles like "Honours…" or "UX…" would need care.) */
const article = (phrase: string): string => (/^[aeiou]/i.test(phrase) ? "an" : "a");

export type Profile = {
  name: string;
  url: string;
  location: { city: string; countryCode: string };
  profiles: ProfileLink[];
  /** One sentence under the name in the sidebar. */
  blurb: string;
  /** A quieter line under the blurb. */
  tagline: string;
  /** Phrases in the tagline that link somewhere in the sidebar (each must occur in it once) */
  taglineLinks: { phrase: string; url: string }[];
  /** The home page's opening line(s), with facts interpolated. */
  about: (facts: ProfileFacts) => string[];
  /** Under About on the home page: what I do, in one sentence. */
  lede: string;
  /** The status pill atop the home page while the `looking` feature flag is on. */
  lookingLine: string;
};

const github = { network: "GitHub", username: "yaq1n0", url: "https://github.com/yaq1n0" };

export const profile: Profile = {
  name: "Yaqin Hasan",
  url: "https://yaqinhasan.com",
  location: { city: "London", countryCode: "UK" },
  profiles: [{ network: "LinkedIn", username: "yaqinhasan", url: "https://linkedin.com/in/yaqinhasan" }, github],
  blurb: "Deliver value, delight users, ship fast and iterate.",
  tagline: "Pull requests on weekdays, personal records on weekends.",
  taglineLinks: [
    { phrase: "Pull requests", url: github.url },
    { phrase: "personal records", url: "https://www.openpowerlifting.org/u/yaqinhasan" }
  ],
  about: ({ title, city }) => [`I'm ${article(title)} ${title} in ${city}.`],
  lede: "I build AI agents that people can trust, with guardrails that keep actions safe, analytics that drive product decisions and evals that prove improvement.",
  lookingLine: "Searching for my next role"
};
