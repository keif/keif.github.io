---
title: I Made My Partner an Arrow Game Without the Ads
pubDatetime: 2026-12-17T02:16:46.000Z
modDatetime: 2026-12-22T22:52:07.569Z
slug: arrow-game-without-the-ads
featured: false
draft: false
tags:
    - Games
    - React Native
    - Accessibility
description: My partner's arrow games kept getting bogged down with ads, so I made one she can play in peace. She plays, I get feedback, and the boards keep getting harder.
---

My partner was playing arrow games, the puzzle kind where you tap an arrow and it slides off the board if nothing's in its way. They get so bogged down with ads. I figured I'd see about making my own version, one she can play without being dinged for an ad every other level.

It's called Jess's Arrows. It runs on iPhone and iPad, and I built it with Expo and React Native. Tap an arrow with a clear path and it's gone. Tap a blocked one and it costs you a life. Clear the board and you move on to the next one.

![A Jess's Arrows board being cleared one arrow at a time until it's empty](@/assets/images/arrows/solving-a-board.gif)

The process is pretty simple: I drop some ideas on her, she plays, she gives me feedback. Cranking up the difficulty was the first thing I had to change. The repo backs me up on that - the very first pull request is a steeper difficulty curve, and I merged it the same day as the initial commit.

I started from the simplest version I could and adjusted from there. A blank board looked off, for one. The later levels had a lot of empty space, and that came from making it harder: every arrow had to have bends in it, and when a bendy one wouldn't fit, the spot stayed empty. Now it fills the leftover gaps with straight arrows. Level 75 went from 57% full to 91%.

Fuller boards meant smaller arrows, so zooming needed to be resolved. And at one point I introduced a bug where your tap would zoom in, whether you meant to or not.

It was even on purpose, sort of. When the arrows got tiny, I had a tap zoom in first so a near miss wouldn't cost you a life. On the big boards that meant you'd tap an arrow to move it, get a zoom instead, and have to zoom back out. It lasted three days. Now a tap always plays the arrow, and you zoom by pinching or with the +/- buttons.

## The color-blind part

This one was kind of a lark. I was trying to think of things I wasn't seeing in other arrow games, and accessibility is an important one that leaves people forgotten at times. It seemed like a no-brainer to account for it.

I've already written about [never relying on color alone](/posts/symbols-over-color-accessibility/), and then my own game did exactly that. Tap a blocked arrow and the ones in the way flashed red, and the red was the only thing telling you which ones. When I checked the themes against simulated color blindness, every one of them had an arrow color that could pass for that red.

Now a blocked tap dims the rest of the board, so the arrows in the way stand out no matter what color they are. Everybody gets that, with nothing to turn on. There's also a High Contrast theme you can pick, with arrow colors chosen to stay distinct.

![The same board twice: on the left in the default warm theme, where several arrows are close shades of red and orange; on the right in the High Contrast theme, with blues, yellows, pinks and grays on a light gray background](@/assets/images/arrows/default-vs-high-contrast.png)

I haven't had a real accessibility playthrough yet, so nobody who's color-blind has told me whether it works. It was a test, and a configuration I wanted added.

I think custom designs are next. Or maybe bigger maps, or maybe playing in 3D.
