# Role `hotrod`: the Flame Rod gets its fire

Port 5211. Read `common.md`, `../DESIGN.md` (sections 2 to 4), `../reports/cars-classics.md`, `src/models/cars/types/hotrod.js`, `kit-classic.js`, `kit-motion.js`, `kit-states.js`, `build.js`.

**Why**: the user has a showcase of this car in pixel-art style (`../img/hotrod-reference.jpg`, made in another project of theirs, `/Users/egeayyildiz/Desktop/personal-projects/wrench-bay-hibit/src/flat/hotrod/`, read-only) and wants it in the game: **not in that style, in the game's own**, "böyle ateşli" (this fiery).
Today's car (`../img/classics-hotrod.jpg`) is the tame version of it: the engine sits sunk in a box, the pipes are three thin bent wires, the flames are small stickers, and nothing ever burns. Take the *attitude* of the showcase, no pixels, no dithering, no black outlines: soft toy forms, baked light, the game's paint.

## The shape (show car, stage 3)
- **The engine is the hero.** No hood sides: a wide V8 stands free between grille and windshield, ribbed chrome valve covers left and right, red plug leads, a ribbed blower with belt and pulley, on top a **big red scoop with three round intakes**, higher than the cowl. From the game camera (29 m up) scoop + blower + covers must read as "engine" at 90 px car length: exaggerate them by a
  quarter against the showcase if needed. The driver still sees the road beside it.
- **Four short fat pipes on each side**, swept up and back, open ends with a burnt-gold tip. They are where the fire comes from.
- Tall chrome grille shell with upright bars and a small golden wrench as the radiator cap; big round lamps on a bar; spun tank between the frame horns; drop axle and thin rods, small front wheels standing free, **fat rear tyres** with whitewalls and orange five-spoke wheels under bobbed fenders; ribbed steps; louvres in the trunk lid; plate without a real place.
- **Flame paint with force**: a field of yellow from the front of the cab, long licks back over door, roof and fenders, orange inside, a thin pale line round them. The roof and the fenders carry it for the game camera. It follows the body colour as today (red car: yellow and cream flames), and all ten body colours must look right.
- It stays inside the car box with today's axles, radii, seat, door, lift pads, battery place and `dims` (2 cm), as DESIGN.md 3 says: the lift, booth, wash, tow hook and tarp depend on it. If the scoop gets higher than today's (1.15 m), check the wash roller, the tarp, the spray booth and the bag over the intake.
- Stages 0 to 2 follow the new shape and keep their stories (young tree in the engine, ghost flames; grey with a red door; one colour with the plain filter, straight short pipes without gold). Each stage must be told apart from above.

## The fire
Real flames from the eight pipes: toy-like, solid and glowing, each a small tongue of two nested shells (orange outside, pale yellow inside) that is born at the pipe, stretches back and up, wobbles and tears off at the tip; a few sparks; a warm light on the scoop, cab side and the ground beside the car (painted glow, no light source). About 0.35 to 0.6 m long at full
throttle, so that they read from the game camera; different in length and time from pipe to pipe, never blinking in step.
- **When** (real-world logic, the user is strict): engine running and **gas given**: a crackle at the start of the engine, a burst when it pulls away or accelerates hard, one or two pops when the gas is lifted at speed, a full show for `rev()`. Idling: heat shimmer and now and then a tiny blue lick, nothing more. Never: engine off, wreck, stages 1 and 2 (they pop smoke), on a lift or
  hook, in foam, wet, masked, or in a booth.
- The model does it by itself from what `update(dt, speed)` tells it (`kit-motion.js` knows the acceleration). New on the car: `rev(k = 1)` = a blip of the gas of 0.8 s, with the engine shaking the body sideways a little and the scoop's flaps opening. Types without fire ignore it.
- One mesh for all flames, moved in the shader, one extra draw call only while something burns, nothing allocated per frame. Bright on a bright garage floor: judge it at noon light on concrete and on asphalt, no additive wash-out.
- In `src/game` only two calls, small and in their own commit: the project car's finished moment (`project-steps.js`, stage 3 reached) and a show car on a showroom turntable (`showroom.js`) call `rev()`, the latter every 12 to 20 s while the player is near. Sounds: `ctx.sfxAt('flame-rev')`, `'flame-pop'` (unknown names are silent), listed in the report for the `sound` role.

**Budget**: the one hero car of the game may have 7,000 triangles at stage 3 (5,000 at the others, 6,600 as a wreck as today), 5 draw calls at rest, +1 while it burns, 2,000 shadow triangles.

**You own**: `src/models/cars/types/hotrod.js`, a new `src/models/cars/kit-fire.js`, small optional additions in the car kit (other cars must stay identical: `fingerprint.mjs` before and after), its tarp, its line in `src/models/world/showroom.js` (picture on the collection wall) and in `src/ui/pics/shots.js`, the two calls above. Two other agents work beside you (see your start message).

## Order and check
Shape at stage 3 first, next to a print of the reference, judged at the real camera; then the fire; then stages 0 to 2; then the calls. Compare with the reference side by side three times and write down what is still weaker.
- Bench for `hotrod` and all classics, `fingerprint.mjs`, `pads.mjs`, `tarp.mjs`, `check-steer`, `moves.mjs lift`, `wash-roller.mjs`, `tools/gameplay-check/run.mjs projectHotrod projectRules`, build.
- In the game, silent: buy, tow, restore, drive, paint red and mint, polish, sell. Watch the pull-away on Harbor St from the game camera.
- Pictures `../img/hotrod-old-new.jpg` (close, and game size), `../img/hotrod-stages.jpg`; a silent film of 12 to 20 s, close and from the game camera, under 5 MB: `/tmp/wb-assets/hotrod.mp4`.
