---
title: "From Localhost to Hetzner: A Love Story in Four Acts"
pubDatetime: 2025-10-20T02:30:00.000Z
modDatetime: 2026-12-14T01:08:40.373Z
slug: migration-to-hetzner
featured: true
draft: false
tags:
    - DevOps
    - Hosting
    - Migration
    - Hetzner
    - Fly.io
    - Go
    - Cost Optimization
    - VPS
description: How the image optimizer API went from localhost to Render to Fly.io to a €5.83 Hetzner VPS, all because of one enormous sprite sheet and some basic arithmetic.
---

_Or: how I became a hosting provider connoisseur without meaning to._

## Act I: localhost

It started innocently enough. I built an image optimizer API in Go, put a Next.js frontend on it, and ran it on my laptop while drinking coffee and feeling like a real developer. The app was fast. It cost nothing (well, except the electricity, and the therapy after debugging CORS for the third time).

Then came the inevitable question: "Can other people use this?"

Narrator: _They could not use this._

## Act II: Render

Render was the easy first answer. Push the repo, get a URL, admire the cute dashboard.

The catch was memory. The instance had 512MB, and libvips chewing through a big spritesheet wants a LOT more than that. Large files were failing or scraping right up against the limit, and Render's 2GB tier was $25 a month. So I went shopping (the [Render to Fly.io post](/posts/migrating-from-render-to-flyio) has the details).

## Act III: Fly.io

Fly.io promised edge computing, global distribution, and vibes. The deploy was _chef's kiss_. The CLI was lovely. The architecture diagrams in their docs made me feel smart. And 2GB of RAM was plenty.

Until someone fed it a 10,766×9,913 pixel sprite sheet.

Fly.io: "Out of memory."
Me: "But I gave you 2GB!"
Fly.io: "Yeah, about that..."

Auto-resizing that thing with libvips, adding padding, then running oxipng over the result needs more than 2GB. oxipng got killed at 619MB of its own, because everything else had already eaten the rest. Who knew? (Everyone who has ever processed images knew.)

So I bumped the VM to 4GB in `fly.toml` and then looked at what that actually costs:

| Option                 | RAM         | Monthly        |
| ---------------------- | ----------- | -------------- |
| Fly.io (what I had)    | 2GB         | ~$12           |
| Fly.io (what I needed) | 4GB         | ~$24           |
| Hetzner CX22           | 4GB, 2 vCPU | €5.83 (~$6.50) |

_Record scratch._

I could pay more for less RAM and keep the cool-kids hosting, or pay less for more RAM and do actual DevOps. My wallet made the call.

## Act IV: Hetzner

And so began the great migration, from managed cloud utopia to "I own a server now, help." I wrote the migration guide as I went, and it ended up 1,600 lines long (yes, I'm fun at parties).

The setup is plain: a CX22 in Nuremberg running Ubuntu 22.04, Go 1.22 and libvips, Caddy in front as the reverse proxy, and systemd keeping the API alive. The frontend stayed on GitHub Pages. I never touched it, and it still works.

Some things were harder than they should have been:

- `bimg` needs CGO, so you can't build on macOS and yeet the binary at Linux. It has to be built on the server.
- Caddy needs `/var/log/caddy` to exist before it writes to it. Permissions matter, it turns out.
- I typed `systemctl` more times than I'd like to admit.

And some things were easier than I expected. Caddy got the SSL certificates from Let's Encrypt on its own. Ubuntu 22.04 just worked. And there's a real satisfaction in running `htop` and seeing YOUR processes on YOUR server.

The whole move took about two hours, including fixing bugs in my own documentation, with about five minutes of downtime while DNS caught up. I hit three bugs on the way: the CGO cross-compile, the Caddy log permissions, and some version variables I'd managed to declare twice.

Deploying looked like this:

```bash
rsync source-code hetzner-server:/tmp/
ssh hetzner-server
go build
mv binary /usr/local/bin/
systemctl restart image-optimizer
```

_Future me reading this_: "Why didn't you just use Docker?"
_Current me_: "BECAUSE WE'RE ITERATING, OKAY?"

(Three days later, I moved it to Docker.)

## Was it worth it?

I went from 2GB to 4GB, the OOM errors stopped, and the bill went from $12 to €5.83. That's about $66 a year, or 13 fancy coffees, or 66 regular ones.

The money isn't really the lesson, though. Hosting loyalty is a myth - use what works, and move when it stops working. Managed services are worth paying for right up until they aren't, and that line sits somewhere different for everyone. Mine moved the day one sprite sheet needed more RAM than I wanted to rent from someone with a nicer CLI.

And if you're processing images, buy more RAM than you think you need. That's not a suggestion, it's a warning from someone who learned it the hard way.

If you want every systemd command I ran, the [migration guide is on GitHub](https://github.com/keif/image-optimizer/blob/169b660/HETZNER_MIGRATION.md).

_P.S. If I ever write "From Hetzner to [X]", someone please stage an intervention._

**Update 2025-10-20**: It's been 3 hours since the migration. No OOM errors. Living the dream.
