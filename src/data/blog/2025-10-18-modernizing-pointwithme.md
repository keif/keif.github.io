---
title: "Forking and Modernizing PointWith.me: 52% Smaller, Dramatically Faster"
pubDatetime: 2025-10-18T12:00:00.000Z
modDatetime: 2026-12-16T00:50:59.820Z
slug: modernizing-pointwithme
featured: true
draft: false
tags:
    - React
    - Vite
    - Tailwind CSS
    - Performance
    - Modernization
    - Firebase
    - Build Tools
    - Open Source
description: |
    The story of forking an abandoned planning poker app and giving it a complete technical refresh: Vite, Tailwind CSS, 52% bundle reduction, and modern developer experience.
---

In November 2023 I found PointWith.me, a real-time planning poker app Phil Palmieri built in August 2019. It did exactly what I needed for sprint planning: Fibonacci voting, live updates through Firebase, and a clean interface.

But it was showing its age. It was built with the tools of 2019: Create React App, Semantic UI, moment.js. I forked it, started modernizing, and sent pull requests back to Phil's repo.

Life finds a way though, and Phil never responded. The project was effectively mothballed, so I kept going on my own fork. In October 2025 I gave it a full refresh. The bundle dropped from 1,402 KB to 679 KB, and the dev server now starts in about 2 seconds instead of 15. It's live at [PointPal.app](https://pointpal.app).

## The Starting Point

Phil's original stack, as of August 2019:

- React 16.9.0 via Create React App
- Semantic UI React for components
- moment.js for date formatting
- Firebase 6.4.0 for auth and the realtime database
- Jest via react-scripts
- npm

The app worked well: real-time voting, session management, vote statistics. By 2023, though, the development experience had fallen well behind.

## The First Pass (November 2023)

The first round was about getting current. I moved React from 16.9 to 18.2.0 and Firebase from 6.4 to 10.5.2. The Firebase jump changed its API, so that meant edits throughout the codebase and an updated test suite to match. I cleaned up components and error handling along the way.

That got it to 2023 standards, but Create React App, Semantic UI, and moment.js were still begging to be replaced.

## The October 2025 Refresh

### Create React App → Vite 7

CRA is effectively abandoned, so it went first. I moved the configuration from react-scripts to Vite 7.1.10, switched the test runner from Jest to Vitest 3.2.4 (with Vitest UI for running tests interactively), and renamed the `.js` files to `.jsx`.

The dev server went from about 15 seconds to start to about 2, and hot reload got noticeably faster. Production builds dropped from about 45 seconds to about 12.

A few things tripped me up:

- Vite uses native ESM, so `process.env` becomes `import.meta.env`.
- The Firebase mocks in the test setup needed adjusting.
- The build output structure changed slightly.

### npm → pnpm

I switched to pnpm for faster installs and its shared content-addressable store, which also means stricter dependency resolution:

```ini
# .npmrc
auto-install-peers=true
shamefully-hoist=false
strict-peer-dependencies=false
```

### moment.js → date-fns

Moment.js has been in maintenance mode since 2020. I replaced moment 2.30.1 with date-fns 4.1.0 and updated every formatting call. Because date-fns is tree-shakeable, only the functions I import end up in the bundle. JavaScript went from 901.11 KB (232.40 KB gzipped) to 846.56 KB (216.11 KB gzipped), a 6.8% cut.

The format strings differ slightly:

```javascript
// Before
import moment from "moment";
const formatted = moment(date).format("MMM DD, YYYY");

// After
import { format } from "date-fns";
const formatted = format(date, "MMM dd, yyyy");
```

### Semantic UI → Tailwind CSS

This was the biggest change, and it had the biggest payoff. Semantic UI shipped about 1.5 MB of icon fonts the app never used, plus a monolithic CSS bundle that couldn't be tree-shaken, plus JavaScript for component behavior.

I moved every component to Tailwind utility classes: VotingBlock, Controls, IssueCreator, Issue, PokerTable, Dashboard, Login, SocialButtonList, and the layout and modal components. The Semantic UI icons became lucide-react SVGs, imported one at a time so only the icons in use get bundled.

CSS went from 556 KB to 21 KB, a 96% cut. JavaScript went from 846 KB to 658 KB. The total bundle went from 1,402 KB (316 KB gzipped) to 679 KB (172 KB gzipped), down 52% (46% gzipped).

I kept the brand colors from Semantic UI in the Tailwind config:

```javascript
// Preserved brand colors from Semantic UI
colors: {
  primary: '#2185d0',    // Semantic UI blue
  secondary: '#1b1c1d',  // Semantic UI dark
  // ... other theme colors
}
```

A typical component change:

```jsx
// Before: Semantic UI
<Button primary fluid onClick={handleVote}>
  Vote
</Button>

// After: Tailwind CSS
<button
  className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-2 px-4 rounded transition-colors"
  onClick={handleVote}
>
  Vote
</button>
```

### Feedback, Scoring, and Anonymous Login

The app used to fail silently, with errors going to `console.log`. Now react-hot-toast confirms or reports every action: casting and clearing votes, setting the final score, creating and deleting issues, showing or hiding votes, locking the table, and signing in. Async operations show a loading toast that turns into success or failure.

```javascript
import toast from "react-hot-toast";

// Success feedback
toast.success("Vote cast successfully!");

// Error handling
toast.error("Failed to create issue");

// Loading states
const toastId = toast.loading("Saving...");
await saveData();
toast.success("Saved!", { id: toastId });
```

Final scoring now suggests a number. It averages the votes, rounds to the nearest prime, and shows the average, the mode, and the suggestion. The table owner can accept it or override it, and scored issues get a trophy icon.

```javascript
// Prime number checking
function isPrime(num) {
    if (num <= 1) return false;
    if (num <= 3) return true;
    if (num % 2 === 0 || num % 3 === 0) return false;
    for (let i = 5; i * i <= num; i += 6) {
        if (num % i === 0 || num % (i + 2) === 0) return false;
    }
    return true;
}

// Find nearest prime with threshold
function nearestPrime(num, threshold = 0.2) {
    // Implementation details...
}
```

Anonymous users used to show up without a name and could get stuck on an endless loading screen. A new AnonymousLogin component sets a Firebase display name, and the navigation bugs are fixed.

### Tests

All 13 test files moved from Jest to Vitest, with the Firebase mocks updated for the new API. They cover VotingBlock, the issue controls, Issue, PokerTable, IssueCreator, IssueNameForm, Dashboard, Login, SocialButtonList, and the layout components, and they all pass.

## Spectators and Security (Late October 2025)

Once the modernization was done I kept going.

### Spectator Role

Some people want to watch a planning session without voting: managers, clients, a teammate who's new to the project. When you join a table you now pick Voter or Spectator. Spectators don't see the voting controls, get an eye badge in the participant list, and don't count toward the "who has voted" indicators. The choice is saved per table in localStorage and syncs to everyone through Firebase.

```javascript
// Role persisted per table
localStorage.setItem(`pokerRole_${tableId}`, role);

// Participants enhanced with role field
{
  uid: string,
  displayName: string,
  joinedAt: ISO8601,
  isHost: boolean,
  role: 'voter' | 'spectator'  // NEW
}
```

My first version had toggle buttons. I replaced them with clicking your own name in the participant list, with a hover hint and a line telling spectators "Click your name above to switch to voter mode." That version came out 27 lines shorter.

### Security Fixes

An audit of the Firebase database rules turned up three serious problems:

1. Any signed-in user could modify or delete any table, which means anyone could wipe the whole database. Now only a table's owner can write to it.
2. Votes were readable by anyone, signed in or not. Reads now require authentication.
3. Nothing validated the data. Fields had no types and strings had no length limits, so a single write could be arbitrarily large. Every field is now validated.

The new rules, trimmed:

```json
{
    "pokerTables": {
        "$ownerId": {
            ".read": "auth != null",
            ".write": "$ownerId === auth.uid", // Owner-only writes
            "tableName": {
                ".validate": "newData.isString() && newData.val().length > 0 && newData.val().length <= 100"
            }
        }
    },
    "votes": {
        "$tableIssueId": {
            ".read": "auth != null", // Authenticated-only reads
            "$userId": {
                ".write": "$userId === auth.uid" // Self-only writes
            }
        }
    }
}
```

The validation rules:

- Table names: 1–100 characters
- Issue titles: 1–200 characters
- Display names: 1–100 characters
- Roles: `voter` or `spectator`
- Votes: a number of 0 or more, or null
- Every field type-checked, and unknown fields rejected

### An "Add Issue" Button

You used to create an issue by typing a title and pressing Enter, which nothing on screen told you. Now there's an "Add Issue" button next to the input, disabled until you've typed something. Enter still works.

```
Before: [Input Field____________________]   (Enter only)
After:  [Input Field____________] [+ Add Issue]   (Enter or click)
```

## The Numbers

| Metric           | Before   | After  | Change |
| ---------------- | -------- | ------ | ------ |
| Total bundle     | 1,402 KB | 679 KB | -52%   |
| Gzipped          | 316 KB   | 172 KB | -46%   |
| CSS              | 556 KB   | 21 KB  | -96%   |
| JavaScript       | 846 KB   | 658 KB | -22%   |
| Dev server start | ~15s     | ~2s    | -87%   |
| Build time       | ~45s     | ~12s   | -73%   |

The final stack:

- React 18.2.0, Vite 7.1.10, pnpm
- Tailwind CSS 3.4.18, lucide-react 0.546.0, react-hot-toast 2.6.0
- Firebase 10.5.2 (auth and realtime database), date-fns 4.1.0
- Vitest 3.2.4 with Vitest UI, ESLint 9.37.0, PostCSS with Autoprefixer
- Hosted on Netlify, Node 22

## What I Learned

Vite changes the development loop. A 2-second start and near-instant hot reload add up fast, and moving off CRA was straightforward.

Icon fonts are a relic. Semantic UI was shipping 1.5 MB of fonts I didn't use, and that's most of why CSS dropped 96%.

Tailwind only ships the classes you use. You don't pay for a whole component library's styles when you use five of its components.

If you're still on moment.js, [date-fns](https://date-fns.org/) is a mostly mechanical swap. The format strings are the only real gotcha.

An app that fails silently feels broken. Toasts were a small change that made the app feel far more solid.

And open source licenses mean you can fork. Phil never answered the PRs, and the license let me keep the tool alive anyway. The whole refresh took a few days, a lot less than rewriting a six-year-old app from scratch would have.

## What's Next

Things I'd like to do:

- Migrate to TypeScript (it's still JavaScript and JSX)
- Upgrade to React 19
- Keep a voting history
- Support voting scales other than Fibonacci
- Integrate with Jira, Linear, and similar tools

Maybe someday: voice voting for accessibility, video, deeper statistics, and team management.

## Try It Out

- Live app: [PointPal.app](https://pointpal.app)
- Phil's original: [github.com/philpalmieri/pointwith.me](https://github.com/philpalmieri/pointwith.me)
- My fork: [github.com/keif/pointwith.me](https://github.com/keif/pointwith.me)

If you have a project still on Create React App, Semantic UI, or moment.js, each of these swaps took me under a day. And if you find an abandoned open source tool you love, fork it and make it yours.
