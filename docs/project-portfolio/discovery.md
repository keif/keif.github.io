# Discovery

## Stack and build

- Astro 7 static site, Tailwind 4 (tokens in `src/styles/global.css`), MDX, Pagefind search, Satori + resvg for OG images, `@astrojs/sitemap`, `@astrojs/rss`.
- pnpm, Node 26 (`engines`). CI (`.github/workflows/ci.yml`): lint, `format:check`, `test` (Node's built-in runner over `src/**/*.test.mjs`), then `build` which runs `astro check`.
- No client framework on the site. Svelte is a devDependency only for the Prettier plugin. Client behavior elsewhere is small vanilla scripts.
- Fonts (Schibsted Grotesk, JetBrains Mono) are downloaded at build time and self-hosted.

## Projects section today

| Piece | Location | Notes |
| --- | --- | --- |
| Data | `src/data/projects/*.mdx` (6 files) | frontmatter + MDX body that doubles as the case study |
| Schema | `src/content.config.ts` | `title, slug, description, url, screenshotUrl, image, tags[], launchDate, status[], draft, featured, relatedPosts[]` |
| List page | `src/pages/projects.astro` | first project rendered by `LeadProject`, rest in a 1/2/3-column grid of `ProjectCard` |
| Detail pages | `src/pages/projects/[slug].astro` | already exist; render the MDX body, tags, related posts |
| Home | `src/pages/index.astro` | shows the lead project |
| Sort | `src/utils/sortProjects.ts` (+ test) | published only; featured first, then newest |
| Screenshots | `scripts/capture-project-screenshots.js` | Playwright against each project URL, writes `public/images/projects/` |
| Analytics | goatcounter `project-click/<slug>` events on "Visit Project" | |

## Reusable as is

- Content collection + Zod: this is the registry and the validator. A bad record already fails the build.
- Detail pages and MDX bodies: the "case study" requirement is met by writing more in the body.
- `ProjectStatus` pill, `.tag-pill`, `.card`, `.btn`, theme tokens, dark/light switching, view transitions (`viewTransitionName` per title).
- `sortProjects` and its test pattern. `TagFilterRow` shows the site's existing filter idiom (chips, no JS) for blog tags.
- The screenshot script and the OG pipeline (Satori) cover two of the "additional opportunities" already.

## Problems found

1. **`tags` is a flat bag.** One project mixes `typescript` (language), `express` (framework), `redis` (datastore), `game` (category), `multiplayer` (feature), `web` (platform) and `personal` (audience). Nothing can be filtered or badged reliably without a lookup table (which the prototype uses as a stopgap). Squish has no technology tags at all.
2. **`status` is a multi-value array and contradicts itself.** 4 of 6 projects are `["launched", "beta"]`. In the prototype this surfaces as "beta 6, launched 4": a facet where every project matches the first value. Lifecycle, visibility and release state are conflated in one field.
3. **`url` is overloaded.** It is the live site for some projects and the GitHub repo for others (ytdl, playlist-from-subs), and `screenshotUrl` exists only to work around that. No separate `repository` or `website` field. Phucking Cards mentions its source repo only in the MDX body.
4. **No visibility concept beyond `draft`.** Fine today; blocks the studio use case.
5. **PRivity's `url` is `fullybakedlabs.com/privity/`**, and the stored screenshot shows a "Fully Baked Labs" studio header. A studio site therefore already exists in some form. Its stack, repo and relationship to baker.is were not inspected. See open questions.
6. **Prototype page appears in the sitemap** despite `noindex` (the sitemap filter only excludes archives). Must be fixed or removed before any deploy.
7. Pre-existing: `astro check` reports 62 hints, mostly the deprecated `z.string().url()` form in `content.config.ts`.

## Responsive and accessibility notes (existing cards)

- Cards are a single `<a>` wrapping image, title and copy, which is good for hit area but cannot hold secondary links (repo, live site) without nesting anchors. Adding links means restructuring to a title link with an overlay pattern, or moving links below the main link. The prototype puts links in a separate row.
- The lead image uses `alt=""` with `aria-hidden` (decorative duplicate of the title link) and `tabindex=-1`. Correct.
- Focus ring styles are global (`outline-accent-strong`), so new controls inherit them.

## Constraints

- Static output on GitHub Pages (CNAME `baker.is`): no server runtime, no secrets at request time. Anything dynamic is build-time or client-side.
- Private repos exist in Keith's world (`_notes/` is gitignored for that reason). The public bundle must never contain private repo URLs.
- Keith has a documented voice guide for posts (`.claude/voice-guide.md`); project copy should follow it. Not applied to the docs here.
