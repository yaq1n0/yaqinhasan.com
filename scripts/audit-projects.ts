#!/usr/bin/env tsx
/**
 * Project Audit Script
 * Shows all GitHub projects and whether they are listed on the site and/or CV
 * Run via: npm run audit:projects
 */

import { stripVTControlCharacters } from "util";
import { githubProjects } from "../src/data/projects/githubProjects";
import { projectSiteOverrides } from "../src/data/projects/siteOverrides";
import { curated } from "../src/data/projects/curated";
import { projectCvOverrides } from "../src/data/projects/cvOverrides";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const GRAY = "\x1b[90m";

const check = `${GREEN}✓${RESET}`;
const dash = `${GRAY}–${RESET}`;

const listedIds = new Set<string>([...curated.featured, ...curated.more]);
const cvIds = new Set(Object.keys(projectCvOverrides));

// Collect all unique IDs across all three sources
const allIds = new Set([...githubProjects.map((p) => p.id), ...listedIds, ...cvIds]);

// Separate GitHub projects from overrides-only entries
const githubIds = new Set(githubProjects.map((p) => p.id));

const rows = Array.from(allIds).map((id) => ({
  id,
  onGitHub: githubIds.has(id),
  onListed: listedIds.has(id),
  onCV: cvIds.has(id),
  category: projectSiteOverrides[id]?.category ?? null
}));

// Sort: github projects first (alphabetical), then override-only entries
rows.sort((a, b) => {
  if (a.onGitHub !== b.onGitHub) return a.onGitHub ? -1 : 1;
  return a.id.localeCompare(b.id);
});

// Column widths
const idWidth = Math.max(12, ...rows.map((r) => r.id.length)) + 2;
const catWidth = 12;

const pad = (s: string, w: number) => s.padEnd(w);
const center = (s: string, w: number) => {
  const raw = stripVTControlCharacters(s); // strip ANSI for length calc
  const pad = Math.max(0, w - raw.length);
  const left = Math.floor(pad / 2);
  const right = pad - left;
  return " ".repeat(left) + s + " ".repeat(right);
};

const colW = { listed: 10, cv: 6 };

// Header
console.log();
console.log(`${BOLD}${pad("Project", idWidth)}${pad("Category", catWidth)}${center("Listed", colW.listed)}${center("CV", colW.cv)}${RESET}`);
console.log("─".repeat(idWidth + catWidth + colW.listed + colW.cv));

let githubCount = 0;
let listedCount = 0;
let cvCount = 0;

for (const row of rows) {
  if (row.onGitHub) githubCount++;
  if (row.onListed) listedCount++;
  if (row.onCV) cvCount++;

  const idColor = row.onGitHub ? CYAN : YELLOW;
  const idStr = `${idColor}${pad(row.id, idWidth)}${RESET}`;
  const catStr = `${DIM}${pad(row.category ?? "", catWidth)}${RESET}`;
  const projStr = center(row.onListed ? check : dash, colW.listed);
  const cvStr = center(row.onCV ? check : dash, colW.cv);
  const suffix = !row.onGitHub ? ` ${YELLOW}(override only)${RESET}` : "";

  console.log(`${idStr}${catStr}${projStr}${cvStr}${suffix}`);
}

// Footer summary
console.log("─".repeat(idWidth + catWidth + colW.listed + colW.cv));
console.log(
  `${BOLD}${pad(`${allIds.size} total`, idWidth)}${pad("", catWidth)}${center(`${listedCount}`, colW.listed)}${center(`${cvCount}`, colW.cv)}${RESET}`
);

// Orphan warnings
const orphanedOverrides = rows.filter((r) => r.onListed && !r.onGitHub);
const missingOverrides = rows.filter((r) => r.onGitHub && !r.onListed && !r.onCV);

if (orphanedOverrides.length > 0) {
  console.log();
  console.log(`${YELLOW}⚠ curated projects with no matching GitHub project:${RESET}`);
  orphanedOverrides.forEach((r) => console.log(`  ${GRAY}→${RESET} ${r.id}`));
}

if (missingOverrides.length > 0) {
  console.log();
  console.log(`${GRAY}● GitHub projects neither listed nor on the CV:${RESET}`);
  missingOverrides.forEach((r) => console.log(`  ${GRAY}→${RESET} ${r.id}`));
}

console.log();
console.log(`${DIM}GitHub: ${githubCount}  Listed: ${listedCount}  CV: ${cvCount}${RESET}`);
console.log();
