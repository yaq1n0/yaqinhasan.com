/**
 * Facts about me that have no other home in src/data. `cvData.basics` picks name, url, location
 * and profiles from here; the prose (blurb, about) is site-only and must not reach cv.json.
 * Prose must not retype facts that live elsewhere (employer, city): interpolate them instead.
 */

export type ProfileLink = { network: string; username: string; url: string };

export type Profile = {
  name: string;
  url: string;
  location: { city: string; countryCode: string };
  profiles: ProfileLink[];
  /** One or two sentences under the name in the sidebar. */
  blurb: string;
  /** About section paragraphs. */
  about: string[];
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
  blurb: "",
  about: [],
  lookingLine: "Looking for my next role"
};

/** URL of the profile on `network` (e.g. "GitHub"); throws if it's missing so a typo can't ship a dead link. */
export const profileUrl = (network: string): string => {
  const link = profile.profiles.find((p) => p.network === network);
  if (!link) throw new Error(`[profile] No profile for network "${network}"`);
  return link.url;
};
