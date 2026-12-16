---
title: "Migrating from Render to Fly.io: 4x More RAM, Lower Cost"
pubDatetime: 2025-10-19T20:00:00.000Z
modDatetime: 2026-12-16T00:50:59.895Z
slug: migrating-from-render-to-flyio
featured: true
draft: false
tags:
    - DevOps
    - Infrastructure
    - Go
    - Fly.io
    - Migration
    - Performance
    - Cost Optimization
description: |
    A complete walkthrough of migrating the Image Optimizer API from Render to Fly.io, achieving 4x memory increase (512MB → 2GB) at a lower cost while solving memory limit issues with large image processing.
---

The [Image Optimizer API](https://api.sosquishy.io) was running on Render with 512MB of RAM, and large spritesheets were running out of it.

Spritesheets of 5–8MB need a lot of memory in libvips. Decompressing the PNG, deduplicating 200+ frames, packing several atlas sheets, and running oxipng all add up. The worst case was the 7.8MB Convict spritesheet, with 202 frames, which kept failing or getting dangerously close to the limit.

Render's fix was its Standard tier: 2GB for $25 a month. Fly.io offered 2GB for about $12. The API hadn't officially launched, so downtime didn't matter, and that made it a good time to move.

## The Costs

I was paying Render $7–15 a month for 512MB. Getting to 2GB would have cost $25.

| Item          | Render (2GB) | Fly.io (2GB) |
| ------------- | ------------ | ------------ |
| Compute       | $25          | ~$12         |
| Storage (1GB) | Included     | $0.15        |
| HTTPS certs   | Free         | Free         |
| Bandwidth     | Included     | Free tier    |
| Total         | $25          | ~$12.15      |

That's about $13 a month less than Render's 2GB tier, around $150 a year, for the same memory.

## The Migration

### 1. Install the Fly CLI

```bash
brew install flyctl
flyctl auth login
```

### 2. Create the App

```bash
cd /path/to/image-optimizer/api
flyctl launch --no-deploy
```

This read the `Dockerfile` and generated a `fly.toml`. I named the app `image-optimizer`, picked the `iad` region (US East), and said no to Postgres and Redis, since the API uses SQLite. I held off on deploying until it was configured.

### 3. Create a Volume for SQLite

API keys live in SQLite, so the database needs storage that survives deploys:

```bash
flyctl volumes create image_optimizer_data \
  --region iad \
  --size 1
```

That's a 1GB volume. It has to be in the same region as the app.

### 4. Configure fly.toml

```toml
app = 'image-optimizer'
primary_region = 'iad'

[build]
  dockerfile = 'Dockerfile'

[env]
  PORT = '8080'

# Persistent volume for SQLite
[[mounts]]
  source = 'image_optimizer_data'
  destination = '/app/data'
  initial_size = '1gb'

# HTTP service configuration
[http_service]
  internal_port = 8080
  force_https = true
  auto_stop_machines = 'off'
  auto_start_machines = true
  min_machines_running = 1

  # Health checks
  [[http_service.checks]]
    interval = '30s'
    timeout = '5s'
    grace_period = '10s'
    method = 'GET'
    path = '/health'

# VM resources
[[vm]]
  cpu_kind = 'shared'
  cpus = 1
  memory_mb = 2048  # 2GB RAM
```

The settings that matter are `memory_mb = 2048` for 4x Render's memory, `auto_stop_machines = 'off'` to keep the machine running around the clock, and the health check on `/health`. The 10-second `grace_period` gives Go time to initialize libvips and open the database before Fly starts checking.

### 5. Set the Secrets

Fly stores environment variables as encrypted secrets:

```bash
flyctl secrets set \
  CORS_ORIGINS="https://sosquishy.io,https://www.sosquishy.io" \
  PUBLIC_OPTIMIZATION_ENABLED=true \
  API_KEY_AUTH_ENABLED=true \
  RATE_LIMIT_ENABLED=true \
  RATE_LIMIT_MAX=100 \
  RATE_LIMIT_WINDOW=1m \
  DB_PATH=/app/data/api_keys.db
```

### 6. Deploy

```bash
flyctl deploy
```

Fly built the Docker image, pushed it to its registry, created a 2GB VM, mounted the volume at `/app/data`, and started the app and its health checks. It took about two minutes. The logs showed it coming up:

```bash
flyctl logs
```

```
Image Optimizer API
Version: dev
Commit: a6353bc
Build Time: 2025-10-19T15:30:00Z
Starting server on port 8080
```

And the health check answered:

```bash
curl https://image-optimizer.fly.dev/health
```

```json
{
    "status": "ok",
    "version": "a6353bc",
    "commit": "a6353bc",
    "timestamp": "2025-10-19T15:35:00Z"
}
```

### 7. Move the Custom Domain

Next, `api.sosquishy.io` had to point at Fly instead of Render:

```bash
flyctl certs add api.sosquishy.io
```

```
Your certificate for api.sosquishy.io is being issued.

Add the following DNS record:
CNAME: api → image-optimizer.fly.dev
```

I added the record in Cloudflare:

```
Type: CNAME
Name: api
Target: image-optimizer.fly.dev
Proxy: OFF (important!)
TTL: Auto
```

The proxy has to be off. About two minutes later, `flyctl certs show api.sosquishy.io` reported `Status: Issued`. That's a free Let's Encrypt certificate that Fly renews automatically.

```bash
curl https://api.sosquishy.io/health
```

```json
{
    "status": "ok",
    "version": "a6353bc",
    "commit": "a6353bc",
    "timestamp": "2025-10-19T15:45:00Z"
}
```

The whole migration took about 30 minutes.

## Version Info in the Health Check

While I was in there, I fixed something that had bugged me. The health endpoint returned only `{"status": "ok"}`, which didn't say which version was deployed, which commit was running, or when it was built.

Now Go's `-ldflags` stamps those in at build time, passed through Docker build arguments. The variables have defaults for local builds:

```go
package main

var (
    version   = "dev"     // Replaced at build time
    commit    = "none"    // Replaced at build time
    buildTime = "unknown" // Replaced at build time
)
```

The `Dockerfile` passes them through:

```dockerfile
# Build arguments
ARG APP_VERSION=dev
ARG GIT_COMMIT=none
ARG BUILD_TIME=unknown

# Inject via ldflags
RUN CGO_ENABLED=1 GOOS=linux go build \
    -ldflags="-X main.version=${APP_VERSION} -X main.commit=${GIT_COMMIT} -X main.buildTime=${BUILD_TIME}" \
    -o main .
```

And a `deploy.sh` script fills them in from git, deploys, and checks the result:

```bash
#!/bin/bash
set -e

APP_VERSION=$(git describe --tags --always)
GIT_COMMIT=$(git rev-parse --short HEAD)
BUILD_TIME=$(date -u +%Y-%m-%dT%H:%M:%SZ)

echo "Deploying version $APP_VERSION ($GIT_COMMIT)"

flyctl deploy \
  --build-arg APP_VERSION="$APP_VERSION" \
  --build-arg GIT_COMMIT="$GIT_COMMIT" \
  --build-arg BUILD_TIME="$BUILD_TIME"

# Verify deployment
curl -s https://api.sosquishy.io/health | jq .
```

The app also logs its version at startup:

```go
func main() {
    log.Printf("Image Optimizer API")
    log.Printf("Version: %s", version)
    log.Printf("Commit: %s", commit)
    log.Printf("Build Time: %s", buildTime)
    // ... rest of startup
}
```

A deploy now looks like this:

```
================================
Image Optimizer API Deployment
================================

Build Information:
  Version:    v1.0.0
  Commit:     a6353bc
  Build Time: 2025-10-19T16:00:00Z

Deploy to Fly.io with these settings? (y/N) y

Starting deployment...
Deployment complete!

Verifying deployment...
{
  "status": "ok",
  "version": "v1.0.0",
  "commit": "a6353bc",
  "timestamp": "2025-10-19T16:05:00Z"
}

Version verified: v1.0.0
Deployment verified!
```

This has already paid for itself. If `curl -s https://api.sosquishy.io/health | jq -r .version` doesn't match my local git tag, the deploy didn't take. When I'm tracking down a bug, I know which commit is running.

## Did It Fix the Problem?

Yes. I re-ran all the test spritesheets after the move:

| Spritesheet   | Size  | Frames | Unique | Memory used | On Render (512MB)  | On Fly.io (2GB) |
| ------------- | ----- | ------ | ------ | ----------- | ------------------ | --------------- |
| Small_example | 1.7MB | 104    | 31     | ~200MB      | Fine               | Fine            |
| Med_example   | 5.1MB | 165    | 41     | ~400MB      | Close to the limit | Plenty of room  |
| Lrg_example   | 7.8MB | 202    | 118    | ~500MB      | Failing            | Reliable        |

The large one is the Convict spritesheet. It now deduplicates from 202 frames to 118, about 42% fewer, using roughly a quarter of the available memory. On Render I had to be conservative with deduplication to avoid running out of memory. Now there's room for 4096×4096 atlas sheets.

Deploys got faster too: 1–2 minutes on Fly, down from 3–5 on Render.

## What I Learned

Fly's CLI gives me more control than Render's web dashboard. Most of my debugging now happens in four commands:

```bash
flyctl logs           # Real-time logs
flyctl ssh console    # SSH into running container
flyctl status         # Detailed app status
flyctl metrics        # Resource usage
```

I was worried about running SQLite on Fly's VMs, but with a persistent volume it's been solid. The database has survived deploys, restarts, and crashes, which is all a low-traffic API needs.

I spent about two hours writing migration docs in the repo: `FLY_MIGRATION_GUIDE.md`, `FLY_COMMANDS_CHEATSHEET.md`, `FLY_DOMAIN_SETUP.md`, and `HEALTH_ENDPOINT.md`. That's four times as long as the migration itself, but next time I set up a Fly app, or help someone else move one, the steps are already written down.

If you're doing a similar move, write down every environment variable first, test the Docker build locally, and back up any database. Afterward, watch the logs for a day or two, hit every endpoint, and confirm the database survives a redeploy.

## Resources

- Image Optimizer API: [api.sosquishy.io](https://api.sosquishy.io)
- Migration guide and docs: [github.com/keif/image-optimizer](https://github.com/keif/image-optimizer)
- [Fly.io docs](https://fly.io/docs/) and [pricing](https://fly.io/pricing)

The API still hadn't officially launched at the time, but it was finally on a machine that could handle the work.
