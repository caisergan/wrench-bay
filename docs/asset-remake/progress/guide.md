# Progress: `guide` (done, 2026-12-25)

Port 5225. Brief: `../briefs/guide.md`. The user chose **look A, the navy drop**, teal trail, thin cream zone line with a teal glow, a free bay's own painted line in green.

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

## Finished
All points of the list are done, looks B, C and D are deleted. What was not looked at: `../reports/guide.md`, "Not checked".

## Traps
- A long page-side run with many sheets can kill the tab when the Mac is short of memory: open a new one.
- Port 5317 (picture receiver) belongs to gameplay agents. Mine: `node tools/gameplay-check/browser/shots.mjs /tmp/wb-assets/guide 5325`.
- Page helper: inject `<script type=module>` that imports `/tools/gameplay-check/browser/page-guide.mjs` as `window.pg`, then `pg.ready()`, `pg.stopAt('part')`, `pg.go()`, `pg.state()`; `import()` inside the browser tool's js does not work.
  Save slots `guide3` (garage, one purchase) and `guidetown` (town open, tow truck) exist on 127.0.0.1:5225.
- `mcp__search__javascript_tool` answers `null` when the page takes long; the work is done anyway.
- A pin's `r` is a scale (1 = 430 x 932), `PIN_TIP` is in pixels. Sizes, corners and tops of `ZONES` are those of the models: change both.
- `town.js`, `project.js` and `rescue.js` call `hide(id)` four times a second for their own ids: tests need other ids.
- Full run: `node tools/gameplay-check/run.mjs --two` (50 s, two processes).

Read: this file, `TOWN.md` 6a.8, the heads of the four `game/guide*.js`. Skip: `roads.js`, `way.js` (10 ms a search, not for the guide), the lab's code.
