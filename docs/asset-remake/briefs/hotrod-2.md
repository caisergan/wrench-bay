# Role `hotrod`, second session: the flames as fiery as the showcase

Port 5211. Read `common.md`, `hotrod.md` (the first brief, its rules stay), `../reports/hotrod.md`, `src/models/cars/kit-fire.js`, `kit-rod.js`. Reference: `../img/hotrod-reference.jpg` and the running showcase http://localhost:5230/#hotrod (the user's own, read-only; look with your own tab, silent, close it after).

**Why**: the user showed that car and asked for it "böyle ateşli" in our style. The shape is right. What your predecessor called weaker himself is what is left:
1. **The flames fork.** Today each is one smooth tongue. Wanted: a body that splits into two or three points of different length, the points lick, one tears off and dies as a drop; near the pipe tight and pale yellow, orange in the middle, a red-orange rim. Still our look: solid, soft-edged toy shapes, two or three nested shells, no pixels, no transparency soup, no additive glow.
2. **Four flames stay four.** The pipes of a side differ in length, angle and time, so that you can count them from the game camera in a full `rev()`. Behind each other they may overlap, never melt into one lump.
3. **The show grows and breathes**: a blip = a quick lick on two pipes, then all eight, the longest at the back, about 0.6 to 0.75 m, then two pops with a small round puff. It must read as fire at 90 px car length on bright concrete, on asphalt and on the club's dark floor.
4. **Paint flames sharper**: pointed licks with S-curves, a crisp thin pale line, clear on every one of the ten body colours; lime and yellow bodies get a set that contrasts (today the weakest). Roof and fenders carry them for the game camera.
5. **The lamps give light** when it burns or at night: a painted soft cone on the ground in front, like the glow beside the pipes. No light source.

**You own**: `kit-fire.js`, the flame and paint parts of `kit-rod.js`, `types/hotrod.js`; the menu picture and the picture on the collection wall after that. Other cars stay identical (`fingerprint.mjs`). Nothing in `src/game`.
**Budget**: 7,000 triangles at rest as today, while it burns up to 8,200 for the moment, one extra draw call for the fire, nothing allocated per frame. When it burns stays exactly as it is (`rod-when.mjs`, 19 situations), and so do `onFlame` and `rev`.

**Work like this**: reference and ours side by side at the same size and angle, three rounds: close, 3/4 from the game camera's angle, and at 90 px. Write down what is still weaker after each round, fix the biggest. Only the lab page while you work; one look in the game at the end.
**Check**: bench for `hotrod` and the classics, `fingerprint.mjs`, `rod-when.mjs "$PWD"`, `tarp`, `wash-roller`, `gameplay-check projectHotrod`, one build. Pictures: `../img/hotrod-fire-2.jpg` (reference, before, now; close and game size), ten body colours in one sheet `../img/hotrod-paint-2.jpg`. A silent film of 10 to 15 s under 4 MB: `/tmp/wb-assets/hotrod2.mp4`. Report: add a section to `reports/hotrod.md`.
