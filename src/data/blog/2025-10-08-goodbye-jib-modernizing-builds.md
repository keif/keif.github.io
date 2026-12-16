---
title: "Goodbye Jib: Modernizing Container Builds for a Simpler CI/CD Workflow"
pubDatetime: 2025-10-07T21:00:00.000Z
modDatetime: 2026-12-16T00:51:00.010Z
slug: goodbye-jib-modernizing-builds
featured: true
tags:
    - DevOps
    - CI/CD
    - Docker
    - Build Systems
    - Engineering
description: |
    How migrating from Jib to a transparent Docker-based workflow simplified and unified our build pipelines across multiple services.
---

![Docker Modernization Cover](@/assets/images/docker-modernization-cover.webp)

[Jib](https://github.com/GoogleContainerTools/jib) felt like magic at first. No Dockerfile, no Docker daemon, just a Gradle plugin that builds optimized images. It removes friction and "just works."

That convenience was great until it became a liability: a bottleneck that slowed down even the most basic tasks, the ones that needed a fast turnaround.

The project I was working on had sat in maintenance mode for far too long, and its build tooling fell behind. Pinned Jib versions, outdated GCP integrations, and authentication issues made every update harder and more painful. Small plugin upgrades changed image layers unexpectedly. Caching worked differently in CI than in local builds. Debugging meant digging through opaque plugin internals instead of reading a Dockerfile.

In the long run, the abstraction cost more than it saved.

## Where It Started to Hurt

The GitLab-to-GCP deployment process broke. No clear error logs, just failures.

A deploy of the UI project (a custom Express server in front of an old Next.js app) failed out of nowhere. Tracing it back showed Jib was still in use across several services - the UI, caching, and the API - all on the same outdated config and plugin version.

Worse, a custom Git token with too narrow a scope was causing auth failures during image pushes. It was embedded in CI, never refreshed, and it failed silently.

Between the pinned versions, the opaque behavior, and the silent cloud failures, Jib was blocking updates and deployments. So I ripped it out entirely and moved to a direct `kubectl` workflow.

## The Goal

I didn't just want to "get off Jib." I wanted simpler, more consistent builds for this project while we figured out if and where it would move. That meant:

- every image reproducible from a Dockerfile you can read
- the same pattern across every language and service
- CI logs that show every build step, not just plugin output
- local builds that match production

Docker builds were already in the system. Removing Jib made them the visible path. Deploying straight through `kubectl` made the process the same across repos, with consistent pipelines, clearer logs, and easier troubleshooting.

## The Migration

I went one service at a time, deliberately.

First, I recreated the base image. I inspected what Jib was building and wrote it down as a Dockerfile:

```dockerfile
FROM eclipse-temurin:17-jre
COPY build/libs/app.jar /app.jar
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

Second, I moved secrets and configuration out of plugin-managed properties and into environment variables, following Helm's `env_secrets` convention.

Third, I swapped the Gradle tasks that invoked Jib for a plain `docker build` and `docker push`, with Helm (or plain `kubectl`) handling every deployment the same way.

Last, I cleaned up: old plugin references, Jib cache folders, and redundant YAML fragments all went. I added validation scripts to check that each image had a Dockerfile and proper Helm values.

Along the way I found the `gcloud` components were out of date too. Newer GKE clusters need the `gke-gcloud-auth-plugin`, which older tooling enabled with `USE_GKE_CLOUD_AUTH_PLUGIN=true`, and the old setup wasn't authenticating correctly. I updated the CI environment and local tooling to export that variable, so image deploys and Helm operations could reach the <abbr title="Google Kubernetes Engine">GKE</abbr> clusters again.

Moving to an explicit Dockerfile also unpinned the build from the plugin version entirely. Base-image bumps, like a JRE update, became small, isolated PRs instead of risky plugin upgrades.

## Before and After

The Jib build looked like this:

```yaml
build_job:
    image: gradle:8.5-jdk17
    script:
        # Using a pinned Jib plugin version to avoid breaking changes
        - ./gradlew clean jib
          --image=myregistry.io/service:$CI_COMMIT_SHA
          -Djib.to.auth.username=$REGISTRY_USER
          -Djib.to.auth.password=$REGISTRY_PASSWORD
        - ./gradlew test
    only:
        - main
```

The build depended on the Gradle plugin version, caching was opaque, secrets had to go through Gradle properties, and it was hard to reproduce locally without the exact CI context.

The Docker version:

```yaml
build_job:
    image: docker:27.1.1
    services:
        - docker:dind
    script:
        - docker build -t myregistry.io/service:$CI_COMMIT_SHA .
        - docker push myregistry.io/service:$CI_COMMIT_SHA
        # then run smoke or integration tests against the pushed image
    only:
        - main
```

One Dockerfile defines the environment, and standard Docker caching applies across every project. Nothing is tied to a build tool, so it works the same for any language, and local and CI builds are identical.

Build times dropped by roughly 30-40%, version drift went away, and debugging got simpler because the logs show exactly what's happening, step by step.

> _note: this was generated via AI, because I ain't styling that_

```
          ┌──────────────────────────────┐
          │        Before (Jib)          │
          ├──────────────────────────────┤
          │ Gradle/Maven Plugin (Jib)    │
          │     ↓                        │
          │ Java Build → Jib Layers      │
          │     ↓                        │
          │ Jib Pushes to Registry       │
          │     ↓                        │
          │ Helm/K8s Deploy              │
          └──────────────────────────────┘

                     ▼ ▼ ▼

          ┌──────────────────────────────┐
          │        After (Docker)        │
          ├──────────────────────────────┤
          │ Dockerfile → docker build    │
          │     ↓                        │
          │ Standard Docker Image        │
          │     ↓                        │
          │ docker push to Registry      │
          │     ↓                        │
          │ Helm/K8s Deploy              │
          └──────────────────────────────┘
```

Every service now builds and deploys the same way, whatever its language or framework. That's a huge help when you're split across several projects and languages. A broken build is just a Docker build you can read, reproduce, and fix. New engineers read the Dockerfile instead of Jib internals.

## What I Learned

Magic tools trade transparency for convenience. That's fine early on and a liability later if nobody maintains them.

CI/CD _is_ part of your codebase, so treat it like production code. A short Dockerfile beats a complicated plugin, and consistency compounds: standardize one layer and three others get simpler.

Maintenance mode doesn't guarantee the architecture won't need updated. And we all know the time spent to "fix it" sometimes justifies the future "migration and termination" of the old services.

Which is where this is headed. As of this year, all this work _should_ be thrown away in favor of moving the site into the internal repositories and handing it to a team that only has to deal with the front-end, as we integrate with the existing backend!
