# Role `world`, task 1: the world kit and the garage as the pilot

Port 5214. Read `common.md`, `../DESIGN.md` (sections 2, 3, 6), then `src/models/environment.js`, `env-kit.js`, `voxel.js`,
`props.js`, `props-town.js` (shared helpers), `mats.js`, `mat-face.js`; CONTRACTS.md on the models API and `buildEnvironment`;
`src/config.js` `LAYOUT`; `docs/performance.md`; `docs/pickup-redesign/` and `docs/pad-redesign/` (decided designs of mats and pads).

**Why**: the user wants the whole world remade from scratch in a richer style. The garage is where they spend most of the game,
so it is the pilot. They judge it before the other buildings and streets follow.

**Session plan**: this is two or three sessions of work. Hand off after the kit with the hall, and again after the lot.

**You own**: `src/models/environment.js`, new `src/models/world/*`, `src/models/props.js`, `src/models/preview.*`,
`src/models/preview-dress.*`. Read-only: every other `env-*.js`, `buildings-*.js`, `props-town.js`, cars, people.

## Deliverables
1. **Kit** in `src/models/world/` (small files), used later for every building, prop and street:
   - rounded boxes and extrusions with real bevels (few segments: the budget is tight), lathed and swept shapes, smooth normals
     with creases, still merged into chunked, vertex-coloured meshes like `ChunkBuilder`;
   - baked shading in the vertex colours: a gradient towards the ground, under eaves, in inner corners;
   - building parts: wall systems (plaster, brick, corrugated metal, timber boards) with wide readable relief, roofs (tile rows,
     standing seam, flat with parapet, skylights, vents, AC units), window and door sets, awnings, gutters, signs, lamps;
   - plants: soft rounded trees, bushes, hedges, planters, flowers; variants without visible repetition;
   - ground materials: calm, real-scale concrete, asphalt, paving, timber, without visible tiling.
   Write a short `src/models/world/README.md`: what is there and how to use it, for the agents who come after you.
2. **The garage lot, finished**: hall walls, trim, "WRENCH BAY" sign, wall decor, lamps, hall floor with bay markings and
   hazard line, forecourt with drop-off and exit lanes, patio and planters. The front stays open, as in CONTRACTS.md.
3. **Props of the pilot**: `createLift` (posts, arms, pads under the sills, beacon; it must look able to carry a car),
   `createPartStation('tire')` and `('oil')`, `createPart('tire')` and `('oil')`, `createCashStack`. Everything else in
   `props.js` stays as it is for now, but must not look broken next to the new parts.
4. Streets and buildings around the lot stay old for now: make the border between new and old look clean.

## Check
- A script that compares `townSolids()` and every prop's solids and sizes with the old game (port 5209): identical.
- Draw calls, triangles and shadow triangles of the garage view and of 4 other views, against the old game, same save.
- No coplanar overlaps, no patterns under 3 cm (add a `props` set to `src/models/lab/registry.js`, see `tools/asset-check/README.md`; you may edit that one file, one entry only).
- Play in the game (`?autoplay&save=world`) from an early garage and a late one: walk, drive in, lift up and down, pick up parts,
  collect cash. Parts, mats, cars and people must stand out better than before, not worse.
Save screenshots (old and new side by side, at the game camera, and two close-ups) under `docs/asset-remake/img/world-*.jpg`,
200 KB each at most. Judge honestly: if it reads busier or darker than the old garage on a phone, simplify.
