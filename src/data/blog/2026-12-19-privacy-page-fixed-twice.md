---
title: I Published a Privacy Page, Then Had to Fix It Twice
pubDatetime: 2026-12-19T18:00:00.000Z
slug: privacy-page-fixed-twice
featured: false
draft: false
tags:
    - Privacy
    - Analytics
    - Mobile
description: Checking my privacy page against the code turned up an image host I'd never mentioned, and an update check I'd only half described.
---

When I [moved my analytics to Umami](/posts/goatcounter-to-umami/), I wanted deeper insights than GoatCounter gave me, and I didn't want a different analytics provider for every project. More data about how people use my stuff means I owe them a straight answer about what I'm collecting.

So on Friday afternoon I put up a [privacy page](https://fullybakedlabs.com/privacy/) for the Fully Baked Labs apps. Then each statement about [Rouxlette](https://fullybakedlabs.com/rouxlette/), my restaurant picker, got checked against the app's code. The page needed its first fix before dinner.

## The empty box that phoned a stranger

When a restaurant didn't have a photo, Rouxlette filled the gap with a "No Image" box from `via.placeholder.com`. I leave Google's photos out, so that was every single Google result.

It's a box! But it was a box on somebody else's server, and asking for it handed them your IP address. Nothing in the app or on the page said so. It had been in the code since a redesign in November 2025.

Now it draws an empty box, no request needed:

<!-- prettier-ignore -->
```tsx
{restaurant.imageUrl
  ? <Image source={{ uri: restaurant.imageUrl }} style={styles.thumb} />
  : <View style={styles.thumb} />}
```

Rouxlette is new and only testers have it installed, so this got caught before the rest of the world showed up. It's a bug bash situation. You always want to hold yourself to a standard, but when you're dividing yourself across multiple disciplines, sometimes things leak through. (Literally, in this case.)

The page had its own gaps. It didn't say that restaurant photos load straight from Yelp, or that the app asks Expo for updates when it opens. Both of those see your IP address too.

## Then the fix needed a fix

The next day, the new line about Expo turned out to be half the story. The update check also sends a random install ID, and if an update fails to start, Expo gets the error text. So the page got corrected again.

None of that is code I wrote. It comes along with the tool, which makes it really easy to miss when you sit down to describe what "your" app does.

## If you don't want to share, I don't need to pester you

Respecting privacy is part of doing metrics right. If someone WANTS to share how they use what I make, then I want to listen. If they don't? Then I don't need to pester them.

I have one analytics package to share across my sites, and its loader now honors Do Not Track and Global Privacy Control, with no setting to turn that off. Each site gets that when it updates. The Fully Baked Labs site already has it, and won't even build if the check goes missing.

The apps are a little different. Sharing is on by default, and you can switch it off in the settings. There's a random ID per install so I can count return visits. Nothing ties it to a person, and turning sharing off deletes it.

I want metrics that answer "how can I make this better", and not "we have data we can sell that makes all these assumptions!"

## Thirteen months

Self-hosted Umami keeps everything until something deletes it. I picked 13 months as the limit so I can compare a month to the same month last year. There's a scheduled cleanup job for it now. By default it only counts what it would delete, so I had to explicitly tell it to go ahead. (Deleting things is the one place I want the computer to ask twice.)
