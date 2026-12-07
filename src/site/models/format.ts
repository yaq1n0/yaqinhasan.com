/**
 * Display rules: how titles, dates and one-liners from src/data read on the site. Pure string
 * functions, plus the models' one clock (buildTime) that a current role's "now" is read against (nowOr).
 */
import { currentRoleEnds } from "@/data/experience/experiences";

/** "Product Engineer | Burp AT" → "Product Engineer"; "Software Engineer (Full Stack)" → "Software Engineer" */
export const roleTitle = (title: string): string =>
  title
    .split(" | ")[0]
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();

/** The end date of a role that is still running */
export const PRESENT = "Present";

/** The year in a CV date ("June 2026", "2020") */
const yearOf = (date: string): string => date.match(/\d{4}/)?.[0] ?? date;

/** Years only: "2024 – 2026", "2026 – now" */
export const yearPeriod = (start: string, end: string): string => `${yearOf(start)} – ${end === PRESENT ? "now" : yearOf(end)}`;

/** A CV date with its month cut to three letters: "June 2026" → "Jun 2026", "2020" → "2020" */
const shortDate = (date: string): string => date.replace(/^([A-Z][a-z]{2})[a-z]*\.? (\d{4})$/, "$1 $2");

/** Months and years: "Jun 2026 – now", "May 2024 – Jan 2026" */
export const monthPeriod = (start: string, end: string): string => `${shortDate(start)} – ${end === PRESENT ? "now" : shortDate(end)}`;

/** Dates as written in the data: "June 2026 – now", "May 2024 – January 2026" */
export const fullPeriod = (start: string, end: string): string => `${start} – ${end === PRESENT ? "now" : end}`;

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
export const buildTime = (): number => (typeof __BUILD_TIME__ === "number" ? __BUILD_TIME__ : Date.now());

/**
 * A CV position split for the screen: the role, then the skills on their own line.
 * "Product Engineer | Burp AT & Burp Suite • AI Agents, Evals • AWS" → { role: "Product Engineer | Burp AT & Burp Suite", skills: "AI Agents, Evals • AWS" }
 */
export const splitPosition = (position: string): { role: string; skills?: string } => {
  const [role, ...skills] = position.split(" • ");
  return { role, skills: skills.length ? skills.join(" • ") : undefined };
};

/** A post's date in words: "2026-03-30" → "30 March 2026", the same on the server and in every time zone */
export const longDate = (iso: string): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A one-liner fit for a list: non-empty, trimmed, at most 120 characters and not shouting. */
export const isUsableDescription = (text: string | undefined): text is string =>
  !!text && text === text.trim() && text.length > 0 && text.length <= 120 && text !== text.toUpperCase();
