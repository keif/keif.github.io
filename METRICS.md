# Metrics

baker.is reports to a self-hosted Umami server at `analytics.fullybakedlabs.com`. The point is usage, not people: which posts get read, which project links get clicked, what to fix in the site. Nothing here is for ad targeting, and personal data never goes in an event name or its data.

## Settings

The tracker only loads in production builds (`src/layouts/Layout.astro`), and only records on `baker.is` (`data-domains`), so local dev and previews send nothing.

- **Do Not Track** is honored (`data-do-not-track`).
- **Hashes** are left off page addresses (`data-exclude-hash`).
- **Query strings** are stripped from the page address and referrer, except `utm_*` campaign tags (`public/umami-before-send.js`). Search terms never leave the browser.
- **Repeated page views** of the same filtered address are dropped, because the search and filter pages call `history.replaceState` while you type.

## Events

| Event | Where it fires | Data |
| --- | --- | --- |
| Page view | Every page, sent by the Umami tracker | Filtered address, filtered referrer |
| `project_link_clicked` | A link in a project's links row (`src/components/ProjectLinks.astro:53`) | `project`: the project slug |
| `outbound_clicked` | A link in a post that leaves the site (`src/layouts/PostDetails.astro:291`) | `domain`: the destination host, without `www.` |
| `short_link_clicked` | Server side, on a visit to linkedin.baker.is or github.baker.is (`functions/[[path]].js:33`) | `link`: `linkedin` or `github` |

The short link function passes the visitor's IP and user agent to Umami, the same values the browser tracker sends on its own. Without them every click would look like it came from one Cloudflare server. They're not event data.

## Funnels

Umami builds these from page views and events in its Funnels report. Everything they need already exists.

1. **Posts to elsewhere:** a page view on `/posts/*`, then `outbound_clicked`. Shows which posts send people on to the projects and sources they mention.
2. **Projects:** a page view on `/projects`, then a page view on `/projects/*`, then `project_link_clicked`. Shows whether the list leads people into a project and out to the project itself.

The short links are a count, not a funnel: the next step happens on LinkedIn or GitHub.

No new events are planned. Add one when there's a question the page views and these three events can't answer.

## Never collect

- Search terms or any query string other than `utm_*`
- Full outbound addresses: only the domain is sent
- Anything typed into a form
- Names, emails, or IP addresses in event data

## Checking an event

Click the thing on the live site, then look for the event in the Umami dashboard under the baker.is website's Events tab. It won't show up from localhost or a preview, because of `data-domains`, or from a browser with Do Not Track on.
