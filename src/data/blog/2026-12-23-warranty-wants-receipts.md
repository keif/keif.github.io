---
title: My Chimney Warranty Wants Receipts
pubDatetime: 2026-12-23T17:00:00.000Z
modDatetime: 2026-12-23T21:10:20.863Z
slug: warranty-wants-receipts
featured: false
draft: true
tags:
    - Home Companion
    - Testing
    - Side Projects
description: We had a wood insert installed and didn't follow through on the first cleaning. The warranty cares about that, and so did the insurance companies. So I made my home app keep the proof.
---

We had a wood insert installed, and then we didn't follow through on the initial cleaning. Whoops.

A cleaning once a year is what keeps the warranty valid. Then I was shopping around for insurance, and they told me the same thing: once a year.

I have an app for this. I'm building [Home Companion](https://homecompanion.io) to keep track of the stuff a house needs from you, and it had no idea that some of those tasks have a warranty riding on them. As far as it knew, the chimney was one more thing on the list.

So now a task can be marked as required by a warranty. You tell it what the warranty is, when the service is needed by, and when the coverage ends. The due date can't land after the service-by date, and if you try to skip the task or push it too far out, it asks if you're sure. When the work's done you can attach the receipt, and it stays with the record of who came out and when.

![A chimney task in Home Companion, filled in with made-up details. It's tagged "Warranty: service by Nov 6, 2027" and warns that skipping it could void the wood insert warranty. The service history below lists two cleanings, each with a company, a cost, notes and a receipt](@/assets/images/home-companion/warranty-task.png)

"I'm pretty sure we had someone out in the spring" isn't proof of anything.

## The app wasn't keeping its own receipts

Building that meant looking hard at what happens when you mark a task complete, and it wasn't great.

You could add photos to a finished task. The API checked that they were valid, and then threw them away. And on mobile, if the save failed, the app told you "Task Completed" anyway. (Good job, champ!)

Home Companion is still in a demo state. It's me and a couple of friends using it, so I file both of those under beta testing. But an app that's supposed to hold your proof can't lose the photos and then tell you everything's fine. The photos save now, and a failed save keeps the form open with what you typed and tells you why.

## The tests were fine, too

I had one more like that this month. I wrote about [Umami deciding Home Companion's server was a bot](/posts/goatcounter-to-umami/): it answered every signup event with a cheerful 200 and stored nothing.

The signup tests passed the whole time. They swapped the function that sends the event for a fake one, so all they could tell you was that we'd _tried_ to send something. I found it the way I find most things: develop, test locally, release, test again.

The new test sends the real event to a little stand-in for Umami, one that ignores anything that looks like a bot, same as the real one. Put the old code back and it fails.

A test like that keeps the bug from coming back, as long as you tie it to the idea and not to an explicit configuration. "We send this exact header" passes right up until Umami changes its mind about what a bot looks like. So the new one checks that a signup got recorded.
