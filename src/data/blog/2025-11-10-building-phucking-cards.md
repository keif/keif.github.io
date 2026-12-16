---
title: Building a Real-Time Multiplayer Card Game (and Fixing the Weird Bugs)
pubDatetime: 2025-11-10T21:33:00.000Z
modDatetime: 2026-12-14T06:56:32.467Z
slug: building-phucking-cards
featured: true
draft: false
tags:
    - Socket.IO
    - Real-Time
    - React
    - Redis
    - Express
    - TypeScript
    - Mobile
description: Built Phucking Cards, a free Cards Against Humanity clone for 3-20 players. Runs on Express + Socket.IO + Redis. Ran into some interesting problems with timeout propagation, mobile touch events, and callback registration.
---

So back during Covid - everyone got into online gaming. My friends and I played using [Pretend You're Xyzzy](https://pretendyoure.xyz/zy/). It's a very simplistic interface - and I wanted something a little more polished, and (at the time) a little more stable. So - because nothing is original anymore, I sought to see what's been done! I found [this configuration](https://github.com/yusufameri/cards-against-humanity) by Yusuf Ameri! The pieces were all there to modernize and tweak issues.

[Phucking Cards](https://phuckingcards.com) is a free, no-login-required party game for 3-20 players. I originally picked it up a couple years back, but did a lot of recent work cleaning up bugs and improving mobile UX - which taught me some things about real-time multiplayer development worth documenting (playing with Sockets was my main goal with this project - what a whirlwind that was).

## The Stack

The backend is [Express](https://expressjs.com/) for HTTP routes, [Socket.IO](https://socket.io/) for real-time communication, [Redis](https://redis.io/) for sessions and the card library, and [Winston](https://github.com/winstonjs/winston) for structured logging. The frontend is [React](https://react.dev/) 18 with the Socket.IO client, [React DnD](https://react-dnd.github.io/react-dnd/about) for drag-and-drop (with its touch backend for mobile), and [Vite](https://vite.dev/) for bundling. It's [TypeScript](https://www.typescriptlang.org/) everywhere. It runs on [DigitalOcean](https://m.do.co/c/b5d5d06893a2) behind [nginx](https://nginx.org/), with [GoatCounter](https://www.goatcounter.com/) for privacy-friendly analytics.

## How It Works

Game state lives in memory on the server. Each game is an instance of a `Game` class that tracks the player hands (10 cards by default, configurable), the current question card, the submitted answers, the round timer, whose turn it is to judge, and the scores.

When anything changes, [Socket.IO broadcasts an update](https://github.com/keif/cards-against-humanity/blob/79a3be5869c251520619de42357cb88edc7e978f/server/src/index.ts#L363) to everyone in that game's room:

```typescript
socket.on("playCard", async (partyCode, cardID) => {
    // Validate and process card submission
    game.playCard(partyCode, cardID, sessionID);

    // Broadcast to all players in this game
    io.to(partyCode).emit("newGameState");
});
```

Sessions live in Redis, so players can refresh without losing their spot.

A round goes like this. One player is the judge, and the role rotates through the players in order. The judge reveals a question card (e.g., "What helps Obama unwind? \_\_\_\_"), and everyone else plays answer cards from their hand. When all the answers are in, or the timer runs out, the judge picks a winner. The winner gets a point, the judge role moves on, and the next round starts.

Simple game loop. Lots of edge cases.

## The Bugs That Taught Me Things

### The timeout that never arrived

The round timer would expire, but clients never moved on to judge selection. The backend logs showed the state changing correctly, but the Socket.IO events weren't reaching anyone.

The game gets a `roundFinishedNotifier` callback when it's created, and that callback is what emits the Socket.IO event when a round ends. `getLobbyState()` runs every time a client connects and is handed a fresh callback, but it never did anything with it. The game kept the one it was built with:

```typescript
// This runs once when game is created
new Game(partyCode, roundLength, (success, message) => {
    io.to(partyCode).emit("newGameState");
});

// This runs on EVERY client connection, but the callback is ignored
// because the game already has its callback set
getLobbyState(partyCode, sessionID, (success, message) => {
    io.to(partyCode).emit("newGameState"); // Never registered!
});
```

Only the first client's callback ever worked. Everyone else got silence.

The fix was a `setRoundFinishedNotifier()` method, called on every connection, so the game always has the latest callback:

```typescript
// In Game class
setRoundFinishedNotifier(cb: CallbackType): void {
  this.roundFinishedNotifier = cb;
}

// In getLobbyState
existingGame.setRoundFinishedNotifier(cb);
```

When a long-lived object holds a callback, give it a way to update that callback instead of setting it once at construction.

### Taps that did nothing

On mobile, you could swipe through your cards fine, but tapping one to select it did nothing. Desktop drag-and-drop worked. Mobile tap? Dead.

React DnD's touch backend has a `delayTouchStart` option, and it was set to 200ms:

```typescript
export const touchBackendOptions = {
    delayTouchStart: 200, // 200ms delay before drag starts
    touchSlop: 5, // 5px movement threshold
};
```

The delay is there to tell taps from drags, but 200ms was enough to swallow taps entirely. I removed the delay and doubled the movement threshold instead:

```typescript
export const touchBackendOptions = {
    delayTouchStart: 0, // No delay - immediate tap recognition
    touchSlop: 10, // Larger threshold still allows drag detection
};
```

Now taps register instantly, and moving more than 10px still starts a drag. Defaults aren't always right, and mobile gestures need tuning.

Even then, mobile players didn't know they could tap, because the instructions said "Choose one Card." So the wording now depends on the device:

```typescript
if (isTouchDevice) {
    directions = numCards > 1 ? `Tap ${numCards} Cards` : "Tap a Card";
} else {
    directions = numCards > 1 ? `Pick ${numCards} Cards` : "Choose one Card";
}
```

Small change, big clarity improvement.

## Features Worth Mentioning

### Round timers with partial submissions

When the timer runs out, the judge picks from whatever was submitted. Slow players aren't penalized, and the game keeps moving:

```typescript
if (round.otherPlayerCards && round.otherPlayerCards.length > 0) {
    // At least one card submitted - proceed to judge selection
    round.roundState = JUDGE_SELECTING;
    this.roundFinishedNotifier(true, "Judge-selection time!");
} else {
    // Nobody submitted - skip round entirely
    this.endRound(true, "Skipping judge!");
}
```

That keeps one AFK player from stalling the whole game.

### User-submitted cards

Players can submit their own cards, which go into a moderation queue. Moderators (authenticated via admin key, currently) approve or reject them with a reason, and other players can vote on pending cards.

Cards are Redis hashes (`card:{id}`). A vote goes into a set of session IDs for that card, so each session counts once, and the totals feed sorted sets that let moderators sort the queue:

```typescript
// Add new vote
await this.redis.sadd(`vote:${cardId}:${voteType}`, sessionId);

// Update sort by upvotes
pipeline.zadd("cards:pending:by_upvotes", stats.upvotes, cardId);
```

Submissions are rate limited to 10 per hour per session, with spam and duplicate detection on top.

### House rules

Once I had the core game locked down and most of the issues worked through - I added optional rule variations I found online (h/t to [GameRules.com](https://gamerules.com/rules/cards-against-humanity-card-game/)):

- Rebooting the Universe: trade a point for a completely new hand
- Packing Heat: draw an extra card before multi-answer questions
- Happy Ending: the final round is a "Make a Haiku" card
- Never Have I Ever: discard cards you don't understand (and everyone gets a shame notification)
- God is Dead: everyone votes, no single judge
- Survival of the Fittest: elimination voting until one card remains

These let you set the game up how you like. Future enhancements may allow further configuration (like if you don't want a point deducted).

## Decisions That Paid Off

TypeScript on both ends meant shared type definitions:

```typescript
// Shared types
export interface RoundInterface {
    roundNum: number;
    roundState: "player-selecting" | "judge-selecting" | "viewing-winner";
    cards: CardProps[];
    otherPlayerCards: CardProps[];
    timeLeft?: number;
}
```

Refactoring was safer, autocomplete worked everywhere, and type mismatches got caught at compile time instead of in a live game.

Sessions use express-session with a Redis store:

```typescript
app.use(
    session({
        store: new RedisStore({ client: redis }),
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: { maxAge: 6 * 60 * 60 * 1000 }, // 6 hours
    })
);
```

Sessions survive server restarts, and players can refresh without losing their place. This was a HUGE win and lesson for my mental mind.

And each game gets its own Socket.IO room, so broadcasting is simple:

```typescript
// Join room when entering game
socket.join(partyCode);

// Broadcast to entire game
io.to(partyCode).emit("newGameState");

// Broadcast to everyone except sender
socket.to(partyCode).emit("playerJoined", { name });
```

No manual filtering. Socket.IO handles who's in the room.

## Performance

With 10-15 games going at once (30-60 players), the server barely notices: about 5-10% CPU on a single DigitalOcean droplet, 150-200 MB of memory, and about 50 MB in Redis for sessions and card data. Socket.IO handles this fine, and in-memory game state is plenty fast.

## What I'd Do Differently

Games only live in memory, so a server restart loses every active game. That hasn't been a real problem (games run 15-30 minutes, and deploys are rare now that it's launched), but proper persistence would be better. I considered keeping full game state in Redis, which adds complexity, and SQLite snapshots, which are good for recovery but not real-time. I went with ephemeral for simplicity. Trade-off accepted. It's a free personal project, I'm not getting paid for it!

I built desktop-first and added mobile later, which is where the touch bugs came from. Starting from mobile constraints would have avoided them.

And testing Socket.IO event flows is annoying. Mocking the socket works:

```typescript
// Mock Socket.IO in tests
const mockSocket = {
    emit: vi.fn(),
    on: vi.fn(),
    to: vi.fn().mockReturnThis(),
};
```

But it feels brittle. End-to-end tests with real Socket.IO connections would catch more.

## What I Learned

Real-time debugging is harder than REST debugging. Events fire asynchronously, timing matters, and the logs need structured context to make sense of any of it.

User-submitted content needs moderation. Even in a silly card game, spam happens, and rate limiting and duplicate detection are table stakes (☞ﾟヮﾟ)☞.

And small UX fixes add up. Device-specific instructions, timeout notices, visual feedback: each one is minor, but together they make the game usable.

## Try It

[Phucking Cards](https://phuckingcards.com) is live and free. No ads, no login, no tracking beyond basic analytics. Create a game, share the party code, and play with friends.

The [source code is public](https://github.com/keif/cards-against-humanity/).
