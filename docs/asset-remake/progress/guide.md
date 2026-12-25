# Progress: `guide`

Port 5225. Brief: `../briefs/guide.md`.

## Design (decided)
- `src/models/world/guide-pin.js`: both pins (the one that comes, the one that goes) in one instanced draw call. Drawn in screen space from an exact distance function, so the edge is clean at any size; the shading makes it a body.
- `src/models/world/guide-floor.js`: everything on the floor (shadow, ripple, zones, chevrons, free bays) in one instanced draw call, depth tested, so people and cars stand on it. The chevrons move in the shader: each knows its place and the next one.
- `src/models/world/guide-board.js`: the lab board `guide` (`/src/models/lab.html?set=guide`).
- `src/game/guide.js` (which target, `ctx.guide.show / hide`), `guide-steps.js` (first steps), `guide-way.js` (the way: field from the target on a grid, in slices), `guide-show.js` (motion of pin, zone and trail).
- The seat at the screen edge comes from `ui/guidance.js`, so the pin and the other pointers share one layout and the cap of three.

## Done

## Next
1. pin, floor, board; sheet of variants
2. behaviour, 3. edge pointers, 4. lifts and project, 5. the two labels, 6. check job `guide`, TOWN.md, film
