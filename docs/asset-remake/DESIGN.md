# Asset remake: everything you see, from scratch

Started 2026-12-24 at the user's request. Branch: `asset-remake` (from `origin/dev` 407b559). The lead (orchestrator)
designs, reviews and integrates; Opus 5.6 agents build. Work log: `docs/asset-remake/` (README = status).

## 1. Why, and what is in scope
Today cars are chamfered boxes with flat colours, people are 5 rigid boxes (no elbows, knees, hands) and every animation is
a sine wave on whole limbs. People get into cars by shrinking into them. We replace all of it:
- **Vehicles**: 21 customer types + gold VIP (`cars.js`), tow truck (levels), 7 traffic vehicles, ferry (`vehicles.js`).
- **People**: the player, all staff, customers, VIPs, pedestrians (`characters.js`), and the tools they hold.
- **Animation**: people (skeleton + clips), vehicles (suspension, steering, doors, lights), and how gameplay uses them.

- **World** (added 2026-12-24, user: "onları da istiyorum"): buildings, streets, ground, terrain, harbour, plants, street
  furniture, stations, lifts, parts, cash, pads and mats, effects.
- **UI** (added the same day): HUD, labels, panels, boards, icons, title screen, touch feedback.

Out of scope: sounds, balance, gameplay rules, the layout of the map (positions, sizes, collision boxes) and what each UI
control does.
"From scratch" means new geometry and new motion, not tweaked numbers in the old builders. Old code is a reference for the
API and for what every state means, never a source of shapes.

## 2. Art direction: "die-cast cars, vinyl people"
The world is a chunky toy diorama. Cars are its die-cast models, people its vinyl figures.
- **Cars**: friendly, slightly shortened proportions, real car design: a shoulder line, curved hood and roof, raked and
  curved windshield, flared round arches, tumblehome (the cabin narrows upwards), recessed grille and lamps, panel gaps,
  mirrors, handles, plates. Bodies are smooth lofted surfaces with soft 2-4 cm edge rounds and crisp panel lines. Glossy
  paint (cheap shared reflection), satin rubber, bright chrome. Each type is recognisable by silhouette alone.
- **People**: about 1.5 m, big rounded head (about 1/3 of the height), soft tapered body, real knees and elbows, mitten
  hands with a thumb, chunky shoes. Simple face: eyes, brows, cheeks, small mouth. Role readable by silhouette and colour.
- **World**: the diorama they stand in. Same soft toy language: big forms with rounded edges, crafted details, warm light.
  Seen from 29 m up, **roofs and floors are the facades**: tiles, skylights, vents, parapets, awnings and paving carry the look.
  Plants are soft rounded clumps, not cubes. Shading is baked into the vertex colours (darker towards the ground, under eaves
  and in corners), so it costs nothing at run time. Calm surfaces: less noise and fewer stains than today, so cars and people
  stand out. Cars and people stay the most saturated and glossiest things on screen.
- **UI**: see section 6.
- **Palette** stays: `PALETTE` in `src/config.js`, `CAR_COLORS`, `VIP_COLORS`. The player stays the brightest thing in the
  garage (coral overalls, mustard cap).
- **Original designs only**: no real brand, badge, model or livery, and no lookalike of one.
- **Real-world logic** (the user is strict about it): nothing may contradict how the thing works in real life in that state
  (moving / parked / lifted / towed). Doors open at hinges, wheels steer, feet do not slide, hands touch what they hold.

### What the player really sees
Camera: fov 44 (`engine.js` widens it to about 47 on a tall phone), 29 m up and 17.3 m back (`CAMERA_OFFSET` in `src/core/engine.js`), portrait phone 430x932. A car is about
90 px long, a person about 40 px tall. So: roofs, hoods, hats, shoulders and the camera-side flank carry the design; big
clear motion beats small detail. Judge every model twice: close up, and at the real game camera in portrait.

### No flicker (the user spots it)
- No two overlapping faces of different colours on the same plane: keep stacked parts at least 4 mm apart.
- No repeating pattern thinner than about 3 cm (it goes below a pixel and shimmers): use a wider shape or a flat colour.
- No sub-pixel gaps that show the background through a body.

## 3. Technical rules
- three.js 0.187, no new dependencies, no downloaded or generated model files: models are code, like the rest of the game.
  Check APIs in `node_modules/three/src`, not from memory.
- Models never import `core/engine.js`. Nothing is allocated per frame. Geometry is cached and shared per look; a car or
  person never edits a shared geometry. Materials are shared.
- **Budgets** (iPhone 13 is the target device and it already runs warm):

  | | Triangles | Draw calls at rest | Shadow-casting triangles |
  |---|---|---|---|
  | Customer car, all wheels | 5,000 or less | 6 or fewer (as today) | 2,000 or less |
  | Person | 1,500 or less | 1 (today 5), +1 per tool in hand | 800 or less |
  | Tow truck | 7,000 or less | 13 or fewer (as today) | 3,000 or less |
  | Traffic vehicle | 5,000 or less | today's count or fewer | 2,000 or less |
  | World, any one view | 1.5x today's or less | today's count or fewer | today's count or fewer |

  Parts that only move sometimes (doors) are separate meshes only while they move; at rest they are in the merged body.
- **The public API stays backward compatible.** Every function and method gameplay calls today keeps its name, arguments and
  meaning; new things are added. Sizes stay: every car fits `CAR` (1.5 x 2.8 m, wheels included; today's wheels stand 2.5 cm
  outside it, so new ones may move inwards up to 5 cm), axle positions, wheel radii and heights per type stay within 2 cm of today's (`dims`; lifts, booths, the wash and the tow hitch depend on them).

## 4. Vehicle contract (additions to `createCar`)
Everything returned today stays: `group, look, setProblems, setTyreStory, setShine, update(dt, speed), setColor, setStripe,
setMasked, setDirt, setFoam, setWet, setGloss, setHazard, setTowed, setRestore, dims`. New:
- `update(dt, speed)` derives, by itself, from speed and from the change of `group.rotation.y`: front wheel steering (bicycle
  model, max 32 degrees), body pitch (nose dips on braking, squats on pulling away), roll in corners, a settle after a stop,
  brake lights, reversing lights. Standing still on a lift, towed or frozen at dt = 0 all stay calm: no jitter.
- `setDoor(side, open)`: side `'L' | 'R'` (front doors), hinged at the front edge, about 0.18 s each way, a dark interior
  with seats, dash and steering wheel behind it. Open cars and types without a normal door do the nearest sensible thing.
- `doorSpot(side, out)`: world position on the ground where a person stands to get in. `seatSpot(out)`: the driver's seat.
- **Left and right are the car's own**: it faces local +z, so its left (driver) side is local **+x**.
- `setDriver(colorHex | null)`: a simple head-and-shoulders shape behind the wheel while someone drives.

## 5. People contract (additions to `createCharacter`)
Everything returned today stays: `group, carryAnchor, update(dt, speed01), setCarrying, setSitting, setWorking, cheer,
setSpraying, setPolishing, setWaving, setEating, setSprayColor, setSuit, sprayTip, polishTip, look, spraying, polishing,
suited`. New:
- `update(dt, speed01, metresPerSecond?)`: with the real speed, stride length matches the ground (no sliding).
- `setActivity(name | null, opts?)`: one looping full- or upper-body action. `play(name, opts?) -> seconds`: a one-shot.
- `lookAt(worldVec3 | null)`: head, then chest, within human limits. `setMood('neutral' | 'happy' | 'angry')`.
- `sockets.handR`, `sockets.handL`: Object3Ds at the palms, for things held (phone, radio, wrench).

### Skeleton (one `SkinnedMesh` per person, facing local +z, feet at y = 0)
`root > hips > spine > chest > neck > head > headTop` (hats lift off here), `chest > upperArmL/R > foreArmL/R > handL/R`,
`hips > thighL/R > shinL/R > footL/R`. Rest positions about: hips y 0.52, chest 0.80, shoulders y 0.95 at x = +/-0.27,
thighs x = +/-0.11. `carryAnchor` stays at (0, 0.95, 0.4) with its own light sway; `look.build` never scales it.

**Left and right are anatomical**: a person faces +z, so the right hand is at local **-x**. (Today's code has them swapped:
its `armR` at +x is really the left arm.) Tools go in the real right hand.

## 6. World and UI contracts
**World.** Every factory in `src/models/index.js` keeps its name, arguments, returned methods and footprint. `townSolids()`,
`plotSolids()` and every solid in `userData` return the same boxes as today: walking and driving must not change. Nothing new may
stand where the player, staff, customers or cars walk, stop or are read from the camera. Positions come from `config.js` /
`config.town.js` only, and each building is built in its own local frame, so it can move if the map ever changes.
Signs are drawn text (font Fredoka). Ground textures keep real scale and show no visible tiling.

**UI.** Same language as the toys: chunky, tactile, warm; navy, cream, coral, mustard, teal; font Fredoka. From scratch means a
real visual system (type scale, spacing, depth, states, motion) and a redrawn icon family, instead of today's
identical cream cards with navy outlines everywhere. Pictures of things (cars, parts, staff, buildings) should be renders of the
new models, so menu and world match. What the user already decided stays:
- buying is a hold on the key (0.65 s), never a tap; pictures in cards stay still; the card colour shows "can afford";
- world tags show icon and count from afar, the name only within about 3.5 m;
- a purchase gets a big feedback moment; there is no UI for earnings made while away from a place;
- see-through bubbles over the player, at most 3 edge pointers, safe areas, one-thumb play.
Touch targets at least 44 px. Text at least 11 px and readable on the bright world. Animate transform and opacity only.

## 7. Order of work
1. **Pilots**: `lab` (test bench and checks); `cars` (kit, sedan, sports); `people` (rig, kit, player, mechanic, customers with
   every existing pose); then `world` (kit, garage hall and forecourt, lift, two stations) and `ui` (visual system, HUD, one panel, title).
   The user sees each pilot before its style goes to everything else.
2. **Roll-out**: the other garage cars and all town states; town cars; club cars and classics; tow truck, traffic, ferry; the
   full clip set; the rest of the garage; home-block buildings; Main Street buildings; all panels and icons.
3. **Streets, terrain, harbour last**: an older proposal for a new map layout (branch `map-redesign`) is still undecided. Until
   the user says otherwise the layout stays as it is.
4. **Wiring**: gameplay uses the new motion (doors and getting in / out instead of shrinking, real stride speed, phone and
   radio as activities, repair poses that fit the job, moods). Timings of the core loop may not get slower.
5. **Finish**: performance on the iPhone build (cached static shadows and instancing, see `docs/performance.md`), old code
   removed, contracts updated, app icon and splash if the user wants them.
