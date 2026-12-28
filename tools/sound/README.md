# Sounds: how they are made and tested

Every sound is code, rendered to files before the build. No downloaded sounds.

| What | Command |
|---|---|
| Bake all (3 s) or some (`WORKERS=2` before it or before the check: fewer at once) | `node tools/sound/bake.mjs`, `... --only click,work_*` |
| Measure all (4 s) | `node tools/sound/check.mjs`, `--table` for the numbers, `--selftest` for the checker itself |
| Measure every name as the game plays it, layers together; missing names; clues on a phone speaker (1 s) | `node tools/sound/names.mjs`, `--table`, `--selftest` |
| Play a place of the real game in Node, with the real sound code and no browser: what is heard, cut off, missing (a minute takes 2 to 6 s) | `node tools/sound/play.mjs garage 60`, scenes garage, drive, rough, star, turns, rod, club, diner; pit, pumps, fishing, trial, cat play a list (`lib/plays.mjs`) in the running town, because the game does not call them yet |
| Pictures | `node tools/sound/look.mjs out.png 'engine_*'` |
| Music sketches | `node tools/sound/music.mjs` (listening page only) |
| In a muted Chrome | `node tools/sound/chrome.mjs <url> <file.js> [--save late] [--limit 200]` |

- `recipes/*.mjs`: the sounds, one file per family. `lib/things.mjs`: what things are made of (steel, tin, wood, rubber, glockenspiel ...).
  `lib/dsp.mjs`: the parts below that (struck modes, noise, bubbles, room). `lib/loud.mjs`: how loud each class plays.
- `src/audio/files/*.flac` + `src/audio/bank.json`: the result, committed. `src/audio/sounds.js`: which of them a name of `ui.sfx()` plays.
- A new sound: write a recipe, bake, check, look at the picture, add its name to `MADE` in `sounds.js`.
  Fanfares need no file: they are layered there from the baked notes (`tune()`). `MADE` returns null = silent on purpose.
- What a caller knows goes in as extra and arrives in `MADE` as `x`: `ctx.sfxAt('pit-done', pos, true, { band: 3 })` (`{ x: { band: 3 } }` works too).
- **Loops the game turns itself** (`src/audio/live.js`): `pump-flow` `{ fill }`, `reel` `{ load }`, `cat-purr`. Call `ctx.sfxAt(name, pos, mine, extra)` every frame while they run;
  they end 0.2 s after the last call, or at once with the sound that says it is over (`pump-perfect`, `pump-stop`, `fish-out`, `fish-away`).
- Heard by themselves, nobody calls them: the diner's terrace (seated guests), engines of visitors, tyres of other cars in the street (`ctx.traffic.cars`).
- The sounds from before the overhaul live in `docs/sound-overhaul/old.js`, only for the listening page.

**Why FLAC**: Safari and Chromium both decode it, and it starts on the first sample, so loops close exactly. AAC, MP3 and Opus add silence at the
front that each browser trims in its own way. Dropping the lowest bits block by block (about 42 dB under what plays) makes it as small as those.

## In Node, without a browser

`lib/node-game.mjs` starts the game of `tools/gameplay-check` with `src/audio` and `src/game/soundscape.js` as they are and an audio context that makes
nothing. `play.mjs <scene> <seconds> --out log.json` writes the same log as `?soundtest`; `mixdown.html` turns it into a recording. Steps, distance, causes
and the limit of 16 sounds are real, frame times are not. A sound that depends on the interface (`click`, `charge`) does not occur here.

## In the running game, without a noise

`?soundtest` on the dev server plays everything into a dead end and logs it in `window.__sound.log`. The first tap starts it, as in the game.

```
node tools/sound/receive.mjs /tmp/logs                        # takes the log (port 52130)
const b = await import('/tools/sound/bot.js')                 # in the page: plays the garage by itself
const bot = b.record(__game); ... await bot.finish('log.json')
node tools/sound/log.mjs /tmp/logs/log.json                   # causes, rates, loops left behind, frame times
```

`tools/sound/scenes.js` runs one place for minutes (garage, wash, booth, harbour, lounge, project, faults) and asks the world five times a
second whether every running loop still has its cause. One place per Chrome, up to four side by side:

```
echo "import('/tools/sound/scenes.js').then((m) => m.run('wash', 180, 'wash.json'))" > /tmp/run.js
node tools/sound/chrome.mjs 'http://127.0.0.1:5213/?autoplay&soundtest&save=wash' /tmp/run.js --save late --limit 230
```

Do not edit files under `src` or `tools/sound` meanwhile: the dev server reloads the page.

`docs/sound-overhaul/mixdown.html` renders such a log into a recording. A tab nobody uses stops drawing after about a minute.
