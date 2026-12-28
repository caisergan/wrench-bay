# Role `cars`, task 1: the car kit and two pilot cars

Port 5211. Read `common.md`, `../DESIGN.md` (sections 2, 3, 4), then `src/models/cars.js` in full (it documents what every
state means), `leak.js`, `voxel.js`, `preview-cars.js`, CONTRACTS.md on `createCar`, and how gameplay uses cars:
`src/game/cars.js`, `lifts.js`, `towing.js`, `paint.js`, `wash.js`, `rescue-scene.js`, `player.js`.

**Why**: the user wants every vehicle remade from scratch with a much higher level of design. This task sets the style and the
machinery for all 21 types. The user judges the two pilot cars before the rest is built, so their looks matter most.

**You own**: `src/models/cars.js`, new `src/models/cars/*`, `src/models/leak.js`, `src/models/preview-cars.*`. Nothing else.

## Deliverables
1. **Split without changing behaviour**: move today's implementation to `src/models/cars/legacy.js`; `src/models/cars.js`
   becomes a thin facade with exactly today's exports. `createCar(look)` uses the new builder for the types that are done and
   the legacy one for the others. So the game always runs, and later tasks add types one file at a time
   (`src/models/cars/types/<id>.js`, a declarative spec plus its own details).
2. **Kit** (`src/models/cars/kit*.js`), meant for all types and for the tow truck and traffic later:
   - body surfaces lofted from a side profile and cross-sections (shoulder line, tumblehome, wheel arches with flared lips,
     curved hood, roof and windshield), smooth normals with creases where the design has an edge, soft edge rounds;
   - glass set into the body, with a painted sky gradient or reflection streak (opaque; real transparency only for the open
     cars' windshields), lamps with depth, grille, bumpers, mirrors, handles, wipers, plates (invented text), exhausts;
   - wheels: rounded tyre shoulders, tread that reads as rubber and does not shimmer, several rim designs, brake disc;
   - one shared glossy paint material: cheap on an iPhone (e.g. a small generated environment map on a Lambert or Phong
     material; no per-car materials, no transmission). Dark, light and gold paint must all look right under the game's light;
   - a **surface sampler**: overlays (damage, dirt, foam, stripe, masking, wet, gloss) have to follow curved bodies, so give
     them offset shells or patches taken from the body surface. Design it now for all states, even those built in task 2;
   - low-poly shadow casters if the budget needs them.
3. **Pilot cars, complete in looks**: `sedan` (the everyday car: friendly three-box saloon) and `sports` (low, wide, coupe
   roof, stripes, spoiler) plus the gold VIP version with its star or crown. Same footprint, axles and wheel sizes as today.
4. **States for the two pilots, now**: `setProblems` with all five problems (tyre stories flat / spare / worn with the
   squash at the floor and the settling body, oil via `leak.js`, battery with hood, prop rod, engine bay, warning lamp and
   zaps, engine smoke, paint damage as real scratches, dents and primer on the curved panels), `setTyreStory`, `setShine`,
   `setTowed`, `setHazard`. The engine bay is worth a look: the hood stands open often.
   The town states (`setColor` sweep, `setStripe`, `setMasked`, `setDirt`, `setFoam`, `setWet`, `setGloss`, `setRestore`)
   come in task 2: until then they exist on the pilots, do the simplest correct thing (`setColor` really recolours) and never
   throw. List exactly what is missing.
5. **Motion** (DESIGN.md section 4), for new cars: steering front wheels from the yaw change, pitch, roll, settle, brake and
   reversing lights, engine idle, `setDoor` both sides with a real interior, `doorSpot`, `seatSpot`, `setDriver`. Watch the
   edge cases: cars are teleported and tweened onto lifts, turned by hand on spawn, updated only while near the camera (big
   dt gaps), reversed, towed, raised to y = 0.9: none of that may cause a kick, a spin or jitter. Tyres stay clear of the
   arches at full steering lock and when flat.
6. `preview-cars` keeps working for old and new types. Another agent builds a bigger lab page (`src/models/lab.*`): not yours.

## Check
Run the scripts in `docs/town-agents/tools/cars-test/` that apply (adapt copies under `docs/asset-remake/tools/` if the file
split breaks a path; do not weaken them), measure triangles, draw calls and shadow triangles against the budgets, and scan for
coplanar overlapping faces. Then play in the game (`?autoplay&save=cars`): arrival lane, driving yourself, lift up and down,
each repair, reversing out, towing. Save screenshots of the pilots (close three-quarter view, side, game camera; next to
the old ones from port 5209) as compressed JPGs under `docs/asset-remake/img/cars-*.jpg`, 200 KB each at most.

Judge honestly: if a pilot looks like a melted box, too realistic for the diorama, or worse than the old one at the game
camera, redo it. Work order: split, kit with a bare sedan, look at it, refine the looks, sports, states, motion.
