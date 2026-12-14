# GitHub integration

Nothing here was implemented. This is a design for Phase 3, and it is deliberately the last phase: with 6 projects, hand-maintained metadata is cheaper than automation.

## What is worth enriching

| Field | Source | Worth it? |
| --- | --- | --- |
| Primary language / language bytes | `GET /repos/{o}/{r}/languages` | Yes, it replaces hand-tagged languages |
| Last pushed / last release | `GET /repos/{o}/{r}` (`pushed_at`), `/releases/latest` | Yes, powers "recently updated" and release notes |
| Archived, licence, topics | `GET /repos/{o}/{r}` | Yes, cheap; archived should suggest `lifecycle: archived`, never set it |
| Stars / forks | same call | Show only if non-trivial; never sort on it |
| README content | `GET /repos/{o}/{r}/readme` | No. The MDX body is the curated narrative; two sources of prose will drift |

Precedence: **manual frontmatter always wins.** Synced data fills blanks (languages, dates) and populates a separate `github` object, never overwriting authored fields.

## Mechanism comparison

| Approach | Verdict |
| --- | --- |
| Browser-side API calls | Reject: rate limits per visitor IP, flicker, privacy leak to GitHub |
| Fetch during `astro build` | Simple, but a GitHub outage or rate limit fails the deploy unless handled |
| **Scheduled GitHub Action writes `src/data/github.json` and opens a PR** | **Recommended.** Site builds only from committed data, so GitHub being down never breaks a build; every change is reviewable |
| GraphQL | One request for many repos. Worth it past ~20 repos; REST is fine below that |

## Recommended flow (Phase 3)

1. `scripts/sync-github.mjs`: reads each project's `links.repository`, calls REST, writes `src/data/github.json` keyed by `owner/repo` with a `fetchedAt` timestamp. Missing or failed repos keep their previous entry.
2. Workflow `.github/workflows/sync-github.yml`: weekly cron + manual dispatch; runs the script; opens a PR if the file changed. Uses the built-in `GITHUB_TOKEN`.
3. Site reads `github.json` at build; components degrade when an entry is absent.
4. Validation: the script fails (non-zero) if a repo returns 404 so a renamed repo is noticed, but a 5xx or rate-limit response leaves the file untouched and exits 0 with a warning.

## Security

- Only public repos are queried. The script rejects any `links.repository` where the project has `repositoryPrivate: true`, and the token has no private-repo scope, so a private repo would 404 rather than leak.
- `GITHUB_TOKEN` stays in Actions secrets; it is never written to `github.json` or logs. `github.json` contains only fields on an allow-list.
- No credentials in the Astro build and none in the client bundle.
- Per the global security checklist, do not interpolate config values into logged strings.

## Limits (verify before relying on these figures)

Unauthenticated REST requests are limited to roughly 60/hour per IP; authenticated requests are far higher, and `GITHUB_TOKEN` in Actions has its own per-repository allowance. Three calls per repo for ~10 repos weekly is a rounding error either way. I did not call the API during this exploration.

## Existing GitHub touchpoints in the repo

`GitHubEmbed.astro` fetches README/file content at build time (so build-time fetching with a fallback is an established pattern here) and `SITE.profile` links the profile. There is no existing metadata sync.

## Decision

Defer until there are ~10+ public repos or Keith finds hand-updating "last updated" tedious. Until then the manual `launchDate` and optional `updated` field are sufficient.
