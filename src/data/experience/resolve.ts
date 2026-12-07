import { experiences } from "./experiences";
import { experienceSiteOverrides } from "./siteOverrides";
import { experienceCvOverrides } from "./cvOverrides";
import type { CvSkill, FullExperience, CVExperience, TaggedHighlight } from "@/data/types/Experience";

/** Resolve a base experience + website overrides → FullExperience */
const resolveFullExperience = (id: string): FullExperience | undefined => {
  const base = experiences.find((e) => e.id === id);
  if (!base) {
    console.warn(`[experience/resolve] Override references unknown experience: "${id}"`);
    return undefined;
  }

  const override = experienceSiteOverrides[id] ?? {};

  // Merge highlight-level overrides
  const highlights: TaggedHighlight[] = base.highlights.map((h, i) => {
    const ho = override.highlightOverrides?.[i];
    return ho ? { ...h, ...ho } : h;
  });

  return {
    id,
    company: override.company ?? base.company,
    title: override.title ?? base.title,
    product: override.product ?? base.product,
    techStack: override.techStack ?? base.techStack,
    startDate: override.startDate ?? base.startDate,
    endDate: override.endDate ?? base.endDate,
    summary: override.summary ?? base.summary,
    focus: override.focus ?? base.focus,
    headline: override.headline ?? base.headline,
    highlights
  };
};

/** Resolve a base experience + CV overrides → CVExperience (JSON Resume compliant) */
const resolveCVExperience = (id: string): CVExperience | undefined => {
  const base = experiences.find((e) => e.id === id);
  if (!base) {
    console.warn(`[experience/resolve] CV override references unknown experience: "${id}"`);
    return undefined;
  }

  // `role` and `skills` build the position; they aren't JSON Resume fields, so they stay out of the entry.
  const { role, skills, ...override } = experienceCvOverrides[id] ?? {};
  const built = role && skills ? [role, ...skills.map((group) => group.map(skillName).join(", "))].join(" • ") : undefined;

  return {
    name: override.name ?? base.company,
    position: override.position ?? built ?? `${base.title} • ${base.techStack.join(", ")}`,
    startDate: override.startDate ?? base.startDate,
    endDate: override.endDate ?? base.endDate,
    highlights: override.highlights ?? base.highlights.map((h) => h.text),
    ...override
  };
};

const skillName = (skill: CvSkill): string => (typeof skill === "string" ? skill : skill.stack);

/** Every role on the site (the keys of siteOverrides, in order), with its website overrides applied */
export const fullExperiences: FullExperience[] = Object.keys(experienceSiteOverrides)
  .map(resolveFullExperience)
  .filter((e): e is FullExperience => !!e);

/** CV work entries keyed by experience ID, so other views can reuse the CV bullets */
export const cvExperiencesById: Record<string, CVExperience> = Object.fromEntries(
  Object.keys(experienceCvOverrides).flatMap((id) => {
    const cv = resolveCVExperience(id);
    return cv ? [[id, cv]] : [];
  })
);

/** Each CV role's tech stack (its skills marked `stack(…)` in cvOverrides), keyed by experience ID; none for a role without */
export const cvStackById: Record<string, string[]> = Object.fromEntries(
  Object.entries(experienceCvOverrides).flatMap(([id, o]) => {
    const names = (o.skills ?? []).flat().flatMap((s) => (typeof s === "string" ? [] : [s.stack]));
    return names.length ? [[id, names]] : [];
  })
);

/** For cvData.ts — flat JSON Resume compliant work entries, in experienceCvOverrides order */
export const cvExperiences: CVExperience[] = Object.values(cvExperiencesById);
