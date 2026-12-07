# Standalone scripts that perform special development functions

## GitHub Auth Token

`sync:github` reads `GITHUB_TOKEN` from `.env` in the project root (gitignored). Without it the script still works but is subject to GitHub's unauthenticated rate limit (60 req/hr).

**Creating a token:**

1. Go to GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens
2. Click **Generate new token**
3. Set an expiry, select your account as the resource owner
4. Copy the token and paste it as `GITHUB_TOKEN=<token>` in `.env`

---

## Build and Data Scripts

| File Name                 | `npm run` command   | Function                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build-blog.ts`           | `gen:blog`          | Validates each `content/blog/*.md` post's frontmatter (`BlogFrontmatterSchema`), renders it with shiki highlighting and writes `src/data/blog/blogPosts.ts` (generated; drafts are skipped unless `--include-drafts`). Runs automatically via `prebuild`                                                                                                                                |
| `watch-blog.ts`           | `gen:blog:watch`    | Re-runs `gen:blog` whenever a file in `content/blog/` changes                                                                                                                                                                                                                                                                                                                           |
| `sync-github-projects.ts` | `sync:github`       | Pulls GitHub projects into `src/data/projects/githubProjects.ts` (generated)                                                                                                                                                                                                                                                                                                            |
| `postbuild.ts`            | `postbuild`         | After `vite-ssg build`, writes `404.html` (the home page minus its JSON-LD and any `text/markdown` alternate; it keeps the `llms.txt` alternate) and every file of `siteTree()` into `dist/` at its path (`llms.txt`, `cv.json`, experience/projects/blog `.md`) and removes `dist/.vite/`. Fails if a file without a generator (`cv.pdf`) is missing. Runs automatically after `build` |
| `render-cv.ts`            | `render:cv`         | Navigates to `.../cv` and renders the **public, scrubbed** `public/cv.pdf` using Playwright                                                                                                                                                                                                                                                                                             |
| `render-cv.ts`            | `render:cv:contact` | Same, but renders a **private** `cv-private.pdf` (gitignored) **with contact info** from `.env.local`                                                                                                                                                                                                                                                                                   |
| -                         | `setup:playwright`  | Installs the Chromium that `render:cv` drives                                                                                                                                                                                                                                                                                                                                           |

### Contact info gating (email and phone)

Contact details are **never** stored in the repo, and the deployed site has none unless you opt in (see below).
`cvData.ts` reads them from the environment at build time:

```ts
const env = import.meta.env as ImportMetaEnv | undefined;
email: env?.VITE_CV_EMAIL || undefined,
phone: env?.VITE_CV_PHONE || undefined,
```

When those vars are unset, `basics.email` / `basics.phone` are `undefined` and every
consumer omits them (web `/cv`, `cv.json`, `cv.pdf`). No other page shows them: the terminal's `whoami` reads `homeModel()`,
which has no contact details. When they are set, though, Vite inlines both strings into the site's main JS bundle,
which every page loads, because `cvData.ts` is part of it. Setting them at build time makes them public in the
site's JS, whatever the page shows.

The CV (web `/cv` and both PDFs) also shows email, phone and location only while the
`looking` flag in `src/data/featureFlags.ts` is on. Both gates apply in one place,
`cvPageModel()` in `src/site/models/cv.ts`: it puts contact details in the page's `details`
and passes the page `publicCv(cvData)`, so `CvDocument.vue` never reads `cvData` or the flag.

Set the real values in a **gitignored `.env.local`** (see `.env.example`):

```bash
VITE_CV_EMAIL=you@example.com
VITE_CV_PHONE=00000 000000
```

| Where                                          | Contact info shown? | Why                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run render:cv:contact` → `cv-private.pdf` | ✅ yes              | reads `.env.local`; output is gitignored — this is the copy you send to recruiters                                                                                                                                                                                                        |
| `npm run render:cv` → `public/cv.pdf`          | ❌ no               | loads env files from an empty `envDir`, so `.env.local` is ignored, and deletes `VITE_CV_EMAIL` / `VITE_CV_PHONE` from `process.env` (which Vite reads whatever the `envDir`); it refuses to write the PDF if the page still has a `mailto:` link, or the email or phone set in the shell |
| Agent files (`postbuild`) and the agent view   | ❌ no               | `cvJson()` is `publicCv(cvData)`; the files are written by tsx, where env is unset                                                                                                                                                                                                        |
| Deployed site (Workers Builds `npm run build`) | ❌ no               | the Cloudflare build has no `.env.local` / env vars                                                                                                                                                                                                                                       |
| Deployed site **opted in**                     | ✅ yes, publicly    | only if `VITE_CV_EMAIL` / `VITE_CV_PHONE` are explicitly added as Workers Builds build vars; the values are then in the main JS bundle every page loads, not only in `/cv`                                                                                                                |

> ⚠️ The opt-in is "env var present at build time", and opting in publishes the values: Vite
> inlines them into the main JS bundle that every page loads, as well as the prerendered `/cv` HTML.
> Deploys happen only via Workers Builds on push to `main` (no `.env.local`), so the live site is
> scrubbed by default. **Never** run `wrangler deploy` (or publish a locally built `dist/`) from a
> local checkout — a local build reads `.env.local` and bakes contact info into the site's JS and the
> prerendered `/cv` HTML.

### CV and agent files pipeline

```mermaid
flowchart TD
    GH[("GitHub API")]
    sync["npm run sync:github\nscripts/sync-github-projects.ts"]
    ghProjects["src/data/projects/githubProjects.ts\n(auto-generated)"]
    projOverrides["src/data/projects/siteOverrides.ts\n(manually maintained)"]
    cvOverrides["src/data/projects/cvOverrides.ts\n(manually maintained)"]
    profile["src/data/profile.ts\n(name, url, location, profiles)"]
    cvData["src/data/cvData.ts\n(manually maintained)"]
    resolveProjects["src/data/projects/resolve.ts"]
    experience["src/data/experience/resolve.ts\n(experiences + siteOverrides + cvOverrides)"]
    models["src/site/models/\ncvJson() = publicCv(cvData)"]
    tree["src/site/tree.ts\nsiteTree(): /cv.json, /llms.txt, .md files"]
    pages["src/router.ts → src/pages/*.vue\n(each file's model as props.model)"]
    postbuild["npm run build → postbuild\nscripts/postbuild.ts"]
    distFiles[("dist/cv.json, dist/llms.txt, dist/**/*.md\n(scrubbed)")]
    dev["npm run dev\nvite.config.mjs middleware"]

    GH --> sync --> ghProjects
    ghProjects --> resolveProjects
    projOverrides --> resolveProjects
    cvOverrides --> resolveProjects
    profile --> cvData
    resolveProjects --> cvData
    resolveProjects --> models
    experience --> cvData
    experience --> models
    cvData --> models
    models --> tree
    tree --> pages
    tree --> postbuild --> distFiles
    tree --> dev
```

## CV Schema Generation Scripts

| File Name               | `npm run` command | Function                                                                                                                          |
| ----------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `generate-cv-schema.ts` | `gen:cv-schema`   | Pulls the `jsonresume.org` JSON Schema and generates `src/data/types/CV.ts` TypeScript CV type definition using `jsonSchemaToZod` |

## Project Audit Script

| File Name           | `npm run` command | Function                                                                                         |
| ------------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| `audit-projects.ts` | `audit:projects`  | Prints a table showing all GitHub projects and whether they are listed on the site and/or the CV |

## Theme Validation Scripts

| File Name              | `npm run` command   | Function                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `validate-contrast.ts` | `validate:contrast` | Checks the neutral theme and every palette theme (as `deriveBold()` ships it), in light and dark mode, against the WCAG AA pairs in `THEME_CONFIG` (`src/theme/themeConfig.ts`) (ink and mute on bg and surface, accent on bg, all ≥ 4.5:1); palette themes must also meet Bold's floors: ink ≥ 12:1 on bg (`INK_MIN_CONTRAST`) and rules ≥ 1.5:1 on bg (`BOLD.rule`). Exits non-zero on any failure |
