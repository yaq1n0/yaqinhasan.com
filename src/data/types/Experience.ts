import { CV } from "./CV";

/** (jsonResume compliant! derive from CV type) experience (called "work" in the jsonresume schema) type in the CV type */
export type CVExperience = NonNullable<CV["work"]>[number];

// --- Rich experience types for the website pipeline ---

/** Tag categories for highlights */
export type HighlightTag = "Featured" | "AI" | "Backend" | "Integrations" | "Infra" | "DevOps" | "Mentoring";

/** A single highlight and its tags. Nothing reads the tags yet: the site and the CV show the text only. */
export type TaggedHighlight = {
  text: string;
  tags: HighlightTag[];
};

/** Source-of-truth experience shape (any structure we want) */
export type BaseExperience = {
  id: string;
  company: string;
  title: string;
  /** The product worked on, shown beside the role ("Burp AT & Burp Suite") */
  product?: string;
  techStack: string[];
  startDate: string;
  endDate: string;
  /** One plain sentence on what the role is about, for the home page. */
  summary?: string;
  highlights: TaggedHighlight[];
};

/** Override shape for website-specific tweaks (mirrors ProjectOverride pattern) */
export type ExperienceOverride = Partial<Omit<BaseExperience, "id" | "highlights">> & {
  /** Override individual highlights by index (it can't add highlights: only the base's are kept) */
  highlightOverrides?: Partial<Record<number, Partial<TaggedHighlight>>>;
};

/** Resolved experience for the site: the base experience with its website overrides applied (same shape) */
export type FullExperience = BaseExperience;
