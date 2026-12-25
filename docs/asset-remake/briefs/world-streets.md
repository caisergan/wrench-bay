# Role `world-streets`: streets, ground, terrain, harbour, plants, street life

Port 5214. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), `src/models/world/README.md` (the kit and its rules), `../reports/world-main.md`, then `src/models/environment.js` (how the static world is put together) and the
file you are about to replace, one at a time. TOWN.md 3 and 8 have the map and the contract.

**Why**: everything that stands in the town is new, the ground it stands on is not. Look at `../img/streets-before.jpg` (game camera, eight places): trees made of cubes, cracked and stained asphalt everywhere, empty lots
that look like brown fog, a flat sea with grey dashes, a back row of plain boxes. Next to the garage (`../img/world-garage-before-after.jpg`, the approved style) it looks like another game.

## What to build
| Part | Today | Now |
|---|---|---|
| Plants | `tree pine bush hedge rock` in `env-kit.js` | the kit's plants (`world/plants.js`) everywhere: this alone changes most of the picture. Street trees in a grate with a low guard |
| Streets | `env-streets.js` | calm asphalt, rounded kerbs with real drop kerbs at every driveway, paving in slabs at real scale, crisp markings that make sense (stop lines, arrows, bus stop box, crossing). At most one stain or crack per screen. The back lane: cobbles or concrete, so it reads as a different kind of place |
| Empty lots | `env-plots.js`, `env-harbor.js` around them | each lot tells what was there or will come in one glance, tidy and pretty even while empty, **and each differs**. Low things only: the for-sale sign and the pad must read first |
| Harbour | `env-harbor.js`, water in `environment.js`, quay in `env-terrain.js` | quay wall with depth, water with colour from shallow to deep, soft foam along the walls and round the hulls, wooden piers, boats with character (fishing boat, rowing boat, small sailing boat, tug), a lighthouse and an island far out |
| Terrain and edge | `env-terrain.js` | cliffs and tunnel portals in the soft toy language; no edge of the world visible from any camera position inside `TOWN.camClamp` |
| Back row | `buildBackdrop` in `env-town.js` | the houses north of Rope Walk stand right behind the new buildings now: same family as `world/fillers.js`, seen as roofs, quieter than the places in front |
| Street life | `env-life.js`, the furniture in `env-kit.js` | lamps, benches, bins, post box, hydrant, cabinets, bikes, crates: new, few kinds, placed in small scenes (a fishmonger's boxes, a painter's ladder, a chess table) instead of sprinkled |

## Its own points
- **The layout stays**: roads, kerb lines, plots, pads, parking bays, crossings, `townSolids()`, `plotSolids()`, `QUAY_KEEP`, tunnel mouths. Nothing new where somebody walks, stops or drives (`src/game/roads.js`, `away.js`, `rescue.js` have the
  paths; the town gets traffic on all four roads later, and pedestrians on the pavements). Thin things may move, solid ones stay or go; if one goes, its box goes too, and you say so.
- **The test drive** (G5b) runs along `DRIVE.courses[].via` in `src/config.js`: keep 2.6 m free along these lines, else the game stops offering the course.
- **Two signs that contradict**: a lot shows "COMING SOON: RUST & GOLD" beside "FOR SALE". Keep only the for-sale sign; the gameplay sets its state.
- **Lamps**: the town has day light only. Lamps may glow softly, no light sources.
- **Later steps need places**: fishing at the quay (a spot with a rod holder and a bucket on the pier at x about 0), a start line for a time trial on Harbor St, a bowl and a cushion for a cat at the garage. Build the
  pier so that a person can stand at its end; do not build the rest.
- **Draw calls are the main thing here.** Town views have more than the old game (yard 74 against 58, quay 102). The world is chunked by 30 m, and new buildings brought their own meshes. Find out what the calls are and get every town view
  **under the old game's count** (the table in `../reports/world-main.md`; measure both with `src/models/world/tools/snap.js`, ports 5209 and 5210 / yours). Ideas: larger chunks for small layers, one material less, details without shadow, one atlas.
  Triangles at most 1.5x the old per view, shadow triangles no more than the old.
- Water and foam move on the GPU or with the texture offset as today: nothing per frame on the CPU.

**You own**: `src/models/env-*.js`, `src/models/environment.js`, new files in `src/models/world/` (streets, harbour, terrain ...), `world/plants.js` and `world/fillers.js`, your lines in `src/models/lab/registry.js`, TOWN.md 8. Old files become thin fronts or
go, whatever still imports them keeps its names (`grep -rn "env-kit" src`: `buildings-*`, `props-*` and previews use it). Another agent (`world-club`) works on `buildings-home.js` and new `world/vip-*.js` files at the same time: not yours.

## Already there
The first session (2026-12-25) only measured: `../progress/world-streets.md` has the draw calls and triangles of every town view, old and new, and a plan (one material for the whole town, two meshes per chunk). It is in commit e37aa22 on branch `mc/agent-world-2971029662677688`.

## Order
Plants and streets first (biggest gain), then lots, harbour, terrain, back row, street life. One part at a time: build, look from the game camera, check, commit. Hand off when your context says so; the parts are made for that.

## Check
`node tools/asset-check/run.mjs main`, `home`, `props`, `compare-old.mjs`, `tools/gameplay-check/run.mjs places wash paintAndFerry saves` and a build, side by side. Flicker: the bench's check on the merged ground, and a slow camera drive in the game
over every road. Walk and drive the whole ring once in the game, and one rescue. Pictures: the same eight places as `../img/streets-before.jpg`, old | new, 300 KB at most each, and a table of calls and triangles per view.
