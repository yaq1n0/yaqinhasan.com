/**
 * Hand-curated projects for the site, in display order. Only these are listed and get a file
 * (`/projects/<id>`); everything else is reachable via GitHub. Ids are keys of projectOverrides.
 */
export const curated = {
  /** Shown in the Projects section. */
  featured: ["opl-py", "CryptIt", "TrayRunner", "STQL", "mikoshidb.net", "prompt-as-endpoint"],
  /** Behind the "More projects" disclosure. */
  more: ["ThymPi", "pwordGen.com", "FlutterRoboCopy", "TetrECS", "EloSimulator"]
} as const satisfies Record<string, readonly string[]>;

export type CuratedProjectId = (typeof curated)[keyof typeof curated][number];
