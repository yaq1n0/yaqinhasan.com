import type { ProjectOverride } from "@/data/projects/overrides/withCategory";
import { desktopOverrides } from "@/data/projects/overrides/desktop";
import { webOverrides } from "@/data/projects/overrides/web";
import { packageOverrides } from "@/data/projects/overrides/package";
import { academicOverrides } from "@/data/projects/overrides/academic";
import { otherOverrides } from "@/data/projects/overrides/other";
import { jokeOverrides } from "@/data/projects/overrides/joke";

// Key is GitHub repo name (= project ID); category is embedded via withCategory
export const projectSiteOverrides: Record<string, ProjectOverride> = {
  ...webOverrides,
  ...desktopOverrides,
  ...packageOverrides,
  ...academicOverrides,
  ...otherOverrides,
  ...jokeOverrides
};
