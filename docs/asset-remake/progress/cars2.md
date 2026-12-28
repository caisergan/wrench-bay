# Progress: `cars2` (wash, paint-shop and restore states of the three new cars)

- [x] Town material `src/models/cars/kit-town.js`: dirt, water, gloss, new paint, stripes, wrapped trim, wear, per pixel
- [x] Foam `kit-foam.js`, paper and wheel bags `kit-mask.js`, the setters `kit-states.js`, wiring in `build.js`
- [x] Checks clean for sedan, sports, sports-gold; seen in the game: wash, paint booth, lift, tow
- [x] Pictures `docs/asset-remake/img/cars2-*.jpg`, report `docs/asset-remake/reports/cars2.md`

**For a new type**: nothing to write. Optional numbers in its spec: `stripeAt: [from, to]` (|x| of the stripes, default 0.06 to
0.17), `foamOn: [[half width, z from, z to, thickness]]` for parts above the shell that catch foam (a wing).
The glass-cleaning fans read `cabin.cols[0]` and `cols[1]`, so an open car needs its own answer there.

Tools: `tools/cars-test/states-sheet.js` (all states in one picture), `tools/cars-test/cost.js` (what they cost to draw).

Traps: parts that `details()` adds are marked `fit`; foam and window paper leave them out. `aSurf.w` says what a vertex is
(`paintByte` in `kit-mesh.js`): the shader depends on those numbers. The state views of the preview page are `?focus=states&st=foam`.
