---
title: My Apps Take Their Own Screenshots Now
pubDatetime: 2026-12-29T04:26:00.000Z
modDatetime: 2026-12-30T03:58:57.189Z
slug: apps-take-their-own-screenshots
featured: false
draft: false
tags:
    - Automation
    - React Native
    - Developer Tools
description: I kept updating my apps and not updating the pictures of them. Now one command builds the app, plays it, and hands me the screenshots, a video and a GIF.
---

I used to do product screenshots the manual way: devices, simulators, framed images. Then I'd update the app and not update the pictures, so the pictures were of an app that didn't exist anymore.

I'm changing the UI quite often early on, so that didn't take long. And I knew we could set this up to refresh them as we made updates.

Jess's Arrows went first. (That's [the arrow game I made for my partner](/posts/arrow-game-without-the-ads/).) Now I run this:

```bash
npm run capture
```

It builds the release version of the app, opens it in the iPhone simulator, and walks through it with [Maestro](https://maestro.dev), which taps around an app for you. Out come store-size screenshots, a short video, and a GIF. The clock in the status bar even says 9:41, like it's supposed to.

![A Jess's Arrows board being cleared one arrow at a time until it's empty](@/assets/images/arrows/solving-a-board.gif)

Nobody's playing in that GIF. The game already knows how to give you a hint, so in a capture build it takes its own hint every 350 milliseconds until the board is empty. It's basic, and that's fine. If it was more complex, I'd revisit it.

A capture build does two other things differently. It always loads the same daily puzzle, so when a picture changes it's because the app changed. And it doesn't send analytics, because I don't need a robot that clears every board without a mistake polluting my metrics. Both of those seemed obvious to me. None of it is turned on in the version you'd download.

When I'm capturing for a release, the script also checks that I'm on the exact code that shipped, and refuses to run if I'm not. It's nice to keep the release and the imagery in alignment, and I don't want conflicting material out there.

[My tip calculator](/posts/just-jasons-tip/) has the same kind of setup now, with an iPad and a watch in the mix. (The watch shows the real time. It doesn't care about 9:41.)

It's going into every app. I'm adding it to the older projects too, and possibly making it a standard moving forward. I still have to remember to run the thing, mind you, but it's one command.
