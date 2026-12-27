# Progress: G4c golden wrenches, gulls, shoppers

## Step 1, golden wrenches: DONE (built, checked, seen in the page)
- `src/game/wrenches.js` (system `wrenches`), places + numbers `TOWN.wrenches`, `TOWN.wrench` (config.town.js), model `createGoldenWrench` / `createGlint` (models/world/town-props.js: it lies, it no longer hovers and turns), cap `ch.setHat()` (people/person.js), save `state.goldCap` (state.js), sounds `wrench-near`, `wrench-found`, `wrench-all` (sounds.js, from existing pieces), haptics (platform.js), scenery no longer keeps clear of the wrenches (keep.js, harbour.js: solids are the same).
- Checks `checks/finds.mjs`: findsPlaces, findsPlaces2 (six states of the town), findsHour1..6 (an hour in six parts, 15 s each), findsTake, findsRules, findsReload. All green. The check fails w13 and w15 of the old places.
- Page: `browser/page-finds.mjs` (map, sheet, take, fresh). Saves on 127.0.0.1:5214: `finds0` (empty town), `findsT` (mid), `findsM` (all built).
- Picture `../pictures/g4c-wrenches.jpg`.

## Step 2, gulls: DONE (`src/game/gulls.js`, `GULLS`, `checks/gulls.mjs`: all green; TOWN.md 4.10)
The ferry's agent: `ctx.gulls.follow(ship)`; a ship at the quay higher than 2 m belongs into `GULLS.tall`.
## Step 3, shoppers: only after the lead says so

## Traps
- `ctx.near` needs `camTarget` at the player in Node checks (`follow(G)` in finds.mjs).
- `player.hold` makes him overshoot and slide back when he runs: `player.pace = 0.01` first, hold after 0.17 s.
- A second `buildEnvironment` in a check shows the vacant lots: `setPlotCleared(id, owned)` afterwards.
- zsh does not split `$p` into words: job names in a loop need an array.
