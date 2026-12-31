---
title: Green Checks Don't Mean Much
pubDatetime: 2026-12-30T03:48:48.000Z
modDatetime: 2026-12-30T23:53:21.034Z
slug: green-checks
featured: false
draft: false
tags:
    - DevOps
    - Docker
    - Side Projects
description: My deploys were green. The web container had failed 11,103 health checks in a row.
---

[SoSquishy](https://sosquishy.io) started as a simple side project. It squishes images, but mostly it was an excuse to experiment: write some Go, and see what happens when AI reviews my code.

The part that's paid off is coming back to it. You revisit, you watch it, and when you find something you put a monitor or a test in place to handle it. The irony is I figured I'd lose sight of projects once I got them live, but this is what kicked me off on supporting them long-term.

On one of those visits, I had a session check the server before merging a fix for something else entirely (rate limiting). The web container was marked `(unhealthy)`. It had failed 11,103 health checks in a row.

The site was fine! It loaded, images squished, and every deploy had gone green.

## The check that was wrong

The health check asked for `localhost`. Inside the container that also means `::1`, the IPv6 address, and Next.js was only listening on IPv4. So it failed every single time.

```yaml
# Not localhost: it resolves to ::1 in the container, and Next.js listens on IPv4 only
test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://127.0.0.1:3000/"]
```

My uptime monitor watches the site too, but from the outside, where everything looked fine. Nothing was going to tell me.

## The check that was supposed to catch it

The deploy script did check container health. It looked for the word "healthy".

Y'know what else contains the word "healthy"? "unhealthy".

```bash
# Match "(healthy)" with its parentheses: a bare "healthy" also matches "(unhealthy)"
if ! docker ps | grep -q "squish-api.*(healthy)"; then
```

Before the fix, an unhealthy API or web container passed. Good job, champ!

## And another one

Same week, different project. The redeploy step for [as-bump-maker](https://github.com/keif/as-bump-maker) had been passing without deploying anything. Coolify answered `Nothing to do. Event '' is not supported.` with a success status, so `curl` was perfectly happy.

Now the step fails unless the response comes back with a deployment ID.

The AI reviews helped find issues, and they also taught me how to better use AI as a tool. It would often overdiagnose, or go hunting for edge cases that were unrealistic. It took questioning it to sort the real problems from the rest.

Green checks don't mean anything if the underlying system is not fully tested.
