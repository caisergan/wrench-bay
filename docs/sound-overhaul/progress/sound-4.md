# Progress: sound, step S4

Done, report `../reports/sound-4.md`. Next: the user's listening session, then S5, the mix on a real iPhone.

For whoever continues:
- Read `tools/sound/README.md`, `src/audio/sounds.js`, `src/audio/live.js`. New recipes: `diner`, `pumps` (also the pit), `town` (street, fishing, trial), `cat`.
- When the real play is in, `play.mjs` should play it with its bot, and the list of that scene in `tools/sound/lib/plays.mjs` can go. Record `pit-new.m4a` again then.
- No room left: 0.17 MB and 0.1 MB decoded. First places to save: `ting` and `meow` (fewer variations), `applause` (2.5 s, `clapping` could replace it).
- A sound with a clear pitch must not be of class `start`, `often` or `action` without a `note`: the player detunes those by up to 2.5 % (`alert`, `reward`, `big` and `key` stay in tune).
