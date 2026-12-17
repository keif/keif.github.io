# Short links

- **linkedin.baker.is** → [LinkedIn profile](https://www.linkedin.com/in/keithbaker/)
- **github.baker.is** → [GitHub profile](https://github.com/keif)

## How it works

A Cloudflare Pages Function, `/functions/[[path]].js`, handles every request. It reads the subdomain, answers with a
302 to the matching address, and reports the click to Umami in the background. The redirect doesn't wait for
analytics and works without JavaScript.

Pages only finds Functions in `/functions` at the repository root. This folder is the Pages project's build output
directory, so it has to exist, but nothing in it is served.

## Analytics

Clicks go to the same Umami website as the blog, as a `short_link_clicked` event with a `link` property (`linkedin` or
`github`). The function passes on the visitor's IP and User-Agent so Umami can tell visitors apart and drop bots, and
the referrer without its query. Visitors who send Do Not Track are redirected but not counted.

Before December 2026, clicks went to GoatCounter at `stats.baker.is` as `/out/linkedin` and `/out/github`.

## Adding a link

1. Add a line to `LINKS` in `/functions/[[path]].js`, for example `newservice: "https://example.com/profile"`, and a case
   in `src/utils/shortLinks.test.mjs`.
2. Merge to `main`. Cloudflare Pages deploys it.
3. In Cloudflare, go to Workers & Pages → keif-github-io → Custom domains and add `newservice.baker.is`. Cloudflare
   creates the DNS record.
4. Visit the new address, then look for the event in Umami.

## Cloudflare Pages settings

- Project: `keif-github-io`
- Build command: empty
- Build output directory: `vanity-redirects`
- Root directory: `/`

## Troubleshooting

- **404 on a short link:** check that the name is in `LINKS` and the domain is added to the Pages project.
- **Function not deploying:** look for "Found Functions directory" in the Pages deployment log.
- **Clicks missing:** Umami answers `{"beep":"boop"}` to anything it takes for a bot, and stores nothing.
