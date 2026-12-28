# Role `lab`: the test bench and the automatic checks

Port 5213. Read `common.md`, `../DESIGN.md`, then `src/models/preview-cars.js`, `preview-people.js`, `preview-vehicles.js`,
`docs/town-agents/tools/cars-test/*.mjs` (models run in plain Node: reuse these ideas), `src/models/voxel.js`.

**Why**: two other agents are rebuilding cars and people right now, more follow. They and the lead need one page to judge
every asset and one command that catches mistakes. You build no models and change no model code.

**You own**: `src/models/lab.html`, `src/models/lab.js` (+ `src/models/lab/*` if you split it), `tools/asset-check/*`.
Do not touch anything else (`src/models/cars*`, `characters*`, `people/`, `cars/` belong to the other agents).

## Deliverables
1. **Lab page** `/src/models/lab.html`, all state in the URL so a link reproduces a view:
   - `set=cars|town|vip|classics|people|staff|customers|peds|vehicles`, `id=<one asset>`, `color=<hex>`.
   - `cam=close` (orbit with the mouse, turntable switch), `cam=game` (exactly the game's camera: fov 44, `CAMERA_OFFSET`,
     look-at, tone mapping, lights and shadow settings copied from `src/core/engine.js`; portrait), `cam=side|front|top`.
   - Cars: switches for every state of the API (each problem and tyre story, dirt, foam, wet, mask, stripe, gloss, hazard,
     towed, restore 0-3, shine) and, when the car has them, the new ones (`setDoor`, `setDriver`), found by feature test.
     A drive mode: straight with braking, a figure of eight, reverse, with a speed slider.
   - People: every state of the API, the new `setActivity` / `play` names found by feature test (expect
     `createCharacter.ACTIVITIES` / `.ONE_SHOTS` arrays on the function, cope without them), a walk mode over a 0.5 m floor
     grid at a given m/s so sliding feet show, a carried stack of parts.
   - Time controls: pause, step one frame, 0.25x.
   - **Before / after**: `ab=1` shows the same view twice side by side, left the old game's models, right this tree's. The
     old game is served at http://127.0.0.1:5209 from the worktree
     `/Users/egeayyildiz/Desktop/personal-projects/wrench-bay-worktrees/asset-baseline`; Vite allows module imports between
     localhost ports. Find the most robust way (two iframes with a synced query is fine: you may copy your lab files,
     uncommitted, into that worktree's `src/models/`, and only those). Triangles, draw calls and shadow triangles shown per side.
2. **Checks** `node tools/asset-check/run.mjs [cars|people|vehicles] [--type id] [--json]`: runs in Node without a browser,
   exits 1 on a failure, prints one readable line per finding. Each check is its own small module:
   - **api**: every property and method the old `createCar` / `createCharacter` / vehicle factories return still exists, with
     the same type; `dims` within 2 cm of the old values. Store the old values in `tools/asset-check/baseline.json`,
     generated from the baseline worktree by a script you keep.
   - **budget**: triangles, draw calls at rest, shadow triangles against the table in DESIGN.md section 3.
   - **fit**: every car in every state inside 1.5 x 2.8 m (doors shut), nothing below the floor, people within 0.35 m radius
     while idle and not taller than 1.75 m without a hat.
   - **coplanar**: overlapping faces of different colour in the same plane (within 3 mm, same facing, overlap area above
     1 cm2), visible from above or from a side, across all meshes of an asset at rest. This is what causes flicker.
   - **mesh**: NaN, zero-area triangles, inside-out faces (against the closest shell, best effort: warn, do not fail),
     missing colours or normals.
   - **tyres**: nothing enters a tyre, also with the front wheels steered to both limits (extend `tyre-clearance.mjs`).
   - **motion**: 20 s of simulated driving / walking / every activity at 60 and 30 fps and with dt = 0 and dt = 0.25: no NaN,
     no jumps (a bone or part that moves further in one frame than a sane limit), feet not below the floor, foot slide while
     walking (planted foot speed against the ground, in cm/s), hands within 3 cm of a tool's grip where a tool is held.
   - **leaks**: create, use and drop 200 random assets: the number of cached geometries and materials levels off, and no
     per-frame allocation of geometries, materials or meshes.
   The old models must run through every check (some will fail budgets or slides: that is fine, record it as the baseline
   result in the report). Prove that each check can fail: a small self-test per check with a broken fixture.
3. `tools/asset-check/README.md`: how to run, what each check means, how to add a type. Short.

The `cars` and `people` agents publish work while you build; do not wait for it. Make everything run on the old models first.
