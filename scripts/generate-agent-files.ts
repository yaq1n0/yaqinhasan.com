/**
 * postbuild: writes every file of siteTree() into dist/ at its path (llms.txt, cv.json,
 * experience/, projects/ and blog/ .md files), and removes vite-ssg's dist/.vite/ (a build manifest
 * that isn't part of the site). The agent toggle on the site renders the
 * same content generators, so the served files match it byte for byte.
 *
 * Runs after `vite-ssg build` (which empties dist/), outside Vite: import.meta.env is undefined
 * here, so contact details can't reach these files (and cvJson() strips them anyway).
 * Files without a generator (cv.pdf, rendered by `render:cv` and copied from public/) must already
 * be in dist/; the script fails if one is missing.
 */
import { existsSync, mkdirSync, rmSync, writeFileSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";
import { siteFiles } from "../src/site/tree";

const dist = resolve(dirname(fileURLToPath(import.meta.url)), "../dist");
if (!existsSync(dist)) throw new Error(`[agent-files] ${dist} doesn't exist: run vite-ssg build first`);

let written = 0;
for (const file of siteFiles()) {
  const target = join(dist, file.path);
  if (file.content) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.content());
    written++;
  } else if (!existsSync(target)) {
    throw new Error(`[agent-files] ${file.path} has no content generator and isn't in dist/ (is it in public/?)`);
  }
}
rmSync(join(dist, ".vite"), { recursive: true, force: true });
console.log(`Wrote ${written} agent files to ${dist}`);
