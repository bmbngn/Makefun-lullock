# Lullock — a slow bedtime puzzle

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/bmbngn/Makefun-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/bmbngn/Makefun-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a slow puzzle for switching off, built for make.fun's ["Lullock: the bedtime puzzle that dims you to sleep" bounty](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95). One session, one slow ring of 8 star-pieces around a moon: drag the ring (or use the arrow keys / on-screen buttons) and settle each star into its matching colour-and-shape socket. Each settle dims the scene a little and quiets the warm synth pad a little. There is no score, no timer, no fail state and no fast action. All 8 settled, a breathing cue closes the session: a soft circle breathes in 4s, holds, out 4s, four slow breaths, then "Good night."

## How to play

- **Turn the ring:** drag, or ◀ ▶ arrow keys / on-screen buttons
- **Settle a star:** stop with a star over its matching socket
- **Sound:** mute toggle · **Begin again:** button on the night screen

## Run it

The game is plain static files under `game/` with no build step. Serve `game/` with any static HTTP server, for example:

```sh
npx serve game
```

then open http://localhost:3000. `game/index.html` is the entry point; everything the game loads is a file under `game/`, and it makes no network requests.
