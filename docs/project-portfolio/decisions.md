# Decisions, assumptions and open questions

## Decisions

| # | Decision | Alternatives | Why |
| --- | --- | --- | --- |
| D1 | The Astro content collection is the registry | JSON/YAML, shared repo, package, CMS, DB | Already validated and typed; keeps the MDX body; no infra |
| D2 | Additive, optional schema fields with a deprecation path for `url`, `status`, `tags` | Big-bang schema rewrite | Old records keep building; migrate per project |
| D3 | Lifecycle is one enum, independent of visibility, licence and featured | Keep `status[]` | The array is already self-contradictory on 4 of 6 projects |
| D4 | Visibility is an explicit per-site allow-list, defaulting to private | Derive from lifecycle | The brief requires lifecycle not to decide placement; omission must fail closed |
| D5 | Public manifests built from a field allow-list | Strip private fields from a full record | New fields stay private until opted in |
| D6 | Text badges now; Simple Icons inlined at build later if wanted | Shields.io, Devicon | No runtime dependency, theme-aware, no privacy leak |
| D7 | Filtering is client-side progressive enhancement with URL state | Server routes per filter, Pagefind | Static site, no JS needed to see everything; per-tag static pages stay the pattern for blog tags |
| D8 | Facet UI hidden below a project-count threshold | Always show | With 6 projects the bar is larger than the result |
| D9 | GitHub metadata via scheduled Action and committed JSON | Build-time fetch, browser fetch | Builds never depend on GitHub's availability |
| D10 | Public-only registry in this repo until a private record exists | Private registry repo now | Avoids infrastructure for a hypothetical |
| D11 | Keep the prototype in one page with a layout switch to compare directions | Three separate pages | One data path, fair comparison. The switch itself is not recommended for production |

## Assumptions (unverified)

- The studio is "Fully Baked Labs", inferred only from `privity.mdx`'s URL and a screenshot header. Its legal form, domain ownership, stack and repo were not inspected.
- Nobody besides Keith edits the registry (so no editorial UI is needed).
- Projects `url` values pointing at github.com are the repository; others are live sites. Used only by the prototype's link row.
- The `launched` + `beta` pairing means "live but still evolving". Not assigned in the data; Keith to confirm.
- Typical growth is a few projects per year, not dozens.

## Tradeoffs

- Hand-kept tech lookup in the prototype is quick but is a second source of truth; Phase 1 removes it by making technologies real fields.
- Keeping the registry public is simple and safe only if private concepts really stay out of git. If Keith wants unreleased studio products tracked here, D10 flips.
- Collapsing nine lifecycle stages to three display buckets loses nuance for visitors but keeps the data honest for sorting and studio eligibility.
- One-file-per-project MDX means the "registry" is spread over files; there is no single-file overview. A generated index or the future manifest covers that.

## Open questions

1. What is the studio site (stack, repo, domain, current content)? Does it already list products? Determines whether to build the manifest endpoint or have the studio repo own presentation only.
2. Should unreleased or private-repo products be tracked in git at all (D10)?
3. Lifecycle and licence for each existing project, and the studio-eligible set (PRivity at minimum?).
4. Missing facts needed for a complete data set: repo URLs for PRivity, Squish, PointPal and Phucking Cards (the last is mentioned only in the MDX body), pricing models, support URLs.
5. Should PRivity stay at `fullybakedlabs.com/privity/` as its canonical home with the personal page as a case study, or the reverse?
6. Is a visible "Published by" relationship with the studio wanted on the personal site's cards?
7. Filter threshold: 12 is a guess.

## Risks

- Cross-site duplicate content if descriptions are copied (mitigated by separate `personal.summary` / `studio.description`).
- Manifest drift between sites (mitigated by `schemaVersion` and a committed fallback copy).
- Brand/trademark use of technology logos if Simple Icons are adopted: CC0 covers the files, not the marks.
