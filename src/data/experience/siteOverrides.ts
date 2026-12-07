import type { ExperienceOverride } from "@/data/types/Experience";

/**
 * Website-specific overrides per experience ID.
 * Only experiences listed here appear on the site (home, /experience and their own pages).
 * Key = BaseExperience.id from experiences.ts.
 */
export const experienceSiteOverrides: Record<string, ExperienceOverride> = {
  portswigger: {},
  "cambridge-kinetics": {
    // No overrides needed yet — base data is already website-ready.
    // Examples of what you could override:
    // title: "Full Stack Software Engineer",
    // techStack: ["C# .NET", "TypeScript", "Azure", "MongoDB", "Vue", "GraphQL", "Stripe"],
    // highlightOverrides: { 0: { tags: ["Featured", "AI", "Backend"] } },
  }
};
