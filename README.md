# STARWARD — Survey of the Kepler Reach

[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Auuuaa/best-space-exploration-game-20261204-1200-entry/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Auuuaa/best-space-exploration-game-20261204-1200-entry/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Referral code:** `j8zsssgk`

A complete, original space exploration game that plays offline in a desktop browser from static files — no network request, no build step.

## The game

You are captain of the survey ship **SS Wayfarer**, launched from **Haven Station** into the **Kepler Reach** — a star system with seven uncharted worlds. Your mission: **chart all seven worlds, then bring the survey home**.

- **Fly with real drift** — thrust, turn and brake with W A S D or the arrow keys. Inertia matters: every burn costs fuel, every route is a decision.
- **Scan worlds and anomalies** — hold **E** near a world to chart it. Each world has its own look, story and survey data; four drifting anomalies (a derelict freighter, an alien beacon, a comet, a lost black box) hide bonus data.
- **Mine and salvage** — harvest crystal nodes in the asteroid belts and scoop drifting salvage for ore.
- **Manage fuel and hull** — scoop hydrogen from the gas giant Mirell, refuel free at Haven Station, dodge the asteroid belts or pay for it in hull.
- **Upgrade your ship** — spend ore at the station on a better engine, a bigger tank, a faster scanner and hull plating.
- **Win or lose** — chart all seven worlds and dock home to complete the mission; run out of fuel adrift, or lose your hull to the rocks, and the expedition ends.
- **Score** — survey data, ore, discoveries, plus time and hull bonuses. Best score is kept on your machine.
- **Mouse** — click a world to target it, click empty space to set a waypoint, click the station's upgrade buttons to buy.

The HUD shows fuel, hull, ore, survey data, score, mission progress and a live clock; the **Expedition Log** records everything you find; the **Star Chart** minimap tracks the whole system. Synthesised WebAudio effects (no audio files) mark scans, pickups, hits and dockings.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning, palette, the seven worlds), `random.js` (seeded RNG),
  `input.js` (keyboard + mouse), `audio.js` (synth effects), `system.js`
  (the star system), `ship.js` (flight, fuel, hull, upgrades), `world.js`
  (rules: scan, mine, dock, win/lose, score, log), `autopilot.js` (staged-play
  pilot), `render.js` (all drawing: space, HUD, log, minimap, panels),
  `shots.js` (screenshot scenes), `main.js` (boot and the game loop).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game's own code.

## Screenshots

`?shot=start|flight|scan|victory` (with `&seed=N`) stages a scene from the real rules and sets `window.__shotReady` when painted.
