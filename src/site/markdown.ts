/**
 * The agent view's renderers: pure functions from the view models to the files agents read
 * (llms.txt, experience/projects/blog .md files; cv.json is models/cv.ts's). The build writes their output
 * to dist/ (scripts/postbuild.ts, via siteTree()) and the sidebar's agent toggle shows
 * the same output, so what an agent fetches is exactly what the toggle shows.
 *
 * Byte-stable: no clocks, no environment. Contact details can't appear: the CV arrives through
 * publicCv().
 */
import { siteDescription, type ExperienceModel, type HomeModel, type PostModel, type ProjectModel } from "./models";
import { files } from "./paths";
import type { SiteDir, SiteFile } from "./tree";
import { llmsNote } from "@/data/copy/agent";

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

/** "https://github.com/yaq1n0/opl-py" → its README on GitHub; other URLs have none we can name */
const readmeUrl = (url: string | undefined): string | undefined => (url && /^https:\/\/github\.com\/[^/]+\/[^/]+$/.test(url) ? `${url}#readme` : undefined);

// --- File pages ----------------------------------------------------------------------------

/** /experience/<id>.md: front matter, then (roles) the summary, focus, stack and full CV bullets, or (education) the courses */
export const experienceMd = (model: ExperienceModel): string =>
  model.kind === "role"
    ? doc(
        frontMatter({
          company: model.company,
          role: model.role,
          product: model.product,
          dates: model.dates,
          summary: model.summary,
          focus: model.focus.length ? model.focus : undefined,
          stack: model.stack.length ? model.stack : undefined
        }),
        `# ${model.role}, ${model.company}`,
        model.summary,
        model.focus.length ? `Focus: ${model.focus.join(", ")}` : undefined,
        model.stack.length ? `Stack: ${model.stack.join(", ")}` : undefined,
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
 * /llms.txt (llmstxt.org), home's file: H1 name, a blockquote summary, then prose (a note on the
 * formats, About and the lede), then H2 lists only: the CV and profile links, and one per folder of the tree listing
 * its files with absolute links.
 * Walks the tree, so every served file is listed.
 */
export const llmsTxt = (tree: SiteDir, home: HomeModel): string => {
  const abs = (path: string) => `${home.url}${path}`;
  const item = (f: SiteFile) => `[${f.title}](${abs(f.path)})${f.description ? `: ${f.description}` : ""}`;
  const rootFiles = tree.children.filter((n): n is SiteFile => n.kind === "file" && n.path !== files.llms);
  const folders = tree.children.filter((n): n is SiteDir => n.kind === "dir");

  return doc(
    `# ${home.name}`,
    `> ${siteDescription(home)}`,
    llmsNote,
    ...home.about,
    home.lede,
    "## Links",
    list([...rootFiles.map(item), ...home.profiles.map((p) => `[${p.network}](${p.url})`)]),
    ...folders.flatMap((dir) => [`## ${dir.title ?? dir.path}`, list(dir.children.filter((n): n is SiteFile => n.kind === "file").map(item))])
  );
};
