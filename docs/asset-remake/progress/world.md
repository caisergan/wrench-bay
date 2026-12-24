# world, task 1: progress

Session 1 (2026-12-24): the kit and the garage hall. Next session: the lot. After that: lift, two stations, two parts, cash.

## Done
- **Kit** `src/models/world/`: README.md there explains it and lists every part. Sample boards in the lab: `set=props`, ids `kit-*`.
- **Hall** `garage.js` (assembly), `garage-hall.js` (walls, sign, dressing, corner stacks, pillars), `garage-floor.js` (painted floor),
  `clock.js` (hands show the real time). `environment.js` calls `buildGarage()`; its old hall code and textures are gone.
- Lab set `props` in `src/models/lab/registry.js` (the one entry I may edit), with id `garage` = exactly what the game builds.
- `tools/compare-old.mjs` (solids, prop sizes, API against the old game), `tools/shots.mjs` + `tools/snap.js` (same-view screenshots
  and cost numbers of the running game).
- Pictures: `docs/asset-remake/img/world-hall-*.jpg` (old on top, new below; two close-ups).

## Verified
- `run.mjs props`: 8 assets, 0 failures, 0 warnings. All other assets are the old models; they fail as before.
- `compare-old.mjs`: all identical (47 town boxes, 58 plot boxes, every prop's API, solids and anchors).
- Cost, same save, 430 x 932, new against old (whole frame, main picture + shadow pass):

  | View, late game | Calls old / new | Main triangles old / new | Shadow triangles old / new |
  |---|---|---|---|
  | back wall | 254 / 251 | 77,030 / 93,821 (1.22x) | 118,504 / 115,820 |
  | left | 271 / 267 | 80,416 / 97,171 (1.21x) | 141,776 / 139,092 |
  | right | 247 / 244 | 77,110 / 93,901 (1.22x) | 104,728 / 102,044 |
  | front | 261 / 257 | 77,196 / 93,987 (1.22x) | 96,764 / 93,924 |
  | lot | 242 / 239 | 62,490 / 79,293 (1.27x) | 101,340 / 97,464 |

  The hall alone: about 24,000 triangles, 6 draw calls, 1,828 shadow triangles. It builds in 12 to 26 ms on the Mac.
- In the game: walked to the back wall and both side walls (early save); in the late save cars were repaired on the lifts, staff worked, cash
  piled up. The production build works.
- "Script error." in the console comes from loading `snap.js` from another port; it appears in the old game in the same way, and in neither
  game without it.

## Not checked yet
iPhone; driving a car in by hand; picking up parts and cash by hand (wait for the new props).

## Next, in this order
1. **The lot** in a new `garage-lot.js`, called from `garage.js`: forecourt (one `floorSheet`: slabs, drop-off lane with 4 slots and arrows, exit
   lane, pick-up bay with its lettering and the owner's ring, driveways), patio (deck, bench, planters), hedge and bushes, planter and bin
   east of the hall, crew corner behind the tow shed. The old code is still in `environment.js` from "driveways" to the crew corner: use it
   for positions and what each mark means, not for shapes. Then remove it with `forecourtTex`, `deckTex`, `pickupTex`.
   The lot's edge must meet the old sidewalk (z = 11) and the old alleys cleanly.
2. **Props** in `props.js`: `createLift`, `createPartStation('tire' | 'oil')`, `createPart('tire' | 'oil')`, `createCashStack`. Put the shapes in
   `src/models/world/` files and keep `props.js` thin. Add their ids to the lab set (`gallery.js` BOARDS). Draw calls per prop: today's or fewer.
3. Full check list of the brief, final pictures, `reports/world.md`.

## Decisions
- Bays are numbered 1 to 4 from left to right. No text in the game numbers the lifts.
- The hall is one group with its own meshes, not part of the 30 m chunks: it is on screen nearly always.
- Shadows come from hidden plain boxes (`castBox`, `castRound`), so the shadow pass got cheaper than before.
- Side wall windows have quiet blue-grey frames; cream ones looked like combs from above.

## Traps
- **The old lift's striped floor frame** was hidden under the old bay panel and shows now, inside the painted bay: a double frame. The new lift
  should have no striped frame, only a floor plate and post feet. Bay: x +/-1.55, z -2.95 to +1.72 around the lift.
- Floor heights: hall floor 0.012. Keep lift plates and marks above it by 4 mm or more.
- `corner()` darkens the wall it lies on completely unless limited with `from` / `to`. Things on ribbed walls need 5.5 cm or more.
- `models/index.js` cannot be loaded in Node (`fx.js` starts the engine): import the single files.
- The full asset check took 111 s on the busy Mac. Check only `props` while working. For everything, run the groups side by side in one call
  with `--jobs 1` each (`cars`, `people`, `vehicles`, `props`), 4 processes at most.
- **Browser tabs must be silent (user's rule)**: the key `wrench-bay-sound` = `off` is set on 5214 and 5209. On any other port or in a private
  tab open `/package.json` first and set it there before loading the game. Never switch the sound on. Close tabs as soon as you are done.

## What to read
`src/models/world/README.md`, `garage.js`, `garage-hall.js`, `garage-floor.js`, `environment.js` (290 lines), then for the props `props.js` lines 1 to 130,
245 to 330, 415 to 645. Skip: `env-kit.js`, `voxel.js`, `mats.js`, `mat-face.js`, `docs/performance.md` (nothing more needed from them).
Saves for tests: `world-early` and `world-late` exist on 5214 and 5209 (`?autoplay&save=world-late`).
