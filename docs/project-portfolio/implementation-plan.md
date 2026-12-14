# Implementation plan

Complexity: S (under a day), M (1-3 days), L (a week or more). Each phase ships independently and leaves the site working. The brief's phases are kept but re-ordered by discovery: data model first, filtering later.

## Phase 0: Discovery (done)

See [discovery.md](discovery.md). Prototype built and measured.

## Phase 1: Fix the model and upgrade the card (M)

Smallest meaningful improvement. No new dependencies.

1. Add optional `lifecycle`, `license`, `technologies`, `platforms`, `links` to the schema ([project-registry.md](project-registry.md)). Old fields stay.
2. Backfill the 6 records. **Needs Keith:** lifecycle per project, licence, and any repo URLs not already in the data. Do not infer.
3. `ProjectCard` / `LeadProject` / detail page: render badges from `technologies`, links row from `links` (a link renders only if present), lifecycle bucket instead of the double pill.
4. Restructure the card so secondary links do not nest inside the main anchor.
5. Make `Layout.astro` emit `SoftwareApplication` (not `BlogPosting`) JSON-LD on project pages.

Acceptance:
- A project with only a title, description and `launchDate` renders with no empty buttons or gaps.
- No card shows two contradictory lifecycle pills.
- `pnpm run test`, `lint`, `format:check`, `build` pass; tests cover the new schema refinements (valid and invalid records).
- Keyboard: every link reachable, focus ring visible, one tab stop for the title link.
- Light and dark contrast of badges at least 4.5:1 (check with a contrast tool; not yet measured).

## Phase 2: Filtering and detail depth (M, only when it pays)

Trigger: more than ~12 public projects, or Keith wants to share a filtered link.

1. Promote `projectFacets.ts` from the prototype; replace the hand lookup with the `technologies`/`platforms` fields. Keep the tests.
2. Facet bar behind a count threshold constant, collapsed in a "Filters" disclosure on narrow screens.
3. `?language=...&q=...` persisted with `replaceState` (as prototyped); without JS the full list renders.
4. Detail pages: add optional MDX sections (problem, architecture, lessons) by convention, not new infrastructure.
5. Sorting: keep featured then newest; add "recently updated" once `updated` exists.

Acceptance: filters are `<button aria-pressed>` and announced via a polite live region (prototyped); empty state offers Clear; URL round-trips (tested); no layout shift on load; a visitor with JS disabled sees every project.

## Phase 3: Automation (M)

[github-integration.md](github-integration.md): scheduled sync to a committed `github.json`; manifest validation in CI; broken-link check as a scheduled workflow (link checker on `links.*`, report-only). Per-project OG images through the existing Satori pipeline.

Acceptance: build succeeds with `github.json` deleted; a GitHub outage cannot fail CI; no private data appears in `github.json` (test).

## Phase 4: Studio integration (L, blocked on open questions)

1. Resolve the studio site's stack and repo ([decisions.md](decisions.md#open-questions)).
2. `studio-projects.json` endpoint with allow-list `pickPublic` and tests that prove private fields never appear.
3. Studio site consumes it, cross-links both ways, adds `SoftwareApplication` structured data.

Acceptance: a project with `visibility.studio: false` is absent from the manifest and the studio site; a project with `repositoryPrivate: true` never emits a repository link on either site.

## Evaluated and recommended against (for now)

| Idea | Verdict | Reason |
| --- | --- | --- |
| Headless CMS / database | No | Cost and failure modes for a one-editor, single-digit list |
| Project RSS/Atom feeds | No | Blog RSS and release posts already cover it |
| Screenshot generation in CI | No | Existing script is manual and projects change rarely; CI would need every service running |
| Résumé generation, GitHub profile README generation | No | Different problem; revisit if there is a concrete need |
| Portfolio analytics | No | goatcounter already counts project clicks |
| Technology landing pages | No | Duplicates the filter; thin SEO pages |
| Related-project recommendations | Later | Cheap once `technologies` exist (shared-tag overlap) |
| Registry validation | **Yes** | Free via Zod plus the Phase 1 tests |
| Broken-link detection | **Yes**, Phase 3 | High value, report-only |
| Per-project OG images | **Yes**, Phase 3 | Pipeline exists |
| Exportable portfolio data | Falls out of the manifest | No separate work |
| Interactive demos, timelines, architecture diagrams | Per project, as content | Authoring, not infrastructure |

## Rolling back the prototype

```bash
git checkout main
git branch -D explore/project-portfolio     # discards the prototype branch (nothing is pushed)
```

Or, keeping the branch, delete `src/pages/prototype/`, `src/utils/projectFacets.ts` and `src/utils/projectFacets.test.mjs`.

## Before the prototype could ever be merged

- Exclude `/prototype/` from the sitemap filter in `astro.config.ts` (it currently appears despite `noindex`), or delete the page.
- The page's script re-parses JSON per item on every keystroke; fine at tens of items, not hundreds.
