---
title: I Built a Tip Calculator That Judges You
pubDatetime: 2026-12-30T03:58:00.000Z
modDatetime: 2026-12-30T03:58:57.258Z
slug: just-jasons-tip
featured: false
draft: false
tags:
    - React Native
    - SwiftUI
    - Mobile
description: A Christmas party joke for a guy named Jason turned into a phone and watch app with a coin that gives you the side-eye.
---

Last year, at a Christmas party, my girlfriend's brother Jason found out I was a developer. I had my laptop with me (of course I did), so I threw together a quick tip calculator for him right then.

It was a joke. The pitch was basically "yeah, we have a calculator, but I want something simpler on my Apple Watch." Then I kept going, and now there's an app called [Just Jason's Tip](https://fullybakedlabs.com/tip-calculator/).

## x \* y = z

Most tip calculators are pretty engineered. You do some data entry, it does "x \* y = z", and you get a number. The first version I committed was exactly that: a bill field, a slider, some buttons, and a blue box with the answer in it.

It did have one Jason feature. He'd mentioned that he likes writing whole numbers, so you could round the tip or the total, up or down. That's still in there.

But it's a dumb task, so why not make it a little fun? I played with several design concepts, and the one that stuck was one I never set out to make. It's a giant coin you turn to set the tip, and it has opinions:

<img src="/assets/img/just-jasons-tip.png" alt="The app on an iPhone, with an $84.50 bill and a 20% tip. The bottom of the screen is the top of a big yellow coin with half-closed eyes, looking off to the side." width="300" />

People I showed it to liked it, and the side-eye was perfect for the conversation that started all this.

## You should tip more

The whole tipping culture is out of control nowadays. You tip when you order, and then you get your own food and bus your own table.

Jason's case is different, though. He's more of a stiff tipper. 15% is his base, and mine is more like 20%. So the coin is a friendly jab: you should tip more.

At 0% its eyes are more than half shut. They open as you turn the dial up, but the coin stays unimpressed through the usual range, and you have to go all the way to 30% to get them wide open. The eyes also follow the tip from side to side, and that's one line of math:

```ts
/** Which way the eyes look: -1 left, 0 straight at you, 1 right. Follows the tip. */
export function gaze(percent: number): number {
    return Math.min(1, Math.max(-1, (percent - MIDDLE) / 5));
}
```

The dial goes from 0 to 30, so `MIDDLE` is 15. Which means that at exactly 15%, Jason's number, the coin stops looking around and stares straight at you through half-shut eyes.

I'd love to say I planned that. It's pure goofiness and snark, and the math joined in.

There's one more dig in there. If you split the bill, the app shows what each person owes. If you don't, that spot says "Just Jason".

## The receipt part was easier than it sounds

On an iPhone you can also take a picture of the receipt, and it fills in the bill and the tax. It does that on the phone with Apple Vision, so the photo doesn't get uploaded anywhere, and you check the numbers before it uses them. Then it sends them over to the watch.

Honestly, technology is all about pushing the limits of hardware with software, and phones have come so far that "scan a receipt" is a thing I can add to a joke app. That's thanks to a LOT of engineers before me.

Next I want to see if it can save those receipts, or send them off to email or file storage. (Note to self: let's do this.)

## Has Jason seen it?

He has. I haven't gotten word on his reaction yet, but everyone else has liked it. The app is [in the App Store](https://apps.apple.com/us/app/just-jasons-tip/id6847323812) now, and [the code is on GitHub](https://github.com/keif/tip-calculator).

I doubt he'll read this. But if he does, hi Jason. It's 20%.
