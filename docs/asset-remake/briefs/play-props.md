# Role `play-props`: things to play with (diner, pumps, pit stop, fishing, time trial, cat)

Port 5219. Read `common.md` (all rules), `DESIGN.md`, `docs/gameplay-overhaul/briefs/gameplay-4.md` (how the diner, gas station and Quick-Fit will play) and `docs/gameplay-overhaul/ONLY-YOU.md` part C, then `src/models/critters.js`, `world/parts.js`, `world/sculpt.js`, `special/*`, `people/moves.js`, `lab/registry.js`.
You only build models and movements. The gameplay role builds the play itself later, in other files.

**You own**: new files in `src/models/play/*`, new movements in `src/models/people/acts-*.js` and `moves.js`, new outfits, a new set `play` in the lab, exports in `src/models/index.js`, your section in CONTRACTS.md. Small hooks in `world/gas.js` and `world/quickfit.js` as named below. **Nothing in `src/game`, `src/core`, `src/ui`, `src/config*`** (another agent works there).

**The feeling**: toys you want to pick up. Everything here is small and seen from high above: so one clear shape, one strong colour, 1.3 to 1.6 times life size where it must be read, details only where the camera sees them. Warm, handmade, a little funny, never cluttered. Real things: they stand, hang and stack as they would.

## First half: G4
1. **Dishes**: burger, pie, milkshake, each on its own small tray or plate, told apart at 430x932 from the game camera by outline alone; each also as eaten (empty plate, crumbs, empty glass). A **serving tray** for the player's hands with slots for up to 8 dishes that looks right with 1 and with 8 (`slots`, no dish hidden behind another more than half).
2. **Fuel hose**: nozzle and a hose that hangs naturally between two moving points (`set(from, to)`, no new geometry per frame), a rest on the pump; nozzle fits the player's and the attendant's hand (`handR`) and the tank flap of every car: say where the flap is per type, both sides reachable or tell which. Hooks in `gas.js`: `setDial(0..1)` for the dial of the giant pump on the roof, `setGlobe(on)`.
3. **Pit stop**: a loose wheel (the car's own rim where possible) that can be carried, rolled and leaned against something; a small rack with new tyres for levels 1 and 2, where `quickfit.js` has no tyre tower yet; a **big stopwatch board** for the wall (`setTime(s)`, `setRecord(s)`, `setBand('bronze'|'silver'|'gold')`, digits drawn on one canvas, redrawn at most 10 times a second); a chequered mat that lights up softly.
   Can a car stand on the lift with a wheel missing and the hub visible? If the car models do not offer it, add the smallest thing that does (`setWheel(i, on)`) and check all types.
4. **Outfits** if missing: diner cook and waitress, pump attendant, two Quick-Fit mechanics. **Movements** if missing: carry the big tray (walking), hold the nozzle in a car, wheel off and on low at the hub, throw the cap up and catch it, clap sitting (exists?), clear a table.

## Second half: G5c
5. **The garage cat.** The star of this list. One cat with a face that is readable from above: big head, ears, a tail that speaks. Three coats. States with soft passages: walk, trot (follows you), sit, lick a paw, stretch, rub along a leg, jump up to about 1.1 m and down, sleep curled on a bonnet (breathing, ear twitch), look up at you, eat from a bowl, brings a coin in its mouth. Collar with a small gold tag.
   A bowl (full, empty). Cats are quiet and a little proud: slow blink, no cartoon jumping about. Never through a car or a leg.
6. **Fishing**: rod with a tip that bends (`setBend(0..1)`), line and bobber (rest, dip, pull), ripples and a splash, a bucket, a small wooden rest for the rod at the quay. **14 catches**: nine fish that differ in shape and not only in colour, one rare golden one among them, and five odd things (boot, hubcap, bottle with a gem, old steering wheel, rubber duck). They hang on `sockets.handL` of `fishShow`. A **catch board** with 14 places: grey outline until caught.
7. **Time trial**: a start arch over one lane that lorries fit under and that throws no post into the way, a **ghost car** (one see-through colour of any car, no flicker, no inside visible, one draw call if possible), medals in bronze, silver, gold, a board for the best time in the same hand as the stopwatch.

## Its own rules
- Budgets: dish at most 260 triangles, tray 200, wheel 350, cat 1,400 and 2 draw calls, catch 250, boards 300. Everything shares the house material where it can. Nothing coplanar, no bars thinner than a pixel from the game camera, no gold gradients, boards in the style of the job bubbles (thin navy line, thin cream wall).
- Lab: set `play` with every piece, every state and a scene per game (`diner`, `pump`, `pit`, `cat`, `fishing`, `trial`) from the game camera.
- **The Mac is short of memory and disk (about 3 GB free).** Only the lab page, **never the whole game**, one tab, closed after each look; at most 2 Node processes; check `df -h /System/Volumes/Data` before every tab; below 1.5 GB stop with `STATUS: BLOCKED`.
- Commit after each number of the list. Hand off after the first half or at 55 % of your context, whichever comes first: the first half is needed first and is integrated on its own.

## Check
`tools/asset-check/run.mjs play people` without failures, `selftest.mjs`, `moves.mjs lift` still fine, all car types with `setWheel`, one build at the end. Pictures: `docs/asset-remake/img/play-*.jpg` (one per game, game camera and close up). A film of the cat, silent, under 4 MB: `/tmp/wb-assets/cat.mp4`.
