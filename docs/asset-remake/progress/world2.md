# world2: progress

All six groups of the brief are finished. Report: `../reports/world2.md`. How to build on it: `src/models/world/README.md`.

## Where things are
Stations `world/stations-more.js`; parts `world/parts.js`; pads and mats `world/pads.js`, `mats.js`, `mat-face.js`; garage extras `world/extras.js`; town props
`world/town-props.js`; building site `world/site.js`; rescue props `world/rescue.js`; effects `world/sprites.js`, `world/effects.js`; oil shapes `world/puddle.js`.

## Traps
- Shadow casters are hidden shapes: they must stay inside each single thing, not bridge the gap between two (they show as black blocks).
- `props-town.js` and `world/town-props.js` / `site.js` import each other: use the helpers (`TC`, `canvasTex`, `face` ...) only inside functions, never while loading.
- `src/game/soon-sign.js` lays its own board 8 mm in front of the for-sale board and hides child groups: keep the board at z 0.108 and the plate a Group.
- Vite serves edited modules under a second address: importing `effects.js` from the console gives a copy. Count the mesh named `fx` in the scene instead.
- `snap.js` has `onlyWorld()` (hide cars and people) and `census()` (what a view spends its triangles on).

## Open
Garage view "lot" is at 1.53x of the old triangles (limit 1.5x); it was before this task too. See "Over budget" and "Not verified" in the report.
