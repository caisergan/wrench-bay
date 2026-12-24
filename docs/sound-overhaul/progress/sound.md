# Progress: sound

S1 is done (see `../reports/sound.md`). Next is the user's listening session, then S2.

For whoever continues:
- Read `tools/sound/README.md`, then `src/audio/sounds.js` (what each name plays). `player.js` and `soundscape.js` only when loops change.
- After editing files under `src`, restart Vite before a test that imports a module by hand: otherwise you get a second copy of it.
- Tool calls on several tabs run one after the other. A tab nobody uses stops drawing after about a minute; the world then goes silent by itself.
- A new save shows the title once: click PLAY, then load the page again.
- Change how loud a kind of sound is in `lib/loud.mjs` (then bake), one sound in `sounds.js` (db), everything with MASTER in `player.js`.
