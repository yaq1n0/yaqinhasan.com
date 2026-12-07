/**
 * postbuild: finishes dist/ after `vite-ssg build` (which empties it):
 * - writes 404.html, a copy of the prerendered home page minus its JSON-LD (see below). Cloudflare serves it for unknown paths with a
 *   real 404 status (wrangler.jsonc: assets.not_found_handling "404-page"); Vue Router's catch-all then
 *   renders NotFoundPage on the client.
 * - writes every file of siteTree() at its path (llms.txt, cv.json, experience/, projects/ and blog/ .md
 *   files). The agent toggle on the site renders the same content generators, so the served files match
 *   it byte for byte.
 * - removes vite-ssg's dist/.vite/ (a build manifest that isn't part of the site).
 *
 * Runs outside Vite: import.meta.env is undefined here, so contact details can't reach the agent files
 * (and cvJson() strips them anyway).
 * Files without a generator (cv.pdf, rendered by `render:cv` and copied from public/) must already
 * be in dist/; the script fails if one is missing.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { siteFiles } from "../src/site/tree";
import { ROOT } from "./lib/paths";

const dist = join(ROOT, "dist");
if (!existsSync(dist)) throw new Error(`[postbuild] ${dist} doesn't exist: run vite-ssg build first`);

// The copy drops the home page's Person JSON-LD (a 404 isn't the home page) and any text/markdown
// alternate link (a 404 has no Markdown twin). Home's only alternate today is the text/plain llms.txt
// link, so that pattern matches nothing and 404.html keeps the llms.txt alternate.
const notFound = readFileSync(join(dist, "index.html"), "utf-8")
  .replace(/<link rel="alternate" type="text\/markdown"[^>]*>/g, "")
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "");
writeFileSync(join(dist, "404.html"), notFound);

let written = 0;
for (const file of siteFiles()) {
  const target = join(dist, file.path);
  if (file.content) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content());
    written++;
  } else if (!existsSync(target)) {
    throw new Error(`[postbuild] ${file.path} has no content generator and isn't in dist/ (is it in public/?)`);
  }
}
rmSync(join(dist, ".vite"), { recursive: true, force: true });
console.log(`Wrote 404.html and ${written} agent files to ${dist}`);
