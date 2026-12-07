/**
 * Entries the home, folder and page models share: education entries and their ids, a role's
 * bullets and stack, and the resolved projects by id.
 */
import { cvData } from "@/data/cvData";
import { cvExperiencesById, cvStackById } from "@/data/experience/resolve";
import { fullProjects } from "@/data/projects/resolve";
import type { CV } from "@/data/types/CV";
import type { FullExperience } from "@/data/types/Experience";

export type Education = NonNullable<CV["education"]>[number];

export const education = (): Education[] => cvData.education ?? [];

const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Education entries have no id in the data; derive a stable one from the institution. */
export const educationId = (edu: Education): string => slugify(edu.institution ?? "education");

/** A role's full bullets: the CV's, matched by id; roles not on the CV fall back to their website highlights. */
export const roleBullets = (role: FullExperience): string[] => cvExperiencesById[role.id]?.highlights ?? role.highlights.map((h) => h.text);

/** A role's tech stack: the CV's (its skills marked `stack(…)`), matched by id; roles without one fall back to their techStack. */
export const roleStack = (role: FullExperience): string[] => cvStackById[role.id] ?? role.techStack;

export const fullProjectsById = new Map(fullProjects.map((p) => [p.id, p]));
