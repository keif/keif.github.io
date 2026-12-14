# Project Portfolio & Product Showcase

Discovery and a small isolated prototype for improving the Projects section of baker.is, and for shaping it so a future studio (LLC) site can reuse the same data.

**Status:** exploration. Nothing here is deployed or pushed. The prototype lives on branch `explore/project-portfolio` and is reversible by deleting three files (see [implementation-plan.md](implementation-plan.md#rolling-back-the-prototype)).

## Headline recommendation

1. **The registry already exists.** `src/data/projects/*.mdx` plus the Zod schema in `src/content.config.ts` is a typed, build-validated, Markdown-bodied registry. Extend it additively. Do not add a database, CMS, shared package or second repo yet.
2. **At 6 projects, filtering is not the problem.** The data model is: `tags` is one flat bag mixing language, framework, platform, audience and category, and `status: ["launched", "beta"]` is contradictory on 4 of 6 projects. Fix the model first, then badges and links, then add filter UI only once the list outgrows one screen.
3. **Studio reuse = a visibility field plus a build-time public manifest**, filtered before it is written. Defer until the studio site's stack is known (open question in [decisions.md](decisions.md)).

## Documents

| File | What it covers |
| --- | --- |
| [discovery.md](discovery.md) | What exists today, what is reusable, what is wrong |
| [design-directions.md](design-directions.md) | Three directions with screenshots, and the hybrid recommendation |
| [architecture.md](architecture.md) | Recommended architecture, three presentation layers, cross-site linking and SEO |
| [project-registry.md](project-registry.md) | Proposed schema, lifecycle model, validation, publication rules, example records |
| [github-integration.md](github-integration.md) | Metadata sync options, security, caching |
| [implementation-plan.md](implementation-plan.md) | Phased plan, complexity, acceptance criteria, what to skip |
| [decisions.md](decisions.md) | Decisions, tradeoffs, alternatives, open questions |

## What was built

| Path | Purpose |
| --- | --- |
| `src/utils/projectFacets.ts` | Derives language / stack / platform / status facets from today's flat tags; AND/OR filter; URL state |
| `src/utils/projectFacets.test.mjs` | 5 tests (filter semantics, search, URL round-trip, counts) |
| `src/pages/prototype/projects.astro` | Noindex, unlinked page: search, chip filters, URL-persisted state, three layouts |
| `docs/project-portfolio/screenshots/` | Captures referenced by the docs |

No existing file was modified. `.claude/launch.json` gained a `dev` entry (untracked by git).

## Verification

Run with Node 26 via `fnm exec --using=26`:

- `pnpm run test`: 12/12 pass (7 existing + 5 new)
- `pnpm run lint`, `pnpm run format:check`: clean
- `pnpm run build` (includes `astro check`): 0 errors; the deprecation hints on `z.string().url()` in `content.config.ts` predate this work
- Browser check: filter, URL persistence, view switch and empty state exercised in the dev server; no console errors after load

Not done: automated accessibility audit (axe/Lighthouse), real-device mobile testing, keyboard walkthrough beyond confirming controls are native `<button>`/`<input>`.
