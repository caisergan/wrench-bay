STATUS: DONE

# world-streets: streets, ground, lots, harbour, terrain, back row, plants, street life

Branch `mc/agent-world-2971029662677688`, not pushed. All seven parts of the brief are built and looked at in the game. Pictures (old | new): `docs/asset-remake/img/streets-1.jpg` to `streets-4.jpg`
(the eight places of `streets-before.jpg`), `streets-harbour.jpg` (new only: tug, lighthouse island, second pier, north-west corner). Two views still have too many triangles, see the table.

## Built
- **One material for the whole static town** (`world/town-kit.js`): textures and drawn signs are layers of one texture array; two layers of meshes, with shadow (squares of 30 m) and without (20 m). This is where the draw calls went.
- **Streets**: calm asphalt, round corners, kerbs that drop at every driveway and crossing, slabs 0.6 m, knobbly slabs at crossings, stone setts in the lanes and where vehicles cross. Stop lines on the side the cars
  come from, give-way teeth, lane arrows after junctions and allowed turns before them, thin bay frames with a small blue P. Gone: cracks, stains, edge lines, SLOW, SERVICE LANE, yellow lines, painted humps, yellow corner marks.
- **Lots**, each with its own idea: a fan of colours (Spray Bay), an old garden with stepping stones (club), a tea-room floor (lounge), a pocket car park with a puddle (wash), a truck under a tarpaulin (tow), pump islands
  as flower beds (gas), tyre towers (Quick-Fit), a car that became a flower bed (yard), chequered floor with counter and booth (diner), white bays round a compass star (showroom), goods in rows (depot), a pegged-out school. No "coming soon" boards.
- **Harbour**: sea in one mesh, from shallow to deep, soft foam along everything that stands in it; stone quay, two timber piers, pontoon, harbour master's hut, bait stall, tug, fishing, sailing and rowing boats, an island with a lighthouse and one
  with pines. The camera never sees further south than about z = 28, so "far out" is z = 25 to 26. The first pier has a free end.
- **Terrain, back row, street life**: moulded hills, layered rock walls, arched tunnel portals; Rope Walk with quiet shingle-roofed houses and seven cottages; lanterns, lamps, trees in grates, a painter's corner, bin shed, chess table, bicycles.
- All `env-*.js` files and the `preview-dress` page are gone; `environment.js` only puts the parts together. TOWN.md 8 and the kit's README describe the new state.

## Cost of the world alone (every lot empty, 430 x 932): picture calls, triangles; shadow calls, triangles
| View | Old game | Now | | View | Old game | Now |
|---|---|---|---|---|---|---|
| paintlot | 42, 49578; 55, 80216 | 24, 45921; 40, 21392 | | west | 50, 50152; 28, 52048 | 27, 53526; 21, 16882 |
| **quay** | 92, 51674; 91, 103944 | 80, **84507**; 72, 27337 | | nw | 34, 39798; 18, 51052 | 19, 32117; 15, 13385 |
| viplot | 48, 50798; 61, 72304 | 22, 52563; 44, 19191 | | ne | 30, 30156; 21, 52996 | 18, 29927; 17, 14543 |
| east | 57, 49054; 37, 54404 | 33, 57296; 28, 18667 | | sw | 49, 42698; 24, 49512 | 24, 35978; 16, 15496 |
| park | 60, 72174; 93, 105596 | 36, 79807; 73, 26890 | | se | 61, 46484; 29, 51340 | 33, 48565; 20, 14646 |
| junklot | 48, 70538; 39, 77380 | 29, 61043; 35, 22926 | | lane | 123, 77162; 92, 110008 | 99, 95112; 78, 30571 |
| showlot | 48, 58358; 51, 84824 | 27, 53273; 42, 23452 | | lanew | 48, 70706; 60, 86484 | 33, 64026; 53, 26104 |
| academy | 46, 38010; 61, 94068 | 27, 30781; 51, 22284 | | dinerlot | 68, 57086; 84, 109312 | 40, 65031; 74, 29032 |
| | | | | **pier** | 69, 43948; 83, 97768 | 60, **73754**; 68, 25989 |

- Draw calls and shadow triangles are under the old game in all 17 views.
- **Not met**: triangles at quay (1.63x) and pier (1.68x) are over the 1.5x limit. In the quay view about 55,000 of 84,500 belong to the approved garage and its lifts and stations (hall 20,500, forecourt 7,000), which I did not touch.
- Not measured: the same table with every place bought (save B in the progress file).

## Checks
- `run.mjs ground`: new set, the merged town in six strips of 20 m: 0 failures (it found about 40 places where colours lay on each other; all fixed). `main`, `home`, `props`: 0 failures, warnings only.
- `gameplay-check places wash paintAndFerry saves`: 133 ok. `driveCourses driveRules dispatcher atTheWheel`: 25 ok. Production build works.
- `compare-old.mjs` says DIFF for `townSolids`, on purpose: **six boxes behind the home block are gone** (drums at x -40, -20.7, 16.1, 20.1, bins at 29.7, a skip at 33.5, all z about -13.4). Every other box and all `plotSolids` are the same.
- In the running game, by script: the whole ring driven in the tow truck without getting stuck; one rescue at h1 from the hook to the drop zone.

## Not verified
- Nothing on an iPhone. The wide browser view was not looked at, so I do not know whether an edge of the world shows there; the four corners of `camClamp` in the phone frame are clean.
- I drove the ring but did not walk it on foot. Flicker was checked by the bench, not by watching a slow camera drive.
- The strip check compares colours of vertices and does not know the textures.

## Decisions and assumptions
- The old bus box on Main Street was painted at x 54.5; the config has the stop at 9.5, so it is there now.
- All boats are moored, so their sails are stowed. Rescue kerbs are no longer painted (TOWN.md allowed it, but did not ask for it).
- `config.js`, `soundscape.js` and `town.js` (game) changed in one comment each: they named deleted files.

## For others
- `fillers.js` still brings its own two meshes a block. Moving it into the shared layers would save up to eight calls.
- Gas station and Quick-Fit still need their solids in `town.js` (`reports/world-main.md`).
