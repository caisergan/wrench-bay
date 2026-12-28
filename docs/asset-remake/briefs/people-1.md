# Role `people`, task 1: skeleton, body kit and the first real people

Port 5212. Read `common.md`, `../DESIGN.md` (sections 2, 3, 5), then `src/models/characters.js` in full, `preview-people.js`,
`props.js` (parts people carry), `src/core/engine.js`, and how gameplay uses people: `src/game/walker.js`, `player.js`,
`staff.js`, `owners.js`, `lounge.js`, `paint.js`, `rescue-scene.js`, `dispatcher.js`, `facility.js`, `tween.js`.

**Why**: the user wants every person and every human animation remade from scratch. This task sets the style, the skeleton and
the animation engine. The user judges the player, a mechanic and a few customers before the rest is built.

**You own**: `src/models/characters.js`, new `src/models/people/*`, `src/models/preview-people.*`. Nothing else.

## Deliverables
1. **Facade**: `src/models/characters.js` keeps exactly today's exports (all look functions included). The implementation goes
   to `src/models/people/` in small files (skeleton, body kit, heads and hair, outfits, clips, engine, looks). If you want to
   move step by step, keep the old code as `people/legacy.js` until every outfit is done; by the end of this task no look may
   need it.
2. **One `SkinnedMesh` per person** (vertex colours, one shared material, geometry cached per look) on the skeleton of
   DESIGN.md section 5. Knees and elbows bend without pinching or gaps. Tools are separate meshes at hand sockets, visible only in use.
   Right means anatomical right (local -x): today's code has it swapped, check every tool, wave and `sprayTip` consumer.
   Culling: a skinned mesh's bounds must cover its poses (sitting, cheering), so nobody vanishes at the screen edge.
3. **Looks**: every look function gives a finished new-style person: player (and gold cap), 3 mechanics, valet, painters and
   paint suit, prep tech, host, master tech, detailer, VIPs, barista, managers, buyer, tow driver, customers, pedestrians.
   Spend the most care on the player, mechanics, valet and customers: varied heads, hair, builds, clothes. All of today's
   look fields keep working. Hats sit on hair, sleeves on arms, no part pokes through another in any pose.
4. **Animation engine** (`people/`): named keyframe clips on the skeleton with easing, layers (legs, upper body, full body),
   cross-fades, one-shots, additive touches (breathing, blinking, head look-at, a slight sway of the carried stack). No
   allocation per frame, cheap for 40 people, stable at dt = 0, dt = 0.25 and after long pauses. Export the names as
   `createCharacter.ACTIVITIES` and `createCharacter.ONE_SHOTS`.
5. **Motion in this task**: everything that exists today, done properly: idle (weight shift, small fidgets, not in sync between
   people), walk and run with planted feet and arm swing, start, stop and turn, carrying (hands under the stack), sitting,
   wrenching, spraying, polishing, waving, eating, cheering, putting the paint suit on and off (hat off, pull up, sleeves,
   hood; the clipping-plane wipe may stay if it still looks right on the new body). Plus the first new activities: `phone` and `radio`.
   Clear, readable poses with anticipation and follow-through: from 29 m up only strong silhouettes read.
   `update(dt, speed01, mps?)`: without `mps`, assume 2.4 m/s at `speed01` = 1 for walkers and 4.8 m/s for the player.
6. **Gameplay you may not edit yet** still pokes at the old rig: `rescue-scene.js` and `dispatcher.js` take
   `sprayTip.parent` as "the arm", hang a phone on it and set its `rotation.x/z` every frame. Make that harmless and
   sensible-looking with the new rig (e.g. an adapter object that turns those writes into the phone pose) and note it for the later wiring task.

## Check
Look at every pose from the front, side and back, at normal and slow speed, and at the game camera. Then play
(`?autoplay&save=people`): walk, carry, repair, get in and out of cars, staff at work, customers waiting and in the lounge, paint
suit. Measure triangles, draw calls and update time for 40 people against the old game on port 5209. Save screenshots as
compressed JPGs under `docs/asset-remake/img/people-*.jpg`, 200 KB each at most, old and new side by side.

Judge honestly: they must be charming at 40 px and clean close up. Work order: skeleton and a plain body walking well, then the
player, then the kit for everyone else, then the remaining clips.
