# Street Soccer — Ember Foxes vs Azure Sharks

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/nunfixx/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/nunfixx/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original 2D soccer game that plays offline in a desktop browser
from static files: a 3-minute 5v5 match under the lights between the Ember
Foxes and the Azure Sharks, with kick-offs, goals, throw-ins, goal kicks,
corners, a scoreboard and clock, and a full-time screen. Made for the
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600)
bounty on make.fun.

## Play it

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
python3 -m http.server --directory game 8000
```

Then open http://localhost:8000 in desktop Chrome.

## Controls

- **WASD / Arrow keys** — move the highlighted player (the teammate nearest
  the ball; control switches automatically)
- **Shift** — sprint (drains stamina, shown under the controlled player)
- **Space** — shoot at the goal (or click to shoot at the cursor)
- **X** — pass to a teammate
- **Click** — shoot toward the cursor
- **M** — mute the synthesized sounds

## How it is built

Plain canvas 2D, no libraries, no network. The source is split into files
with one clear job each under `game/src/`:

- `config.js` — pitch, teams, physics and match constants
- `ball.js` — ball physics and out-of-play events
- `players.js` — footballers, AI, dribbling and collisions
- `input.js` — keyboard and mouse
- `match.js` — phases, clock, score, restarts (throw-in, goal kick, corner)
- `render.js` — stadium, pitch, players, scoreboard and overlays
- `audio.js` — synthesized kick, whistle and goal-cheer sounds
- `shots.js` — fixed screenshot states (`?shot=kickoff|attack|goal|fulltime`)
- `main.js` — bootstrap and game loop

`main.ts` (Node 22, standard library only) hands the game in: it copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.
