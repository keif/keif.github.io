---
title: I Moved My Analytics Off GoatCounter and Onto My Own Server
pubDatetime: 2026-12-17T18:00:00.000Z
modDatetime: 2026-12-18T16:32:01.593Z
slug: goatcounter-to-umami
featured: false
draft: false
tags:
    - Analytics
    - Self-Hosting
    - Privacy
description: GoatCounter was fine for seeing what got hits. I wanted more, so everything moved to Umami on a server I already had.
---

I'd been using GoatCounter on baker.is since September 2025, mostly to verify what was getting hits. It was totally fine for that. But it's a tight setup and I wanted more power, and the more I built, the messier I was going to make of the GoatCounter side of things. So migrating made sense.

Over a few days this month I moved everything to Umami, running on my own server: [Squish](https://sosquishy.io), [Cards Against Humanity](https://github.com/keif/cards-against-humanity), [pointwith.me](https://github.com/keif/pointwith.me), home companion, and this site, short links included.

## Why run it myself

It's easier. I own the data, and I'm not paying someone to hold on to it for me.

Umami runs on a Hetzner server I'd already spun up for home companion. I installed it with Coolify, and it was far easier than I expected.

What I'm after is more depth and customization - being able to figure out the funnels, not just count page views. I want whatever funnels make sense for each project, and working those out is the next job.

## Usage, not people

I'm not interested in tracking "people." I'm interested in usage. UX/UI testing, not "I should do an ad buy in Sheboygan."

Some of that is in the code. baker.is honors Do Not Track. Cards Against Humanity puts party codes in the page address, so those get scrubbed before anything is sent ([#63](https://github.com/keif/cards-against-humanity/pull/63)).

## The bugs that didn't make any noise

Two bugs lost data without an error showing up anywhere.

On Squish, the script tag had `id="umami"`. Browsers turn element ids into globals on `window`, so `window.umami` was the script tag itself, and the tracker never set up its API. Page views still counted. Every custom event went nowhere ([#89](https://github.com/keif/image-optimizer/pull/89)).

On home companion, events sent from the server looked like they came from an API client, so Umami decided they were a bot. It answered `{"beep":"boop"}` with a 200, which looks like success if all you check is the status code, and stored nothing.

Both got caught fast. I'd deploy, test, verify, and find the bug. Relentless testing. The Squish fix went in the same day as the switch.

## The short links

linkedin.baker.is and github.baker.is used to be a little page that loaded GoatCounter, waited a tenth of a second, then redirected, so a slow connection could lose the click. Now they redirect right away and report the click in the background.

## The slow part

Dividing your attention across several projects is slow. Especially in the day and age of AI - you have to read what's written, and understand the code and the flow.
