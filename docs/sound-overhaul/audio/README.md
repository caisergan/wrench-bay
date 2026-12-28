Recordings for the listening page only; nothing here goes into the game.

- `garage-*`, `wash-*`, `booth-*`, `harbour-*`: the same minute of a late town, old and new. Played by `tools/sound/scenes.js` in the game with
  `?soundtest`, logged, then rendered with `docs/sound-overhaul/mixdown.html` once with the old and once with the new sounds.
- `radio-a.m4a`, `radio-b.m4a`: the two music sketches, `node tools/sound/music.mjs`.
- `drive-new`, `star-new`: a test drive and a star customer in S3, played by the check's bot: `node tools/sound/play.mjs drive 55 --out <log>`, then `mixdown.html`.
  No old side: the jobs did not exist.
- `diner-new`, `pit-new`: S4, `play.mjs diner 60` (the check's bot carries plates at level 5) and `play.mjs pit 60` (a written list of three pit stops, the play did not exist yet).
