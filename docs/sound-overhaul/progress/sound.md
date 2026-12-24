# Progress: sound, step S2

Done, committed: all 25 old sounds made again (`old.js` moved to `docs/sound-overhaul/old.js`), special jobs, project cars, engines for every type,
places, six owners' voices, soundscape, `names.mjs`, `scenes.js`. Running: long scenes, listening page test, recordings.

For whoever continues:
- `tools/sound/README.md` first, then `src/audio/sounds.js` (names, cars) and the places / voices part of `src/game/soundscape.js`.
- Memory and size are nearly full (see `check.mjs`): a new sound needs an old one shortened, or a higher limit.
- Do not edit `src` while a scene runs: Vite reloads the page. Restart Vite after editing before importing a module by hand.
- Change how loud a kind of sound is in `lib/loud.mjs` (then bake), one sound in `sounds.js` (db), everything with MASTER in `player.js`.
