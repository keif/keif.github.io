# Design directions

All three render the same data through one page (`/prototype/projects?view=compact|gallery|explorer`) so they can be compared fairly. They use the site's existing tokens, fonts and dark/light themes. No decoration was added beyond a mono-font technology badge.

## A. Minimal engineering portfolio (Compact)

![Compact, light](screenshots/A-compact-light.png)
![Compact, dark](screenshots/A-compact-dark.png)

Title, lifecycle pills, mono badges (languages first, then stack), then `Live site / GitHub / Details` and launch month. Description and screenshot are hidden.

- Strengths: scannable; links are first-class; works at 6 or 30 projects.
- Weaknesses: loses the screenshot, which is the strongest asset these projects have; descriptions are what make a project legible to a non-engineer.

## B. Visual gallery

![Gallery, dark](screenshots/B-gallery-dark.png)

Two columns, 16:10 screenshot, description, badges, links.

- Strengths: the screenshots carry real personality (PRivity, Phucking Cards); best for a handful of finished projects and for the studio audience.
- Weaknesses: tall; filters above a very long page feel disconnected; weak for 20+ items. The existing `LeadProject` is already a gallery-style hero, so this is mostly what the current page does.

## C. Developer project explorer (List)

![List, filtered, dark](screenshots/C-list-filtered-dark.png)
![Empty state](screenshots/empty-state-dark.png)

One row per project, search plus facet chips with live counts, URL state.

- Strengths: highest density; filtering is the point; scales.
- Weaknesses: at 6 projects it is ceremony. Facet bar takes more space than the results.

## Mobile

![Mobile](screenshots/mobile-compact-light.png)

Chips wrap and the layout collapses to one column. The facet block is long on a phone (four rows). The plan below collapses it behind a "Filters" disclosure when shown at all.

## Badge options evaluated

| Option | Dark/light | Perf | External dep | Maintenance | Licence | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Text badge (prototype) | inherits tokens | none | none | none | n/a | **Use now.** Quiet, accessible, zero assets |
| Simple Icons, inlined at build | `fill="currentColor"` follows theme | ~1 KB per icon, only the used ones ship | npm devDependency (16 MB unpacked, none shipped) | add an icon name to a map | CC0 for the SVGs; brand marks remain their owners' trademarks | **Later, optional**, for roughly 15 common techs |
| Shields.io | fixed colors per badge | one runtime request each | third-party service, leaks page views | none | service terms | Reject: runtime dependency, privacy, inconsistent look |
| Devicon | multi-color by default | larger set | npm | low | MIT | Reject: colored logos fight the palette |
| Hand-drawn local SVGs | full control | tiny | none | per-icon effort | own | Only for non-listed techs |

Accessibility rule for icons: the text label stays visible or is the accessible name; icons are `aria-hidden`.

## Recommended hybrid

- **Default view: Compact cards that keep the screenshot as a thin top crop**, not hide it. Badges, then links. This is A with B's image.
- **Keep the lead hero** (`LeadProject`) for the featured project, as today.
- **Explorer behaviours (search, chips, URL state) appear only when the project count passes a threshold** (proposed 12; a config constant). Below that, show nothing, since a page of 6 needs no filter bar.
- View toggle is not needed for visitors. It exists in the prototype to compare directions; drop it.
