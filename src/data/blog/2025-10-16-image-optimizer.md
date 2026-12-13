---
title: "Building Image Optimizer: From Personal Tool to Developer API"
pubDatetime: 2025-10-16T19:00:00.000Z
modDatetime: 2026-12-13T20:39:39.616Z
slug: image-optimizer
featured: true
draft: false
tags:
    - Go
    - API
    - Image Optimization
    - Developer Tools
    - Performance
    - Next.js
    - Game Development
    - Spritesheet Packing
description: |
    A deep dive into building Image Optimizer — a privacy-focused image optimization service that started as a simple utility and grew into a full-featured API with CLI tools, spritesheet packing, and developer-friendly features.
---

Like most side projects, this one started with frustration.

My son was working on images for his own projects and trying to squeeze every byte he could out of the loading process. He kept hitting the same walls: subscriptions, file size caps, or tools that wrecked image quality. I wanted something we controlled, that didn't keep anyone's images.

So I built it. It's live at [sosquishy.io](https://sosquishy.io).

## The Goal

It started simple: take any image and make it smaller without losing quality. Then I saw what libvips could do and realized this could be more. It grew into a drag-and-drop web UI, a REST API, a command-line tool for batches, a spritesheet packer for game development, and API keys with rate limiting and Swagger docs.

One rule held throughout: the server stores nothing. Images are processed in memory and discarded when the response goes out. There are no logs of what was optimized, no history, and no tracking.

## Why Go and libvips

I wrote the API in Go with the [Fiber framework](https://gofiber.io/), which feels a lot like Express. Go's concurrency handles several image jobs at once without fuss, [bimg](https://github.com/h2non/bimg) gives it solid libvips bindings, and the whole thing ships as a single binary in a small Docker image.

I started out looking at ImageMagick, but libvips won. It's typically 4–8x faster for common operations, its streaming pipeline keeps memory use low, it resizes better, and it handles JPEG, PNG, WebP, AVIF, and GIF with format-specific tuning. Running PNGs through oxipng afterward saves another 15–40%.

The web UI is Next.js with TypeScript and Tailwind, exported as static files to GitHub Pages. It has a before/after comparison slider, zoom and pan up to 4x, dark mode that follows your system setting, sharing through the Web Share API, and live file size readouts.

## What It Does

Each format gets its own options:

- JPEG: progressive encoding, Huffman optimization, chroma subsampling
- PNG: compression levels 0–9, interlacing, palette mode, and oxipng post-processing
- WebP: lossless mode, compression effort, encoding method
- AVIF: typically 20–30% smaller than WebP
- GIF: animation preserved

Across all of them you can set quality from 1 to 100, resize while keeping the aspect ratio, and strip EXIF metadata. Colors are converted to sRGB, and if the "optimized" file comes out larger than the original, you get the original back.

### The API

```bash
# Single image optimization (file upload or URL)
POST /optimize
Content-Type: multipart/form-data
Authorization: Bearer YOUR_API_KEY

# Batch optimization (multiple images)
POST /batch-optimize
Content-Type: multipart/form-data
Authorization: Bearer YOUR_API_KEY

# Spritesheet packing (pack multiple sprites into optimized sheets)
POST /pack-sprites
Content-Type: multipart/form-data
Authorization: Bearer YOUR_API_KEY

# Spritesheet optimization (import existing sheet, deduplicate, repack)
POST /optimize-spritesheet
Content-Type: multipart/form-data
Authorization: Bearer YOUR_API_KEY

# Health check
GET /health
```

You can upload a file or pass a URL. URLs are only fetched from an allowlist of domains (Cloudinary, Imgur, Unsplash, Pexels), with a 10-second timeout and a 10MB cap. API keys are generated with 256 bits of randomness and stored in SQLite, requests authenticate with a bearer token, and a sliding-window limiter allows 100 requests a minute per IP. All of it is configured through environment variables.

Every endpoint is documented in an interactive [Swagger UI](https://api.sosquishy.io/swagger/index.html), generated from code annotations with [swaggo/swag](https://github.com/swaggo/swag) so the docs can't drift from the code.

### The CLI

`imgopt` handles whole directories:

```bash
# Optimize all images in a directory
imgopt -input ./photos -output ./optimized -quality 85 -format webp

# Custom API endpoint
imgopt -input ./photos -api https://api.sosquishy.io/optimize
```

It takes flags for quality, dimensions, and output format, shows progress as it goes, and reads per-project defaults from an `.imgoptrc` file. When it finishes, it prints how much space it saved and the overall compression ratio.

## Privacy and Security

Your images are your business, not mine. Processing happens in memory, and nothing is written to disk apart from temporary buffers libvips and the OS manage themselves. The site sets no cookies, collects no personal data, and runs no third-party analytics.

The rest of the hardening:

- Security headers: X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, Referrer-Policy, and HSTS over HTTPS
- SSRF protection: the domain allowlist, plus blocking loopback, RFC 1918 private ranges, and cloud metadata endpoints
- Production error responses that don't leak internal details
- Content-type checks and validation on every parameter
- Size limits and request timeouts, against memory exhaustion and slowloris attacks

## Hosting

The frontend is a static Next.js export, deployed to GitHub Pages by GitHub Actions, so it costs nothing to host. The API launched on Render.com as a Docker container, with the SQLite key database on a mounted disk and automatic HTTPS at `api.sosquishy.io`.

> **Update (October 2025):** The API has since moved from Render to Fly.io for more memory, then to a Hetzner VPS to cut costs. See [Migrating from Render to Fly.io](/posts/migrating-from-render-to-flyio/) and [Migrating to Hetzner](/posts/migration-to-hetzner/).

For local development, Docker Compose runs the whole stack, with Tilt support and hot reloading on both the frontend and the API.

## Results

On a typical set of test images:

| Test                     | Before | After  | Saved |
| ------------------------ | ------ | ------ | ----- |
| JPEG photo, quality 85   | 2.4 MB | 389 KB | 83.8% |
| PNG → WebP, quality 90   | 1.1 MB | 156 KB | 85.8% |
| libvips PNG, then oxipng | 245 KB | 167 KB | 31.8% |

The JPEG shows minimal visible quality loss at that setting.

## Spritesheets for Game Development

After launch, my son asked for spritesheet support for his Friday Night Funkin' mods, so I added it.

The packer combines individual sprites (PNG, JPEG, GIF, or WebP) into texture atlases using the MaxRects bin-packing algorithm with the BSSF heuristic, which fills 85–95% of each sheet. It trims transparent borders, supports padding, power-of-two dimensions, and a maximum sheet size, and splits into multiple sheets when the sprites don't fit on one.

It writes metadata in nine formats:

- Sparrow/Starling XML, for HaxeFlixel and Friday Night Funkin'
- TexturePacker XML
- Cocos2d plist
- Unity TextureImporter metadata
- Godot AtlasTexture resources
- JSON
- CSS background-position classes
- CSV
- Generic XML

It also works on spritesheets you already have. It imports a sheet with its Sparrow XML, cuts out each frame from the coordinates, and drops byte-for-byte duplicate frames. Then it repacks the rest with MaxRects and exports in whichever format you choose, which also makes it a converter between engines. Frame offsets and original dimensions carry over, so nobody recalculates coordinates by hand.

Deduplication matters most for FNF mods, because animations reuse the same frame over and over for idle poses and held notes. Real numbers from FNF sheets:

- Mario: 165 frames down to 41 unique (75% fewer)
- Turmoil: 104 frames down to 31 unique (70% fewer)
- Forest King: more than 100 frames, deduplicated and repacked

Fewer frames means smaller sheets, less GPU memory, and faster loading. Spritesheet uploads can be up to 8MB, and like everything else they're processed in memory and discarded.

## What I Learned

libvips is seriously underrated. I knew it from `sharp` in Node.js and still underestimated how fast it is in Go. With its streaming pipeline, handling concurrent requests was trivial.

Not storing images turned out to be a feature people care about, not just a security choice. It also removed whole categories of problems, because there's no stored data to leak.

I built the API before the UI, and that forced better decisions. The web interface became just one client, which made the CLI easy to add later, and the Swagger docs became the single source of truth.

Go deployment is boring in the best way. One binary, few dependencies, a Docker image around 50MB, and no runtime version mismatches.

Static export means there's no Node.js server for the frontend at all. It's HTML, CSS, and JavaScript on GitHub Pages, with nothing to maintain or pay for.

## What's Next

The service is live. Things I plan to add:

- A UI for the spritesheet import and optimization workflow
- More XML formats for other game engines
- Picking the output format automatically based on the image
- A metrics dashboard per API key
- Saved optimization profiles, like "social media" or "hero image"

Maybe later: paid tiers (it's free now), CDN caching, WebSocket progress for large batches, and generating atlases straight from sprite animations.

## Try It Out

- Web UI: [sosquishy.io](https://sosquishy.io)
- API docs: [api.sosquishy.io/swagger/index.html](https://api.sosquishy.io/swagger/index.html)
- Source: [github.com/keif/image-optimizer](https://github.com/keif/image-optimizer)

If you're building something that processes images, I hope this is a useful reference.
