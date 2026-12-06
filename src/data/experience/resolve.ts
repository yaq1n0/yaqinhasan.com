import { experiences } from "./experiences";
import { experienceSiteOverrides } from "./siteOverrides";
import { experienceCvOverrides } from "./cvOverrides";
import type { FullExperience, CVExperience, TaggedHighlight } from "@/data/types/Experience";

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

  const override = experienceCvOverrides[id] ?? {};

  return {
    name: override.name ?? base.company,
    position: override.position ?? `${base.title} • ${base.techStack.join(", ")}`,
    startDate: override.startDate ?? base.startDate,
    endDate: override.endDate ?? base.endDate,
    highlights: override.highlights ?? base.highlights.map((h) => h.text),
    ...override
  };
};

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

/** For cvData.ts — flat JSON Resume compliant work entries, in experienceCvOverrides order */
export const cvExperiences: CVExperience[] = Object.values(cvExperiencesById);
