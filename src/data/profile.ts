/**
 * Facts about me that have no other home in src/data. `cvData.basics` picks name, url, location
 * and profiles from here; the prose (blurb, about) is site-only and must not reach cv.json.
 * Prose must not retype facts that live elsewhere (employer, city): interpolate them instead.
 * `about` takes those facts as arguments (homeModel derives and passes them), so this module
 * imports nothing and can't form an import cycle with the data it describes.
 */

export type ProfileLink = { network: string; username: string; url: string };

/** Facts the prose mentions, derived elsewhere and passed in */
export type ProfileFacts = {
  /** Current job title, e.g. "Product Engineer" */
  title: string;
  /** Current employer, e.g. "PortSwigger" */
  company: string;
  /** e.g. "London" */
  city: string;
};

/**
 * A job title as a noun phrase in a sentence: words are lowercased except acronyms (all caps),
 * and the article is picked from the rendered phrase. "Product Engineer" → "a product engineer",
 * "AI Engineer" → "an AI engineer". (Vowel letter only: titles like "Honours…" or "UX…" would need care.)
 */
const titleInProse = (title: string): string => {
  const phrase = title
    .split(" ")
    .map((word) => (word.length > 1 && word === word.toUpperCase() ? word : word.toLowerCase()))
    .join(" ");
  return `${/^[aeiou]/i.test(phrase) ? "an" : "a"} ${phrase}`;
};

export type Profile = {
  name: string;
  url: string;
  location: { city: string; countryCode: string };
  profiles: ProfileLink[];
  /** One or two sentences under the name in the sidebar. */
  blurb: string;
  /** About section paragraphs, with facts interpolated. */
  about: (facts: ProfileFacts) => string[];
  /** Shown below the blurb while the `looking` feature flag is on. */
  lookingLine: string;
};

export const profile: Profile = {
  name: "Yaqin Hasan",
  url: "https://yaqinhasan.com",
  location: { city: "London", countryCode: "UK" },
  profiles: [
    { network: "LinkedIn", username: "yaqinhasan", url: "https://linkedin.com/in/yaqinhasan" },
    { network: "GitHub", username: "yaq1n0", url: "https://github.com/yaq1n0" }
  ],
  blurb: "I solve complex problems pragmatically. Pull requests on weekdays, personal records on weekends.",
  about: ({ title, company, city }) => [
    `I'm ${titleInProse(title)} in ${city}. I like owning a product feature from the first question to the last measurement: what should we build, did it work, what next.`,
    `Right now that's at ${company}, making its AI agent safer to hand control to. Outside work I lift, and occasionally write code about lifting.`
  ],
  lookingLine: "Looking for my next role"
};

/** URL of the profile on `network` (e.g. "GitHub"); throws if it's missing so a typo can't ship a dead link. */
export const profileUrl = (network: string): string => {
  const link = profile.profiles.find((p) => p.network === network);
  if (!link) throw new Error(`[profile] No profile for network "${network}"`);
  return link.url;
};
