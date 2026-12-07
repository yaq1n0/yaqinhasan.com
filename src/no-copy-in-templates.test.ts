/**
 * Invariant 1: every string a visitor sees comes from src/data (or content/blog). Templates may
 * hold UI labels ("About", "CV", "More projects") but no copy: no static text node of more than
 * three words in any .vue template, unless it is listed in ALLOWED below with a reason.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { join, relative } from "path";
import { parse } from "vue/compiler-sfc";

/** A node of the template AST; TEXT is NodeTypes.TEXT in @vue/compiler-core (not re-exported by vue) */
type AstNode = { type: number; content?: unknown; children?: unknown };
const TEXT = 2;

const MAX_WORDS = 3;

/** Text nodes allowed to exceed MAX_WORDS: "<file>: <text>". Keep this short and give each a reason. */
const ALLOWED: string[] = [];

const SRC = join(process.cwd(), "src");

const vueFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return vueFiles(path);
    return e.name.endsWith(".vue") ? [path] : [];
  });

/** Static text in a template: text nodes, with interpolations ({{ … }}) excluded */
const textNodes = (node: AstNode): string[] => {
  if (node.type === TEXT && typeof node.content === "string") return [node.content];
  if (Array.isArray(node.children)) return (node.children as AstNode[]).flatMap(textNodes);
  return [];
};

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean);

describe("no copy in templates", () => {
  const files = vueFiles(SRC);

  it("finds the templates", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((f) => [relative(SRC, f), f]))("%s has no text node over three words", (name, file) => {
    const { descriptor } = parse(readFileSync(file, "utf-8"), { filename: file });
    if (!descriptor.template?.ast) return;
    const offenders = textNodes(descriptor.template.ast)
      .map((t) => words(t).join(" "))
      .filter((t) => words(t).length > MAX_WORDS && !ALLOWED.includes(`${name}: ${t}`));
    expect(offenders).toEqual([]);
  });
});
