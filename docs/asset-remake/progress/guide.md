# Progress: `guide` (hand-off, 2026-12-25)

Port 5225. Brief: `../briefs/guide.md`. The user chose **look A, the navy drop**, teal trail, thin cream zone line with a teal glow, a free bay's own painted line in green.
**B, C and D stay switchable on the lab board until the last commit** (`LOOKS` in `guide-pin.js`, `/src/models/lab.html?set=guide&id=A | B-large ...`), then delete them: the user may still change their mind.

## Done
| Part | Where | How it was checked |
|---|---|---|
| Pin A with the lead's four corrections (flat ring, shorter tip, equal optical size of all pictures, no shadow on the picture) | `models/world/guide-pin.js` | lab, large and at the game camera |
| Floor: trail, zone, ripple, free bays, one draw call | `models/world/guide-floor.js` | lab, game |
| Choice of target, first steps, free bays, motion, way search | `game/guide.js`, `guide-steps.js`, `guide-show.js`, `guide-way.js` | jobs `guide`, `guideTown`; in the game: first car, free lift, shelf, work mat |
| Edge pointers as small sisters of the pin, one sign per thing, seats leave room for the tip | `ui/guidance.js`, `ui.css` | game, five kinds |
| Lifts, project car, town, rescue, special offers, gates of the test drive through `ctx.guide.show`; `makeArrow` deleted | `lifts.js project*.js town.js rescue.js specials.js special-drive.js` | game: tow pad, truck, drive through the streets to a call. **Project steps, gates and a map target only run in Node, not looked at** |
| Labels: a full shelf is the quietest state, empty = red, last one = gold; streak chip small at the card's corner, words only 3.5 s | `labels.js/css`, `hud.js/css` | game, 430x932 |
| TOWN.md 4.16, 6a.2, 6a.8; check README; merged `asset-remake` (e1b8f5e) | | |

## Next, in this order
1. **`driveRough` fails with the standard seed on this branch** (`main, stop`: the ride must take under 90 s, it takes 117 s), and `driveSmooth` (`nothing stays behind`). All other checks of the full run passed (836 of 838).
   - `driveSmooth`: the plain `asset-remake` fails the same line with seed 20261. Depends on the dice (every new three.js object draws random numbers for its id).
   - `driveRough`: long rides over 90 s: 1 of 34 seeds on plain `asset-remake` (127 s), 6 of 35 here. **Not settled whether that is chance.** What the trace of the standard seed shows: the check's own driving bot hangs
     at the hall's east wall (x 8.3, z 0.3 to 1.4) for 50 s on its way OUT; the fetch after 45 s of standing and the pay are right. The bot ticks a corner off at 1.5 m and so cuts it.
     Tried in `lib/bot.mjs` `testDrive`: a new route after being stuck (no help); that plus corners ticked off at 0.45 m for 5 s after being stuck: 2 long rides instead of 5 on the same 20 seeds, standard seed still too long. Reverted.
   - Decide it first: the same seeds with `ctx.guide.update` switched off. Still long: it is the bot, fix it there (0.45 m always near `x > 7, z < 3`?). Gone: look for what the guide does to the ride. Do not raise the 90 s.
2. In the game, 430x932, silent: a map target across the town, one project step (`page-project.mjs`), driving with 4, 1 and 0 free lifts, a test drive (gates), hook-up and drop zone; then 375x667 with safe areas (streak chip, labels, seats).
   Questions: clear without a word? Ever in the way? Does the trail read on dark asphalt (teal was chosen on the light floor)?
3. `prefers-reduced-motion` and the calm trail of the third time (`state.town.hints.way_*` = 2) are written, never looked at.
4. Cost in the running game: draw calls (should be 2 for the guide), triangles, frame time.
5. Film old beside new (25 to 40 s, silent, under 5 MB, `/tmp/wb-assets/guide.mp4`; the old game runs on 5209), pictures `../img/guide-*.jpg`, `reports/guide.md`. At the very end: full checks, one build, delete looks B, C, D.

## Traps
- Port 5317 (picture receiver) belongs to gameplay agents. Mine: `node tools/gameplay-check/browser/shots.mjs /tmp/wb-assets/guide 5325`.
- Page helper: inject `<script type=module>` that imports `/tools/gameplay-check/browser/page-guide.mjs` as `window.pg`, then `pg.ready()`, `pg.stopAt('part')`, `pg.go()`, `pg.state()`; `import()` inside the browser tool's js does not work.
  Save slots `guide3` (garage, one purchase) and `guidetown` (town open, tow truck) exist on 127.0.0.1:5225.
- `mcp__search__javascript_tool` answers `null` when the page takes long; the work is done anyway.
- A pin's `r` is a scale (1 = 430 x 932), `PIN_TIP` is in pixels. Sizes, corners and tops of `ZONES` are those of the models: change both.
- `town.js`, `project.js` and `rescue.js` call `hide(id)` four times a second for their own ids: tests need other ids.
- Full run: `node tools/gameplay-check/run.mjs --two` (50 s, two processes).

Read: this file, `TOWN.md` 6a.8, the heads of the four `game/guide*.js`. Skip: `roads.js`, `way.js` (10 ms a search, not for the guide), the lab's code.
