# Architecture

## Recommendation in one picture

```
src/data/projects/*.mdx          <- canonical registry (frontmatter + MDX body), Zod-validated
        |
        |  build-time, visibility filtered BEFORE anything is written
        v
 +------+-----------------------------+
 | baker.is (this repo)               |  /projects, /projects/<slug>   (visibility.personal)
 |                                    |  /studio-projects.json         (visibility.studio, public fields only)
 +------------------+-----------------+
                    |  fetched at the studio site's build time (or copied by CI)
                    v
          Studio site (separate repo)  -> product pages, own design, own copy
                    |
                    v
          Individual product sites     -> link back to studio as publisher
```

One registry, three presentations. The registry stays in this repo until a second consumer actually exists.

## Why not something bigger

| Option | Verdict | Reason |
| --- | --- | --- |
| Astro content collection (current) | **Choose** | Already typed, validated, versioned in git, Markdown body for case studies, zero new infra |
| JSON/YAML manifests | Skip | Loses the MDX body; would duplicate what the collection does |
| Shared private Git repo | Defer | Right answer only once private records exist that must not live in a public repo (see below) |
| Shared npm package | Skip | Versioning overhead for a data set of single digits |
| Headless CMS / database | Reject | Recurring cost and new failure modes for ~6-20 records edited by one person |
| Build-generated public manifest | **Choose** (Phase 4) | The mechanism for sharing with the studio site without sharing the source |

## The private-data problem

This repo is public. A canonical registry that may hold private repo URLs, unreleased concepts or pricing cannot live in a public repo's `src/data/projects/` without leaking via git history, even if the build omits them.

Two workable models:

1. **Public-only registry here (recommended now).** Only records that are fine to be public exist in this repo. Unreleased or private-repo projects are kept out (as `_notes/` already is). The studio manifest is a subset. Zero new infrastructure.
2. **Private registry repo + public manifests.** A private repo holds everything; CI generates `personal.json` and `studio.json` and publishes each to its site. Needed only if unreleased/commercially sensitive records must be tracked in git. More moving parts; do not build until there is such a record.

The schema below works for either; the choice is a hosting decision, not a schema decision.

## Publication rules

- `visibility` is an explicit allow-list per site. Default is **not published** (an omitted field means private), so a typo fails closed.
- A project's lifecycle never decides where it appears. A `released` open-source tool can be `personal` only; a released SaaS can be both.
- Public manifests are built from a field allow-list per audience (`pickPublic(record, "studio")`), not by deleting private fields from a full record. New fields are therefore private until someone adds them to the allow-list.
- The studio manifest includes only `lifecycle in {beta, released, mature}` **and** `visibility.studio: true`, with `beta` requiring `studio.earlyAccess: true` (explicit approval).
- A test asserts that no manifest contains `repository` for a project marked `repositoryPrivate`, and that unknown fields do not leak.
- Client-side filtering is a presentation convenience only. Every record in the page's HTML is already public by construction.

## Cross-site relationships

| From | To | Mechanism |
| --- | --- | --- |
| Personal project page | Studio product page | `links.studio` field renders "Available at <studio>" |
| Studio product page | Personal case study | `personal.caseStudy` URL, labelled "Engineering write-up" |
| Product site | Studio | footer/legal "Published by <LLC>", `Organization` schema `publisher` |
| Open-source product | GitHub | `links.repository` shown on personal site; studio shows it only if the product is open source |
| Private-repo commercial product | none | no repository link anywhere |

### SEO

- **Duplicate content:** personal and studio pages must have different copy (`personal.summary` vs `studio.description`). When a studio page and a personal page genuinely describe the same product, give the studio page the canonical (it is the commercial destination) and set `rel=canonical` on the personal page only if the text is substantially shared. Default: different text, each self-canonical.
- **Structured data:** `SoftwareApplication` (name, applicationCategory, operatingSystem, offers, publisher) on studio and product pages; `SoftwareSourceCode` on personal project pages for open-source repos. The site's `Layout.astro` currently emits `BlogPosting` JSON-LD for every page, including project pages. That is wrong for projects and should be made conditional.
- **OG images:** reuse the Satori pipeline (`generateOgImages.ts`) for per-project cards; today project pages fall back to the screenshot via `ogImage`.
- **Sitemap:** each site builds its own. The personal sitemap filter must exclude `/prototype/` if the prototype is ever merged (it currently leaks in; see discovery).
- **Cross-domain links:** plain `<a>` links with no `nofollow`; they are the same publisher.

## Failure modes to design for

- Studio site build fetches `baker.is/studio-projects.json` and baker.is is down: studio build should keep the last committed copy (store the manifest in the studio repo and update it via a scheduled PR), not fail.
- Manifest schema drift: both sides validate against a shared `schemaVersion`; the studio rejects unknown major versions.
