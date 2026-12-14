---
title: Building a Headless YouTube Playlist Generator with OAuth and Quota Management
author: Keith Baker
pubDatetime: 2025-09-11T19:32:00.000Z
modDatetime: 2026-12-14T21:18:14.931Z
slug: headless-youtube-playlist-generator
featured: false
tags:
    - YouTube
    - API
    - Python
    - CLI
    - OAuth
    - Google API
    - DevTools
    - Automation
description: How I built a CLI tool to create YouTube playlists from my subscriptions, with quota-aware API calls, OAuth caching, and no frontend.
image: ""
---

> Brief update: this has fallen by the wayside (as side projects often do). The whole purpose of this was to "give me something new to listen to" while I work, and since I started this, I was invited to a group for 1001 albums to listen to before you die (via [1001 Albums Generator](https://1001albumsgenerator.com/)). As I joined the group late, I've been listening to a LOT of albums during the day (and night), but once I'm caught up, I'll come back and work on ironing more of this out.

I'm subscribed to _too many_ YouTube channels, and I wanted a simple way to keep up with new videos while I work: a personal channel of new(ish) uploads from the creators I actually care about. YouTube's feed couldn't keep up, and building playlists by hand was a tedious mess. So I built a headless CLI tool that turns my recent subscriptions into an actual playlist. The [source is on GitHub](https://github.com/keif/playlist-from-subs).

## The Problem

I feel like my kids reflect the modern YouTube user - subscribed to dozens or hundreds of channels. The algorithm-driven feed doesn't reliably show everything new, especially from smaller creators. I wanted something that would fetch recent uploads from all my subscriptions, filter them by duration and type, keep a playlist up to date, and run unattended on a schedule.

And it had to do that inside YouTube's API quota, which is only 10,000 units a day (as of publishing).

## The Quota Math

The YouTube Data API v3 is decent, but its [quota costs](https://developers.google.com/youtube/v3/determine_quota_cost) shape everything:

```jsonc
{
    "subscriptions.list": 1, // Get user subscriptions
    "channels.list": 1, // Get channel details
    "playlistItems.list": 1, // List playlist contents
    "videos.list": 1, // Get video metadata
    "playlistItems.insert": 50, // Add video to playlist
    "search.list": 100, // Search for videos (expensive!)
}
```

A poorly implemented solution burns through 10,000 units _fast_. My first version hit the quota in about 20 minutes.

Using `search.list` to find recent videos costs 100 units a call, which isn't sustainable. Instead the tool walks the cheap endpoints:

1. `subscriptions.list` gets the subscribed channels, 1 unit per ~50 channels.
2. `channels.list` gets each channel's "uploads" playlist ID, 1 unit per ~50 channels.
3. `playlistItems.list` reads recent videos from those uploads playlists, 1 unit per ~50 videos.
4. `videos.list` fetches video details in batches, 1 unit per ~50 videos.

That cut quota use by roughly 98% compared to searching.

## OAuth for a Tool Nobody Watches

The API needs OAuth 2.0, and a tool that runs from cron can't stop and ask for a login every time. The first run is interactive. After that, the saved token gets refreshed automatically:

```python
def get_authenticated_service():
    creds = None

    # Load existing token if available
    if os.path.exists(TOKEN_FILE):
        with open(TOKEN_FILE, "rb") as token:
            creds = pickle.load(token)

    # Refresh expired tokens automatically
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            try:
                creds.refresh(Request())
                logger.info("Token refreshed successfully")
            except RefreshError:
                creds = None  # Force new auth flow
```

_note: these snippets may get out-of-sync versus their github equivalents. Apologies if this gets out-of-date!_

Google's refresh tokens can also expire, after a long stretch of inactivity or a password change. When that happens, the tool falls back to the interactive flow and saves the new credentials:

```python
# If refresh fails, fall back to interactive flow
if not creds:
    flow = InstalledAppFlow.from_client_secrets_file(
        CREDENTIALS_FILE, SCOPES
    )
    creds = flow.run_local_server(port=0)

# Always save credentials for future runs
with open(TOKEN_FILE, "wb") as token:
    pickle.dump(creds, token)
```

Tokens are stored locally with Python's `pickle`. If this ever became a real deployment, I'd want encrypted token storage, a proper secrets manager, and token rotation...but I'm not 100% on the future of this project being more than a `cli` project.

## Making Every Unit Count

Every API call is counted, so I can see where the quota goes:

```python
def track_api_call(method_name: str) -> None:
    """Track an API call for quota analysis."""
    global api_call_counter
    api_call_counter[method_name] = api_call_counter.get(method_name, 0) + 1
    logger.debug(f"API call tracked: {method_name} (count: {api_call_counter[method_name]})")
```

The biggest win was batching. `videos.list` takes up to 50 IDs per call:

```python
def _get_videos_details(self, video_ids: List[str]) -> Dict[str, Dict[str, Any]]:
    """Fetch video details for up to 50 video IDs per API call."""
    details = {}
    batch_size = 50

    for i in range(0, len(video_ids), batch_size):
        batch = video_ids[i:i + batch_size]

        # Single API call for up to 50 videos
        request = self.service.videos().list(
            part="contentDetails,snippet",
            id=",".join(batch)
        )
        response = request.execute()
        track_api_call("videos.list")

        # Process batch results...
```

That turned potentially hundreds of calls into a handful. Yes, figuring this out took a few days of me burning through 10,000 units and waiting, until I made a dummy data set to test against.

Caching does the rest. The playlist's current contents are cached on disk for 12 hours, a persistent list remembers which videos were already processed, and anything already in the playlist is filtered out before the tool tries to insert it:

```python
def fetch_existing_playlist_items(self, playlist_id: str) -> Set[str]:
    """Fetch playlist contents with 12-hour TTL disk cache."""
    cache_file = os.path.join(self.data_dir, "playlist_cache", f"existing_playlist_items_{playlist_id}.json")

    # Check cache validity
    if os.path.exists(cache_file):
        cache_age = time.time() - os.path.getmtime(cache_file)
        if cache_age < 12 * 3600:  # 12 hours
            # Return cached data
            pass

    # Fresh fetch if cache miss/expired
    # ... API call and cache update
```

## When Calls Fail

API calls fail for all sorts of reasons: quota exceeded, network timeouts, temporary hiccups. The tool retries once, and if the quota is gone it stops and says when to try again (the quota resets at midnight Pacific):

```python
def _get_videos_details_batch(self, video_ids: List[str]) -> Dict[str, Dict[str, Any]]:
    max_retries = 1
    for attempt in range(max_retries + 1):
        try:
            response = request.execute()
            track_api_call("videos.list")
            return batch_details

        except HttpError as e:
            if e.resp.status == 403 and "quotaExceeded" in str(e):
                self.quota_exceeded = True
                logger.error("YouTube API quota exceeded. Try again after 12AM Pacific Time.")
                return {}
            elif attempt < max_retries:
                logger.warning(f"API error (attempt {attempt + 1}/{max_retries + 1}): {e}")
                time.sleep(1)  # Brief delay before retry
                continue
```

## The CLI

```bash
# Basic operation
python -m yt_sub_playlist

# Development and testing
python -m yt_sub_playlist --dry-run --verbose

# Production with limits
python -m yt_sub_playlist --limit 20 --report output.csv
```

`--dry-run` shows what would be added without inserting anything, so it skips the 50-unit inserts. `--verbose` is for debugging, `--report` writes a CSV of what was processed, and `--limit` caps how much one run can do.

I am very much a sucker for `dry-run` integration in my scripts. Sometimes, it's nice to verify and not assume, y'know?

There are shell wrappers too. `run.sh` is the one cron calls: it changes to the project directory, activates the virtualenv if there is one, and appends each run to a log:

```bash
cd "$PROJECT_DIR"

if [ -d "venv" ]; then
    source venv/bin/activate
fi

if python -m yt_sub_playlist "$@" >> "$LOG_FILE" 2>&1; then
    echo "$(date '+%Y-%m-%d %H:%M:%S') - Sync completed successfully" >> "$LOG_FILE"
fi
```

`dryrun.sh` runs the same thing with `--dry-run --verbose`.

## The Numbers

A typical run used to cost about 8,000-9,000 units. After batching and caching, it's about 500-1,000, an 85-90% cut. Inserts are what's left, at 50 units each, so a run that adds a lot of videos costs more. Here's one that added 45:

_yes, I asked AI to find me emojis to add! I like them in reports/logs_

```
📊 Quota Usage Analysis:
channels.list            :  15 calls ×  1 units =   15 units
subscriptions.list       :   3 calls ×  1 units =    3 units
playlistItems.list       :  12 calls ×  1 units =   12 units
videos.list              :   8 calls ×  1 units =    8 units
playlistItems.insert     :  45 calls × 50 units = 2250 units
playlists.list           :   1 calls ×  1 units =    1 units

🔢 Total Estimated Usage: 2289 / 10000 units
```

Everything except the inserts came to 39 units.

## What I Learned

For an API-based tool, quota _is_ the design constraint. Every feature decision has to account for it, and you can't optimize what you don't measure, so I tracked it from day one.

Caching here decides whether the tool can run at all. One careless cache miss can eat a whole day's quota, so cache invalidation is designed around API costs as much as data freshness.

Batch whenever the API allows it. One call for 50 videos instead of 50 calls is a 50x difference in quota. Patterns that are fine on a small dataset get very expensive at scale.

And without a GUI, logs and reports _are_ the interface. Clear error messages, progress output for long runs, and a report at the end matter more than they would in an app with a screen.

## Source

The code is on GitHub at [keif/playlist-from-subs](https://github.com/keif/playlist-from-subs). Since this post went up, it's picked up a web dashboard (September 2025) and Docker and Fly.io deploy docs (June 2026). I'd still welcome help with filtering rules (regex patterns, custom criteria), multiple target playlists and cleanup, and integration with platforms like Plex and Jellyfin.
