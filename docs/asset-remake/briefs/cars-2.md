# Role `cars2`: the wash, paint-shop and restore states of the three new cars

Port 5211. Read `common.md`, `../DESIGN.md` (sections 2, 3, 4), `../reports/cars.md`, then `src/models/cars/build.js`, `kit-skin.js`,
`kit-damage.js`, `kit-mesh.js`, `kit-mat.js`. In `src/models/cars/legacy.js` read only the setters named below: they define what
each state means. Callers: `src/game/wash.js`, `paint.js`, `rescue-scene.js`; grep for the setters.

**Why**: the sedan, the sports car and the gold VIP are new, but in the car wash and the paint shop nothing shows on them yet.
The user is still judging the style, so **no new car types in this task**: finish these three completely. What you build has to
work for every later type without per-type code, apart from a few numbers.

**You own**: `src/models/cars.js`, `src/models/cars/*` (not `legacy.js`), `src/models/leak.js`, `src/models/preview-cars.*`,
`docs/asset-remake/tools/cars-test/*`.

## Deliverables, all following the curved body
1. `setDirt(k)`: road dirt that is strongest low on the flanks, behind the wheels, on the bumpers and the rear; dust on top at high k.
2. `setFoam(k)`: thick soft foam that covers the roof, hood and flanks, sags and slides off while it is rinsed; never into a wheel arch.
3. `setWet(on)`: a wet shine and running drops, then dry; world-space drips as today.
4. `setMasked(on)`: paper and tape over glass, lamps, trim and wheels, as a paint shop does it.
5. `setColor(hex, k)`: the new paint sweeps over the car with k (0..1), as today; doors, hood, mirrors included. `setStripe(hex)`.
6. `setGloss([front, right, back, left])`: from dull to mirror finish per side, with today's glints.
7. `setRestore(stage)`: 0 wreck, 1 patched, 2 painted, 3 show car, for these three at least plausible (the classics that really use
   it come later). Combinations stay right: dirty and damaged, foamed with a flat tyre, masked with the hood shut, towed and dirty.

## Limits
Budgets of DESIGN.md also with the states on (a state may add at most 2 draw calls and 1,500 triangles; nothing at rest). No new
material per car: colours that differ per car go into vertex colours or shared, cached materials. No allocation per frame.
No coplanar layers: use the offsets of the surface sampler.

## Check
`node tools/asset-check/run.mjs --type sedan,sports` and `docs/asset-remake/tools/cars-test/run.sh sedan sports` (side by side), all
clean; then the full runs once at the end. Look at every state close up and at the game camera, in motion too (foam sliding,
the paint sweep). Then in the game (`?autoplay&save=cars2`): send a sedan and a sports car through the car wash and through a spray booth,
and drive, lift and tow the sports car, which nobody has done yet. Pictures: `docs/asset-remake/img/cars2-*.jpg`, 200 KB each at most.
