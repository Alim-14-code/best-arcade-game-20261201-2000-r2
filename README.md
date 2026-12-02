[![Best Arcade Game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Alim-14-code/best-arcade-game-20261201-2000-r2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Alim-14-code/best-arcade-game-20261201-2000-r2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# HIVE GUARD

A bright, fast arcade game: you are a guard bee orbiting a golden honeycomb hive in a morning meadow. Mites, wasps and beetles spiral in from the edge to raid the hive — sting them before they get through. Every fifth wave, the Hornet Queen herself comes calling.

## How to play

- **A / D or arrow keys** — orbit the hive. The mouse steers the bee toward where it points.
- **Hold Space or click** — sting (fire outward from the bee).
- **Catch honey orbs** — killed raiders drop them; fly through one to bank the bonus. Orbs past the rim pay double, and the rim is where the raiders are thickest.
- **Graze a raider** — pass close without touching it for +25 and a step up the combo (up to x8). Taking a hit resets the combo.
- **Royal jelly** — a golden drop falls from the top every so often. Catch it for triple sting for 8 seconds.
- **P** pause, **M** mute, **R** restart from game over.

## The rules, in ten seconds

Things come at the hive. Sting them first. Three lives — a raider that reaches the hive costs one, and so does one that touches you (but a hit blasts the raiders crowding you away). Clear a wave for a bonus, then the next wave comes faster, in a new pattern: stream, ring, spiral, crossfire — and every fifth wave, a queen with a health bar and telegraphed lunges.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files. `main.ts` hands the game in by copying `game/` and `screenshots/` to `/output` and writing `dossier.json` with the vendored make.fun library.

## Files

- `game/src/tuning.js` — every number the game runs on
- `game/src/rng.js` — the seeded random source (`?seed=N` replays a run)
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — synthesized sound effects (Web Audio, no files)
- `game/src/formations.js` — wave patterns: stream, ring, spiral, crossfire, queen
- `game/src/world.js` — the simulation: bee, raiders, stings, orbs, jelly, queen
- `game/src/draw.js` — everything on the canvas, HUD included
- `game/src/shots.js` — staged screenshot scenes (the real simulation, frozen)
- `game/src/boot.js` — the loop and the four screens

## License

MIT — see `LICENSE`.
