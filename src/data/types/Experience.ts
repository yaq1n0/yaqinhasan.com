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
  /** 3–4 areas the role centres on, lower case, for the focus line on /experience and the role's page ("evals") */
  focus?: string[];
  /**
   * The role's standout result, the one line /experience shows for it: a short rewrite of one of its bullets.
   * The owner picks it; change it freely (keep it to facts the role's bullets already disclose).
   */
  headline?: string;
  highlights: TaggedHighlight[];
};

/** Override shape for website-specific tweaks (mirrors ProjectOverride pattern) */
export type ExperienceOverride = Partial<Omit<BaseExperience, "id" | "highlights">> & {
  /** Override individual highlights by index (it can't add highlights: only the base's are kept) */
  highlightOverrides?: Partial<Record<number, Partial<TaggedHighlight>>>;
};

/** One of a role's CV skills: plain text, or one of its tech stack (`{ stack }`), which the site shows as the role's stack line */
export type CvSkill = string | { stack: string };

/**
 * A role's CV override: any CV field, or `role` with `skills`, from which the CV's `position` is built
 * ("<role> • <group> • <group>", each group's skills joined with ", ").
 */
export type ExperienceCvOverride = Partial<CVExperience> & {
  /** The CV's role line: "Product Engineer | Burp AT & Burp Suite" */
  role?: string;
  /** The skills after the role, in groups */
  skills?: CvSkill[][];
};

/** Resolved experience for the site: the base experience with its website overrides applied (same shape) */
export type FullExperience = BaseExperience;
