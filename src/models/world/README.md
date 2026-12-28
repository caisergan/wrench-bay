# World kit

Everything static in the remake is built with this: soft rounded shapes, light baked into vertex colours, few draw calls.
See it: `/src/models/lab.html?set=props&id=kit-walls` (also `kit-roofs`, `kit-openings`, `kit-fittings`, `kit-stuff`, `kit-plants`,
`kit-ground`; all small props at once: `props-sheet`; effects: `fx`; the real things: `garage`, `lift`, `lift-up`, `station-tire`, `station-oil`, `part-tire`, `part-oil`, `cash`). Code of these boards: `gallery.js`, the shortest way to learn the calls.

## How a building is made
```js
const k = new Sculpt({ shades: outdoors() });   // solid, casts shadows
const n = new Sculpt({ shades: outdoors() });   // detail, casts none
const g = new Sculpt();                         // glows
const sheet = new SignSheet(1024, 512);         // drawn faces
k.at(0, 0, 3, 0, () => core(k, { x0: -4, x1: 4, y1: 3, c: TONE.navy }));   // wall frame: x along the wall, faces +z
n.at(0, 0, 3, 0, () => { brickWall(n, { x0: -4, x1: 4, y1: 3 }); windowSet(n, { x: 1, y: 1 }); });
k.build(group); n.build(group, softMat, { cast: false }); g.build(group, glowMat, { cast: false, receive: false }); sheet.build(group);
```
One mesh per layer, however much is on it. `new Sculpt({ chunk: 30 })` splits by 30 m world squares, for streets.
Build each building around its own origin. `garage.js` and `garage-hall.js` are the worked example.

| File | What |
|---|---|
| `sculpt.js` | `Sculpt`: `box cyl lathe drum ball extrude tube curtain mould sheet flat`, placing (`at push pop`), `shaded`, `build`, `geometry()` for cached props; `softMat` |
| `outline.js` | 2D outlines with rounded corners (`outline rectPts ringPts`), `roundPath` for 3D lines |
| `shade.js` | baked light: `ground undersides under corner contact lamp drift outdoors` |
| `color.js` | `TONE` (the palette), `mix darker lighter css pick` |
| `walls.js` | `plasterWall brickWall tileWall ribbedWall boardWall battenWall`, `core`, trims `plinth band coping cornice pilaster quoins` |
| `roofs.js` | `flatRoof tileRoof seamRoof`, `skylight roofVent whirlyVent acUnit hatch chimney` |
| `openings.js` | `windowSet doorSet shopfront rollerDoor awning canopy pane`: they sit on the wall, no holes needed |
| `fittings.js` | `domeLamp globeLamp bulkheadLamp gutter downpipe pipeRun signBoard wrench`, `gearPts` |
| `stuff.js` | `tyre tyreStack oilDrum carton crate shelfUnit toolChest workBench hoseReel extinguisher cone compressor pallet bench litterBin parasolTable`, `castRound castBox` |
| `plants.js` | `tree pine bush hedge planter flowers tuft`: another seed (or place) = another plant; `castPlant` = its cheap shadow |
| `ground.js` | `floorSheet` (one painted floor, a `Painter` in metres; `parts` = only these rectangles of it), `groundMat(kind)` (tiling: concrete asphalt paving timber lawn) |
| `garage.js` | the garage lot: `garage-hall.js` (walls), `garage-floor.js`, `garage-lot.js` (forecourt, lanes, patio, planting, crew corner), `clock.js` |
| `lift.js` `stations.js` `stations-more.js` `parts.js` | `createLift`; `kitStation` (all five); `kitPart` (all, with `spray:*`), `createCashStack`; helpers for props: `shape` (cached geometry), `solid`, `prop(key, draw, cast)`, `battery paintTin boltPts dropPts` |
| `pads.js` `extras.js` | buy pad, upgrade pad, zone ring, slab of the floor mats; scrap bin, coffee cart, billboard, valet stand, tool cabinet |
| `town-props.js` `site.js` `rescue.js` | for-sale sign, hoarding, boom gate, chain, bay, drop ring, golden wrench, tip tray, coins, safe, crew table, bus stop; construction site; warning triangle, tow zone, phone |
| `sprites.js` `effects.js` `puddle.js` | the particle texture and its one mesh; poof, sparks, confetti, mist, foam, sparkle, dust, splash, rain (`fx.js` ties them to the engine); oil spots and drops for `leak.js` |
| `home-kit.js` | for whole buildings: `stamp` (static part, built once per look, later calls are cheap copies), `part` / `piece` (moving parts), `clearMat` (glass), `Jets` + `jetMat` (sprays that fade out), `LAMP` |
| `wash.js` `wash-kiosk.js` `wash-roof.js` | car wash with its arches, brushes, curtain, roller, blower; pay terminal; the line the top roller rides on, measured from the car's body |
| `paint-hall.js` `paint-lab.js` `paint-yard.js` | Spray Bay: shell, floors, signs, solids; colour lab, painters' corner, waiting shelter; stacks and plant yard |
| `booth.js` `booth-doors.js` `paint-tank.js` `paint-feed.js` | spray booth (the user approved how its doors move: leave the kinematics alone), paint tank, feed rack |
| `lounge.js` | lounge annex, both levels |
| `tow-shed.js` | tow shed, three levels: curved glass on two hoops, hoist, dispatch desk, mast |
| `vip-hall.js` `vip-bar.js` `vip-cabinet.js` `vip-props.js` | Platinum Club: hall and forecourt on one painted floor (sunburst from the turntable), bar, premium cabinet, carpet, photo wall, host's desk, polish trolley; `vip-kit.js` = its colours, mark, sofa and rope; `vip-places.js` = where everything stands |
| `turntable.js` | round deck (one painted disc) with a ring of lamps |
| `depot.js` `academy.js` | Main Street: parts depot, school; big idea on the roof, an open room on the street side |
| `diner.js` | five levels: chrome railway diner (`loaf`, `hoop`), giant cup with steam, terrace, neon, second car, roof terrace |
| `gas.js` | five levels: kiosk with a giant fuel pump on its roof, glass canopy on the pump island, car wash bay, chargers; `gasSolids(level)` = boxes for the game, not used yet |
| `quickfit.js` | five levels: workshop with an open tool room and a winged tyre on the roof, flat lifts (`LIFT_DECK` + `liftHeight(i)` = where a car stands), sparks, tyre tower, glass roof (`glassRoof` in `home-kit.js`); `quickfitSolids(level)` |
| `ferry-terminal.js` | ticket house with a lighthouse and a real clock, glass waiting roof, barrier (`setOpen`) |
| `fillers.js` | houses between the places: six shops with their trade as a giant thing on the roof, four family houses; two meshes a block |
| `town-kit.js` | the static town in one material: `TownSculpt` (a Sculpt that also carries textures: `kind`, `area`, `glow`, `line`, `frame`, `letters`, `face`), `sheet.cell` for signs, `townLayers` / `buildLayers`, `SwaySculpt` for what bobs or turns |
| `streets.js` `keep.js` | roads, kerbs, pavements, markings, ground of the plots, heights `Y`, tones `INK`; what must stay free, solid boxes |
| `street-props.js` `street-life.js` | lamps, benches, bins, trees in grates, drums, pallets, bicycles ... (light versions, `crate` and `oilDrum` too); where they stand |
| `terrain.js` `harbour.js` `boats.js` `water.js` | hills, cliffs, tunnels, quay; piers, hut, islands; tug, fishing, sailing and rowing boat; the sea (one mesh, foam from a picture of distances) |
| `lots.js` `backdrop.js` | empty plots, each with its own idea; garden wall, Rope Walk, back row, cottages |
| `showroom.js` | Bay Classics: a giant car's face as the sign, collection wall (one canvas, redrawn by `setCollection`), painted floor with carpet and sunbursts, desk made of a car's front |
| `junkyard.js` | salvage yard: gantry crane that moves one car body between two stacks, `hulk` (old car body), `bale` (pressed car), fence of car doors, caravan office; the stands are paint |
| `signs.js` | `SignSheet`, `lettering`, `drawTyre drawDrop drawWrench` |

## Rules that keep it good
- **Round edges cost one segment.** The edge shares the normals of its flat neighbours. Use `n: 2` only for big radii.
- **Leave out what nobody sees**: `open: 'y'` (bottom), `'z'` (against a wall).
- **Few shadow casters.** The shadow pass costs more than the picture. Draw details in `n` and hide a plain `castBox` / `castRound`
  inside them in `k`. The hall draws 24,000 triangles and casts 1,800.
  A prop of its own does the same with one extra mesh (`castGeo` in `lift.js`, `CAST` in `stations.js`). Casters must lie 4 mm or more inside,
  and never bridge the gap between two things: they are drawn too and show up as black blocks.
- **Gradients need vertices**: long walls want `step` and several `ys`, floors `nx` / `nz`. A shade works on positions of the sculpt,
  not of the moved frame. `corner` darkens the wall it lies on completely: limit it with `from` / `to`.
- **Nothing flush.** 4 mm between colours, 5 to 6 cm to clear the ribs of a `ribbedWall` (windows, boards), no pattern under 3 cm.
- **Prints without an edge**: labels and emblems are single flat outlines (`print` in `parts.js`), 5 mm in front of the face.
- **Effects** are sprites: a new one is a function in `effects.js` (spawn, speed, life, size), never a mesh of its own.
- **Painted floors before geometry**: lines, numbers and soft shadows in a `floorSheet` are free and cannot flicker.
- Seen from above, frames and sills of side walls look like combs: give them a quiet colour (`FRAME` in `garage-hall.js`).

## Checks
```
node tools/asset-check/run.mjs props              # flicker, broken faces, budgets, leaks
# tools/shots.mjs + snap.js: same-view pictures and cost of the running game; lift-view.js: any car on a lift
node tools/asset-check/run.mjs home               # the home block: budgets are the old costs x 1.5 (table in lab/home.js)
node tools/asset-check/run.mjs main               # Main Street (table in lab/main.js)
node tools/asset-check/run.mjs ground             # the static town in strips of 20 m: flicker between its layers (lab/ground.js)
node src/models/world/tools/cost.mjs [name]       # triangles, draw calls, shadow of the home block, old against new
node tools/asset-check/run.mjs club               # the Platinum Club (table in lab/club.js)
node src/models/world/tools/vip-plan.mjs [out.svg]  # its cars, walkways and pads against its furniture; club-view.js = pictures of the whole club without the game
node src/models/world/tools/wash-roller.mjs       # top roller against every car type: never inside, touching on the way
node src/models/world/tools/compare-old.mjs       # solids, prop sizes and API against the old game: must say "all identical"
```
