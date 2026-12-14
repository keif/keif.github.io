# Project registry

## Principles

- Extend the existing collection **additively**: every new field optional, old records keep validating.
- Separate concerns that are currently one `status` array: lifecycle, visibility, licensing, links.
- Never guess. A field that is unknown is absent, not `null` placeholder text or an invented URL.

## Proposed schema (changes against `src/content.config.ts`)

```ts
const projects = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/data/projects" }),
  schema: z.object({
    // existing, unchanged
    title: z.string(), slug: z.string().optional(), description: z.string(),
    image: z.string().optional(), launchDate: z.date(), draft: z.boolean().optional(),
    featured: z.boolean().optional(), relatedPosts: z.array(z.string()).optional(),
    screenshotUrl: z.string().url().optional(),

    // deprecated, kept until migrated
    url: z.string().url().optional(),          // becomes links.website / links.repository
    status: z.array(z.enum(["launched", "archived", "beta"])).optional(),
    tags: z.array(z.string()).default([]),     // becomes free-form `topics`

    // new
    lifecycle: z.enum(["concept","prototype","development","alpha","beta","released","mature","maintenance","archived"]).optional(),
    license: z.enum(["open-source","source-available","proprietary"]).optional(),
    categories: z.array(z.string()).default([]),      // validated against an allow-list
    technologies: z.object({
      languages: z.array(z.string()).default([]),
      frameworks: z.array(z.string()).default([]),
      data: z.array(z.string()).default([]),          // databases, queues, caches
    }).default({ languages: [], frameworks: [], data: [] }),
    platforms: z.array(z.enum(["web","macos","ios","android","windows","linux","cli","api"])).default([]),
    visibility: z.object({ personal: z.boolean().default(true), studio: z.boolean().default(false) })
      .default({ personal: true, studio: false }),
    links: z.object({
      repository: z.string().url().optional(),
      website: z.string().url().optional(),
      demo: z.string().url().optional(),
      documentation: z.string().url().optional(),
      appStore: z.string().url().optional(),
      googlePlay: z.string().url().optional(),
      support: z.string().url().optional(),
      studio: z.string().url().optional(),
    }).default({}),
    repositoryPrivate: z.boolean().optional(),
    personal: z.object({ summary: z.string().optional(), caseStudy: z.string().optional(), displayOrder: z.number().optional() }).optional(),
    studio: z.object({
      tagline: z.string(), description: z.string(), pricingModel: z.string().optional(),
      earlyAccess: z.boolean().optional(), displayOrder: z.number().optional(),
    }).optional(),
  }).superRefine(/* cross-field rules below */),
});
```

Differences from the illustrative schema in the brief, and why:

| Brief | Here | Reason |
| --- | --- | --- |
| `id` and `slug` | `slug` only (Astro already provides `id` from the file) | one identifier |
| `schemaVersion` in each record | `schemaVersion` in the **generated manifest** only | records live in git next to the code that validates them |
| `dates.started/released/updated` | keep `launchDate`; add `released?` only when it differs; `updated` comes from GitHub/git | `launchDate` is used by sorting and the UI today |
| `assets` object | keep `image`; add `logo?` when a logo exists | one asset exists today |
| `databases` as its own key | `technologies.data` | covers queues and caches without more keys |
| `null` for unknown | absent | no placeholders to filter out |

### Validation rules (`superRefine` and tests)

- `studio` block required when `visibility.studio` is true; `lifecycle` must be `beta|released|mature`, and `beta` requires `studio.earlyAccess`.
- `links.repository` forbidden when `repositoryPrivate` is true.
- `license: open-source` requires `links.repository`.
- `lifecycle: released|mature` requires at least one of `links.website|appStore|googlePlay|repository`.
- Technologies compared case-insensitively against a small known-names map (the same map drives badges), so `Typescript` and `typescript` cannot both exist.
- A draft is never emitted to any manifest.

## Lifecycle model

Nine stages as proposed (concept, prototype, development, alpha, beta, released, mature, maintenance, archived) fit, but:

- **Collapse for display.** Visitors need three buckets: *In progress* (concept..beta), *Available* (released, mature), *Inactive* (maintenance, archived). Keep the nine in data; show the buckets.
- `concept` and `prototype` projects are legitimate on the personal site only; the studio rule above excludes them.
- Lifecycle is orthogonal to `visibility`, `license`, `featured`, `draft`. "Deployment status" is deliberately not modelled: it is operational, changes without a commit, and belongs in monitoring.

### Migration of the current `status` array

| Current | Proposed | Note |
| --- | --- | --- |
| `["launched","beta"]` | needs a decision per project | Likely means "live, still evolving"; I did not assign any, since that is Keith's call |
| `["beta"]` | `beta` | ytdl, playlist-from-subs |

## Storage format

Keep MDX frontmatter. YAML is fine for these structures and the body already carries the narrative. If the registry later moves to a private repo, the same files move with it.

## Example records (illustrative; only facts already in the repo are used)

```yaml
# src/data/projects/ytdl.mdx  (frontmatter)
title: ytdl
description: A self-hosted yt-dlp queue with a FastAPI backend and a React web UI. ...
lifecycle: beta
license: open-source
categories: [developer-tools, self-hosted]
technologies:
  languages: [Python, TypeScript]
  frameworks: [FastAPI, React]
  data: [SQLite]
platforms: [web, cli]
visibility: { personal: true, studio: false }
links:
  repository: https://github.com/keif/ytdl      # already the existing `url`
launchDate: 2026-06-24
```

```yaml
# src/data/projects/privity.mdx  (frontmatter)  -- studio fields shown to illustrate the shape;
# values for pricing, support and repository are NOT in the repo and are left out on purpose
title: PRivity
lifecycle: released            # proposed; confirm
license: proprietary           # proposed; confirm. No repository link exists in the data
platforms: [macos]
technologies: { languages: [Swift], frameworks: [SwiftUI, Sparkle] }
visibility: { personal: true, studio: true }
links:
  website: https://fullybakedlabs.com/privity/    # already the existing `url`
studio:
  tagline: "<needs customer-facing copy from Keith>"
  description: "<needs customer-facing copy from Keith>"
```

## Public manifest

```json
{ "schemaVersion": 1, "generatedAt": "...", "site": "studio",
  "projects": [ { "slug": "...", "name": "...", "tagline": "...", "platforms": [], "links": {}, "lifecycle": "released" } ] }
```

Generated by an Astro endpoint (`src/pages/studio-projects.json.ts`) from `getCollection`, passing every record through `pickPublic(record, "studio")`. Personal pages need no manifest; they render directly from the collection.
