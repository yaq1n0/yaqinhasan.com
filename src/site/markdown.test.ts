import { afterAll, beforeAll, describe, it, expect, vi } from "vitest";
import { experienceMd, llmsTxt, postMd, projectMd } from "./markdown";
import { experienceIds, experienceModel, homeModel, postModel, postSlugs, projectIds, projectModel, type HomeModel } from "./models";
import { publicCv } from "./models/cv";
import { highlight } from "./highlight";
import { siteFiles, siteTree } from "./tree";
import { cvData } from "@/data/cvData";

const role = experienceIds().find((id) => experienceModel(id)?.kind === "role")!;
const education = experienceIds().find((id) => experienceModel(id)?.kind === "education")!;

describe("Markdown snapshots", () => {
  // Before the current role's end, so its "now" stays (nowOr) and the snapshots don't change with the calendar
  beforeAll(() => vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2026, 11, 1) }));
  afterAll(() => vi.useRealTimers());
  it("experienceMd (role)", () => expect(experienceMd(experienceModel(role)!)).toMatchSnapshot());
  it("experienceMd (education)", () => expect(experienceMd(experienceModel(education)!)).toMatchSnapshot());
  it("projectMd", () => expect(projectMd(projectModel(projectIds()[0])!)).toMatchSnapshot());
  it("postMd", () => expect(postMd(postModel(postSlugs()[0])!)).toMatchSnapshot());
  it("llmsTxt", () => expect(llmsTxt(siteTree(), homeModel())).toMatchSnapshot());
});

describe("Markdown outputs", () => {
  const texts = siteFiles().flatMap((f) => (f.content ? [[f.path, f.content] as const] : []));

  it.each(texts)("%s is byte-stable and ends in one newline", (_path, content) => {
    const text = content();
    expect(content()).toBe(text);
    expect(text.endsWith("\n") || _path.endsWith(".json")).toBe(true);
    expect(text.endsWith("\n\n")).toBe(false);
  });

  it("every file has text except the PDF", () => {
    expect(
      siteFiles()
        .filter((f) => !f.content)
        .map((f) => f.path)
    ).toEqual(["/cv.pdf"]);
  });

  it("the public CV carries no contact details, even when the CV has them", () => {
    const withContact = { ...cvData, basics: { ...cvData.basics, email: "test@example.invalid", phone: "+440000000000" } };
    const json = JSON.stringify(publicCv(withContact));
    expect(json).not.toContain("test@example.invalid");
    expect(json).not.toContain("+440000000000");
  });

  it("postMd keeps the post's Markdown as written", () => {
    const post = postModel(postSlugs()[0])!;
    expect(postMd(post)).toContain(post.content.trim());
  });

  it("llmsTxt links every served file but itself", () => {
    const txt = llmsTxt(siteTree(), homeModel());
    for (const f of siteFiles()) if (f.path !== "/llms.txt") expect(txt).toContain(`${homeModel().url}${f.path})`);
  });
});

/**
 * Parity: every scalar leaf of homeModel() reaches llmsTxt() (home's file), so the agent view can't silently drop a
 * fact the human view shows. Leaves outside the agent output are excluded here, by path, with reasons.
 */
const EXCLUDED: { path: RegExp; why: string }[] = [
  { path: /^looking$/, why: "the looking line is a site-only aside" },
  { path: /^projects\.joke\./, why: "Joke projects are dev mode only" },
  { path: /^taglineParts\./, why: "the sidebar's split of the tagline (checked whole as tagline); its links are a site-only flourish" },
  { path: /^links\./, why: "site-internal links (llmsTxt writes its own absolute Links section)" }
];

const leaves = (value: unknown, path = ""): [string, string][] => {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) return value.flatMap((v, i) => leaves(v, `${path}${path ? "." : ""}${i}`));
  if (typeof value === "object") return Object.entries(value).flatMap(([k, v]) => leaves(v, `${path}${path ? "." : ""}${k}`));
  return [[path, String(value)]];
};

describe("llmsTxt parity with homeModel()", () => {
  const home: HomeModel = homeModel();
  const md = llmsTxt(siteTree(), home);
  const checked = leaves(home).filter(([path]) => !EXCLUDED.some((e) => e.path.test(path)));

  it("checks a meaningful number of leaves", () => expect(checked.length).toBeGreaterThan(30));

  it.each(checked)("%s appears in llmsTxt", (_path, value) => {
    expect(md).toContain(value);
  });
});

describe("highlight", () => {
  const textOf = (html: string) =>
    html
      .replace(/<[^>]+>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&");

  it.each(siteFiles().filter((f) => f.content))("$path keeps its text exactly", (f) => {
    const text = f.content!();
    expect(textOf(highlight(f.path, text))).toBe(text);
  });

  it("leaves quotes and trailing punctuation outside a URL", () => {
    expect(highlight("/x.md", 'url: "https://a.example/b"')).toBe('url: &quot;<span class="u">https://a.example/b</span>&quot;');
    expect(highlight("/x.md", "See https://a.example/b.")).toBe('See <span class="u">https://a.example/b</span>.');
    expect(highlight("/x.md", "(https://a.example/b), next")).toBe('(<span class="u">https://a.example/b</span>), next');
  });

  it("escapes HTML", () => {
    expect(highlight("/x.md", "<script>&")).toBe("&lt;script&gt;&amp;");
  });
});
