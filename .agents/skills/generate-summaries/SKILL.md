---
name: generate-summaries
description: Draft the missing one-line copy on yaqinhasan.com. Finds roles without a `summary` and listed projects (curated and Joke) without a usable `description`, reads their source (CV highlights, the repo README) and writes one plain sentence into the data files, filling empty fields only. Use when a role or listed project is added, or the "usable description" / "usable summary" tests fail.
---

# generate-summaries

Fills the one-liners the home page shows under each role and project. It drafts; the owner edits
in review. It never overwrites a value that is already there, even a weak one.

## 1. Find what is missing

The rule for "usable" lives in one place, `isUsableDescription` in `src/site/models/format.ts`
(non-empty, trimmed, at most 120 characters, not all caps). Don't re-implement it; run this from the
repo root:

```sh
npx tsx -e '
import { homeModel } from "./src/site/models";
import { isUsableDescription } from "./src/site/models/format";
import { fullExperiences } from "./src/data/experience/resolve";
const h = homeModel();
for (const e of fullExperiences)
  if (!isUsableDescription(e.summary)) console.log(`role\t${e.id}\t${JSON.stringify(e.summary ?? "")}`);
for (const p of [...h.projects.featured, ...h.projects.more, ...h.projects.joke])
  if (!isUsableDescription(p.description)) console.log(`project\t${p.name}\t${JSON.stringify(p.description)}\t${p.url ?? ""}`);
'
```

No output means there is nothing to do: stop. Education entries show no summary, so skip them.
`npm run test` fails on the same gaps (`src/site/models/models.test.ts`, "home model copy").

## 2. Read the source

- **Role:** its `highlights` in `src/data/experience/experiences.ts` (and any `siteOverrides.ts`
  entry), plus the CV bullets in `cvOverrides.ts` beside it. Summarise only what those say.
- **Project:** the README. Read-only, either
  - `gh api repos/<owner>/<repo>/readme -H "Accept: application/vnd.github.raw"` (owner and repo come
    from the project's `url`), or
  - the `htmlDescription` already synced into `src/data/projects/githubProjects.ts`.

  Also read the existing descriptions: the override's, GitHub's (`description` in
  `githubProjects.ts`) and the CV's (`cvOverrides.ts`), so the new line agrees with them.

- Never run `sync:github` and never read `.env*` files.

## 3. Write one sentence per gap

Where it goes:

- **Role:** `summary` on the entry in `src/data/experience/experiences.ts`. Summaries are site-only;
  they don't reach `cv.json` or the PDF.
- **Project:** `description` on its entry in `src/data/projects/overrides/<category>.ts`. Never edit
  `githubProjects.ts` (generated) or `cvOverrides.ts` (that changes the CV).

Fill empty or unusable fields only. If a field already has a usable value, leave it, even if you
would word it differently.

Style guide:

- One sentence, at most 16 words.
- Say what it does for a person, not the tech stack ("Splits a secret so no one person holds it",
  not "Rust + Tauri app using Shamir's scheme").
- No buzzwords or empty adjectives: "powerful", "seamless", "robust", "cutting-edge", "leverage",
  "innovative", "passionate".
- British spelling ("organise", "colour", "licence" as a noun).
- Plain and specific. Don't invent numbers or claims that the source doesn't make.
- Don't retype a fact that has its own home in `src/data` (employer, product and team names, city,
  dates).

## 4. Check and report

1. Re-run step 1: it should print nothing.
2. `npm run test` and `npx prettier --check` on the files you changed.
3. List every string you wrote as `file:line` and the text, for the PR's "Copy to review" list.
