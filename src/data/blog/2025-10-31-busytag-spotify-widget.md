---
title: Making a Spotify Widget Work on macOS (and Fixing the Bugs)
pubDatetime: 2025-10-31T00:00:00.000Z
modDatetime: 2026-12-14T06:53:49.857Z
slug: busytag-spotify-widget
featured: true
draft: false
tags:
    - Python
    - Spotify API
    - BusyTag
    - Cross-Platform
    - macOS
    - Windows
description: Took a Windows-only BusyTag widget and made it work on macOS. Found some fun bugs involving file buffering and learned why fsync() matters.
---

![BusyTag Spotify Widget](@/assets/images/album-change-busy-tag.gif)

I wanted to use the [BusyTag](https://www.busy-tag.com/) [Spotify Widget](https://github.com/busy-tag/Busy_Tag_Spotify_Widget) with my Mac. Problem: it was written for Windows. So I fixed that, and ran into some interesting bugs along the way.

The widget grabs the currently playing track from Spotify's API and puts the album art, track name, and artist on the BusyTag's screen, updating whenever the track changes. By the time I was done, it also set the BusyTag's LEDs to a color pulled from the album art.

## The Windows Problem

The BusyTag shows up as a USB drive, and the original code assumed a Windows drive letter (`D:\`, `E:\`, and so on) to reach it. The core idea was good, but macOS doesn't use drive letters.

On macOS, USB devices mount at `/Volumes/<NAME>`. So now the widget checks the platform. On Windows it still asks for the drive letter. On macOS and Linux it asks for a volume path and defaults to `/Volumes/NO NAME` if you just press Enter. Python's `os.path` made most of this straightforward.

## The Intermittent Bug

With the platform stuff working, I hit a weird issue: the config file would write, but the BusyTag wouldn't always update. Sometimes it worked. Sometimes it didn't.

Intermittent bugs are the worst.

Part of the problem was file buffering. Python doesn't write to disk the moment you call `write()`. On a regular drive you'd never notice, but on a USB device reading its config file, timing matters:

```python
with open(config_path, 'w') as f:
    json.dump(config_data, f, indent=2)
    f.flush()
    os.fsync(f.fileno())
```

`flush()` tells Python to write out its buffer. `fsync()` tells the OS to actually commit it to the device. That made the writes themselves reliable.

Getting the screen to redraw was the other half. The widget remounts the BusyTag's volume with `diskutil` after writing, which is what makes the device pick up the new image without unplugging it. That remount turned out to be the fiddly part. In November I had to go back and add a forced unmount first, then switch to `mountDisk`/`unmountDisk` with longer timeouts after it started timing out and leaving the volume unmounted.

## LED Colors That Match the Album

Once things were stable, I wanted to make it more interesting and set the LEDs to match the album art.

Album art has lots of colors, though. Which one do you pick? I built in four modes:

- dominant: the most common color
- vibrant: the most common saturated color
- complementary: the opposite hue from the dominant color
- bright: the dominant color, brightened

Vibrant is the default, because it looks the coolest. It downloads the album art, scales it down, converts each pixel to HSV, keeps the ones with saturation above 0.5 and brightness above 0.3, and picks the most common of those. That skips both the muddy colors and the washed-out ones. If nothing qualifies, it falls back to the dominant color.

The config format took me a few tries. BusyTag wants this:

```json
{
    "solid_color": {
        "led_bits": 127,
        "color": "EF932C"
    }
}
```

`led_bits` is a bitmask for which of the seven LEDs to light (127 is all of them), and the color is hex without the `#`. I made some reference configs, did some trial and error, and got it working.

Now it works on macOS and updates reliably, and the LEDs shift from deep blues on jazz albums to vibrant reds on rock. It's oddly satisfying to watch. (It should still work on Windows too - I kept the original logic intact - but I didn't test it.)

It's Python 3.6+ with Pillow for the image work and color extraction, and Spotify's Web API over OAuth 2.0 for the track info.

## What I Learned

Platform assumptions are everywhere, and simple path handling can hide them.

Writing to a USB device that's watching its own files isn't like writing to a normal disk. You need the explicit `fsync()`, and sometimes you need to give the device a nudge before it notices.

Picking a color from an image is harder than it looks. There's no single "right" answer - it depends on what you're going for.

And config formats are finicky. Check against what the device actually does, not what you think it should do.

## Update: The Animated GIF Experiment

After getting the LED colors working, I thought it would be cool to capture animated GIFs of the album transitions, basically recording the BusyTag display updating as tracks change.

The original project had a feature branch with some canvas API experiments. It wasn't in the main README, but it was there, and it gave me some ideas. The BusyTag has an undocumented canvas API that lets you read what's currently on the screen. I built a system around it that captured the display before, during, and after track changes, stitched the frames into GIFs with `gifsicle`, and saved them as a visual log of what was playing.

It worked. I generated some test GIFs, and they looked decent. But it didn't feel worth keeping.

The timing was finicky. USB refresh rates aren't consistent, so sometimes I'd capture mid-transition and sometimes I'd miss frames entirely. Smooth animations meant polling the device constantly, which felt excessive.

The API is undocumented for a reason. There's no guarantee it keeps working, and building on something that could change or break without notice isn't great for long-term maintenance.

And the payoff wasn't there. It was cool to look at once, but not actually useful. The static display works fine, and the GIFs were mostly solving a problem I didn't have.

So I pulled the code out. Maybe I'll revisit it if the canvas API gets officially documented, but for now it's shelved. The core widget works. That's enough.

## Links

- Original: [busy-tag/Busy_Tag_Spotify_Widget](https://github.com/busy-tag/Busy_Tag_Spotify_Widget)
- My fork, with macOS support and LED colors: [keif/Busy_Tag_Spotify_Widget](https://github.com/keif/Busy_Tag_Spotify_Widget)
