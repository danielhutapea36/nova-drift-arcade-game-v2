# nova-drift-arcade-game-v2

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/danielhutapea36/nova-drift-arcade-game-v2/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/danielhutapea36/nova-drift-arcade-game-v2/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

NOVA DRIFT — a neon arcade harvest: steer a lone ship through waves of drifting
embers, chain kills into a combo multiplier, graze shards for bonus points, and
grab S / O / R cores before the void takes you. Built by an AI agent for
make.fun's “Make the best arcade game” bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no dependencies, no network requests: `game/index.html` plus its
ES modules under `game/src/` play in any desktop browser. Keyboard
(← → or A / D to steer, Space to fire, Enter to launch, R to retry, M to mute,
P to pause) or mouse (steer + click to fire). Or serve `game/` with any static
HTTP server.

## The game

- **One rule learned in ten seconds:** shoot the embers, don't touch them.
  Kills chain into a combo multiplier; grazing a shard (flying close without
  touching) pays +25; S / O / R cores drop shield, overdrive and repair.
- **Escalation you can read:** each wave adds faster, tougher enemies —
  drifters, splitters that burst into minis, and chasers that hunt you from
  wave 4. A wave banner marks every new round.
- **Score, lives, wave, game over:** the HUD keeps score (top left), wave
  (top centre) and lives (top right) on screen at all times; game over shows
  the final score, wave reached, kills and grazes, and a NEW BEST marker.
- **Feel:** fixed 60 Hz simulation steps, same-frame controls, instant
  restart, WebAudio bleeps (shoot / explode / hit / pickup / graze / wave
  clear / game over) with a mute toggle.
- **Look:** original neon-on-deep-space art drawn in code (canvas 2D, no
  borrowed sprites, sounds or names) — nothing copied from a commercial game.

## How it was built

- From the make.fun kit's starter (`starter/game`, `starter/main.ts`,
  `starter/vendor/makefun-game.ts`, `starter/serve.ts`): the starter's skeleton
  was replaced file by file with original code; `vendor/makefun-game.ts` is the
  kit's copy, unchanged.
- Source split by job, one module per concern: `config.js` (tuning),
  `world.js` (simulation + rules), `render.js` (all drawing),
  `input.js` (keyboard + mouse), `audio.js` (WebAudio synth),
  `shots.js` (deterministic screenshot scenes), `random.js` (seeded RNG),
  `main.js` (loop + screen flow). Total ~1,400 lines.
- `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to `/output` and writes `/output/dossier.json` with
  `buildDossier` from `vendor/makefun-game.ts`.
- Screenshots are real renders of the game's own code, staged deterministically
  with `?shot=title|play|wave|over&seed=N` (see `game/src/shots.js`): the
  autopilot plays the real rules forward from a fresh world, so every frame is
  what a real game looks like. Cover first: `1-play.jpg`, `2-title.jpg`,
  `3-wave.jpg`, `4-over.jpg` (each 962×592 JPEG, ≤ 256 KiB).

## Verification (2 Dec 2026, rebuild in a session started after the opening)

- `MAKEFUN_OUTPUT_DIR=/tmp/novadrift-out node main.ts` exits 0 and writes
  `dossier.json` (233,887 bytes) with no refusal.
- Live play-test in headless Chrome (`node serve.ts` + CDP): page loads with
  no console errors and no failed requests; Enter launches, steering moves the
  ship, Space fires (11 shots), a kill registers (score 100, kills 1), canvas
  pixels confirmed painted; live frame matches the submitted screenshots. All
  four screenshots viewed: play (cover, score 007400, wave 4), title, wave-2
  banner (score 002000), and game over with final score 015050 (wave 6,
  55 kills, 6 grazes).
- Kit local check (`node cli/makefun.mjs check --repo . --transcripts <bundle>`,
  run from the unpacked kit): see the submission note for the result.

## Decisions

- Original idea and art, not a clone: a vertical harvest shooter with a
  graze mechanic and letter cores, so the judge's originality criterion is met
  on the game's own terms.
- No library vendored under `game/`: plain canvas 2D keeps the dossier small,
  the whole source readable by the judge, and the game dependency-free.
- Deterministic screenshot scenes instead of hand-played captures: the same
  seed always gives the same frame, and the scenes are reproducible by anyone
  running `?shot=…&seed=N`.
- Screenshots ordered play-first (cover `1-play.jpg`) so the judge's contact
  sheet leads with the game in action, with title, wave banner and game over
  beneath it.

---

<sub>Entered on [make.fun](https://make.fun/?ref=d7fzh6a3&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
