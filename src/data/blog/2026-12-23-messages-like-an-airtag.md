---
title: Can a Message Travel Like an AirTag?
pubDatetime: 2026-12-23T18:00:00.000Z
modDatetime: 2026-12-24T04:38:29.400Z
slug: messages-like-an-airtag
featured: false
draft: true
tags:
    - Bluetooth
    - Mobile
    - Side Projects
description: An AirTag has no internet connection. It borrows one from whatever iPhone walks by. I got curious whether a message could do the same thing.
---

An AirTag doesn't have an internet connection. It chirps over Bluetooth, some stranger's iPhone hears it, and that phone passes the location along without the stranger ever knowing.

I was curious about that, and about what else could tap into all those nearby phones.

I also have a use for it. I'm working on a social app that's local and temporary, built around events. You host something, everyone checks in, and people can meet, message and make plans that way. It lives as long as you want it to, and then it's gone. It's meant for small networks - concerts, events, things like that - and less for the "owning the data and big picture" stuff that seems to alienate people from social media.

A packed concert is also a good place to lose your signal, with "where are you??" stuck on sending.

## Not through Apple

Apple's network carries locations for accessories. It doesn't carry messages for apps.

Somebody got around that, though. In 2021 a project called [Send My](https://positive.security/blog/send-my) smuggled data through Find My by dressing it up as AirTag locations. It worked, at about 3 bytes per second, and it could take anywhere from a minute to an hour to show up. I'm not building on it.

## Through each other

The phones at an event would already be running my app, though, and those could help each other out.

Say you hit send with no signal. Your phone seals the message and starts advertising over Bluetooth that it has mail. Someone nearby has the app and has agreed to help, so their phone picks it up, and uploads it once it has a connection. They can't read it.

It takes one hop, from your phone to theirs to the server, and it still goes through the server on purpose. That's where blocking someone works, and where messages expire. If you've blocked a person, a stranger's phone shouldn't be a way around it.

![Your phone has no signal, so it seals the message and sends it over Bluetooth to a nearby phone. That phone carries it without being able to read it, and passes it over the internet to the server, which handles blocking and expiring messages](@/assets/images/messages-like-an-airtag/one-hop.png)

Helping would be off until you turn it on, because it's your battery and your data. (I'd turn mine on.)

Whether any of this works comes down to how many people around you are helping. If there are 20 people in range and 5% of them can carry a message, there's a 64% chance that at least one can. At 1%, it's 18%. That's if Bluetooth behaves perfectly, which, y'know, Bluetooth. So it's not much use walking down the street, but at an event where everybody checked in with the app, it might be.

You could go further and skip the server, with messages hopping from phone to phone until they get there. [Bitchat](https://github.com/permissionlesstech/bitchat) does that, up to 7 hops. It'd be a lot harder to block somebody or make a message go away once it's sitting on a bunch of phones. I'm not ruling it out - I don't rule anything out - it's a matter of feasibility and ease of use.

## None of this exists yet

It's a design doc. The next step is a throwaway app that passes random bytes between real phones, to see if a locked iPhone in somebody's pocket will pick anything up at all. If it won't, that changes the plan.

I'm going to run with it: test, explore, verify. It should be fun regardless.
