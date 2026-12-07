# yaqinhasan.com

> Personal portfolio website built with Vue 3 & TypeScript

## Quick Start

### Cloning & npm install

```bash
git clone https://github.com/yaq1n0/yaqinhasan.com.git
cd yaqinhasan.com
npm ci
```

### Package.json scripts

```bash
# Build (prebuild: gen:blog; postbuild: 404.html and the agent files)
npm run build
npm run preview

# Run dev server
npm run dev

# Testing
npm run test
npm run test:watch
npm run test:coverage

# Code quality
npm run type-check
npm run lint
npm run lint:fix
npm run validate:contrast

# Formatting
npm run prettier
npm run prettier:fix

# Content and data (see scripts/SCRIPTS.md)
npm run gen:blog
npm run gen:blog:watch
npm run sync:github
npm run gen:cv-schema
npm run audit:projects
npm run setup:playwright
npm run render:cv
npm run render:cv:contact
```

## Architecture

Data flows one way: **data → view models → site tree → pages, agent files and terminal**.

- **Data** (`src/data`, `content/blog`): CV, experience, projects, profile and all copy. Two files are generated and
  never hand-edited: `blog/blogPosts.ts` (`gen:blog`, from `content/blog/*.md`) and `projects/githubProjects.ts`
  (`sync:github`). Types live in `src/data/types`.
- **View models** (`src/site/models/`): pure functions that turn the data into display-ready shapes (`homeModel()`,
  `experienceModel()`, `cvPageModel()`, `cvJson()` …). The CV's contact gate lives here and only here.
- **Site tree** (`src/site/tree.ts`, paths in `src/site/paths.ts`): every file and folder the site serves, each with
  its model and, for agent files, its content (`src/site/markdown.ts`). The router (`src/router.ts`), the prerendered
  routes, the agent view, the terminal's file system and the build's outputs all walk this one tree.
- **Pages and components** (`src/pages`, `src/components`): Vue SFCs that render the model the router hands them as
  `props.model`. `SiteLayout.vue` is the shell (sidebar, page, terminal pane); no copy lives in templates.
- **Theme** (`src/theme`): palettes, token derivation (`deriveBold()`), colour and contrast maths, and the visitor's
  choice (`state.ts`); `useTheme()` applies it, `ThemeWheel.vue` and the `theme` command change it.
- **Terminal** (`src/terminal`): TUI mode (`tui.ts`, `useTui.ts`), the shell (`useTerminal.ts`), Tab completion and
  the commands (`commands/`); file commands go through `src/site/shell.ts` over the site tree.
- **Agent files**: `/llms.txt`, `/cv.json` and the `.md` files come from the same models, rendered by
  `src/site/markdown.ts`; the agent view shows them in the page, the dev server serves them, and `postbuild` writes
  them into `dist/`.
- **Build**: `prebuild` regenerates the blog data, `vite-ssg build` prerenders every route in the tree, and
  `postbuild` (`scripts/postbuild.ts`) writes `404.html` and the agent files.

## Project structure

```text
content/blog/          Blog posts (Markdown + frontmatter) and their images
public/                Static files copied as is (cv.pdf, icons)
scripts/               Build and maintenance scripts (see scripts/SCRIPTS.md); lib/ holds shared helpers
src/
  main.ts, App.vue     vite-ssg entry and root component (head tags, view)
  router.ts            Routes generated from the site tree
  components/          Layout, sidebar, terminal pane, theme wheel, agent view; lists/ and icons/
  composables/         Shared client state: useView (human/agent), useDevMode, useNowOr
  data/                Content: cvData, profile, experience/, projects/, blog/, copy/, types/
  pages/               One component per page kind (home, CV, experience, project, post, folder, 404)
  site/                models/, tree, paths, markdown (agent files), shell (terminal file system), highlight
  styles/              Tailwind entry and the neutral theme's tokens
  terminal/            TUI mode, the terminal composable, completion, argument parsing, commands/
  theme/               Palettes, token derivation, colour and contrast maths, wheel geometry, useTheme
```

## Feature breakdown

### One page, one tree

- A pinned sidebar beside one quiet reading column: the name with the terminal icon, role and city, the human/agent
  toggle, blurb and tagline, the nav (Home, Experience, Projects, Blog, CV with its PDF download), then the profile
  icons and the theme wheel. Below 900px the sidebar becomes the header and the nav a sticky row across the top: in
  full on home (icons above the nav); other pages get one row (name and terminal icon, the human/agent toggle) over
  the nav (`SiteLayout.vue`, `SiteSidebar.vue`).
- The site is a file tree (`src/site/tree.ts`): `/` previews each folder (Experience, Projects, Blog), and every
  file has its own page (`/experience/<id>`, `/projects/<id>`, `/blog/<slug>`, `/cv`). Folders are pages too:
  `/experience`, `/projects` and `/blog` list every file in the folder, expanded (`FolderPage.vue`); home's section
  paths (`~/projects/`) and file pages' breadcrumbs link to them. The router and the prerendered routes are generated
  from that tree.
- Every visible string comes from `src/data` or `content/blog`. Page content reaches the pages through
  `src/site/models/`; UI copy (the work cycle, the theme wheel, the 404 page, the terminal) is imported from
  `src/data/copy/` directly, and dev mode's joke from `src/data/jokes.ts`. A test fails if a `.vue` template holds
  copy (`src/no-copy-in-templates.test.ts`).
- `/cv` shows the CV in the site's type on screen; print CSS turns it into the classic PDF layout that `render:cv` prints.

### Agent view and files for agents

- Every file in the tree is served at its path: `/llms.txt` ([llmstxt.org](https://llmstxt.org), home's file),
  `/cv.json` (`/cv`'s file), `/cv.pdf`, `/experience/<id>.md`, `/projects/<id>.md`, `/blog/<slug>.md`. The Markdown comes from pure
  functions in `src/site/markdown.ts`; `postbuild` (`scripts/postbuild.ts`) writes them into `dist/`.
- The sidebar's **human / agent** switch (or `view agent|human` in the terminal) swaps the page for exactly the file an
  agent receives, rendered by the same functions, with a Copy button; the sidebar's nav becomes the file tree. A
  folder page shows the folder's `ls -l` listing (generated, not served). The choice persists in `localStorage`.
- Each page links its file with `<link rel="alternate">` (Markdown, or `llms.txt` on `/` and `cv.json` on `/cv`); `/` carries JSON-LD `Person`.
  There is no `Accept: text/markdown` negotiation. `npm run dev` serves the same files from the same generators
  (a dev-only middleware in `vite.config.mjs`), so the agent path can be checked locally.
- No contact details: agent outputs go through `publicCv()`.

### JSON -> Web CV

- `/cv` renders the CV data (`src/data/cvData.ts`) through `cvPageModel()` with `CvDocument.vue`.
- Allows generation of cv.pdf using `render-cv.ts` (requires playwright setup with `npm run setup:playwright`):
  - `npm run render:cv` → **public, scrubbed** `public/cv.pdf` (no contact info) — this is the one that's committed and served on the site.
  - `npm run render:cv:contact` → **private** `cv-private.pdf` (gitignored) **with** contact info, for sending to recruiters / job sites.

#### Contact info (email & phone)

Contact details are never committed to the repo, and the deployed site has none unless you opt in. `cvData.ts`
reads them from `VITE_CV_EMAIL` / `VITE_CV_PHONE`, which you set in a **gitignored `.env.local`**
(see `.env.example`). With those vars unset, every consumer (web CV, `cv.json`, `cv.pdf`)
simply omits them. The live site is scrubbed by default. Opting in means adding those vars to the Workers Builds
build variables, and that makes them **public**: Vite inlines them into the site's main JS bundle, which every page
loads, so anyone can read them from the JS. They are not limited to the `/cv` HTML. See
[`scripts/SCRIPTS.md`](scripts/SCRIPTS.md#contact-info-gating-email-and-phone)
for the full gating table and caveats.

### Interactive "Terminal"

- The terminal icon by the name opens TUI mode: the terminal takes the sidebar's place, beside the page, with a divider
  to resize it (drag, or arrow keys, Shift or PageUp/PageDown for bigger steps, Home/End for the narrowest/widest;
  double-click resets; the width is remembered). `fullscreen` or the
  header's button gives it the whole window, and `open` or a link in its output shows the page again. `Esc` steps
  back (full screen → split → closed); `exit` or the close button closes it. On small screens the terminal is full
  screen, and a page opened from it has a "Back to terminal" button. The router alone decides the page, so the URL,
  Back and Forward work as usual (`src/terminal/tui.ts`, `SiteLayout.vue`)
- The site is a file system (`src/site/tree.ts`): `ls` (`-l` adds each entry's title; `-a` is accepted), `cd`, `pwd`, `tree`,
  `cat` (prints the file as served) and `open` (its page, or its agent view if it has none) walk it; `view agent|human`
  switches the view. Tab completes commands, paths (relative to the current folder, nested too) and theme names. The
  current folder is always the shown page's folder (`~` for home and `/cv`), so Back, Forward and links move it too;
  `cd projects` shows the folder's page, `/projects` (`cd ~` goes home, `cd ..` at `~` stays there); like `open`, it
  drops full screen to split
- Power-users can switch themes (`theme …`) and dev mode (`dev --enable`: a joke atop the home page and the joke projects first on home and `/projects`, in the `--joke` colour)
- Is quite fun (supposedly)

### Theme System

- The default theme is neutral (greys); its values live in `src/styles/tailwind.css` (`:root`)
- 20 palette themes are data in `src/theme/palettes.ts`; `deriveBold()` in `src/theme/tokens.ts` turns each into the
  same seven tokens (`--bg`, `--surface`, `--ink`, `--mute`, `--rule`, `--accent`, and dev mode's `--joke`: the accent's
  hue turned 60°, by `deriveJoke()`) for light and dark mode: a ground
  that keeps the palette's colour, with surface, mute and rules leaning toward the accent. Where a palette's ground is
  too strong for the contrast floors it steps back toward plain, and falls back to `deriveTokens()` (the plainer
  derivation) if none passes
- Visitors switch with the theme wheel (`ThemeWheel.vue`, the last icon in the sidebar): every theme is a wedge;
  hover or arrow keys preview it on the whole page, click or Enter keeps it, and the hub cycles auto, light and dark.
  Or in the terminal: `theme list`, `theme <name>`, `theme light|dark|auto` (or `theme mode …`)
- The choice (`{ palette, mode }`) is stored in localStorage; mode `auto` follows the system light/dark setting
- An inline script in `index.html` applies the stored theme before first paint from the token values `useTheme()`
  caches, so there is no flash. A cache from an older format (`THEME_CONFIG.varsVersion`; v1 predates Bold) is
  ignored: that visitor's first paint is neutral once, then their palette, and the cache is rewritten

## CI/CD

There is a barebones CI pipeline in `.github/workflows/ci.yml` which does

- Type checking
- Unit testing
- WCAG contrast validation of every theme, in light and dark mode
- Linting
- Formatting
- A build, then `git diff --exit-code` and `git status --porcelain`: generated files (`blogPosts.ts`) must match what's committed, and the build must leave no untracked files

The build process generates a `dist/` folder with:

- Static HTML for every page in the site tree, folder pages included
- Optimized JavaScript and CSS bundles
- All public assets with proper paths
- 404.html, which Cloudflare serves with a 404 status for unknown paths

## Deployment

Hosted on Cloudflare Workers (static assets from `dist/`, configured in `wrangler.jsonc`).

- **Production:** Workers Builds (Cloudflare's GitHub integration) runs `npm run build` and
  `wrangler deploy` on every push to `main`.
- **Previews:** pushes to any other branch (e.g. PR branches) run `npm run build` and
  `wrangler versions upload`, which gives a preview URL without touching production.
- **No local deploys.** Production deploys happen only via Workers Builds on push to `main`.
  Never run `wrangler deploy` from a local checkout: a local build reads `.env.local` and
  bakes your contact info into the prerendered `/cv` page (see below).

## Links

- **Live Site**: [yaqinhasan.com](https://yaqinhasan.com)
- **GitHub**: [github.com/yaq1n0/yaqinhasan.com](https://github.com/yaq1n0/yaqinhasan.com)
- **LinkedIn**: [linkedin.com/in/yaqinhasan](https://linkedin.com/in/yaqinhasan)
