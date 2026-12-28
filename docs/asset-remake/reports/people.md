STATUS: DONE

# people, task 1: skeleton, body kit, every look, today's poses

Branch `mc/agent-people-2184531450597340`, code at commit `666370c` (this report is the commit after it).

## What was built
- `src/models/characters.js` is a facade with the same exports as before. The old model code is deleted. New code in `src/models/people/`:
  `mesher` (surfaces, weights), `skeleton`, `body`, `head`, `hair`, `hats`, `outfits`, `geometry` (cache, material), `rig` (pose numbers to bones,
  IK), `gait`, `clips` (keyframes), `acts` (hands on things), `tools`, `person` (createCharacter), `looks`.
- One `SkinnedMesh` per person on the DESIGN.md skeleton, plus four small face bones (eyes, two brows, mouth) for blinking and moods.
- All looks: player and gold cap, paint suit, 3 mechanics, valet, 4 painters, prep tech, host, master tech, detailer, barista, 3 managers, buyer,
  tow driver, 14 VIPs, 56 customers, 96 pedestrians (children, seniors, builds). Customers are new combinations: hoodies, jackets, dresses, shorts, glasses, beards.
- Motion: idle with weight shifts and 4 fidgets, walk and run from the real speed, start / stop / turn, carry, sit, wrench, spray, polish, wave, eat,
  phone, radio, cheer, suit on / off, look-at, blinking, moods. `createCharacter.ACTIVITIES`: wrench, spray, polish, eat, phone, radio, wave.
  `.ONE_SHOTS`: cheer, nod, shakeHead, shrug, lookAround, stretch, tapFoot, scratch.
- `preview-people.*` is new: set, pose, speed and camera in the URL; `old=1` shows the old game's people from port 5209.

## Checks and results
- Lead's `asset-check`, full people run (187 assets, all checks): api, budget (triangles, calls), coplanar, mesh, motion, leaks pass. Two findings stay:
  - **fit fails on 141 looks**: 0.35 to 0.43 m from the axis instead of 0.35, about 0.37 typically. In the cases I traced it was a raised arm in a
    fidget, a ponytail, curls or a backpack.
  - **shadow triangles**: the bench reports the full mesh (about 1,200 to 1,500). The shadow pass really draws a coarser index of the same vertices
    (`geometry.userData.shadowIndex`, swapped in `onBeforeShadow`): 300 to 460 per person. The renderer's own count agrees (below).
- 40 walking customers, same preview page, Mac, new against old game: draw calls 81 / 399, triangles with shadows 63,546 / 21,314,
  `update` 0.052 / 0.018 ms, update + render on the CPU 0.92 / 0.33 ms. **So fewer draw calls, but about 0.6 ms more CPU for 40 people.** Not measured on an iPhone.
- `vite build` passes.

## Seen in the browser
- Preview: all sets from the front, poses from the front, at an angle and from the game camera, sitting on a sofa of the lounge's size, the suit change in 8 steps.
  Only single frames: I did not watch the motion live at normal or slow speed, and not every pose from the back.
- Game (`save=people`): player running, a mechanic wrenching at a car and one carrying parts, a customer on the lounge sofa, the player
  suiting up and spraying next to a painter.
- **Not seen in the game**: getting in and out of cars, the stranded owner's phone and the dispatcher's radio. The phone was tested in the preview with the same
  writes that `rescue-scene.js` makes; the radio through that path was not looked at.
- Pictures: `docs/asset-remake/img/people-*.jpg` (old above new in the two `old-new` ones). The pose sheet and the game picture were taken just before the last
  change to wave, cheer, stretch and ponytail.

## Decisions and assumptions
- Right is anatomical right (-x); all tools moved to the real right hand.
- Without `mps`: 2.4 m/s (player 4.8) at `speed01` = 1, as briefed. If `speed01` is at its cap and the group visibly moves faster (valet 3.4 m/s, speed
  upgrades), the measured speed is used, so feet do not slide before the wiring task.
- `build` changes proportions instead of scaling: children get short legs and a nearly full-size head.
- `sprayTip.parent` is a fixed frame in the palm. A `rotation.x` written to it is read back as "phone up" (radio for the tow driver) and reset each frame.
- The cheer lasts 0.95 s (was 0.75); nothing waits for it. Suit timings are unchanged (0.9 s on, 0.65 s off).

## For the others
- **lab**: count `userData.shadowIndex` for shadow triangles when it exists; decide whether the 0.35 m rule covers fidgets and ponytails.
- **wiring**: pass the real speed as `update(dt, speed01, mps)`; replace the arm writes with `setActivity('phone' | 'radio')`; use `setMood` and `lookAt`.
- **people 2**: working heights are fixed (bolt at 1.0 m, spray at 0.97 m), not fitted to the lift height or the car.
- **finish**: measure on the iPhone. The extra CPU is probably the bone texture upload per person; I did not profile it.
