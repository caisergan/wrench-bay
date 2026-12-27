# Role finish: where it stands
Briefs `../briefs/finish-1.md`, `../briefs/finish-3.md`; reports `../reports/finish-1.md`, `finish-2.md`, `finish-3.md`.

**Done**: finish-1 and -2; finish-3 part 1 (icon, launch screen) and part 2 (balance). **Next**: finish-3 part 3 (one car a frame at the start: `world.js`, `streets.js`, `index.js`), only on the lead's word that `gameplay-street` is merged. After the merge of `cars2` run `node tools/balance/curve.mjs` once more.
Open for the user: ten minutes on a real iPhone (list in `finish-2.md`; now also the new icon and launch screen).

Traps: a page saves over its own slot when it is left: write a test save into a new slot. Run timings alone: other agents' work doubles them.
The iPhone simulator draws no shadows (its depth comparison is broken), real phones and the Mac do. `tools/gameplay-check/run.mjs` knows no `--help`: without job names it runs everything.
In the app of the simulator scripts can fetch from 127.0.0.1; a new player sees the title there even with `?autoplay`.
Balance runs: a street jam falsifies everything; look at `jams freed` and at the notes first. `hands.mjs` with 6 minutes sees only the first two kinds of special jobs: take `min=18`.
