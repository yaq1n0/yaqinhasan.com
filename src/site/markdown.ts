/**
 * The agent view's renderers: pure functions from the view models to the files agents read
 * (index.md, cv.md, experience/projects/blog .md files, llms.txt). The build writes their output
 * to dist/ (scripts/generate-agent-files.ts, via siteTree()) and the sidebar's agent toggle shows
 * the same output, so what an agent fetches is exactly what the toggle shows.
 *
 * Byte-stable: no clocks, no environment. Contact details can't appear: the CV arrives through
 * publicCv(). Use relative imports so tsx scripts can load this module outside Vite.
 */
import { siteDescription, type ExperienceModel, type HomeModel, type PostModel, type ProjectModel } from "./models";
import { fileLabels, files, sections } from "./paths";
import type { SiteDir, SiteFile } from "./tree";
import type { CV } from "../data/models/CV";
import { llmsNote } from "../data/agentCopy";

// --- Helpers -------------------------------------------------------------------------------

/** Joins blocks with one blank line between them and ends the file with one newline */
const doc = (...blocks: (string | false | undefined)[]): string =>
  blocks
    .filter((b): b is string => !!b)
    .join("\n\n")
    .replace(/\n*$/, "\n");

const list = (items: string[]): string => items.map((i) => `- ${i}`).join("\n");

/** A YAML scalar: JSON strings are valid YAML, so quoting through JSON escapes anything awkward. */
const yaml = (value: string | number | string[]): string => JSON.stringify(value);

/** YAML front matter from the defined entries */
const frontMatter = (entries: Record<string, string | number | string[] | undefined>): string =>
  [
    "---",
    ...Object.entries(entries)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => `${k}: ${yaml(v as string | number | string[])}`),
    "---"
  ].join("\n");

const sectionLabel = (id: (typeof sections)[number]["id"]): string => sections.find((s) => s.id === id)?.label ?? id;

/** "https://github.com/yaq1n0/opl-py" → its README on GitHub; other URLs have none we can name */
const readmeUrl = (url: string | undefined): string | undefined => (url && /^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(url) ? `${url}#readme` : undefined);

// --- Home ----------------------------------------------------------------------------------

/**
 * /index.md: name, who and where, About, then one section per folder previewing its files (each
 * linking its .md), then links to the CV formats and profiles. Links are absolute, so the file
 * makes sense out of context.
 */
export const homeMd = (home: HomeModel): string => {
  const abs = (path: string) => `${home.url}${path}`;
  const md = (href: string) => abs(`${href}.md`);
  const projects = [...home.projects.featured, ...home.projects.more];

  return doc(
    `# ${home.name}`,
    `> ${siteDescription(home)}`,
    `## ${sectionLabel("about")}`,
    ...home.about,
    `## ${sectionLabel("experience")}`,
    list(home.experience.map((e) => `[${e.company}](${md(e.href)}), ${e.role} (${e.period})${e.summary ? `: ${e.summary}` : ""}`)),
    `## ${sectionLabel("projects")}`,
    list(projects.map((p) => `[${p.name}](${p.href ? md(p.href) : p.url})${p.description ? `: ${p.description}` : ""}${p.href && p.url ? ` (${p.url})` : ""}`)),
    `## ${sectionLabel("writing")}`,
    list(home.posts.map((p) => `[${p.title}](${md(p.href)}) (${p.date}): ${p.description}`)),
    "## Links",
    list([
      `${fileLabels.cvMd}: ${abs(files.cvMd)}`,
      `${fileLabels.cvJson}: ${abs(files.cvJson)}`,
      `${fileLabels.cvPdf}: ${abs(files.cvPdf)}`,
      ...home.profiles.map((p) => `${p.network}: ${p.url}`),
      `${fileLabels.llms}: ${abs(files.llms)}`
    ])
  );
};

// --- CV ------------------------------------------------------------------------------------

const dates = (start: unknown, end: unknown): string => [start, end].filter(Boolean).map(String).join(" – ");

/**
 * /cv.md: the CV as Markdown, in RenderCV's order (experience, education, projects, skills).
 * Pass it publicCv(...) (cvJson() is): it prints whatever basics it is given.
 */
export const cvMd = (cv: CV): string => {
  const basics = cv.basics ?? {};
  const where = [basics.location?.city, basics.location?.countryCode].filter(Boolean).join(", ");

  return doc(
    `# ${basics.name ?? ""}`,
    basics.label,
    basics.summary,
    list([...(where ? [where] : []), ...(basics.url ? [basics.url] : []), ...(basics.profiles ?? []).map((p) => `${p.network}: ${p.url}`)]),
    !!cv.work?.length && "## Experience",
    ...(cv.work ?? []).map((job) =>
      doc(`### ${job.name} (${dates(job.startDate, job.endDate)})`, job.position, job.highlights?.length ? list(job.highlights) : undefined).trimEnd()
    ),
    !!cv.education?.length && "## Education",
    ...(cv.education ?? []).map((edu) =>
      doc(
        `### ${edu.institution} (${dates(edu.startDate, edu.endDate)})`,
        edu.studyType,
        edu.courses?.length ? list(edu.courses) : undefined,
        edu.score
      ).trimEnd()
    ),
    !!cv.projects?.length && "## Projects",
    ...(cv.projects ?? []).map((p) => doc(`### ${p.name}`, p.description, p.keywords?.length ? p.keywords.join(", ") : undefined).trimEnd()),
    !!cv.skills?.length && "## Skills",
    cv.skills?.length ? list(cv.skills.map((s) => `${s.name}: ${(s.keywords ?? []).join(", ")}`)) : undefined
  );
};

// --- File pages ----------------------------------------------------------------------------

/** /experience/<id>.md: front matter, then the full CV bullets (roles) or the courses (education) */
export const experienceMd = (model: ExperienceModel): string =>
  model.kind === "role"
    ? doc(
        frontMatter({ company: model.company, role: model.role, dates: model.dates, summary: model.summary }),
        `# ${model.role}, ${model.company}`,
        model.summary,
        list(model.bullets)
      )
    : doc(
        frontMatter({ institution: model.institution, degree: model.degree, period: model.period }),
        `# ${model.degree}, ${model.institution}`,
        model.courses.length ? list(model.courses) : undefined
      );

/** /projects/<id>.md: front matter, the one-liner, the repo URL and its README on GitHub (the raw README isn't stored) */
export const projectMd = (model: ProjectModel): string => {
  const readme = readmeUrl(model.url);
  return doc(
    frontMatter({ name: model.name, description: model.description || undefined, url: model.url }),
    `# ${model.name}`,
    model.description,
    list([...(model.url ? [`Code: ${model.url}`] : []), ...(readme ? [`README: ${readme}`] : [])])
  );
};

/** /blog/<slug>.md: front matter, then the post's Markdown as written */
export const postMd = (post: PostModel): string =>
  doc(frontMatter({ title: post.title, date: post.date, description: post.description, tags: post.tags }), post.content.replace(/^\n+/, ""));

// --- llms.txt ------------------------------------------------------------------------------

/**
 * /llms.txt (llmstxt.org): H1 name, a blockquote summary, then one H2 per folder of the tree listing
 * its files with absolute links. Walks the tree, so every served file is listed.
 */
export const llmsTxt = (tree: SiteDir, home: HomeModel): string => {
  const item = (f: SiteFile) => `[${f.title}](${home.url}${f.path})${f.description ? `: ${f.description}` : ""}`;
  const rootFiles = tree.children.filter((n): n is SiteFile => n.kind === "file" && n.path !== files.llms);
  const folders = tree.children.filter((n): n is SiteDir => n.kind === "dir");
  const folderLabel = (dir: SiteDir) => sections.find((s) => "dir" in s && s.dir === dir.path)?.label ?? dir.path;

  return doc(
    `# ${home.name}`,
    `> ${siteDescription(home)}`,
    llmsNote,
    "## Site",
    list(rootFiles.map(item)),
    ...folders.flatMap((dir) => [`## ${folderLabel(dir)}`, list(dir.children.filter((n): n is SiteFile => n.kind === "file").map(item))])
  );
};
