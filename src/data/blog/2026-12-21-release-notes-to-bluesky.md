---
title: My Release Notes Post Themselves (Once I Say So)
pubDatetime: 2026-12-21T09:25:00.000Z
slug: release-notes-to-bluesky
featured: false
draft: false
tags:
    - Automation
    - Bluesky
    - Fully Baked Labs
description: One line in a GitHub release becomes a Bluesky post, but only after I merge a pull request saying it can.
---

Fully Baked Labs is a one-man shop, and I do everything. Starting from scratch means wearing many hats, and "social media person" is one of them. So until a person takes that position, I'm automating what I can.

[Bluesky](https://bsky.app/profile/fullybakedlabs.bsky.social) went first because it isn't behind a walled garden. There's an open API, so posting from a script needs no hacks and no tricks. That lets me talk about the work that's going on, and not just announce a release. Part blog, part diary, part experimentation notes.

## One line in the release notes

When I cut a release of one of the apps, the release notes can include a line that starts with `Social:`. Whatever comes after it is the post. No line, no post.

Here's the bit that finds it:

<!-- prettier-ignore -->
```js
// Same-line only: an empty "Social:" must not pick up the next line of the notes.
export const parseSocial = body => body?.match(/^[ \t]*Social:[ \t]*(\S.*?)[ \t]*$/im)?.[1] ?? null;
```

Once a day, a job on the [Fully Baked Labs site](https://fullybakedlabs.com/) looks at the last week of releases for Rouxlette, Jess's Arrows, Overlap and Threadwise. Any new `Social:` line gets added to a queue, scheduled for 9:30 Eastern the next morning (an hour apart if there's more than one), with a link to the app's page tacked on the end.

The job doesn't post anything, though. It opens a pull request with the queue changes, and the post only goes out if I merge it.

## Merging is the approval

It's a social post. Low stakes. But I find extra security gates to be good, even for something like this. In theory, you're good, but in reality, it's nice to have a check.

That check earned its keep the first weekend. The first draft of the Rouxlette v1.2.0 line said "anything but bars" sticks between launches. I looked at the code, and the app doesn't restore exclusions. It remembers open now, price and distance, and that's it. So the line got reworded before it ever went in the release notes, and the post says what the app does. (Imagine somebody excluding bars, reopening the app, and getting sent to a bar. Fun for everyone.)

There's a little more guarding in the script, too. A post over 300 characters gets rejected, and so does an em dash. (I have a whole rule about those.) If I change my mind about a post, I delete the `Social:` line from the release and it drops out of the queue.

## "Hourly"

A second job does the actual posting. It's scheduled to run every hour, and posts anything in the queue whose time has passed.

GitHub has its own opinion about "every hour." Over the first few days, it started that job with gaps of anywhere from about 3 to 10 hours. The Jess's Arrows post was due at 9:30 in the morning and went out at 2:51 in the afternoon.

Does that matter? Not really. Sometime today is fine for social media posts. The script does make sure a late or repeated run can't post the same thing twice, and anything more than 48 hours late gets skipped rather than posted out of nowhere.

## Zero likes

So far there are four posts, and none of them have a single like.

I don't really care about numbers. I'm just creating. So if it resonates? Great! If not? C'est la vie.

The diary part is tied to the blog anyway. When I cut a release, I usually try to do a write-up about the work, too. Sometimes it's boring and dry, sometimes it's functionality, sometimes it's planned features. Writing about what you've done, or the problems left, or a sudden idea you've had leads to more possibilities.

Next up is a bot that does the same thing for my own stuff on my personal account. Other networks are on the list too, as long as they have an official way to post. No hacks.
