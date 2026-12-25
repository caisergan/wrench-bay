# Progress: `guide`

Port 5225. Brief: `../briefs/guide.md`.

## Design (decided)
- `src/models/world/guide-pin.js`: both pins (the one that comes, the one that goes) in one instanced draw call. Drawn in screen space from an exact distance function, so the edge is clean at any size; the shading makes it a body.
- `src/models/world/guide-floor.js`: everything on the floor (shadow, ripple, zones, chevrons, free bays) in one instanced draw call, depth tested, so people and cars stand on it. The chevrons move in the shader: each knows its place and the next one.
- `src/models/world/guide-board.js`: the lab board `guide` (`/src/models/lab.html?set=guide`).
- `src/game/guide.js` (which target, `ctx.guide.show / hide`), `guide-steps.js` (first steps), `guide-way.js` (the way: field from the target on a grid, in slices), `guide-show.js` (motion of pin, zone and trail).
- The seat at the screen edge comes from `ui/guidance.js`, so the pin and the other pointers share one layout and the cap of three.

## Done
- Way search `guide-way.js` (200 starts x 8 targets on the lot, x 32 in the town: always a way, never through a solid, median 0.1 ms, slices about 0.6 ms).
- First steps, choice of target, motion, seat at the edge (`guide.js`, `guide-steps.js`, `guide-show.js`, `ui/guidance.js`), quiet full shelves (`labels.js/css`). Boots and runs in Node; **not yet looked at in the game**.
- First pin (gold drop) rejected by the user. Four new directions in `guide-pin.js` (`LOOKS` A to D), sheet `../img/guide-pins.jpg`. Floor redone: teal trail, thin cream line with a teal glow, a free bay's own painted line turns green.

## Next
1. The lead / user picks a look: delete the other three from `LOOKS`, give the DOM pointers (`.pt` in `ui.css`, still the old gold-drop outline) the same shape.
2. Look at the behaviour in the game, then lifts (`marker`, `freeRing`), project arrow, town and rescue via `ctx.guide.show`, `makeArrow` out.
3. Streak chip on the phone, check job `guide`, TOWN.md, film, pictures, report.

## Traps
- Port 5317 (picture receiver) belongs to `gameplay-5b`: mine is 5325 (`node tools/gameplay-check/browser/shots.mjs /tmp/wb-assets/guide 5325`).
- `mcp__search__javascript_tool` returns null when the page takes long, the work is done anyway: look at the files.
- A pin's `r` is a scale now (1 = 430 x 932), `PIN_TIP` is in pixels.
