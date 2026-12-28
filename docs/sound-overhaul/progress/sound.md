# Progress: sound

S1 and S2 are done (`../reports/sound.md`, `../reports/sound-2.md`). Next is the user's listening session, then S3: the mix on a real iPhone.

For whoever continues:
- Read `tools/sound/README.md`, then `src/audio/sounds.js` (what each name plays, which car has which engine). `player.js` and `soundscape.js` only when loops change.
- Size and memory are nearly at the limit (`check.mjs` prints both). A new sound needs a shorter old one or a higher limit.
- After a change: `bake.mjs`, `check.mjs`, `names.mjs`; loops or places also `scenes.js` for a few minutes.
- Do not edit `src` or `tools/sound` while a scene runs: Vite reloads the page. Restart Vite before a test that imports a module by hand.
- A Search tab in the background draws a few frames a second: measure frames in `chrome.mjs`.
- Change how loud a kind of sound is in `lib/loud.mjs` (then bake), one sound in `sounds.js` (db), everything with MASTER in `player.js`.
