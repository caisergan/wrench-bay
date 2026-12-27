# Wrench Bay: Harbor Town expansion (mid + late game) — design and module contracts

This extends `CONTRACTS.md` (read that first: it is the base game, the art direction and the conventions).
Numbers and positions of everything below live in `src/config.town.js` (re-exported by `src/config.js`); this file
says what they mean. When this file and the config disagree on a number, the config wins.

## 0. Rules for every agent working on this
- Several agents edit this folder at the same time (one shared working tree, one dev server). Edit only the files
  your brief gives you. Need a change elsewhere? Describe it in your final report; do not make it.
- Do not commit, stash, reset or switch branches. Do not run `npm install`. The lead keeps `npm run dev` running at
  http://localhost:5190; if it is down, check `lsof -iTCP:5190 -sTCP:LISTEN` and only then start it.
- Other areas change under you and may be broken for a minute while their owner is mid-edit. Reload and carry on.
  If someone else's module breaks the page for long, work around it (`?nogame`, your own preview page) and say so.
- Test in the browser, in a portrait viewport (about 420 x 860), from the real game camera. A model that looks good
  in a close-up but reads as a blob from the game camera is not done.
- **Real-world logic.** The owner of this game rejects visuals that could not happen in real life, however readable
  (a puddle that rides along under a moving car was a bug to them). Stylised is fine, illogical is not. Before you
  add an effect, a pose or an object, ask "would it look / behave like that in real life in this state?". A car
  wash wets a car before it dries it. A tow truck backs into its shed. A building that is being built shows a
  building site first. Every object must read as the real thing, not as a coloured box.
- Everything is original: no real brands, logos, car designs or assets from other games.
- New art joins the existing family (`CONTRACTS.md` "Art direction", `PALETTE`): chunky low-poly blocks,
  flat-shaded vertex colours, merged geometry via `models/voxel.js` `Builder`, shared `litMat` / `glowMat`. It must
  be NEW geometry: do not dress up an existing model with another colour and call it a new asset.
- Final report (your last message): what you built, files touched, how you verified it (what you looked at, what
  you measured), what is not done or not verified, and requests for other owners.

## 1. What this expansion is
Today the game ends when the 13 garage unlocks are bought: the same lot is rebuilt at 3x. The expansion replaces
that wall with a town. The moment your crew can hold the shop without you (valet + one mechanic), the lot's
barriers lift and you can walk out onto Harbor Street. Along it and on Main Street behind your block are plots
with for-sale signs: buildings that enlarge your shop (car wash, an indoor waiting lounge, a paint shop, a VIP
club), a tow truck that sends you across town on rescue calls, a salvage yard where you buy wrecks to restore
and a showroom to sell them, side businesses that earn by themselves, and at the very end a ferry to the next
town (the old 3x reset, now earned).

### Pillars
1. **The garage stays home.** It keeps running live while you are away; cash piles up at the lifts and coming
   home to collect it should feel great. Nothing in town may make the base loop worse.
2. **Every new place adds a verb, not a menu.** Same one-thumb grammar (walk, stand in a ring, stand on a pad,
   drive with the joystick), but each place twists it:
   - tow truck: drive across town, find the car, tow it home (navigation, a trailer behind you);
   - paint shop: match the colour the customer wants, spray, and juggle cars while paint cures;
   - VIP club: drive a customer's supercar without a scratch, then walk a lap around it to polish it;
   - project cars: no timer at all, one car you take through every facility you own and then sell.
3. **Something to walk towards, always.** At any time at least one affordable or nearly affordable goal is
   visible, plus an edge-of-screen pointer to it. Money is never the only gate for long: fame gates the big
   things, so playing well (speedy repairs, rescues, perfect VIP service) matters as much as waiting.
4. **The town is alive.** Traffic on a ring road, people on the sidewalks, gulls on the quay, customers visibly
   using what you built. No dead screens.
5. **Automation is the reward, then the next place is the challenge.** Each facility starts hands-on and ends
   staffed; by then the next one is open.

### What would make it boring, and the rule against it
| Risk | Rule |
|---|---|
| Long empty walks | Home block is ~90 units wide; nothing you need often is more than ~8 s from the garage on foot. Vehicles for the far corners. Wrenches, tips and tills to grab on the way. |
| "Wait for money" stretches | Target: a new purchase every 2-5 min in the mid game, 5-10 min late. Rescue calls and VIPs are bursts of extra income you earn by playing. |
| New places that play the same | Each facility has its own twist (see pillar 2) and its own short unlock chain. |
| Leaving home feels like losing money | Shop runs live; a pointer shows when a customer at home is about to lose patience; no hard fail anywhere (late = less money, never a loss). |
| Late game fully automated, nothing to do | Project cars (hands-on by design), town events, the collection, the ferry goal. |
| Not knowing what a building does before paying | Every building pad shows its icon and price on the pad (its name and level when you walk up); standing on it opens the pay dock with what you get, the price and the fame needed. |

## 2. Progression
Fame levels (section 4.2) and cash gate things together. Prices are base prices (x `shopMult()` like the rest).

**No place opens soon any more (2026-12-25)**: diner, Pump & Go and Quick-Fit are for sale. The flag stays for places to come. As it was: `diner`, `gas` and `quickfit` carried `soon: true` in `PROPERTIES`: they are not sold until
their gameplay exists (4.3). Their rows below are the plan. Until then the way to the ferry is tow truck, wash, lounge, Spray Bay, Platinum Club, salvage yard, Bay Classics, garage complete, fame 20.

| When | New goal | What changes for the player |
|---|---|---|
| Garage unlock 7 (valet) + a mechanic | **Town opens** (free) | Barriers lift, camera follows you out, map button, fame badge. Arrow points at the tow shed. |
| $1.5K | Tow truck | First rescue call 5 s later, close to home. New income burst every ~70 s. |
| $3.5K | Car wash | Every leaving car pays a wash fee. Dirty cars leave clean. |
| $6K, fame 2 | Harbor Lounge | Customers sit indoors, wait longer, tip. A reason to walk through it. |
| garage unlocks 8-13 run in parallel ($1.2K .. $5.5K) | | "Garage complete" is now a celebration, not a reset. |
| $18K, fame 3 | Spray Bay paint shop | Second customer stream, colour matching, 11-step unlock chain ($2.5K .. $65K). |
| (with the town) | Main Street | Opens together with Harbor St since 2026-11-13 (no gate): ring traffic, depot (Pro Gear), academy (managers), diner, salvage yard plots, Main Street rescue spots. |
| $18K, fame 6 | Salvage yard | Project cars: buy a wreck, restore it across your facilities, sell it. |
| $25K, fame 7 | Grand Lounge | Espresso bar, aquarium, bigger tips. |
| $20K, fame 7 | The Greasy Spoon | First side business; lunch run for a crew buff. |
| $60K, fame 8 | Platinum Club | VIPs get their own entrance; careful driving + polish lap; 6-step chain ($20K .. $70K). |
| $80K, fame 10 | Bay Classics showroom | Restored cars sell for 1.3x; collection wall. |
| $60K, fame 12 / $100K, fame 15 | Pump & Go / Quick-Fit Express | Side businesses with 5 levels each ($70K .. $270K). |
| $4M, fame 21, everything owned | Ferry | He sails to the next town (4.15): `nextShop()` (3x), town resets, collection, gems, cat and showroom stay; the truck waits under its tarpaulin, so its place is called "Tow Shed" there. |

Balance (measured 2026-12-27 with `tools/balance`, reports `docs/gameplay-overhaul/reports/balance.md`, `docs/asset-remake/reports/finish-3.md`): town opens after ~19 min, garage complete
~31 min, Platinum Club ~1 h 15, all places ~2 h 15, ferry ~3 h 10 for a normal player (busy ~2 h 50, idle ~4 h 10). The money for the ferry is
there 5 to 25 minutes before the fame. `node tools/balance/curve.mjs` shows the whole curve in two to three minutes: run it after every change of a price or an income.
No toy may beat the garage: `node tools/balance/toys.mjs`.

## 3. The map
See the ASCII map at the top of `src/config.town.js`. Facts every area must respect:
- The portrait camera looks north from high up (offset 0, 29, 17.3) and shows only ~17 x 27 units. Tall things
  hide ~0.6 x their height of ground behind (north of) them. Therefore: **buildings stand on the north side of a
  street and face south**; anything on the south side of a walkable area is low (< 1 m) or see-through.
- Places you go inside (paint hall, lounge annex, VIP hall, showroom) are built like the garage: walls 2.6 high,
  **no roof**, open front on the south side, so the camera sees the floor. Places you only visit at the front
  (diner, depot, academy, gas kiosk, Quick-Fit, filler houses) are closed buildings with roofs, 3-7 m tall.
- Roads are one-way: Harbor St east, East Ave north, Main St west, West Ave south (a ring), and both streets also
  run through from tunnel to tunnel (`TOWN.edge`): AI cars appear from / vanish into tunnel mouths, never pop.
- Kept clear by everyone: roads, sidewalks, alleys, `TOWN.towApron`, every `plot`, every pad, every parking bay
  (`TOWN.parking`, 3.6 x 2.0), every rescue spot, facility lanes / paths in `PAINT`, `VIP`, `LOUNGE`, `WASH`.
- The legacy lot (`LAYOUT`) does not move. The garage's customers now arrive from the west tunnel and leave
  through the east one once the town is open.

## 4. Systems

### 4.1 Opening the town, camera, boundaries
- `harbor` opens when `valet` and `mechanic0` are unlocked (checked on unlock and on load), and with it every
  `withTown` district (Main Street): the whole map is open from that moment. One-time moment:
  chain barriers at the lot edges drop, `gate` sfx, toast "The town is open!", fame badge + map button appear,
  the guide leads to the tow shed pad.
- Until then nothing changes: legacy bounds, legacy camera clamp, legacy spawn points.
- After: the player is clamped to `TOWN.bounds`; static obstacles are the hall walls and pillars (they used to be
  the bounds), every built building's walls, `TOWN.fillers`, `TOWN.water`, locked district `noGo` boxes, plus
  whatever the environment reports as solid (`townSolids()`).
- Camera: follows the player 1:1 inside `TOWN.camClamp`. In a player vehicle it leads ~4 units ahead of the
  velocity and pulls back ~15% so you can see where you are driving (east-west driving on a portrait screen needs
  this). Smooth, never snaps.
- A customer's car driven by the player stays inside its facility's `driveArea` (garage: the lot). Touching the
  edge shows the info label "Customer cars stay on the lot".

### 4.2 Fame
A town-wide level shown as a star badge in the HUD. XP comes from playing well (`FAME.xp`): every repair, more
for speedy ones, rescues, resprays, VIPs (more when perfect), restored classics, golden wrenches. Each level:
+3% on every payout, +2 gems, a level-up moment (fanfare, confetti on the player, toast). Specific levels add
new customer car classes to the normal arrivals (`TOWN_CAR_TYPES`, toast "New in town: Muscle cars!" and the next
arrival is one) and open for-sale plots. Fame counts from the first repair of a save, also before the town opens.

### 4.3 Properties: for sale -> building site -> built -> upgrades
- Every `PROPERTIES` entry whose district is open shows its plot. Not owned: an empty lot (environment) with a
  **for-sale sign** and a pay pad at `pad`; a `tag` label lying on the pad (icon + price; within 3.5 m also name +
  level) and, while the player stands on it, the pay dock at the bottom of the screen (name, level dots, what you
  get, price bar, fame). Nothing is drawn above the pad: on screen that is the building. Fame too low: the sign
  shows a padlock + star level, the tag and dock turn grey with the fame needed, the pad does not take money.
- Paying works exactly like garage pads (stand on it, cash drains, partial payments kept for the session).
- Paid: a **building site** appears on the plot for `BUILD_TIME` (scaffold, tarps, dust, hammering sfx), then the
  building pops in with poof + confetti, `unlock` sfx, toast (`levels[i].label`). Loading a save shows the
  finished building immediately.
- More levels: the pad returns as an upgrade pad (same grammar) at `upgradePad ?? pad`.
- Facilities (`paint`, `vip`) then run their own unlock chains (`PAINT_UNLOCKS`, `VIP_UNLOCKS`) with their own
  pads, next `VISIBLE_PADS` shown, exactly like the garage.
- The HUD top card: garage progress until 13/13, then town progress (`townProgress()`: owned levels / all levels,
  plus the cheapest next goal).

- **Opening soon** (`PROPERTIES[id].soon: true`, `isSoon(id)`): a place without gameplay is not sold. Its plot has no pad and no tag, only an "OPENING SOON"
  sign (`createForSaleSign().setState('soon')`); map and list say "Soon" without a price; it is no goal, not counted, not needed for the ferry, not announced by fame levels, its
  manager, missions and Fame-panel rows stay away. A save that owns one keeps it ("Yours, opening soon"). **To open a place**: register its system or
  facility and delete the flag; everything comes back by itself. Dev builds warn in the console when flag and code disagree (`registry.js auditPlaces`),
  `tools/gameplay-check` fails. Ask `placeWorks(id)`, never `owns(id)`, before you offer something that needs a place (missions, managers, town events).

### 4.4 Player vehicles and parking
- A vehicle the player owns (tow truck; later a project car that runs) has an enter ring at its door when parked.
  Standing in it `PLAYER.enterCarDelay` s hops the player in (same hop as customer cars).
- Driving: same joystick handling as customer cars, own top speed / radius. Collides with buildings, cars, the
  bounds. AI traffic brakes for it and honks; pedestrians step aside (nobody is ever run over).
- Nobody is drawn inside anybody (`room.js`, G4g): walls and the bounds meet two circles, other cars the **box as it is drawn** (round corners, measured once from
  the model: `shapeOf`; the truck with its arm, while it tows also the bar of the wheel-lift). `stepDrawn` makes a step or a turn as far as there is room: the
  vehicle slides along, round somebody it runs straight into (1.6 m/s), or stops; whoever drives into it takes it along. Nets: jammed in with no way out, after
  1.7 s it inches through (`WayOut`); pushed for 3.3 s against somebody without getting on, it is slim and round for the next metre and a half (at most a quarter of a metre inside) and the car on its hook comes along; after 6.5 s it inches through. A customer's car at the player's wheel
  stays a circle for others: as the drawn box it stood nose to nose with somebody in the alley on the lot for minutes (measured, G4g).
- Getting out: only in a parking bay (`TOWN.parking`, blue "P"). Stop inside one for 0.6 s: the vehicle straightens
  into the bay, the player hops out. At `home` the tow truck then **reverses into its shed by itself**.
- While driving the HUD shows a hint pill ("Park in a P bay to get out") and a pointer to the nearest bay when
  none is on screen. A vehicle left in town stays there; a pointer leads back to it when it is needed.

### 4.5 Tow truck and rescue calls (detailed design 2026-11-13; supersedes the first sketch)
The first thing a player does in the open town, and the reason to leave the lot. The loop: a call comes in, you
drive out, you back the truck up to a broken-down car, it gets hooked, you tow it home through town, you drop it
at the garage, it becomes a well-paid job. Owner: `rescue` (`src/game/rescue.js`), level 3 dispatcher: `dispatcher`
(`src/game/roads.js`, `src/game/dispatcher.js`). Numbers: `RESCUE` in `src/config.town.js`.

**1. The call.** With the truck owned and the game started, one call at a time (`RESCUE.maxCalls`; a storm event
may raise it later). First call: spot `h3`, `firstDelay` s after the truck is built (also on a save that owns the
truck but never had a call). After that: `interval` s (x `intervalMultLv2` from level 2) after the previous car was
delivered. A free spot of an open district (no vehicle, customer car or the player within 5 m of the car or its hook
pose), preferring spots off screen and not the last one used.
- The scene: a customer car (a type the garage serves, `rollLook` of the garage), `jobs` problems drawn from the
  garage's unlocked part types, at least one of them a visible breakdown (engine: smoke under the hood; battery:
  hood up; tire: flat). Hazard lights blink. A red warning triangle stands on the road side ~3 m behind it. The
  owner stands on the kerb side by the driver's door, looks at a phone, and waves at the truck when it is within
  ~18 m. The car is solid (a capsule; the player and customer cars collide with it).
- Never pops in on screen: if the spot is on screen, the car rolls in along the kerb lane from ~14 m back, coasting
  to a stop on the kerb, then hazards on, hood up, the owner gets out. Off screen it is just there.
- HUD: `radio` sfx, a `rescue` chip "Rescue call" with a countdown (`callTime`), a `rescue` edge pointer to the car,
  a `call` label above the car (fill bar = fast-bonus time left), `rescue:call { spot, until }` (the map shows it),
  first-time hint toast. While the truck is parked and the player is on foot: a `vehicle` pointer "Truck" too.
- Nothing fails: after `callTime` the call just waits (chip without timer, label "Rescue call"), only the fast bonus
  is gone.

**2. Hook-up.** A hook ring (zone ring) on the ground where the truck's tail must be: in front of the car's nose,
in line with it. Stop the truck (speed < `hookMaxSpeed`) with its hitch within `hookRadius` of the ring centre and
heading within ~70 deg of the car's heading (nose away from the car): the hook-up plays, the player cannot steer
(truck `mode = 'auto'`): the truck reverses the last bit straight onto the exact hook pose (ease, ~0.6 s),
beacon on; the wheel-lift lowers to the ground (`setBoom` 0 -> 1, winch sfx); then raises to `TOW_BOOM` while the
car's front comes up (`setTowed` 0 -> 1) (~1 s); meanwhile the owner walks to the truck's passenger door and hops in
(hidden; they ride along). Facing the car head-on inside the ring: info label "Turn round: back up to its nose".
Then: `rescue:hooked { spot, fast }`, "Fast rescue!" float + `perfect`-style sfx when inside `callTime`, chip ->
"Tow it to the garage" (tow icon, no timer), pointer + guide -> the drop zone, `truck.canLeave = () => false` (the
hint pill says "Drop the car at the garage first" when the player tries to park). A lane slot of the garage is
reserved now (`garage.cars.reserveSlot()`); if the lane is full it retries every second.

**3. Towing (the hard part).** The car's front axle hangs on the truck's `hitch`; its rear wheels roll on the road.
Trailer kinematics every frame, whoever drives (player or dispatcher): `F` = hitch (world, xz). Rear axle `R` is
pulled along: `R = F - unit(F - R_prev) * Lh` (`Lh` = horizontal axle distance of the car at `setTowed(1)`). Clamp
the articulation (car heading vs truck heading) to `maxArticulation` so it never folds into the truck, also when
reversing or pivoting on the spot. Push the rear axle's circle out of static obstacles and the bounds
(`resolveCircle` with `ctx.obstacles`, `ctx.bounds`) and re-derive the heading, so scraping a wall drags the car
along it instead of through it. Car group: yaw = heading, position = `F - forward * dims.ax` (TOW_LIFT pose from
`setTowed(1)`). No jitter at rest (no change when F did not move). Rear wheels spin with the car's own travel,
front wheels hang still (model). The towed car: a capsule in `ctx.capsules` (owner = the truck, so the truck ignores
it), a mover in `ctx.movers` (AI cars brake for it). It swings out of other cars (as the box it is drawn as); where it cannot, the truck does
not go on (`Tow.fits`, G4g). Hazards stay on while towed (as in real life).

**4. Drop.** (moved by the user 2026-11-13: a drop ZONE in front of the tow shed, no longer a ring in the driveway)
The drop zone (`RESCUE.drop`: a rectangle on the paved patch between the shed / garage west end and the drop-off
lane, painted on the ground as a tow zone, highlighted while towing). Drive up the driveway from Harbor St and turn
right into it, and stop with the truck's centre inside the rectangle heading east (or north, within `dropAngle`):
the wheel-lift lowers in place (`TOW_BOOM` -> 1, `setTowed` 1 -> 0), then stows (-> 0), beacon off.
The stand-in car becomes a garage car in the same frame (`garage.cars.spawn({ look, problems, payMult, bonusText,
at, path, reserved: true })`, same look = no visible swap; `car.rescue = { fast, spot }`) and drives to its lane slot
behind the truck (never across it). The owner hops out of the truck's passenger door and walks into the garage flow
(lounge) as that car's owner (no second owner pops out of the car).
Then: `stats.rescues + 1`, fame `FAME.xp.rescue`, `rescue:delivered { spot, fast }`, `done` sfx, the chip goes,
the guide moves on, the next call is scheduled. Stopped in the zone facing the wrong way: an info label. From here it is a normal garage job with full patience and payout x `payMult[level - 1]` (x (1 +
`tipFast`) when fast), float label "Rescue x2.5" / "Fast rescue x3.75"; a fast rescue also gives `gemFast` gem(s)
when the repair pays out. Then the player parks (4.4): the home bay is in the west alley beside the shed (moved there 2026-11-13); parked
there, the truck drives round onto the apron and backs into its shed by itself (car-like arcs, no turning on the spot).

**5. Saving.** `state.town.rescue = { next, call }`: seconds to the next call, and the open call
(`{ spot, look, problems, fastLeft }`). A reload in the middle of a call brings the same car back to its spot; a
reload while towing puts the car back at its spot as an open call (fast bonus kept only if time was left). The lane
reservation is not saved (it is taken again at the next hook). Survives `shop:changed` (world rebuild) the same way.

**6. Levels.** 2 (heavy wrecker): the red truck model (`createTowTruck(2)`), `speed[1]`, interval x
`intervalMultLv2`, `payMult[1]`. 3 (dispatcher): a hired tow driver (`towDriverLook()`) who answers calls when the
player is not using the truck, see 6.

**7. Guidance.** Guide arrow: tow pad -> truck (until first driven) -> the first call's car -> the drop zone ->
off (then only map targets). First-time hint toasts (`state.town.hints`): first call ("A car broke down! Take the
tow truck"), first hook ("Tow it to the garage drop-off"), first delivery ("Rescued! It pays x2.5"). Daily mission
`t-rescue` counts `stats.rescues`.

**8. Dispatcher (level 3).** The tow driver stands by the tow shed (idle, clipboard / radio) while the truck is
home. A call waiting, nobody claimed it, the truck parked in its shed and the player not in it: after
`dispatcher.delay` s (so a player standing next to the truck can still take it) the driver walks to the cab and gets
in, beacon on, and drives the call along the road network: out of the shed onto the apron, the west alley or the
driveway, the one-way ring roads in their travel direction (Harbor St east, East Ave north, Main St west, West Ave
south), two-way alleys. Corners are smooth arcs, it slows for them, brakes for anything ahead (player, player
vehicle, customer cars, towed cars, pedestrians) and honks when held up; it never drives through anything. At the
call it passes the car in the kerb lane and pulls onto the kerb into the hook pose, the same hook-up plays, it
pulls back into the lane and goes round to Harbor St eastbound, turns north into the driveway and right into the drop zone, the same drop plays,
then it backs into the shed straight from the drop pose, the driver gets out and walks back
to his spot. The player can still drive the truck whenever it is parked; while the player has it, the dispatcher
waits. If the truck is parked somewhere else, the dispatcher waits for it to come home (hint once: "Park the truck
at the tow shed so your dispatcher can use it").

**Contract between `rescue` and `dispatcher` (`ctx.rescue`, created by `registerSystem('rescue')`)**
- `calls` (array of open calls) with `{ id, spot (RESCUE.spots entry), state ('arriving' | 'waiting' | 'hooking' |
  'towing' | 'dropping'), carPos (V3), yaw, nose (V3), model (car model API), claimedBy (null | 'player' |
  'dispatcher'), fast (bool, while time is left) }`.
- `waitingCall()` -> the oldest unclaimed call in state 'waiting', or null. `claim(call, who)`, `unclaim(call)`.
- `hookPose(call)` -> `{ x, z, yaw }` truck centre + heading for the hook; `hookRing(call)` -> `{ x, z, r }`.
- `hook(truck, call, { onDone })`: plays the hook-up from wherever the truck stopped near the pose (the reverse
  onto the exact pose included). The truck is in `mode 'auto'` during it; at the end `onDone(truck)` runs and the
  caller decides the mode (player: `'driven'`, dispatcher: keeps it).
- `towOf(truck)` -> the call being towed by that truck, or null. The trailer update runs inside rescue for every
  attached tow, every frame, whoever drives.
- `dropPose()` -> `{ x, z, yaw }` truck centre + heading for the drop (`RESCUE.drop.pose`, heading east; from there
  the truck can back straight into its shed).
- `drop(truck, { onDone })`: plays the drop (truck in `mode 'auto'`), hands the car + owner to the garage,
  `onDone(truck)` when the boom is stowed. Returns false when the garage lane cannot take the car yet (try again).
- The player path in rescue.js uses exactly these functions (stop-in-ring triggers -> `hook` / `drop`).

### 4.6 Car wash "Suds & Shine" (drive-through on the garden block)
- Its own building on the north part of the garden block (`PROPERTIES.wash.plot`, x 15.0..23.6, z 1.8..5.6), east of
  the garage exit driveway. Open steel gantry with a see-through polycarbonate roof and an open south side, so the
  camera sees the whole wash side-on, left to right. The south part of the garden stays a small park (fountain,
  benches, the `garden` parking bay, two coin-op vacuum pillars `WASH.vacuums`). The exit driveway is a plain driveway.
- ~60% of the garage's arriving cars are dirty (`WASH.dirtyChance`, `setDirt`), rolled only while the wash exists.
- Who washes (`WASH.cleanCarsFromLevel`): level 1 only dirty cars, from level 2 every leaving garage car.
- Route (`src/game/wash.js`, through the facility hook `fac.hooks.leave`): lift -> exit lane -> pickupStop (owner
  gets in, as before) -> on east past the exit driveway along `WASH.approach` -> stop at the pay kiosk on the
  driver's side (`WASH.kioskStop`, `payTime`) -> through the tunnel at `slowSpeed`: soap (foam builds up from here),
  brushes (spin and lean in only at a car, mud comes off), rinse (foam and dust gone, car wet), blower (dry), then a
  clean shine -> out at the east end into the east alley -> south to Harbor St (`WASH.exit`) -> east like every car.
  Cars that do not wash leave down the exit driveway exactly as before.
- Queue: one car approaches / pays at a time; a paid car enters only when the one ahead is `WASH.gap` on (entry light
  red while held). A car that wants a wash while the kiosk is taken waits at the pickup stop with its owner aboard;
  cars behind it wait too (`car.holding`: nobody ghosts through a held car).
- Money: the fee (`washFee(tier)`) lands as coins on `WASH.pile` at the exit (float text "+$18 Wash"), collected by
  walking past; `state.town.stats.washes++`, event `wash:done { total }`; offline income counts washes.
- Tier 2: wax (fee x2.2, tri-colour foam, cars leave with a wax gloss). Tier 3: turbo dry (fee x4.4 total, +1 fame
  per car, big roof blowers, neon "TURBO DRY" sign).
- Debug: `__game.wash.state()`, `__game.wash.send({ dirty, x })` (a finished car appears on the exit lane at x).

### 4.7 Waiting lounge
- Tier 0 is the patio. Tier 1 "Harbor Lounge": a glass-fronted room east of the hall (`LOUNGE.walls`) with two
  rows of sofas, TV, reception desk, vending machine, plants. Owners now walk from their car along the walkway,
  over the **zebra crossing** on the exit lane (cars stop for them), in through the open front, and **sit**.
  When their car is done they walk back over the crossing to the legacy curb and get picked up as before.
- Effects (`LOUNGE.tiers`): patience multiplier (stacks with the coffee cart), a **tip** (share of the bill) that
  lands on the tip tray at reception when the customer leaves happy, and vending coins after `vendingAfter` s of
  sitting. Both are piles the player collects by walking past.
  Built: patience and tips. A customer whose car was done in time leaves the tip on the tray (`LOUNGE.tipTray`) as they walk out past it; somebody who never
  got into the room before the car was done leaves none. Not built: vending coins, the barista, the arcade, the +1 fame of tier 2 (`FAME.xp.loungeT3`).
- Tier 2 "Grand Lounge": espresso bar with a barista, aquarium, arcade cabinet (a waiting owner sometimes plays),
  rug, bigger TV. Higher patience, tips, vending, +1 fame per happy customer.

### 4.8 Paint shop "Spray Bay"
Floor plan mirrors the garage (`PAINT`): paint tanks on the back wall, two glass spray booths in the middle, a
drop-off lane on its own forecourt, its own customers, waiting awning, exit.
1. A paint customer arrives (own spawner; any unlocked car class) and waits like a garage customer. The job
   bubble shows canister tiles in the colour they want (never the car's current colour); count from `PAINT.cans`.
2. Drive the car into a free booth through its south (vehicle) end (capture box, like a lift). It is **masked**
   automatically: paper and tape over glass, lights and wheels (`setMasked`), booth lamps on.
3. Fetch canisters of the right colour from the tanks (carry stack, capacity upgrade applies; a wrong colour is
   useless: the waste-paint drum at `PAINT.scrapBin`, against the west wall next to the first tank). **Load** them
   into the booth's paint feed rack from its mat (`PAINT.feed` / `PAINT.feedMat`): the rack stands against the
   outside of the booth's west glass wall, just south of the control column. Each canister flies into its own cradle
   (cradle i = job i), stands upright and a feed head clamps onto it (status light green). The feed mat shows a can in
   the colour the car wants and pulses while the player carries one it needs. The car's bubble is for what to bring:
   once every canister is in, it leaves the car (so the new colour can be watched) and the booth's **status chip** on
   the floor in front of its mouth (`PAINT.chip`) takes over: a ring in the paint colour around a spray gun, filling
   over the whole respray (a stripe job turns it to the stripe colour), and the owner's mood as a face on its corner
   (it pulses once patience is low). The control column's ring fills with the spray progress too.
4. Spray: go in through the booth's north (personnel) end, behind automatic sliding doors that open for anyone at
   or walking up to the doorway, onto the work mat in front of the nose (it pulses once a canister is loaded and the
   player carries nothing more for this car) and stand still. The player first pulls on the white paint suit
   (`ch.setSuit`: cap off, a wipe from the feet up with a dressing pose, hood, respirator, goggles; `paint.js
   syncPlayerSuit`), sprays only once it is on, and keeps it on inside the hall until they walk out. The rack feeds the
   gun through the wall: the canister being sprayed shudders with a blinking amber light, and when it is empty the head
   lets go and it is lifted out. Each canister is `work` seconds; the booth's doors shut (`setLamp('spray')`;
   `SprayBooth.updateDoors` -> `setDoors(south, north)`): the bi-fold doors behind the car fold shut once nobody
   stands in their swing, the north sliding doors close whenever nobody walks through, the player holds a spray gun,
   a mist in that colour and a soft haze inside
   the glass (`booth.setHaze(hex)`), and the new colour **sweeps over the body from nose to tail** as progress
   rises (`setColor(hex, k)`), one section per canister.
5. Cure: all canisters sprayed -> the booth bakes (`setLamp('cure')`, amber lights; with the IR upgrade
   `setIR(true)` the infra-red arrays glow), its timer ring counts `cure` s (`setTimer`) and the status chip turns
   into the amber clock (mood face still on it). You are free to leave;
   this is the juggling moment (start the next car, fetch paint).
6. Done: `setLamp('done')` (doors open; the car backs out `PAINT.doors.release` s later, green beacon), masking off, gloss, confetti, payout pile beside the booth
   (`resprayPayout`), the car backs out, picks up its owner at `PAINT.pickupStop` and leaves in its new colour.
- Speedy / streak rules as in the garage (one shared streak). Repair-speed, capacity, supply and price upgrades
  apply here too.
- Chain (`PAINT_UNLOCKS`): more colours (customers only ask for colours you stock; more colours = more
  customers and, with premium colours, x`premiumMult`), second booth, **painter** staff (mechanic logic: reads
  the car, fetches the right canisters, loads them into the feed rack from its mat, walks round into the booth and
  sprays; with nothing in hand it goes straight in), **prep tech** (valet logic: drives waiting cars into free
  booths), infra-red lamps (cure time halves), stripe kit (some customers want a second colour as racing
  stripes: one extra canister, `setStripe`, x`stripeMult`).

### 4.9 VIP area "Platinum Club" (as built 2026-12-25, G3)
The garage is about flow, the club about care: few cars, each one an event, and skill pays. Files: `game/club.js` (car with its stars, gold lift, owners,
facility), `club-table.js` (turntable, cloth, goodbye, money), `club-staff.js` (doorman, host, master tech, detailer, barista), `club-guide.js` (first visit),
`polish.js` (the cloth, shared with project cars), `models/special/club.js` (tray, arcs, light sweep). Numbers in `VIP` and `VIP_UNLOCKS`.
Once the club stands no gold VIP comes to the garage lane (one that is on the lot finishes there). One car's way:
1. *Arrival.* A limo, supercar, classic or gold SUV rolls to the red carpet, its owner gets out by the door, walks the carpet and sits down on a sofa. At most
   two cars wait, only the first can be taken. Waiting costs nothing: nobody gets angry, no sand runs.
2. **Careful** (star 1). Drive it to a gold lift. An impact faster than `bumpSpeed` cracks the star: a thud, the car shakes, the owner winces. The edge of the
   club's ground is not a wall and never cracks it; a car that backs off a lift waits while the player drives.
3. **Fast** (star 2). `jobs` faults, a gold case each from the cabinet, whatever is broken; the movement, the sound and the picture in the bubble are the fault's
   own (`job.kind`, `job.type` is always `premium`). The sand (`patience`, 30 s) starts when somebody takes the car. Two or three faults are safe in one go,
   four need the bar, good upgrades or help.
4. **Spotless** (star 3). The doorman (there from the first day, free) backs the car onto the turntable. Walk round it with the cloth: the side one stands at goes
   from dull to mirror, by the metre while walking, by the clock while standing. All four in one flowing round: a light sweeps over the car.
5. *Goodbye.* The turntable turns the car to the exit (all the way round with three stars), the owner looks: delight, a bow and photo flashes, or a friendly nod.
   The money goes from their hand into the player's, or onto the tray at the carpet when the player is not near. Never on the floor.
- **The stars over the car are the only sign.** Open = outline, the sand star empties, the third has a ring of four quarters (one a side), earned = big and
  solid, cracked = grey. No fail, no red, no countdown: a star just stays empty.
- **Pay**: `vipPayout(kinds, { tier, stars, speedy, sides })` = faults x tier x `mult` (2.2) x `1 + starBonus[n]` (0, 35, 60, 220 %); without the third star every
  polished side adds `shineBonus` (10 %). Gems 1, with three stars 2; fame `vip` / `vipPerfect`. A slow club car does not end the garage's streak.
- **Staff bring two stars, the third is the player's**: the detailer polishes three sides and leaves the last one to the boss when the car has its other two
  stars (`finishWait` seconds, short when the next car needs the turntable). Without one of those two she does all four, so it is two again. Spotless is
  the player's star because it is the one that is fun by itself and takes five seconds: a reason to walk over, not a duty. Away from the club a quiet chip
  says that the last side waits (4.16).
- **Chain** (`VIP_UNLOCKS`): bar with barista (sand x1.5, guests drink), master tech (repairs, calm pace), host with desk (parks, never bumps, takes a car after
  `hostDelay` so the boss can be faster), paparazzi wall (guests twice as often, flashes), second gold lift, detailer with trolley. Manager: tray -> safe.
- Before host and tech are hired cars simply wait for the player. The garage's manager and dispatcher do not work here.
- Money (town stage, `club-income.mjs`): staff alone about $7.5K a minute with every piece, with the player there $10.4K; the difference is what special jobs
  bring in the garage. Table in `docs/gameplay-overhaul/reports/gameplay-3.md`.

### 4.10 Town life
- **Lanes and passing (as built, G4b, the user's request of 2026-12-25)**: lane centre lines are 0.98 m to each side of the middle of a street (`LANES` in `config.town.js`; everybody takes them from there or from `TOWN.roads`), kerbs
  as before. Beside the tow truck (1.7 m) in the middle of its lane whoever passes along the kerb (`passLine`, 1.05 m from the middle) has 0.43 m of air. `game/passing.js` are the shared eyes of customers' cars and traffic: everything is
  measured on real shapes (`ctx.capsules`), truck and car on the hook are one long thing, seen from 17 m, passed 10 m before it at the latest, indicator first. Nobody passes when the other lane is not free, people are on a crossing, they
  turn right after, or the truck rolls towards a corner. They pass a truck that does up to 4.4 m/s (faster, and the street is too short for it: then they follow), 3 m/s faster than it
  while it drives straight; whoever is beside it when it turns off drops back, its tail comes their way. Who stepped aside for a truck at the kerb decides again when it pulls out before them. Then they follow: 2.5 m behind it, 4.6 m when it stands; no honking before 5 s, nobody drives through it. A small step (up to 0.42 m) in one's own lane is enough for a car at the kerb.
  At the drives: who turns across the other lane or comes out of a drive waits for the cars on the street; trucks with their nose out are let out. The player's truck drifts to the middle of the nearer lane, at most 0.5 m/s, only while
  it is driven straight along a street (`keepLane`, vehicles.js). The hired driver backs up to a wreck on a stretch that is kept free for him (`ctx.keepOff`: only cars see it), and is let in at corners.
- **Traffic (as built, G4b)**: `game/streets.js` says who drives where and when (lines from tunnel to tunnel, `TRAFFIC`, `TRAFFIC_TYPES`), `game/traffic.js` how they drive. Only what is in the picture or within
  `activeRadius` exists; they come from where nobody looks. Lanes and arrows as painted: only the inner lane turns into an avenue, both avenues give way. Nobody stops on a crossing, in front of a drive
  (`TRAFFIC.clear`) or in a junction: a car waits before it until there is room behind it. For people on a crossing they stop at the line. People step out only before a car that can still stop at the line; after them it is the cars' turn, and it lasts until whoever has waited long
  at that corner has got a gap. At corners everybody on the street, visitors too, lets in who has waited; nobody starts over a crossing while somebody rolls out of a drive just upstream. They go round what stands in their lane when the other one is free
  (the player's truck, a bus, the hired driver hooking up), let the player's truck out of a drive, and back off a little when nose to nose. The boss who dreams in the road is honked at once and walks to the kerb.
  Customers' cars come first everywhere. `limit()`: no traffic while a test drive's car is there, 2 cars during a star's tour, 4 while the player tows; `ctx.streets.calm(id, n)` for anything else (time trial).
  Models are used again and again (`fleet` in traffic.js); one of each kind is built behind the title screen (`warmup.js`).
- **At the kerb** (`game/street-stops.js`, `STOPS`): the bus at its shelter (two out, one in; it drives by when a club customer is behind it), the ice-cream van in the lay-by at the park for a minute (up to three
  queue; it leaves as soon as the player is at a wheel), the rubbish truck at the green skip on Main Street, the taxi with a customer's friend for the lounge.
- **People** (`game/pedestrians.js`, `PEDESTRIANS`): twelve at most, five in the picture; pavements and crossings are a small net, they walk to spots (sea, benches, shop windows, bus stop). They are `Passer`s
  (crowd.js), wait at the kerb until the street is free, and after somebody has crossed it is the cars' turn. `ctx.walkers.person()` lends one to somebody else's play. Two or three wave after a rescue, a finished
  classic or when a classic drives by.
- **Gulls (as built, G4c)**: `game/gulls.js`, numbers and the 33 places to sit in `GULLS` (config.town.js), model `createSeagull` = a puppet (`sit`, `fly`). At most eight, only while the quay is in the picture; out of it they cost nothing. They sit on rail, piles, posts and a few
  roofs, never on boats (those bob in the shader). Somebody within 1.9 m (running 2.6), a car over 8 m/s or a horn within 7 m sends them up, the nearest first, against the wind of the day; they circle over the water 7 to 10 m up, glide more than they flap and come down on a free, quiet place. `GULLS.tall` lists what
  they fly round: add whatever new thing stands higher than 2 m at the quay. While fish are in the bucket at the rod one sits on the pile beside it; nobody flies over the water he fishes in. `ctx.gulls.follow(object3d, { back, up })` -> `{ gull, stop() }`: one sails along behind it (the ferry); `ctx.gulls.scare(pos, radius)`.
- **Golden wrenches (as built, G4c)**: `game/wrenches.js`, places `TOWN.wrenches`, numbers `TOWN.wrench`. Sixteen lie where somebody left them, on or against something that stands there in every state of the town (oil drums, a bench, a box of
  fish, a coil of rope): they do not hover or turn. Nothing announces them: a glint every few seconds, two soft notes within 5 m, and the cat looks towards the nearest one. Within 1.25 m he picks it up, holds it up for 1.5 s and puts it away; a push of
  the stick ends that at once, with full hands it goes into the pocket. Saved the moment he takes it: 3 gems, fame, toast "Golden wrench 3/16". The sixteenth: 30 gems and, once in a save, his cap goes up and comes down golden (`state.goldCap`, comes along on the
  ferry, glints now and then, goes with the fisher's little fish). The next town hides sixteen again. The row in the Fame panel comes with the first one. A new place: run `findsPlaces findsPlaces2` and the six `findsHour` jobs.

### 4.10b Nobody is held for good (`src/game/crossing.js`, `room.js`, `cars.js`)
A late garage stood still for good: the valet drove off into the exit lane although it was full, a car backing off its lift stood behind him, both waited for each other, and the player was wedged between them. Cars stood inside each other for a third of the time, because after a few seconds everybody was allowed to squeeze past. **One rule instead:**
- **The exit lane is a crossing** (`crossing.js`, `sys.cross`). Whoever drives over it (valet, player) or backs into it (a car off its lift) asks for all the ground he needs to get right through, and goes when all of it is free (`ask`). The cars in the exit lane stop before ground somebody has asked for (`rest`); whoever is on it
  already drives on, off it. So one only ever waits for cars further down the lane, and those drive off at its end: no ring is possible. Until then the valet sits in the car in its lane slot, the car off the lift stands under the roof. Between the two lanes nobody ever stops, so the player always gets out there.
- **The player at a wheel asks too**, without knowing it: within 2.3 m of a free lift's column the exit lane leaves a gap for them, as long as they get on (`player.standT` < 3 s: seconds without moving half a metre, *whatever the stick says*).
- **Nobody squeezes past anybody on the lot** (z < 10.5) any more. In the street the rules of 4.10 (passing) hold. The club has no exit lane and keeps its own order. A special customer's car waits at the edge of the lot until it gets over the exit lane to the boss spot in one go.
- **Left standing** (`standT` > 10 s, stick at rest or pushed against something): the player's car does not hold the crossing any more; cars drive round it where there is room (`goRound`), else past it at walking pace. Something else that stands there (a truck): after 8 s.
- **The lane lets the player out** (`letOut`): with the player's car in front of the lane's first car or behind the lane, everybody in it backs up 2.5 m, the same polite gap a pushed wreck gets.
- The valet's way: between the two lanes to the lift, then straight over the exit lane; to the last lift behind whoever stands at the pick-up stop. That lift's cars back out 2.9 m before the stop (`depart`).
- **The player's body** (on foot, a customer's car, truck, classic, a wreck that is pushed) moves with `stepBody()`: it never gets deeper into a car than it is, every step that leads out is free, and it is eased out at 1.6 m/s where there is room. Walls are hard. `car.speed` of the car the player drives is how fast it really moves.
  `WayOut` (`player.wayOut`) is the net below: shut in on all sides and pushing for more than a second, the body inches out between the others (1.7 m/s). `counts.shut / squeezed / freed`: the checks want `squeezed` next to never.
- **Customers' cars see the player's car by its real shape** (`solid()` in passing.js, like the truck): they brake, wait, honk once after 2 s.
- **People at a kerb** wait 2.5 s at most for a car that stands or creeps, then they go (`walker.js`).
- **Manners of everybody who drives by himself (as built, G4f)**, the same in the street and on the lots, instead of squeezing past after a few seconds:
  - *Eyes along one's own way*: round the bends too, by real shapes (`onWay` in cars.js), and braking in time everywhere. Who stands is decided by the metres really made (`pace` in passing.js), never by what the stick asks for.
  - *The line is in the order in which they stand* (`sys.order`): a car set down by the truck or just filled at Pump & Go comes before one that is still on its way.
  - *Two in each other's way*: past each other where there is real room (one of the two, not both at once), else one backs up two steps: the later one of the line, whoever backs off a lift (forward again), a town car before a customer; whoever stands behind makes room first (`roomAgain`, `askBack`). Rings of three or more are recognised
    (`waitsFor`) and end the same way; the hired truck with nothing on its hook backs up as well (dispatcher.js).
  - *At a drive*: whoever turns in goes before whoever comes out, also when both wait for the same gap; decided by the seconds they need (`turnsAcross`).
  - *The end of the way in is kept free* while a truck comes in with a car on its hook and until that car has rolled into the line (`sys.setDown`; they wait at z 10.3).
  - *A way round somebody left standing* claims its ground like everybody who crosses the exit lane (`cross.round`) and is given up when somebody has come to stand in it.
  - ***Whoever stands in the player's way backs up*** (G4h; `MakeRoom` in room.js, `giveGround` in cars.js, traffic.js, dispatcher.js): the stick has been pushed for 1.6 s and the truck, the wreck on its hook, the classic or the customer's car has not got half a metre on (or it wriggles within two metres for 3.5 s): everybody it pushes against is asked. Who has room behind backs up two steps, white lamps on, and waits a moment so the player goes first; else whoever stands behind him does it first (`counts.asked`, `.none`).
  - *Nobody drives into what the player steers*: a step that leads deeper into it is not made (`intoPlayer`, `keepOut`). Whoever cannot make room (a car backing off its lift, out over the exit lane) nudges the player's car aside at half a metre a second, bumper to bumper, as long as that has room to go.
  - *A car the crew brings home* (`fetch.js`) comes onto the lot from the west along the free strip and asks for the exit lane like a special customer; one that was left in the exit lane itself goes out with the others and round, never against them.
  - *Whoever stands in the street does not set off beside somebody who is just driving round him* (`passed()` in traffic.js).
  - *Driving through somebody is no rule any more.* It is left as the very last way out: after 12 s where nobody looks, after a minute in the picture, and counted (`ctx.forced`; the watchdog lists it).
- **The wide net**: `nice -n 10 node tools/gameplay-check/watchdog.mjs` runs sixteen long jobs with ten sets of random numbers each and writes one table of who stood for good and who was in whom (`lib/watch.mjs` looks at every step). Run it after every change that puts something new into the town: it moves the random numbers of all jobs.
- Checks: `wayOutLane`, `wayOutLift`, `wayOutTruck`, `wayOutFoot` (320 random places), `shutIn`, `backOff`, `leftAtTheWheel`, `makesRoom` (nose to nose, on the lot and in the street), `fetchedHome`, `notThrown`, `flowLate1..4`; the watchdog for every long run is `lib/flow.mjs`.

### 4.11 Main Street, salvage yard, project cars, showroom
- Gate: hoarding fence along the back lane and boom gates on both avenues. Pay pad in the west alley. Bought:
  panels fall away one after another, booms lift, ring traffic starts.
- **Project cars (as built 2026-12-24, G2)**. Files: `game/project.js` (record, steps, what comes next), `project-car.js` (pushing, the car on a lift / in a
  booth, cars that move by themselves), `project-steps.js` (colour, polish, sale), `yard.js`, `showroom.js`, props in `models/special/` (`yard.js`, `tarp.js` = a real cloth, `smoke.js`), numbers in
  `CLASSICS` and `PROJECT`. One at a time, no clock, saved in `state.town.project` (fields at the top of `project.js`); a reload finds it at the last place.
  A chip and the guide show the next step (`ctx.project.next()`).
  1. *Find.* Three stands, a tarp draped over the real model (outline), price, a star if it is missing in the collection. One of three is always missing, one is
     affordable (`chooseOffers`). The yard man comes to the stand you
     look at; paid, he pulls the tarp off with both hands and the board shows the name. Stands change every `refresh` s and after a sale, only off the screen.
  2. *Home.* The yard man rolls it backwards out of the gate onto the kerb (`PROJECT.kerb`). Hook, towing and drop are the rescue's own code (`ctx.rescue.addHaul`);
     it is put down on the marked place `PROJECT.lot`, a lay-by between two flower beds, from either end; over it the truck goes slower (`lot.care`), so a late thumb stops in time. No truck, or the hired driver is out with it: the yard's truck brings it.
  3. *Make it run.* Walk against it and you push: the stick says where to, the player walks round to the end that has to be pushed. Customers waiting in the
     drop-off lane back up and let it through (`cars.makeWay`). The valet keeps a lift free while you
     stand at it. Mechanics help when no customer needs them; untouched for `crewAfter` s while cars wait, it comes first. Idle mechanics come over for the last part (`watchSpot`). Two tries, a bang, a black cloud, the car
     jumps, then it runs: cheers, 3.4 s. Until it has a colour it smokes a little on the road. Stand at it and you are in, else the crew parks it on the marked place after `hopIn` s.
  4. *Drive it.* A player vehicle (4.4) that also parks on the marked place and on a free turntable.
  5. *Colour.* Into a free booth (the prep tech keeps one free); any first can decides the colour, then painters help. Nobody brings one while customers wait: it is parked
     outside. Without the Spray Bay the patched look stays, `noPaint` x the price.
  6. *Polish by hand.* On a free turntable, else on the marked place: 3.4 s a side standing, 2 s walking along it, bars on the floor fill up. With the stick at rest the player steps up
     to the panel; a glint runs along a finished side. Then its moment, camera closer: it turns once
     (on the lot it winks with its lights), glints, the collection, the bonus.
  7. *Sell or keep.* Stop at the yard's kerb for 1.5 s: base price at once (never less than `minSale` x the wreck), the yard man gets in and drives it away. Turntable: its sign says MY CAR; stand still at it for a second and
     it turns to FOR SALE ($ x `showroomMult`); a buyer comes after `sellTime` of play, looks it over from all sides, nods, gets in and drives it away, the cash lies on the desk (saved).
     You can take the car back until the buyer sits in it. Kept cars keep their turntable while you drive them; each different one: garage customers come 2 % more often.
- **Who waits**: a truck has one thing on the hook; while a wreck hangs on it no new call comes in. The hired driver leaves the truck alone for the first minute a wreck waits. Special
  jobs only come while the player is on foot on the lot, so never while they tow, push or drive.
- **Ferry**: the project and the showroom's cars come along and wait until the next town has a yard / a showroom.

### 4.12 Side businesses and the lunch run
Each place has three layers: it **earns alone**, it **looks busy because it is busy**, and it has **one toy for the player**. All three are built
(G4). Nothing at them can fail: a toy done badly pays as if the staff had done it.
- **Till** (`game/business.js`, `createTill(ctx, id)`): `BUSINESS[id].income` a minute x shopMult x fame (`tillRate`), at most `capMinutes` of it, saved in
  `state.town.tills`. The rate never depends on who is watching: while guests are simulated it is held back and hops onto the heap when one pays (`till.pay(from)`), else it
  simply grows. The heap is a cash pile (walking past takes it) as high as the till is full; amount and bar show within 6 m, never as an alarm. Closed or in the background: `fillTills` in
  `state.js`, no screen of its own.
- **The Greasy Spoon** (`game/diner.js`, `diner-people.js`, `diner-guide.js`, numbers in `DINER`): guests exist only within `live` m of the hatch. They come in pairs from outside the
  picture, wait on the pavement until their table has been cleared, sit, think of a burger, a pie or a shake (one big picture), eat, one of them pays, both leave their plates. The
  cook puts orders on the hatch. Waitresses take one plate after the other and clear the tables on their way; while the player is there they leave a plate alone for `leave` s.
  Nobody gets angry, nobody leaves hungry; plates always equal wishes.
  Tables: two on the pavement (level 1), then the terrace; `DINER.tables` a level; the roof terrace of level 5 is only to look at. The terrace is walked on, its way in is beside the door.
- **Carry plates**: on the mat in front of the hatch plates hop onto a tray (`stack.layout` and `stack.grip`: any other thing in the hands rides on it too), up to the normal carry limit, at
  most 8. Walking past a guest (`reach`) gives them the plate with their picture, never a wrong one; the bubbles of those who can be served have a gold rim. A tip each (`tip` average
  cars), as one number for those that come together. `run` in one go without stopping at a table one has nothing for: everybody claps, `runTip` more. Whoever walks off gives the plates back.
- **Lunch run** (`game/lunch.js`, `LUNCH`): three boxes on the hatch, one more every 30 s. They ride like parts, in the truck too. On the crew table in the garage (there once
  the diner is owned) they wait until somebody is hungry: mechanics **and valet** come one after the other when they have finished, nobody leaves a customer's car alone for it before `wait` s.
  Fed for 180 s they work and walk x 1.4 under a steaming cup; one chip in the HUD. The valet has to be among them: with four lifts the others wait for him, faster mechanics alone bring no car more.
- **Other people's cars** (`game/traffic.js`, `ctx.traffic`): both axles run on a line, only the speed is decided. They keep their distance to everything on their line, wait at the kerb before they
  join a street, signal, stop for people, and come and go where nobody looks. `visit(id)` = to a place's post and away again (`VISITS`, `away` = legs of the way out, `back` = reversing);
  `drive({ legs })` = any other way (ordinary traffic, 4.10, comes on the same rails). Somebody is always at the wheel. Customers' cars see them as people (`ped`): they wait, they do not honk.
- **Solids** of all three places come from the model's file and change with the level; whoever stands where something new is put up is moved aside in a small step first (`addSolidsFor` in `town.js`).
- **Nobody walks through anybody** (`game/crowd.js`): guests, staff and shoppers of these places are `Passer`s (a `Walker` with `enter()` / `exit()`). They bend round each other, rather on their right, never
  closer than 0.42 m; whoever stands idle in the way steps aside and comes back; face to face in a narrow aisle one goes back and lets the other through; the player is never held up, only shoved past gently. Couples who wait for a table
  stand at the kerb (`LINE`), further east while a stranded car stands there. What the player carries rides on the truck's deck (`stack.rideOn(model.deck)`) while they drive it.
- **Pump & Go** (`game/gas.js`, `GAS`): cars from West Avenue stop under the canopy, one place at level 1, two from level 2, an attendant each: nozzle from the pump, a real hose to the flap, back again, then the car goes. Every fourth
  filled car (`toGarage`) becomes the garage's next customer on Harbor Street, instead of one the spawner would send (`cars.arrive`, a lane slot is held for it). `spawnBonusPerLevel` = 4 % more customers a level.
  **The exact fill**: standing still between pump and car takes the nozzle; counter and ring over the car and the dial on the giant pump climb, quick at first, slower towards the end. Walking off in the green part = "clack", a round
  number ($20 .. $50), a tip. Too early: the attendant tops it up. Too late: it clicks off by itself. Three in a row light the globe on the roof for a minute and pay more. Rules of the ring: `game/exact.js`, shared with the perfect turn.
  The attendants leave the nozzle to a player who is filling (`leave` s), not to one who only watches. No visitors while a stranded car stands at the way in (rescue spots h6, h7, h4).
- **The market at Pump & Go** (`game/gas-shop.js`, `GAS.shop`, places from the model: `M.gasShop(level)`): only to look at. The money is the till's; a buyer pays in what it has earned since the last one, never more.
  A *driver* (half of them, at every level) gets out while an attendant fills the car, walks round its tail to the hatch, buys, comes back with a bag, throws it in, gets in; only then the car goes. Not when the boss fills by
  hand or stands within 3 m of the car, not when somebody is in line, not when the car is nearly full. Once it is full they walk faster. If the lane stays shut (the boss stands in it) they go round the pumps' far side.
  A *shopper* (level 5, two at most) is one of the town's strollers: looks at one or two crates, takes a fruit, puts it on the hatch, pays, strolls home with the bag until nobody sees them.
  Who has no place yet waits a step behind the last car, so that people fit between the two bumpers, or on the avenue if its tail would stand across the pavement (`holds`). A car that a long one in front keeps
  0.8 m or less short of its mark counts as there (`near` in gas.js): before that the second place stood unserved until the first car had gone. A filled car that drives on to the garage keeps its driver (`ownerLook`).
- **Quick-Fit Express** (`game/quickfit.js`, `QUICKFIT`): one bay, two from level 2, two mechanics each. They take the wheels off one after the other, carry them to the tyres, bring new ones, tighten the nuts: about 25 s a car. A car backs
  off the lift and leaves forwards; only one car moves on the forecourt at a time.
  **The pit stop**: a car has come up in bay 0 and the player is there: the chequered mat lights up for `offer` s. Step on it: the crew does the front (faster than usual), the player the back: walk up to the wheel, to the tyres, back,
  other side. Within `reach` the hands do the rest (`player.hold`), no grip takes longer than 0.55 s. The board on the wall counts up, bands and own record (`state.town.pit.best`) on it. Gold: caps fly, the car leaves with spinning
  wheels. Walking off, or 12 s of nothing: the crew finishes. Both places: `game/place-guide.js` shows each step once.
- **Money** (`tools/gameplay-check/place-income.mjs`): the first level adds 15 to 25 % when it can be bought, pay-back 11 to 33 minutes, all three at level 5 bring what garage, Spray Bay and club bring by staff in the late game.

### 4.13 Depot and academy
- **Harbor Parts Co.**: teal pad in front opens the **Pro Gear** sheet (`PRO_UPGRADES`), same sheet UI as the
  garage upgrades.
- **Wrench Academy**: pads hire **floor managers** (`MANAGERS`): a manager walks their facility, carries every
  cash pile to one safe (one collection point for the player) and makes that facility count for offline income.

  Built (`game/manager.js`): the manager carries the cash of every **bay** to the safe; tips and wash coins stay the player's to collect. What the safe
  holds is saved (`state.town.safes`). Offline: the Spray Bay counts half without its manager; the garage counts in full with or without one (as before).
- Pro Gear as built: Deep shelves = +1 on every shelf and paint tank (`stationMax` hooks; more than 5 parts stand in two columns), Crew training = +10% work and
  walking for mechanics, painters, valet, prep tech, tow driver and managers (`crewMult()`), Service charm = +3% on every payout, Truck tuning = +6% speed when
  the player drives, Word of mouth = +15% fame.

### 4.14 Town events
(Not built.) An event with `needs` must ask `placeWorks(needs)`.
Once Main Street is open, every `TOWN_EVENTS.every` s one event the player qualifies for starts: banner, sfx,
timer chip. Rush hour (garage arrivals x2), VIP convoy, storm (three rescue calls in a row, rain), depot sale.

### 4.15 Ferry
The goal of the game. Needs every property owned, the garage complete, fame 21 and the price.
- **It comes and goes (as built, G4d part 1)**: `game/ferry.js`, numbers in `FERRY` (config.town.js), models `createFerry`, `createFerryWake`, `createFerryTerminal` (`setOpen`, `setNext`). A turn is about four minutes: in 32 s, about 100 s at the quay,
  out 21 s, 80 s out of sight. After the town has opened the first one comes after 9 s; a loaded town finds it at the quay. Its way is a table over time (`game/ferry-way.js`): from the south, slower, round to port, stop, backwards on an arc to the berth, at least
  0.4 m clear of the quay; out on the same arc, then once more past the square. `node`-check: `ferryWay`; whoever moves the berth, a boat or a buoy runs it.
- **The quay, step by step**: `land`, `down` (ramp), `off` (two cars, then three or four people), `open` (barrier), `on` (cars, people, one who is late and runs), `shut` (barrier, ramp), out with the horn. The ramp moves only when nobody is under it or on it, the barrier
  comes down only on a free line, whoever is on their way aboard is waited for. If the player stands in the way (on foot, in the truck, in any car), everything waits for him as long as he likes; a short horn after 5 s, then every 11 s (`polite` cars do not honk or push).
  He cannot get aboard by accident: the ship lies over the water, which is solid for him.
- **The square** (x 50.5 to 61, z 15.5 to 23.5), from west to east: waiting people beside the ramp under timetable and glass roof, the way out for cars (x 52.9), the parking bay (a truck in it is 0.3 m clear of them), the ticket house with the ticket pad before its window. In front of it the waiting lane (z 21.2, nose to
  the barrier at x 53.8); cars turn in behind the ticket house (x 61.5). Keep all of that free. Harbour Street is one-way east, so cars off the ferry leave through the tunnel. Lane taken by somebody (a truck left there): nobody turns in.
- **Who they are**: the town's own cars and people. `TrafficCar.release()` hands a body to the deck, `drive({ own })` gives it back to the street; `ctx.walkers.person({ extra })`, `walker.carry = (dt) => ...` = somebody else moves them. Aboard, both hang in `ship.deck` and rock with it.
  Suitcases: activity `case`. When nobody looks and the player is farther than `FERRY.reach`, nobody exists and only the clock runs; coming back in the middle of its stay he finds it loaded.
- **Picture**: whoever stands on the square sees the picture move over to the ship and draw back (`FERRY.look`), never so far that he leaves it himself. Wake and foam are drawn by the graphics card from five numbers a frame. A gull sails along.
  Cost: ship with all on it 13 draw calls; the wider picture on the square 186 to 200 (the garage: 173).
- **The ticket**: first the joy (confetti), then the window: next stop, what comes along, what stays behind. "Not yet" keeps it; a teal "Set sail" pad stays before the ticket window (also after a reload) and asks again, for free.
- **Setting sail (as built, G4d part 2)**, three files. `game/ferry-board.js` (`ctx.ferry.board()`): the ferry comes at once (18 s, or it is there already), empty, for him. His crew (whoever works in the places he owns) lines up along the quay; the dearest classic of his showroom and
  his tow truck, driven by his people, the cat on it, come through the waiting lane onto the deck. The real truck is away meanwhile (`mode 'away'`). Then the deck is ground for him (`openDeck` cuts it out of the water box), on foot or at the wheel. Once he is on it: barrier, ramp, horn; he may walk about until then.
  Whoever walks away (36 m) has said nothing: truck back at its place, ticket kept. Everything the voyage needs is made in these seconds, one thing a frame.
- **The voyage** (`game/ferry-voyage.js`, numbers `T`, `MOOD`): 14 s in one picture without a cut. The camera sinks from the game's place to above the wheelhouse (`engine.setCameraShot`, `gamePose`), looks back over deck, truck, cat and him to the waving crew; the ship turns until its stern looks along the town; the sun sets,
  the places light up one after the other, each a note higher, always one the camera sees, the garage last; the camera lets the ship go; mist; the next town's name. Sky, lamps, light on floors and water: `models/world/evening.js`, two draw calls; street lamps and windows are read out of the built town.
  In the thickest mist `nextShop()` runs (saved in the same moment): the voyage hangs in the scene itself and outlives the old world; the new ferry system goes on with it. The interface is out of the picture (`ui.film`, `ui/voyage.js`).
  Cost (2026-12-27): 338 draw calls at most on a phone; the old town is cleared in one frame and the next one built in the frame after it (`game/index.js`), the rest of the old one goes a few things a frame. No new customers set out during the voyage.
- **The arrival** (`game/ferry-arrival.js`), 15 s: morning, the bay with one garage and empty plots, "Everything pays x3"; the ramp, he drives off; he backs the truck into the corner beside the garage, gets out, the cat behind him, and pulls the tarpaulin over it: that is the covered truck every new town has beside the garage (`lots.js` `tow`),
  it waits there until he has a shed. No price changes. A touch after 2 s skips to the mist, then to the quay, then to the garage. New harbour and streets are still closed: nothing in it needs them open.

### 4.16 Guidance
- **Pointers** at the screen edge for off-screen targets: active rescue, your parked vehicle when a call waits,
  an affordable for-sale / upgrade pad (one, the cheapest), a full till, a customer at a place you can't hear
  under 25% patience (bell, "Garage!" / "Spray Bay!", away.js), the current guide target. At most 3 at once,
  priority in that order (an away call puts its pointer first for 8 s).
- **Away calls** (`away.js`, per place you own: garage, Spray Bay; the club has its own quiet way, see the end). Once you can't hear a place
  (`ctx.hearing` of its bays is silent), it only speaks up when it needs you: while one of its customers is under 25%
  patience, a chip "Garage: Speedy bonus m:ss" (until that patience runs out) and the bell pointer; and once per
  customer the **call**: `call` sfx (shop-door bell) + one `warning` vibration. A place calls at most every 45 s,
  never within 10 s of you leaving it, never while a panel is open or you tow a rescue (the call waits), and after
  2 calls you didn't come back for only the chip and pointer remain until you are in earshot again. The first pile
  you collect at a place after 30 s away plays `homecoming` (coin cascade + success vibration). Nothing shows what a
  place earned while you were away. A place with `fac.wants()` (the club: a car whose last side is left to you) never rings: a chip and the pointer,
  at most every 90 s, and not again after 2 you did not come for.
- **Town map** (HUD button): districts, roads, properties (owned / for sale with price / locked with fame),
  tills, the player, the truck, the active call. Tapping a place sets the guide target there.
- **The guide** (6a.8): one pin, one lit outline, one trail. In the garage it leads through the first steps until the third purchase, and any
  time to a free lift while a car is driven there. At the club each of its five steps once (car, gold case, work mat, cloth, tray), only while the player is there. After the town opens: tow pad -> truck -> first call -> drop zone, every hook-up and drop
  while the player drives the truck, the project car's next step, the next gate of a test drive, a place chosen on the map.
- First-time hint toasts per system (saved in `state.town.hints`).
- Daily missions (`core/missions.js`, numbers in `MISSIONS`): five garage ones, and up to three town ones once the town is open (rescues, resprays, washes; perfect
  VIPs, tills and classics once those places work). Only missions that can be finished are given; one that became impossible is swapped, the others keep
  their progress. "Buy 2 new things" counts every purchase made with cash (`stats.purchases`). "Earn $X" = 7 minutes of the income measured while playing
  (`state.income`), at least $500 x shopMult, fixed for the day; offline earnings and gem packs do not count (`addCash(..., { gift: true })`).

### 4.17 Offline income
`offlineRate()` adds: wash fee per garage car; paint shop if a painter and the prep tech are hired; the club if
host and tech are hired (two stars a car); a facility only counts in full with its manager, otherwise at 50%. Side
business tills fill up to their cap. Capped as before.

### 4.17b Somebody is at the wheel of every car that moves
In the lane the owner stays in the car (`Owner` state `inCar`) until it stands at the front, or the player or the valet comes for it (`car.claim`, `car.called`); then out they
get, quicker when a bay is free. Off the lift a yard hand sits behind the glass (`HAND` in `getin.js`, grey, nobody else wears it) until the owner takes over at the pick-up stop.
Check: `atTheWheel` (no car moves empty, nobody is behind the glass and on foot at once).

### 4.18 Special jobs: only the player can do them
Files: `src/game/specials.js` (offer, car, driver, rules), `special-express.js`, `special-mystery.js`, `special-drive.js`, `special-star.js`, `turn.js`, `honours.js`, props in `src/models/special/`,
numbers in `SPECIALS` and `BY_HAND` (config.js), design in `docs/gameplay-overhaul/ONLY-YOU.md`.
- **Offer.** From the second mechanic on. The first after 60 s, then 85 to 125 s after the last one ended (about one every 2 to 3 minutes), only after 10 s on
  the garage lot. Never while the player tows a rescue or a tow is dropped, while a sheet or the upgrade board is open, or away from the lot. One at a time.
- **Boss spot** `LAYOUT.bossSpot` (4.2, 0.45): the painted star between the ways of lifts 3 and 4 at the hall front. No other car drives over it. The driver waves
  beside the car for 40 s; standing at the car gets the player in. Nobody comes: a shrug, the car leaves by the exit lane, nothing is lost.
- **On the lift** crew and valet leave it alone (`car.bossOnly`, `Bay.isWorkable`); an idle mechanic watches with folded arms. 45 s without the player near it, or
  100 s without anything happening, or time over: it becomes a normal car and the crew finishes it for normal pay. It can never block a lift.
- **Pay** (`rewardFor`) is `mult` average cars (`averagePayout()`), 4 to 11 for express and 3 to 9 for mystery, growing from the second mechanic to the complete garage, and on top
  `SPECIALS.minutes` (2.1, the other kinds in proportion to their `mult`) of what the town brings beyond the garage's own 12 cars a minute. So the garage is worth coming home to at every fame, and the first
  hour is as it was. What the town brings is `townIncome()` (core/missions.js): measured while playing, without the boost and without special jobs and sold classics (`countLump`), so the pay
  cannot feed itself. The bubble shows the sum, and exactly that is paid (`car.reward`).
- **Express job**: a service car (`look.service`), 2 or 3 different parts, a ring on the floor that runs out. Time = the shortest way at the player's upgrade level
  (`needTime`) x 1.7 x 1.35, 18 to 45 s. In time: the sum, a salute, lights and siren on the way out. Late: a normal car.
- **Mystery fault**: "?" on the bubble, four check spots round the lift. 0.8 s still at one shows what `SPECIALS.mystery.signs` says for the fault; for a wheel the lift
  lets the car down until it just turns, for the tail onto its wheels. In 60 % of the cars one sign keeps quiet ("fine"), so no single spot always tells. A part is
  tried by standing still on the work mat with it; a wrong one hops back and the job pays normally. Symptoms of solved cars go up on the board beside the roof sign.
- **Test drive** (`special-drive.js`, numbers in `DRIVE`; once the town is open): off the boss spot, out of the lot, through the 6 or 7 gates of a course (west, east, main:
  never the same twice in a row) and back. No clock. A mug of coffee on the roof and five sparks: a bump, a cone, a gate left out or a hard stop (from over 5.4 to under
  1.3 m/s within 0.5 s, so: letting go of the stick at full speed) costs one, one always stays. Pay = 3.5 to 10 average cars x 1 / 0.85 / 0.7 / 0.55 / 0.45. 45 s without
  moving: a runner comes, the player gets out, the car is driven home (`fetch.js`, `way.js`) and pays like a normal one. Other cars give way to it (`ctx.movers` ahead of it,
  `car.holding`); while it crosses the lot no car backs off a lift for 8 s at most (`cars.clearWay`). A gate slides up to 4 m to where there is room; a course whose line is
  closed by something solid is not offered (`passable`). The car never sees a lift: `car.ownWay` (contract at the top of `specials.js`).
- **Star customer** (`special-star.js`, numbers in `STAR`, twelve celebrities in `models/special/star.js`; with the Spray Bay or the wash, at most every fourth offer): a club car
  gets everything, the player drives it from shop to shop: 2 repairs on a lift -> 2 cans of the star's colour in a booth -> through the car wash, sitting in it. The bubble shows
  the shops as pictures and ticks them off. When a bay is done the player gets in by standing at the car, it backs out by itself (`ownWay.rides`, mode `ride`), then the
  stick has it. In the booth it is a car of the Spray Bay for that time (`lendToPaint`), the wash takes it with `ctx.wash.take(car, onOut)`. Once it is within 24 m a booth
  and the wash are kept free (`ctx.specials.holdBay(place)`), 25 s at most. The star is with three fans at the kerb meanwhile, and at the way out of the wash when the car comes
  out (without a wash: at the boss spot). Pay 2 to 4.5 average cars for each shop, 12 fame each, and a signed photo (`state.specials.photos`): the board right of the lounge's sign
  shows all twelve, the last one gives 40 gems and a golden star on the garage's sign. No clock: nobody near for 60 s, or left standing on the road for 60 s: the crew
  finishes it (painters, a yard hand or a runner bring it home) for normal pay.
- **By your own hand** (`state.byHand`): cars in a row, finished in time, with at least one job mostly done by the player; a special job won counts 3; a late one by hand
  starts again; the crew's cars and special jobs never break it. 15 golden wrench, 25 sparkling boots, 40 gold frame round the roof sign, 60 and every 20 the crew applauds.
- **Perfect turn** (`turn.js`, numbers in `TURN`; not a special job, on every repair of the player's): while they work a ring runs round them, 14 % of it golden, somewhere
  in its second half. Setting off while its end is in the gold finishes the job at once and pays 0.3 average cars; after three in a row the gold is 10 % and pays 0.6. Standing
  still works as ever, setting off elsewhere pauses the job as ever. A ring is never shorter than 0.8 s: when a job is quicker than that, one ring runs over everything that lies at
  the car, one hit finishes all of it and pays for up to 2.5 jobs. No ring before the third purchase, on express jobs and project cars.
- **Another kind**: a file that calls `registerSpecial(id, def)` (contract at the top of `specials.js`), an import in `features.js`, its id in `SPECIALS.order`.

### 4.19 Pastimes: the garage cat
Files: `src/game/cat.js` (visits, bowl, tag, save), `cat-acts.js` (what it does), `cat-walk.js` (how it gets about), model `src/models/play/cat.js`, numbers in `CAT_LIFE` (config.js). Nothing depends on it, nothing
announces it, it costs a tin now and then.
- **It comes** 150 s of quiet play on the lot after the second mechanic: sits outside by a pillar, on the side the player sees, and looks, runs off when somebody is within 2.4 m. It comes while its place is in the picture, and a visit that was not seen for 5 s does not count. 90 s later it sits inside by the wall, 70 s after that by the
  empty bowl at the west pillar, and stays. Standing at the bowl fills it: a fish from the pier, a lunch box from the hatch, else a tin for 0.1 average cars. It eats, and is the player's. One line of text, once. Coat (three) and first name are chance;
  a tap on the bowl's tag gives the next of ten names. Save: `state.cat` `{ stage 0..4, t, coat, name, fed, bowl, gift }`, outside `state.town`: it comes along on the ferry.
- **Acts**, one at a time: rest (sits, washes, sleeps in the sun by the door, stretches), follow, bonnet, bench (south bench of the crew table, when nobody eats), eat, ask (hungry: comes over, leads the way to the bowl, 40 to 70 s apart),
  gift (once a real day: a gem, or half a minute of the town's income; the coin stays on the floor until somebody steps up to it), tell (sits down and looks towards the nearest golden wrench nobody has found). Standing beside it
  strokes it, standing still for 4 s with room round the legs gets a rub. A busy player is on foot for a few seconds at a time only: when following is more than 20 s overdue it gets up from its nap for somebody on foot within 9 m (`follow.miss`, `.see`). While it is stroked (`ctx.cat.cosy`) no special job is offered.
- **Bonnet**: a car that has just pulled up at the front of the lane, no VIP, special or rescued one, none with a dead battery (its bonnet stands open) or a sick engine (it smokes), and only where `createCatSpot` finds a place. The cat
  claims it (`car.claim = 'cat'`), so valet and player leave it alone, its sand stands still, the owner smiles; the valet takes the next one. 20 to 32 s, or until the player steps up to it: down in about 3 s, then the car is theirs.
  A car that wants to roll up waits (`maxSpeed` 0). No line in `cars.js` is needed; `ctx.cat.on(car)` tells whether it lies there.
- **Getting about** (`cat-walk.js`): A* on a 0.3 m grid round everything solid, lifts, standing cars and standing people. Every frame it looks 1.15 s ahead along the ways of cars and people (`path`), and goes where it stays clear; from a car
  the player drives it keeps further away; the time it needs to turn round counts, and in front of a free lift somebody drives at it does not go (it trots across lift mouths at any time). Caught out all the same it leaps aside. It never blocks anybody; asleep on the floor it is a small capsule nobody steps on.
- For checks and the dev console: `__game.world.cat.state()`, `.come(stage)`, `.want('rest' | 'follow' | 'bonnet' | ...)`, `.hungry()`. Film: `tools/gameplay-check/browser/page-cat.mjs`. **Another act**: one entry in `ACTS` of `cat-acts.js`, chosen in `next()`.

### 4.20 Pastimes: fishing off the pier
Files: `src/game/fishing.js` (place, phases, stick, bucket, board, save), `fish-fight.js` (the tussle, no drawing: a check plays hundreds), `fish-sea.js` (shadow, shoal, leaping fish), models `src/models/play/fishing.js`, `catches.js`, numbers in
`FISHING` (config.js). Nothing announces it, nothing needs it; the garage earns on meanwhile. The place is the end of the pier opposite the garage; fish jump there now and then, which is seen from the quay.
- **Begins** by itself for somebody who stops at the end of the pier (0.3 s, empty hands), never for somebody who walks. **Ends** in every phase when the stick is held for 0.42 s while nothing is on the line; on the hook a pull is a
  pull, there it ends by holding the stick towards the water for 0.8 s (or by pulling until the fish is off, and on).
- **A round** (about 20 s): cast, wait 2 to 6.2 s, a **shadow** comes, looks, nibbles (`shy`), then the float goes under: pull the stick away from the water within about 1 s; every direction counts except towards the water. Its size
  and shape say what comes; what is not a fish has no shadow. Too early or too late costs this one, the line stays out. A flick while he shows the catch goes on to the next cast.
- **The tussle**: pull and it comes nearer. When its shadow turns away and the rod jerks it is about to run: let go. Pulling against a run bends the rod and turns the line red; after `hold` seconds the fish is off, nothing else happens. Letting go loses
  nothing. Pulling again within 0.5 s after a run is a heave: a good bit nearer at once. Some fish leap in their runs.
- **What keeps it alive**: nine fish that pull differently and five odd things, every one with its length and a record; after 6 to 10 catches a **shoal** comes by and three or four bite at once; from the seventh catch on a pike or an old catfish may
  **swallow** the small fish on the hook. The very first fish (a perch) waits 4 s and never gets off; during the first three a white stick shows the thumb what to do (`ui.nudge('pull' | 'let' | null)`).
- **The board** beside the pier keeps the fourteen kinds, the golden one comes after 38 catches at the latest. All fourteen: 25 gems and a little fish on the cap for good.
- **The bucket** goes along in the left hand. At the diner's fish box at the foot of the pier it is emptied, the cook pays per fish: `catchPay(id)`, half of what special jobs bring in the same time (check `fishWorth`; the money counts as a gift, not as earned
  by work). With a hungry cat one fish stays in it for the bowl. The empty bucket waits beside the box and comes along on the way out.
- **Camera**: `ctx.cam.low(zoom, tilt)` and `focus`, `setCameraBounds` is widened while somebody is on the pier. The edge pointers are out of the picture meanwhile (`ui.calm(true)`), chips stay. `ctx.fishing.busy`: no special job is offered.
- **Water it uses**: x -0.5 to 5, z 24.5 to 31 (jumping fish x 0.4 to 3.2). Nothing else should swim, sail or land there. Save: `state.fish` `{ best: { id: cm }, n, dry, bucket: [ids], cap }`, comes along on the ferry.
- For checks and the console: `__game.world.fishing.state()`, `.fish('pike')` = the next one that bites. In the page: `tools/gameplay-check/browser/page-fish.mjs` (`hands(20)` plays with a finger on the glass).

### 4.21 Pastimes: the time trial
Files: `src/game/trial.js` (arch, box, lamps, gates, ghost, board, camera, prize), `trial-lap.js` (the rules without any drawing: way round, gates, pace, medals, ghost; a check drives hundreds of laps with it in a second), models `src/models/play/trial.js` and the
gates of the test drive (`models/special/drive.js`), numbers in `TRIAL` (config.js). There from the moment Main Street is open. Nothing announces it, nothing needs it.
- **Begins** when somebody stops one's own vehicle (tow truck with nobody on the hook, a finished classic) in the painted box before the arch on Main Street (x 19.6). While such a vehicle is within 18 m the lamps run along the arch's roof, the box glows and
  the board shows that vehicle's times. Three red lamps, green, off. The car is held until green; pushing the stick no longer than half a second before (or a quarter after) is a **quick start**. Whoever drives through, however slowly, is never held.
- **A lap** goes once round the four streets, 258 m: Main Street west, West Avenue, Harbor Street, East Avenue. The clock runs from line to line, and the next lap begins at once. The first three starts show the white stick (`ui.nudge('go')`), otherwise no word is said.
- **Pace** is what one learns: every gate taken cleanly lets the car run 0.5 m/s faster, up to five steps, with a shove of 1.8 m/s on top that is over after 0.7 s (the notes rise, the car sits back, dust, the picture draws back a little); a cone, a gate left out or a bump costs one step, nothing else. Thirteen gates lie from lane to lane and on the inside of the bends, each where no lamp, tree or street sign stands between the camera and its cones, bar and arrows (measured with rays: `q.hidden(s, lat)` in the page script; ask it again when something is built beside the road); two stand on the
  road at a time, yellow arrows on the road run into the next one; the outer cone stands at the kerb, not where people walk. **None on Harbor Street**: customers' cars come and go there in both lanes. The gate at its western corner stands on the inner lane only (customers arrive on the outer one), the one after its eastern corner behind the crossing on East Avenue. Overtaking a car there without touching it counts like a gate.
- **Other cars and the gates**: a gate is not put up while a car stands there or will be there before him (`taken`, `crossed`), and is taken away again if one turns up in time; one that never stood counts for nothing. Whoever drives into a cone all the same knocks it over (`bowled`), nobody passes through one.
- **Corners he turns onto** (`TRIAL.corners`: West Avenue onto Harbor Street, East Avenue onto Main Street): cars on that street wait before the corner from 2.3 s before he comes out until he is 5 m on, as before people on the road (hidden `movers` with `ped`).
- **Pushed off the street** by somebody: for a second after a bump the time off the street does not count.
- **Over**, without a word: off the street (3.4 m from its middle on the inside, 6 m on the outside) for 0.8 s, 7 m back, no way made for 4 s, out of the vehicle.
- **Medals** go by the vehicle's own top speed (`targets(speed)`: gold = the whole way at that speed + 1.7 m/s, less 3 %), so a better truck has to be driven faster. Best time, medal and **ghost** are kept per vehicle (`tow`, the id of a classic). The ghost is the best lap, two letters every
  quarter of a second, about 200 letters a lap, at most 3.7 KB for all seven vehicles together. It thins out where it would stand in the player's car. A gold or a new record: paper from both kerbs, three times, each a little ahead, so that he drives through it. The best medal of a real day brings a small prize (0.5, 1 or 2 minutes of the town's income, a gem for gold); a better one later that day the difference.
- **The street**: no new cars from the moment somebody comes near the arch (`ctx.streets.calm('trial', n)`), people wait at the kerb when he reaches their crossing within 4.5 s (`ctx.walkers.clear` is asked through `trial.js` meanwhile). Customers go on as ever.
- **The pavement** (`pavement()` in `trial.js`, `TRIAL.aside`), every frame of a lap, for the whole crowd (`ctx.crowd.list`): whoever is on a pavement he comes onto within 1.1 s steps back to the wall or the railing (up to 1.1 m from his side) and waits until he is past; who is on the road stops short of him. Where they cannot go farther he is pushed
  back towards the street, and where a bus stands there too he brakes. It uses the crowd's own ways of making room (`back`, `away`), and switches the person's `giveWay` off meanwhile (that one shoves people sideways, into the road). Only during a lap: ordinary driving is as before.
- **Camera**: it looks to where the car will be in 1.35 s, so into a bend before it comes, and draws back with speed (`TRIAL.look`). Check `trialSeen` works out for a phone that the car stays in the picture and how long before one reaches a gate it is seen (1.1 to 3 s).
- Save: `state.trial` `{ best: { [vehicle]: { t, m, g } }, day, paid, starts, laps, last, speed, now }`. `ctx.trial.busy`: no special job is offered. The console: `__game.trial()`, `__game.world.trial.set()` puts the vehicle into the box. In the page: `tools/gameplay-check/browser/page-trial.mjs`.

## 5. Core contract (state, events) — owner: `core` agent
`state.town = { open, districts[], props{id: level}, unlocked[], fameXp, wrenches[], classics[], tills{id: $},
pro{key: level}, managers[], project: null | { id, stage, color, at }, stats{ rescues, resprays, vipServed,
vipPerfect, washes, restored, tips }, hints{} }`. Old saves load with defaults. `state.unlocked` stays
garage-only.

`core/state.js` additions (names are the contract; signatures may gain optional params):
`townOpen()`, `openTown()`, `districtOpen(id)`, `openDistrict(id)`, `propLevel(id)`, `owns(id)`,
`nextPropLevel(id) -> { price, fame, label } | null`, `buyPropLevel(id)`, `townUnlocked(id)`,
`markTownUnlocked(id)`, `fameLevel()`, `fameProgress() -> { level, xp, need, frac }`, `addFame(kindOrAmount,
worldPos?)`, `fameMult()`, `collectionMult()`, `payoutMult()` (price upgrade x shopMult x fame x collection x
income boost), `resprayPayout(cans, { tier, premium, stripe, speedy })`, `vipPayout(types, { tier, stars, speedy, sides })`,
`washFee(carTier)`, `proValue(key)`, `proCost(key)`, `buyPro(key)`, `addTill(id, amount)`, `takeTill(id)`,
`townProgress() -> { done, total, next }`, `carTypesAvailable()`. `repairPayout` gains `{ mult }` (rescue) and
uses fame + collection. `nextShop()` also resets the town (keeps gems, classics).

Events: `town:opened`, `district:opened { id }`, `property:changed { id, level }`, `townunlock { id, label }`,
`fame:changed { xp, level, frac, delta }`, `fame:levelup { level, unlocks[] }`, `vehicle:enter { id }`,
`vehicle:exit { id }`, `rescue:call { spot, until }`, `rescue:hooked { fast }`, `rescue:delivered`,
`respray:done { total, speedy }`, `vip:done { stars, total }`, `wash:done { total }`, `till:changed { id, amount,
cap }`, `wrench:found { count, total }`, `project:changed { id, stage }`, `townevent:start { id, until }`,
`townevent:end { id }`, `townpad:enter { kind }` / `townpad:exit { kind }` (`kind`: `'pro' | 'academy'`),
`garage:complete`.

`core/engine.js`: camera bounds / lead / zoom control as needed by 4.1 (`setCameraBounds`, `setCameraLead`).

## 6. Gameplay architecture — owner: `core` agent, then feature agents
The paint shop and the VIP club are structurally the garage again (lane, bays, stations, owners, staff, exit).
The garage systems must therefore be **parameterised by a facility layout** instead of reading `LAYOUT`
directly, so a facility is a layout + a few behaviour hooks, not a copy of five files:
- `LAYOUT` is the garage's layout; `PAINT` and `VIP` use the same key names where the meaning is the same.
- Hooks a facility supplies: how its customers and jobs are rolled, what a bay does between "captured" and
  "ready to leave" (garage: raise / work / lower; paint: mask / spray / cure; VIP: repair, then turntable),
  payout function, staff looks, where finished cars go.
- One global car list for collision, blockers and capsules; one player; one cash system; one streak.
- The garage must play exactly as before when no town feature is owned (regression check: fresh save, `?autoplay`).
`ctx` additions every feature may rely on: `ctx.facilities.{garage,paint,vip}`, `ctx.town` (districts, plots,
buildings: `ctx.town.building(id)`), `ctx.vehicles`, `ctx.solids` add / remove, `ctx.near(pos, radius)` (is this
close enough to the camera to animate / label), `ctx.pointers`.
**The `core` agent documents the real API in a new section "6a. Gameplay API (as built)" at the end of this file
when it is done; feature agents read that first.**

Until a model factory exists, gameplay reaches new factories through `import * as M from '../models/index.js'`
and `M.createX ?? fallback` (a named import of a missing export breaks the whole page).

Debug helpers on `window.__game` (extend the existing ones): `openTown()`, `giveFame(n)`, `buy(id)` (next level of
a property, no cost), `openDistrict(id)`, `unlockTown(id | n)`, `rescue(spotId?)`, `spawnPaintCar(opts?)`,
`spawnVip(opts?)`, `tp(placeId)` (teleport next to a property), `event(id)`.

## 7. Models API additions (`src/models/index.js`; implementation split across new files)
Unless noted: fresh object per call, origin at floor level, front faces +z, shadows on, geometry cached.
Buildings that have fixed interior positions in the config are built in **world coordinates** (they read the
config; gameplay adds them to the scene at 0,0,0); everything else is built at the origin and placed by gameplay.

**Cars (`cars.js`)** — `createCar(look)` also accepts the types in `TOWN_CAR_TYPES`, `VIP_CAR_TYPES` and
`CLASSICS` ids (`look.type = 'bubble'` ...), each a distinct silhouette inside the `CAR` box. New methods on
every car (all idempotent, callable any time, physically sensible while driving):
`setColor(hex, k = 1)` (k = share of the body already in the new colour, sweeping nose -> tail; the old colour
remains behind the front), `setStripe(hex | null)`, `setMasked(bool)`, `setDirt(0..1)`, `setFoam(0..1)`,
`setWet(bool)` (water sheen + drips for a few seconds), `setGloss([front, right, back, left])` (0 dull .. 1
mirror, per side; default 0.5 neutral), `setHazard(bool)`, `setTowed(0..1)` (front axle lifted onto a hook, body
pitched, front wheels off the ground and not spinning), `setRestore(stage 0..3)` for classics (0 wreck: rust,
flat tyres, missing bumper / lamp, cracked glass; 1 runs, body still dull and patched; 2 painted; 3 show
condition). `randomCarLook` unchanged.
**Vehicles (`vehicles.js`)** — `createTowTruck(level) -> { group, hitch, setBoom(0..1), setBeacon(bool),
update(dt, speed) }` (footprint 1.7 x 3.6; `hitch` = Object3D at the hook; level 2 is visibly heavier);
`createTrafficVehicle(kind) -> { group, update(dt, speed), setDoors?(bool) }` for every `TRAFFIC_TYPES` key
(sizes from the config); `createFerry() -> { group, setRamp(0..1), update(dt, t) }`.
**Home-block buildings (`buildings-home.js`)** —
`createTowShed(level)`; `createWashArches(tier) -> { group, setRunning(bool), setCarZ(z | null), update(dt) }`
(brushes spin and lean towards a car, soap / rinse nozzles spray only while a car is under them) and
`createWashKiosk(tier)`;
`createLoungeAnnex(tier) -> { group, update(dt) }` (walls, glass front, floor, sofas at `LOUNGE.seats`, TV
flicker, reception, vending machine; tier 2 adds bar, aquarium with moving fish, arcade, rug);
`createPaintHall() -> { group, update(dt) }` (world coords; shell with the spectrum band, floor + markings,
"SPRAY BAY" sign, colour plates + supply manifold on the back wall, exhaust stacks, compressor yard, painters'
corner, colour lab, waste drum at `PAINT.scrapBin`, forecourt markings, waiting shelter at `PAINT.loungeSpots`,
prep desk, planters; every position in `PAINT.decor`; full design: `docs/town-agents/briefs/painthall.txt`);
`createSprayBooth(index = 0) -> { group, setLamp('idle' | 'spray' | 'cure' | 'done'), setTimer(0..1),
setHaze(hex | null), setIR(bool), setDoors(southShut, northShut), doorState(), update(dt) }` (origin = car centre;
glazed bi-fold doors at the +z vehicle end, folding out; glazed telescopic sliding doors at the -z personnel end,
parking beside the booth; all eight leaves posed into two merged meshes; `group.userData.doorSolids` = local solids
per door state, swapped by gameplay; glass side walls, downdraft grate, light boxes, control
column with timer ring and beacon; `group.userData.obstacles` = local wall + column boxes);
`createPaintFeed() -> { group, slotAnchor(i), slotCount, setSlot(i, 'empty' | 'loaded' | 'feeding'), settle(),
update(dt) }` (paint feed rack, origin = rack centre on the floor, +x = the wall it stands against; drip tray, four
cradles along z (i = 0 at -z), a feed head per cradle that clamps down on a loaded canister and shudders while
feeding, status lights on the front rim, header pipe through a bulkhead in the glass to the gun's hose inside; a
canister parented to `slotAnchor(i)` with an identity transform stands upright in cradle i;
`group.userData.obstacles` = local rack box. Gameplay adds it to the booth's group at `PAINT.feed`);
`createPaintTank(colorId) -> station API` (`{ group, partAnchor, setProgress, update }`, footprint
`PAINT.stationSize`, colour unmistakable from the camera; a canister fills on its filler while `0 < k < 1`);
`createVipHall() -> { group, update(dt) }` (world coordinates, `userData.solids`; hall and forecourt floor in one sheet, sofas at
`VIP.loungeSpots`, rope, sign, lamps, planting), `createVipBar()`, `createGoldLift() -> lift API` (with `setSill`, `fitTo`; its lamp is a ring of light in the floor),
`createPremiumCabinet() -> station API`, `createTurntable() -> { group, platform, setAngle(rad), setGlow(bool),
update(dt) }`, `createRedCarpet()`, `createPaparazziWall() -> { group, setFlash(), update(dt, busy 0..1) }` (soft flash, at most one in 1.6 s; one of
its own every 8 to 16 s), `createHostStand()`, `createPolishKit()` (trolley with cloths and bottles).
Where the pieces stand and what they block: `PLACES`, `pieceSolids()` in `src/models/world/vip-places.js`; `BARISTA`, `STOOLS` in `vip-bar.js`.
**Town kit (`props-town.js`)** — `createForSaleSign() -> { group, setState('sale' | 'locked'), update(dt) }`,
`createConstructionSite(w, d) -> { group, setProgress(0..1), update(dt) }`, `createHoardingPanel()` (3 m),
`createBoomGate() -> { group, setOpen(0..1) }`, `createChainBarrier(len)`, `createParkingBay()` (blue painted
bay + P post), `createDropRing()` , `createGoldenWrench() -> { group, update(dt) }`, `createTipTray()`,
`createCoinStack()` (wash / vending coins), `createSafe()`, `createCrewTable()`, `createBusStop()`.
**Main Street + corners (`buildings-main.js`)** — `createJunkyard() -> { group, update }` (fence with gate at
`PROJECT.junkGate`, office shack, crane, scrap piles, three stands at `PROJECT.stands`), `createDepot()`,
`createDiner(level)`, `createAcademy()`, `createShowroom() -> { group, turntables[], update }`,
`createGasStation(level)`, `createQuickFit(level) -> { group, setBusy(bayIndex, bool), update }`,
`createFerryTerminal()`.
**Small props / parts (`props.js`)** — `createPart('spray:<colorId>')` (spray canister, cap and band in the
colour), `createPart('premium')` (gold service case), `createPart('lunch')` (lunch box); all fit the part box.
**Characters (`characters.js`)** — looks: `painterLook(i)` (white overalls, respirator), `prepTechLook()`,
`hostLook()`, `masterTechLook()`, `detailerLook()`, `vipCustomerLook()`, `pedestrianLook()` (wide variety),
`baristaLook()`, `managerLook(kind)`, `buyerLook()`, `towDriverLook()`; `playerLook({ goldCap })`. New methods on
every character: `setSpraying(bool)` (spray gun, sweeping arm), `setPolishing(bool)` (cloth, circular rubbing),
`setWaving(bool)`, `setEating(bool)`.
**Critters / fx** — `createSeagull() -> { group, update(dt), takeOff(), land(), flying }`;
`mist(scene, pos, hex)`, `foam(scene, pos)`, `sparkle(scene, pos)`, `dust(scene, pos)`, `splash(scene, pos)`,
`rain(on)` (storm event; cheap, camera-attached).

## 8. Environment contract — files in `src/models/world/` (put together by `environment.js`)
- `buildEnvironment(scene)` builds the whole static town once and returns `{ update(dt, t), group }`. Parts: `streets.js` (roads, kerbs, pavements,
  crossings, markings, the ground of every plot), `terrain.js` (hills, cliffs, tunnel portals at `TOWN.edge.tunnelX`, quay wall), `harbour.js` +
  `boats.js` + `water.js`, `street-life.js` + `street-props.js` (furniture, lanes, park), `backdrop.js` (garden wall, Rope Walk, back row, cottages),
  `fillers.js` (`TOWN.fillers`), `garage.js`, `lots.js` (empty plots). No edge of the world may be seen from inside `TOWN.camClamp`.
- **One material** (`town-kit.js`): everything draws into two layers, S casts shadows (one mesh per 30 m square), N does not (20 m). Textures and
  drawn signs are layers of one texture array. Boats, buoys, flag and vane (`SwaySculpt`) and the sea move on the graphics card, driven by `townTime`.
- Heights of flat things: `Y` in `streets.js`; colours that lie on each other at least 4 mm apart. Check: `node tools/asset-check/run.mjs ground`.
- Every `plot` has a neutral ground that still looks right under the finished building (which brings its own floor). What stands on an empty plot is one
  group: `setPlotCleared(id, true)` hides it, `plotSolids(id)` = its boxes while vacant. Low things only: the for-sale sign and the pad read first.
- `townSolids() -> [{ minX, maxX, minZ, maxZ }]`: boxes for solid scenery inside walkable areas (bins, crates, fountain ...), registered with
  `addSolid` / `solidAt` in `keep.js`. Thin things (lamps, young trees, litter bins, benches) are not solid.
- **Keep clear**: `baseKeep()` / `streetKeep()` in `keep.js` hold every place somebody walks, drives, stops or buys (rescue kerbs, bays, pads, wrenches,
  driveways, crossings, bus stops); new things go through `put()`. The quay has its own list, `QUAY_KEEP` in `harbour.js`. Lines of `DRIVE.courses` stay 2.6 m free.
- Markings mean something: stop line on the side the cars come from, give-way teeth where an avenue meets a street, lane arrows after a junction and
  the allowed turns before one, a broken box with BUS where the bus stops. Stone setts = vehicles cross the pavement here; knobbly slabs = crossing.
- The pier at x = 0 has a free end (z 24.5 to 26.4) for somebody who fishes; people may walk on it (`TOWN.pier`, 1.24 m wide: too narrow for every vehicle), the fishing place (4.20) is at its end.
- Before the town opens the player never sees past the lot, but the town is simply there.

## 9. UI contract — owner: `ui` agent (`src/ui/*`)
- Labels (`ui.label`): `'tag'` (building pad tag lying on the pad: `setInfo({ name, icon, price, fame, locked, level,
  reason })`, `setNear(bool)` adds the name + level, part payment via `setProgress`), `'till'` (cash icon, amount text, bar towards the cap), `'timer'` (ring that empties,
  `setProgress`), `'stars'` (`setStars([careful, fast, spotless])`, each `true | false | null` = pending),
  `'call'` (phone icon + countdown bar). `'job'` gains: entries `{ type: 'spray', color: '#rrggbb', state }`
  (canister tile in that colour), `{ gold: true }` (gold tile), `setBonus(text | null)` (small ribbon: "Rescue
  x2.5").
- `ui.pointer({ kind, icon?, text?, worldPos }) -> { setPos, setText, setVisible, remove }`: arrow + chip at the
  screen edge pointing at an off-screen world position, hidden while that position is on screen. Kinds:
  `'rescue' | 'vehicle' | 'sale' | 'cash' | 'alert' | 'goal'`. Must not cover the HUD buttons or the joystick.
- `ui.payDock` (`paydock.js`): a pay pad's details at the bottom of the screen while the player stands on it
  (`info.change` adds the "before -> after" chips, `info.pic` / `info.iconColor` the chain pads' picture icon).
  `show(id, info)`, `update(id, { price, remaining, paying, broke })`, `nudge(id)` (locked buzz), `done(id, text)`
  ("Bought!" then away), `hide(id?)`. Display only: it never takes touches. Pointers move above it while it is up.
- `ui.hint(text | null)` (pill under the top card; replaces the fixed driving hint), `ui.banner(text, seconds)`
  (town events), `ui.chip(id, { icon, text, until? } | null)` (stackable small status chips: rescue countdown,
  crew buff, event timer).
- HUD: **fame badge** (star, level, ring = progress to the next level; bumps on `fame:changed`, tap opens the Fame
  panel), top card switches to town progress after `garage:complete`, **map button**. Both appear on
  `town:opened` (hidden before).
- Panels: Fame (level, bonus, what the next levels bring, collection wall), Town map (from `TOWN`, `PROPERTIES`,
  `SERVICES`; state via `core/state.js`; tap -> `events.emit('ui:mapTarget', { id })`), Pro Gear sheet
  (`ui.openProGear()` / `closeProGear()`), Academy sheet (`ui.openAcademy()` / `closeAcademy()`),
  `ui.showGarageComplete()` (celebration, no reset), `ui.showFerry(onSail)`, level-up moment, "Perfect!" moment.
- Missions: town pool (4.16). Icons for everything new. `?uitest` shows every new label, pointer, chip, panel.
- sfx (`src/audio/`; all names: `node tools/sound/names.mjs`): `spray`, `cure`, `wash`, `polish`, `winch`, `radio`, `fame`, `build`, `gate`, `thud`,
  `horn`, `bell`, `gull`, `coins`, `perfect`, `ferry`.
  Test drive and star customer: `perfect-turn`, `drive-go`, `gate-pass`, `cone`, `tyre-squeal`, `coffee-spill`, `coffee-drip`, `drive-done`, `drive-perfect`, `star-arrives`, `step-done`, `photo`, `star-done`.
  Flame Rod: `flame-rev`, `flame-pop` (told by `model.onFlame`). Club: `club-arrive`, `club-flash`, `star-fill`, `star-crack`, `polish-wipe`, `polish-sweep`, `club-goodbye`, the loop `club-room`.
  Diner: `plate-up`, `plate-take`, `plate-down`, `tip`, `terrace-clap`, `lunch-open`, `lunch-table`, `lunch-done`. Pumps and pit stop, street, fishing, time trial, cat: table with the events in `docs/sound-overhaul/briefs/sound-4.md`.
  The loops `pump-flow` `{ fill }`, `reel` `{ load }`, `cat-purr` are called every frame while they run and end 0.2 s after the last call; `car-by`, engines of visitors' cars and the terrace's voices run by themselves.

## 10. Performance and quality bar
- 60 fps on a phone anywhere in town. Budget on screen: ~14 cars, ~25 characters. Off-screen entities keep their
  logic but skip model animation and labels (`ctx.near`). Traffic and pedestrians exist only near the player.
- Static geometry merged per chunk; no per-frame allocations in update loops; pooled fx.
- No console errors or warnings in a 10-minute session. Saves from before the expansion load and play.
- Each feature is done when: it works from a loaded save and from fresh; it survives `shop:changed` (world
  rebuild) and a page reload in the middle of any state; its staff automation finishes the loop alone; it has
  its first-time hint; it was watched end to end at 1x speed from the game camera.

## 11. Waves, owners, files
How the expansion was built; file names are those of the plan (`vip.js` became `club.js` and `club-*.js`, `services.js` is `business.js`, `townevents.js` is `specials.js` and `special-*.js`).
| Wave | Agent | Owns | Delivers |
|---|---|---|---|
| 0 | `core` | `src/core/*`, `src/config*.js`, all existing `src/game/*`, new `src/game/town.js`, `vehicles.js`, `facility*.js` | 4.1-4.4, section 5, section 6 (facility refactor, properties, districts, player vehicles), section 6a |
| 0 | `env` | `src/models/environment.js`, `src/models/env-*.js` | section 8 |
| 0 | `cars` | `src/models/cars.js`, `leak.js`, new `vehicles.js`, own preview page | section 7 cars + vehicles |
| 0 | `buildings` | new `src/models/buildings-home.js`, `props-town.js`, later `buildings-main.js`, own preview page | section 7 buildings + town kit |
| 0 | `people` | `src/models/characters.js`, `fx.js`, `props.js`, new `critters.js`, own preview page | section 7 parts, characters, critters, fx |
| 0 | `ui` | `src/ui/*` | section 9 |
| 1 | `rescue` | `src/game/rescue.js` | 4.5 |
| 1 | `paintshop` | `src/game/paint.js` | 4.8 |
| 1 | `comfort` | `src/game/wash.js`, `lounge.js` | 4.6, 4.7 |
| 1 | `vipclub` | `src/game/vip.js` | 4.9 |
| 1 | `townlife` | `src/game/traffic.js`, `pedestrians.js`, `wrenches.js` | 4.10 |
| 2 | `projects` | `src/game/project.js` | 4.11 |
| 2 | `business` | `src/game/business.js`, `services.js` | 4.12, 4.13 |
| 2 | `endgame` | `src/game/townevents.js`, `ferry.js`, guide / pointers / missions wiring | 4.14-4.17 |
| 3 | `balance` | config numbers only | section 2 targets, measured |
| 3 | `qa` | fixes anywhere, by agreement with the lead | full playthrough, performance, iOS build |
`src/models/index.js`: each models agent appends only its own export lines. New models are looked at in the
lab (`src/models/lab.html`, `tools/asset-check/README.md`). Wave 1+ agents that need a hook in a `core`-owned file ask for it in their
report or, for a one-line registration (adding their system to the world), make it and say so.

## 6a. Gameplay API (as built) — written by `core`; read this before writing a feature
STATUS (core run stopped early): everything below EXISTS in code and the game boots with it. Verified in the browser:
6a.1 registry + facilities (`?facilitytest`), 6a.3 garage + second facility playing, town opening, the `tow` purchase
(sign, pad, site, shed), 6a.6 truck driving / parking / backing into the shed. NOT yet verified in the browser:
Main Street gate + services pads, buying the other properties and upgrades, ferry default, pointers / map target,
`reserveSlot` / `spawn({ reserved, at, path })`, `jobView`, `buyManager`, the debug helpers other than `buy('tow')`,
`tp`, `drive`. Treat those as written-to-spec; report anything that does not match. Files: `world.js` (the rebuildable world + `ctx`),
`facility.js` (the facility machine), `cars.js` / `lifts.js` (Bay) / `stations.js` / `owners.js` / `staff.js` (its
systems, one instance per facility), `pads.js` (`PayPad`, unlock-chain pads), `board.js` (upgrade boards), `registry.js` (how features plug in),
`features.js` (one import line per feature), `town.js` (town opening, bounds, properties, Main Street gate),
`vehicles.js` (player vehicles, parking, the tow truck), `pointers.js`, `guide.js`, `facilitytest.js` (a working
second facility, the smallest complete example). Conventions of `CONTRACTS.md` hold (`+z` south, `yaw = atan2(dx, dz)`).

### 6a.1 Plugging a feature in (no edits to world.js needed)
1. Write `src/game/<yours>.js`. At module level call one or more of the `registry.js` functions below.
2. Add ONE line `import './<yours>.js';` to `src/game/features.js` (that file is the only shared edit).
3. Everything you create must live under `ctx.root` (or be removed in `dispose`): the world is disposed and rebuilt on
   `shop:changed` (ferry), and must also come back identical after a page reload from the save alone.

```js
import { registerSystem, registerPropertySystem, registerFacility } from './registry.js';
registerSystem('traffic', (ctx) => ({ update(dt, t) {}, dispose() {} }));        // always on, once per world
registerPropertySystem('wash', (ctx, prop) => ({                                  // exists while 'wash' is built
  update(dt, t) {}, dispose() {}, onLevel(level, animate) {},                      // onLevel: upgrades (2, 3 ...)
}));
registerFacility(PAINT_DEF);                                                       // see 6a.3
```
- `registerSystem(id, factory)`: `factory(ctx)` runs once per world, after the town and every built property exist.
  The returned object is also stored as `ctx[id]` (if that name is free), so `ctx.rescue`, `ctx.traffic` ... can find
  each other. Systems update after the town, in import order (`features.js` order), before the guide.
- `registerPropertySystem(propId, factory)`: `factory(ctx, prop)` runs when that property's building exists: right
  after its building site finishes (a fresh purchase), or at world creation when the save already owns it.
  Several factories per property are fine (`tow` has the truck from `vehicles.js`; `rescue` adds its own).
  `prop` = the property record: `{ id, def (PROPERTIES[id]), level, building, group, solids[], systems[], facility }`.
  `onLevel(level, animate)` is called after an upgrade is bought. Levelled models (`tow wash lounge diner gas
  quickfit`) are REPLACED on upgrade: re-read `ctx.town.building(id)` / `prop.building` in `onLevel`, never cache it.
- `registerFacility(def)` with `def.property = 'paint'` (or `'vip'`): the facility is created when that property's
  building exists (same moments as above) and lives in `ctx.facilities[def.id]`. `def.always = () => bool` creates it
  without a property (debug instances, `?facilitytest`).

### 6a.2 `ctx` (the shared world context every system gets)
| field | what |
|---|---|
| `ctx.root` | THREE.Group of this world; add your objects here |
| `ctx.player` | the player: `pos`, `mode` (`foot` / `entering` / `driving` / `exiting` / `vehicle`), `onFoot`, `car` (customer car driven), `vehicle` (player vehicle driven), `stack` (carry stack: `items`, `count`, `takeAt(i)`, `takeTop()`), `capacity()`, `teleport(x, z)`, `enterCar(car)`, `enterVehicle(v)`, `exitVehicle(toV3)`, `workLift` / `working` (set by bays each frame), `pickTimer` / `dropTimer` |
| `ctx.facilities.{garage, paint?, vip?, test?}`, `ctx.facilityList` | facility instances (6a.3) |
| `ctx.cars / lifts / stations / owners / staff / pads` | legacy aliases = the garage's systems |
| `ctx.allCars` | every customer car of every facility (collision, yielding) |
| `ctx.town` | 6a.5 |
| `ctx.vehicles` | 6a.6 |
| `ctx.bounds` | walk / drive rectangle: `LAYOUT.bounds` until the town opens, then `TOWN.bounds` (town.js switches it) |
| `ctx.obstacles` | static boxes `{minX,maxX,minZ,maxZ}`; use `ctx.solids.add(box) -> box` / `ctx.solids.remove(box)` |
| `ctx.capsules` | dynamic capsules rebuilt every frame (cars, player vehicles); push more from `ctx.capsuleSources.push(fn(out))` (towed cars, traffic). Capsule = `{ ax, az, bx, bz, r, owner }` |
| `ctx.movers` | `{ pos, radius, ignore?, hidden? }` things AI customer cars brake + honk for (player vehicles are in it while moving; add towed cars, traffic, pedestrians on crossings) |
| `ctx.near(pos, margin = 0)` | is it on / near the screen: skip model animation and labels when false (reach follows the view: much wider in the browser view, `engine.viewReach`) |
| `ctx.hearing(pos)` | how loud a sound at pos plays (1 on screen, 0 from half a screen width past the edge); a place is out of earshot below 0.02 (away.js) |
| `ctx.away.homecoming(pile)` | true once per trip away from the pile's place (cash.js plays `homecoming` instead of `cash`) |
| `ctx.sfxAt(name, pos, mine = false)` | a sound in the world: full volume on screen, then quieter, duller and panned to its side over half a screen width past the edge (silent beyond). `mine` = the player caused it, the only case that may vibrate the phone; staff, customers, traffic and piles filling are sound only |
| `ctx.fx.{poof, confetti, sparks, dust, sparkle}(pos)` | fx at a world position (missing model fx are skipped) |
| `ctx.cam.lead(x, z, zoom)` / `ctx.cam.reset()` | camera look-ahead (eased) and pull-back; vehicles use it while driving |
| `ctx.pointers.add({ kind, icon?, text?, worldPos, priority? })` | edge pointer, 6a.8 |
| `ctx.cash` | cash piles: `new CashPile(ctx, x, 0, z, { radius })` from `cash.js` (`pile.add(value, fromV3, delay)`); every pile in `ctx.piles` is collected by walking past |
| `ctx.extras` | garage props (scrap bin, coffee cart ...); `ctx.extras.dumpFrom(stack, from, bin)` flies parts into a bin |
| `ctx.guide` / `ctx.town.setGuide({x,z} \| null)` | the guide, 6a.8 (`setGuide` = a place as if chosen on the map) |
| `ctx.addFacility(def)` / `ctx.removeFacility(id)` | normally done for you by `registerFacility` + the property |
| `ctx.checkComplete()`, `ctx.applyUnlock(u, from)` | garage chain (legacy) |
| `ctx.game.started` | false until PLAY (or `?autoplay` / a returning save) |

### 6a.3 Facilities: the garage machine, parameterised
A facility = layout + hooks + optional subclasses. `createFacility(ctx, def)` builds, per facility: `fac.cars`
(spawner, lane, exits), `fac.bays` (garage: lifts), `fac.stations`, `fac.owners`, `fac.staff` (mechanics + valet),
`fac.pads` (its unlock chain). The garage itself is `GARAGE_DEF` and plays exactly as before.

**def**: `{ id, property?, always?, layout, hooks?, classes?, initial?: { stations: [keys], bays: [indexes] },
unlocks?: chain, stayText?, setup?(fac), teardown?(fac) }`.
- `layout`: `PAINT` / `VIP` as in the config. Read through `fac.L` (normalised: `bays` = `lifts`, `workOffsetZ`,
  `workMat`, `staffSpotOffset`, `cashOffset`, `capture`, `staffIdle`, `driveArea`, `bayPostOffsetX`, `laneYaw`
  (default PI/2), plus every original key). Needed keys: `bays, stations, stationSize, stationPickupOffsetZ,
  stationMat, queueLaneZ, queueSlots, queuePickupOffsetZ, queuePickupRadius, carEntry, exitLaneZ, pickupStop,
  ownerCurb, carExit, loungeSpots, ownerWalkZ, valetStand, staffIdle, staffLaneZ, driveArea, workOffsetZ,
  workMat, staffSpotOffset, cashOffset, capture`. Optional: `scrapBin` (+ `scrapBinRadius`) -> `fac.scrap`.
- `unlocks` (chain): `{ list, isUnlocked(id), markUnlocked(id), price(u), event }`. For town facilities use
  `townChain(PAINT_UNLOCKS)` from `facility.js` (state.town.unlocked, x shopMult, emits `townunlock { id, label,
  facility }`). Pads: the next `VISIBLE_PADS` entries, same grammar as the garage; paying calls
  `hooks.applyUnlock(fac, u, padPosV3)` (on load: `from = null`, no animation).
- `fac.mods.patience[key] = mult` / `fac.mods.spawn[key] = mult`: multipliers add-ons can set (lounge, paparazzi,
  rush hour ...); `fac.patienceMult()` / `fac.spawnMult()` multiply them all.
- `fac.forcedType`: next arrival's car type (fame "New in town" uses it on the garage).
- `fac.h(name, ...args)` calls a hook; `fac.hooks` may be patched at runtime by add-ons.

**hooks** (each gets `fac` first; defaults = garage):
| hook | default (garage) | paint / VIP would |
|---|---|---|
| `rollLook(fac, opts)` | `randomCarLook`, VIP chance, `carTypesAvailable()` classes, `fac.forcedType` | any unlocked class / `VIP_CAR_TYPES` |
| `tier(fac, look)` | `carTier(look.type)` | |
| `rollJobs(fac, opts, look)` -> types[] | unlocked part types | `['spray:red', 'spray:red']` (one per canister) |
| `jobView(fac, job, car)` -> label entry | (absent: jobs as they are) | `{ type: 'spray', color: '#e5484d', state: job.state }` / `{ type, gold: true, state }` |
| `patience(fac, car)` | `ECONOMY.patience` x coffee x VIP x `fac.patienceMult()` | `PAINT.patience` ... |
| `onArrived(fac, car)` | emits `car:arrived { vip, facility }` | |
| `spawnInterval(fac)`, `canSpawn(fac)` | garage formula; `ctx.game.started` | own interval |
| `entryPath(fac)` -> `{ spawn, path }` | town open (or no `carSpawn` in the layout): from `TOWN.edge.westX` along `carEntry` | |
| `exitPath(fac, car)` -> points | `carExit`, then on to `TOWN.edge.eastX` | |
| `bayModel(fac, index)` | `createLift()` | `createSprayBooth()` / `createGoldLift()` |
| `bayObstacles(fac, cfg)` -> boxes | the two lift posts | booth glass walls |
| `workTime(fac, job)`, `playerRate(fac)`, `staffRate(fac, who)` | `PROBLEMS[t].work`, repair upgrade, mechanicRate | `PAINT.work` ... |
| `payout(fac, car)` -> `{ total, speedy, bonusText? ... }` | `repairPayout(car.types, { tier, vip, speedy, mult: car.payMult })` | `resprayPayout` / `vipPayout` |
| `onFinished(fac, car, pay)` | streak, stats, VIP gem, fame, `car:repaired` | `respray:done`, `vip:done` ... |
| `stationModel(fac, key)`, `partType(fac, key)`, `stationIcon(fac, key)`, `restockTime(fac, key)`, `stationMax(fac, key)` | part stations; part type = key | `createPaintTank(key)`; part `'spray:' + key` |
| `mechanicLook(fac, i)`, `valetLook(fac)`, `ownerLook?(fac, car)` | mechanic / valet / random customer | painter, prep tech, host, VIP customer |
| `padPosition(fac, u)` | `u.pad`, station/tank pickup zone, bay centre | |
| `applyUnlock(fac, u, from)` | `station`/`tank` -> station, `lift`/`bay` -> bay, `mechanic`, `valet` | + `painter`, `preptech`, `irlamps` ... (handle your own types, fall back to `DEFAULT_HOOKS.applyUnlock`) |
| `previewModel(fac, u)` -> `{ obj, x, z, yaw? }` or null | a fresh station / bay model, or the mechanic / valet at their idle spot (garage: + coffee cart, billboard, valet stand) | booth (`createSprayBooth`), painter, prep tech; null = no preview (IR lamps, stripe kit). Must not touch the facility's state |
| `depart?(fac, car)` -> true if handled | (absent: reverse out of the bay to `exitLaneZ`, then `pickupStop`, owner, `carExit`) | VIP: back onto the turntable |

**classes** (subclass instead of copying; pass `classes: { Bay: SprayBooth, Mechanic: Painter }`):
- `Bay` (`lifts.js`): `capture(car, who, driver)` -> snap tween -> `onSnapped(car)` (garage: raise; phase `raise` ->
  `up`) -> each frame `updateActive(dt)` (garage: player delivers + works in the work zone, mechanics add
  `mechanicRate()`, a job is done at `progress >= 1` -> `car.jobDone(job)`) -> `finish()` (payout pile + float texts,
  owner told, `onFinished`) -> `lowerAndRelease(car)` -> `fac.cars.setReady(car)`; the car leaves on its `exitGap`
  slot. Override for paint: `onSnapped` (mask, lamps), `updateActive` (spray sweep, then cure timer), `finish` /
  `lowerAndRelease` (unmask, then `setReady`). Staff work while `bay.phase === 'up'` and `car.firstReady()`;
  `isWorkable()` decides whether mechanics fetch for it. Helpers: `deliverPart(part, job)`, `playerInZone()`,
  `playerCanWork(inZone)` (on the mat and standing still), `deliverFromPlayer()`, `payOut(car, pay)`,
  `exitSpot(out)`, `workPos`, `workMat` / `setWorkMat(on)`, `pile` (its CashPile), `model`.
- `Car` (`cars.js`): `jobs[{ type, state: need|ready|done, progress, claim, incoming }]`, `types`, `remaining`,
  `tier`, `vip`, `payMult`, `bonusText`, `patience / patienceMax / patienceOn`, `owner`, `lift` (its bay), `model`
  (the car model API incl. `setColor`, `setDirt` ...), `tag` (job bubble; `tag.setBonus(text)`,
  `tag.call('setStars', [...])`), `mode` (see the header of `cars.js`; your own modes are allowed: the car only
  drives itself in its own modes), `setPath(points, { reverse, restYaw, maxSpeed })`, `nose(out, up)`,
  `findNeed(type)`, `firstReady()`, `jobDone(job)`, `markJobsDirty()`, `finished`.
- `Station`, `Owner` (routes: `loungePath(door, spot)`, `curbPath(i)`, `leavePath()`; owners sit when the spot has
  `sit`), `Mechanic` (override `setWorkAnim(on)` for spray / polish poses; `deliverSpot(bay)` / `workSpot(bay)` when parts are
  handed over somewhere else than where the work is done: paint loads the feed rack, then `goWork()` walks in), `Valet` (override `pathToBay(car, bay, sx)`,
  `wayTo(door)`, `wayHome(bay)`, `wayFree()` = may a car set off now).
- Also there since the club: `def.prepare(fac)` runs before the bays and the saved pieces are built; `car.onPush(push)` = the player at the wheel was pushed back
  with so many m/s; `player.pace` (set every frame) = no faster than this on foot; `job.kind` = the real fault when `job.type` is only the part that is brought;
  `ctx.sfxAt(name, pos, mine, extra)` passes `extra` on in the event (`{ n: 1..3 }` for `star-fill`); `fac.wants()` / `fac.wantText` for `away.js`.

**`fac.cars`**: `spawn(opts, force)` with `opts = { vip, type, problems: [types], look, payMult, bonusText,
at: { x, z, yaw }, path: [{x, z}], reserved }` (null = lane full). `at` + `path: []` starts a car anywhere and
sends it straight to its lane slot (a towed car released in the drop zone). `reserveSlot()` / `releaseSlot()` hold a
lane slot + waiting spot for a car that comes later (rescue: reserve at hook time, `spawn({ ..., reserved: true })`
at the drop). `lane`, `list`, `isWaiting(car)`, `leaveLane(car)`, `remove(car)`, `paused` (stops the spawner).

**Minimal facility** (the whole of `facilitytest.js` is a running one):
```js
registerFacility({
  id: 'paint', property: 'paint', layout: PAINT, unlocks: townChain(PAINT_UNLOCKS),
  initial: { stations: ['red', 'blue', 'white'], bays: [0] },
  classes: { Bay: SprayBooth, Mechanic: Painter },
  hooks: { partType: (fac, key) => 'spray:' + key, stationModel: (fac, key) => M.createPaintTank(key), /* ... */ },
});
```

### 6a.4 Pay pads
`new PayPad(ctx, { id, pos: {x, z}, price: () => n, locked?: () => bool, onLocked?, label?, onPaid(pad), animate,
armOnLeave?, ground?, dock?: () => info, doneText?: () => text })` (`pads.js`): the yellow pad; drains cash while the
player stands on it; partial payments kept for the session under `id`. Building pads pass `ground` (the label is a
`tag`: near state within 3.5 m, hidden while driving or standing on the pad) and `dock` (the pay dock while standing
on it, after a 0.2 s pause). Call `pad.update(dt)` each frame (returns true the frame it is paid), `pad.remove()`.
`pad.remaining`, `pad.price`, `pad.locked`, `pad.pos`. For chains the facility does it: `createChainPads`, or with
`def.board` the upgrade board (below).
More options: `ownsLabel` (remove the passed label with the pad), `canHint` (the tag's icon hops when the cash covers
what is left, the price is dimmed when it doesn't), `preview: () => spec` (a faded copy of what the pad buys, within
3.5 m at 30%, on the pad at 55%). `groundTag(info, x, z)` (`pads.js`) is the `tag` label wrapper both kinds use.

Upgrade boards (`board.js` + `ui/board.js`; design: `docs/central-upgrades/`). A facility with `def.board = { at,
name, icon, carry, staff, job, refill }` (the garage: `LAYOUT.upgradePad`; the Spray Bay: `PAINT.board`, inside the
colour lab, whose sliding door `paint.js` opens) sells its chain there and has no chain pads on the floor:
`fac.pads = createChainBoard(...)` keeps the chain API (`list` empty, `complete(u)` for dev tools), `fac.board` is the
pad + ground tag (arrow and how many things you can afford; the name within 3.5 m) + the reveal after a purchase
(`ctx.cam.focus` glides to `padPosition(u)`, the thing pops in, `ctx.cam.lift` keeps the player above the sheet).
The sheet uses the same `unlock-info.js` words as the pads below.

Unlock-chain pads (`createChainPads`; design: `docs/upgrade-pads/`; now only for a facility without a board) use all of it: the tag shows a picture of what you
buy (`pic`: on cream inside the mustard / teal ring; the paint canister in its colour), its name within 3.5 m, the
dock says what it does with a "before -> after" row ("Colours 3 -> 4", "Curing 6 s -> 3 s", "Parks the cars: You ->
Valet"), and the facility's `previewModel` hook gives the preview. The words live in `unlock-info.js`, one table per
workshop (garage, Spray Bay, Platinum Club); its numbers are computed from the config. Full stations say FULL (not
MAX, which next to the pads read as "maxed out").

### 6a.5 Town: `ctx.town` (`town.js`)
- Opening: `checkOpen()` runs on every garage unlock and at world creation; valet + `mechanic0` -> `openTown()`.
  The moment: chain barriers on the lot edges drop, `gate` sfx, toast, confetti; `ctx.bounds` = `TOWN.bounds`,
  camera follows inside `TOWN.camClamp`, static solids added (hall walls + pillars, `TOWN.fillers`, `TOWN.water`,
  `M.townSolids()`, Main Street `noGo` while locked, every building's walls). Before that nothing changes.
- Properties: every `PROPERTIES` entry of an open district shows a for-sale sign + pay pad + `tag` label + pay dock
  (fame lock: padlock sign, grey tag + dock with the fame needed, pad buzzes, the dock shakes). Paid: `buyPropLevel` (emits `property:changed`),
  building site for `BUILD_TIME`, then the building pops in (poof, confetti, toast `levels[0].label`), then its
  facility + property systems are created. Later levels: the pad returns at `upgradePad ?? pad`; buying one calls
  `onLevel(level)` on the systems (and rebuilds levelled models). A loaded save shows finished buildings at once.
- Building placement: factories that set `group.userData.world = true` are added at 0,0,0; others are put at the
  plot centre facing +z. Solid boxes: `group.userData.solids` (world boxes) if the model sets it, else defaults from
  the config (hall walls with the open front for tow shed / lounge / paint / VIP / showroom, junkyard fence,
  closed Main Street buildings = plot minus a 3 m front strip, wash arch posts). Missing factory -> grey blocks.
- `ctx.town.building(id)` (model API of a property or service building, or null), `prop(id)` (record, 6a.1),
  `plot(id)`, `padPos(id)`, `open`, `districtOpen(id)`, `setGuide(target | null)`, `guideTarget`, `buy(id)` (debug:
  next level without paying, same path as a purchase), `root`.
- Main Street gate (unused since 2026-11-13: `DISTRICTS.main.withTown` opens Main Street with the town, and old saves
  get it on load; the code stays for districts without `withTown`): hoarding panels, two boom gates, `noGo` obstacle, pay pad in the west alley (`tag` label + pay
  dock, fame lock). Paid -> `openDistrict('main')` -> panels fall away one after another, booms lift, Main Street plots show
  their signs, depot + academy appear with their teal pads (`townpad:enter / exit { kind: 'pro' | 'academy' }`
  after a 0.4 s pause on them; the UI opens / closes the Pro Gear / Academy sheets on those).
- The ferry: its terminal stands on the plot from the start (scenery); the ticket pad is locked until
  `ownsAllProperties()` + fame. Paid with no system registered for `ferry`: `ui.showFerry(() => nextShop())`. An
  endgame system with `onLevel` takes over instead.
- Guide: after opening it leads to the tow pad, then to the truck until it was driven once
  (`state.town.hints.truckUsed`); a map tap (`ui:mapTarget { id }`) points at that place until you reach it.
- Pointers made here: one `sale` pointer (cheapest affordable unlocked pad). The `alert` pointers ("Garage!",
  "Spray Bay!") belong to away.js.
- Fame: on `fame:levelup` -> confetti on the player, `fame` sfx, toast "New in town: X!" for new car classes and the
  next garage arrival is one (`garage.forcedType`). The UI shows the level-up panel itself.

### 6a.6 Player vehicles: `ctx.vehicles` (`vehicles.js`)
- `ctx.vehicles.add({ id, model, width, length, speed: () => m/s, at: { x, z, yaw }, bay, home? })` ->
  `PlayerVehicle`; `get(id)`, `list`, `remove(v)`, `bays()` (parking bays of open districts), `nearestBay(pos)`.
- The tow truck: `ctx.vehicles.get('tow')`, created by a property system of `tow` (exists while the shed exists),
  model from `M.createTowTruck(level)` (rebuilt on upgrade), speed `RESCUE.truck.speed[level - 1]` x Pro Gear
  `truck`. Starts in its shed (`RESCUE.truck.home`); where it stands is saved in `state.town.vehicles.tow`
  (`{ bay: 'shed' }` or `{ bay, x, z, yaw }`).
- `PlayerVehicle` fields: `id, model, group, pos (= group.position), yaw, speed (>= 0 while the player drives), vx,
  vz, wheelSpeed, mode ('parked' | 'driven' | 'parking' | 'auto'), bay ('shed' | parking id | null), driver
  ('player' | null | yours), playerIn, parked, width, length, capsule, mover, hitch (model's hook Object3D)`.
  Methods: `hitchPos(out)` (world position of the hook), `forward(out)`, `on(event, fn) -> off` with events
  `'stopped'` (was moving, now < 0.6 m/s: the moment to try hooking), `'enter'`, `'exit' { bay }`, `'parked' { bay }`,
  `'arrived'`; `setPointer(on, text?)` (edge pointer back to it); `canLeave = () => bool` (override to forbid
  parking / getting out); `driveTo(path, { reverse, speed, restYaw, onArrive })` (AI driving without collision, for
  the dispatcher; sets `mode = 'auto'`); `setModel(model)`; `doorSpot(out)`.
- Player flow: enter ring at the driver door (or in front of the nose when the door side is blocked, e.g. in the
  shed); `PLAYER.enterCarDelay` s in it -> `player.enterVehicle(v)` -> `vehicle:enter { id }`, hint pill "Park in a
  P bay to get out", camera lead + 15% pull-back, `goal` pointer "P" to the nearest bay. Stopped (< 0.35 m/s) inside a
  bay (aligned either way within ~35 deg) for 0.6 s -> straightens in, player hops out at the door -> `vehicle:exit`,
  `ui.hint(null)`. At `home` the truck then backs into its shed by itself (three-point turn first if it arrived
  nose-in). A vehicle is in `ctx.movers` while it moves and in `ctx.capsules` always.

### 6a.7 Events emitted by core (as built)
State: `town:opened`, `district:opened { id }`, `property:changed { id, level }`, `fame:changed { xp, level, frac,
delta, worldPos }`, `fame:levelup { level, unlocks[] }`, `till:changed { id, amount, cap }`, `manager:hired { id }`,
`garage:complete`, plus the legacy ones. Gameplay: `car:arrived { vip, facility }`, `car:repaired { count, vip,
speedy, total, facility, car }`, `unlock { id, label, facility }`, `townunlock { id, label, facility }` (facility
chains), `drive:start / drive:end { facility }`, `vehicle:enter / vehicle:exit { id }`, `townpad:enter / exit
{ kind }`. NOT emitted by core (yours): `rescue:*`, `respray:done`, `vip:done`, `wash:done`, `wrench:found`,
`project:changed`, `townevent:*`. For the rescue agent (asked by `ui`): emit `rescue:call { spot, until }` with
`spot` = a `RESCUE.spots` id; the map shows it.

### 6a.8 The guide and the pointers
**The guide** (`guide.js`) shows ONE place at a time: a pin with a picture of what to do there, the thing's own outline lit up, and a trail along the way one
can really walk or drive. Systems say what they want, the guide chooses:
`ctx.guide.show(id, { pos, icon, zone?, rank?, kind?, up?, yaw?, to?, tail?, ring?, mode?, key? })` as often as you like, `ctx.guide.hide(id, done?)`, `ctx.guide.target`.
- `icon`: a name of `ui/icons.js`. `zone`: one of `ZONES` in `guide-steps.js` (exactly the size of the mat, pad or ring that is there: never a second ring) or
  `{ w, d, r, y?, tone? }`; `ring`: a mesh whose pulse it follows; `entryOf(vehicle)` gives all of it for "get in". `key`: another key = another target.
- `RANK` (lower first): bay and gate 5, first steps of the place one is in 8 (`place`), rescue 10, special 15, project 20, first steps 30, town 35, map 40. Who is not shown keeps his edge pointer.
- **Calm**: it stays until the target is done or something is clearly better for half a second (bays: 0.3 s); one second between two changes unless a step is
  done. A target that jumps by more than 1.5 m is a new one: the old pin sinks, the new one grows. Nothing slides over the floor.
- `stay(id, on)`: the player is in the middle of a first visit (club, diner): only its own steps are shown, also in the pauses between two; a call that waits keeps its chip and its edge pointer.
- `guide-steps.js`: the first steps (nearest sensible one) and the free bays. `guide-show.js`: motion. The trail shows at once for the first two times of each
  `kind` (saved as `state.town.hints.way_<kind>`), later after 1.5 s of standing still or going the wrong way, and fades to a third while one walks the right way (at the
  wheel: 60 %, streets are dark and turn). Every change of the pin starts from the height and shape it has at that moment and runs on a curve or a spring: no jumps.
- A target behind the top card, the chips or the keys at the sides counts as out of the picture: the pin sits beside them and points there (`behind()` in
  `ui/guidance.js`). `zone.pin = { k, up }` makes the pin smaller or moves it by pixels (shelves: so their parts stay in view).
- `guide-way.js`: A* from the target on a 0.4 m grid, about half a millisecond a frame, 0.1 ms in all for most; round solids, standing cars and bays with a car;
  cars keep to the streets and to their direction. The grid follows `ctx.obstacles` by itself. A self-opening door narrower than 1 m needs a line in `doors()`.
- Two draw calls: `models/world/guide-pin.js` (lab board `?set=guide&id=garage` or `large`), `guide-floor.js`. `prefers-reduced-motion`: no hop, no flow.

**Pointers** at the screen edge: `ctx.pointers.add({ kind, icon?, text?, worldPos, priority? })` -> `{ setPos(v3), setText(s), setIcon(name),
setVisible(bool), remove() }`. One path: `ui.pointer` ranks (guide > rescue > vehicle > sale > cash > alert > goal), caps at 3
and hides a pointer while its target is on screen; `ctx.pointers` only tracks the handles of the world (removed on
rebuild). Keep one handle and toggle it; do not create one per frame. When the guide's target leaves the screen its pin takes a seat among them (it counts as
one of the three), and a pointer within 6 m of that target makes way for it.

### 6a.9 State helpers (`core/state.js`) as built
Section 5 names exist with these extras: `ownsAllProperties()`, `fameNeed(L)`, `fameUnlocksAt(level)`,
`carTier(type)`, `tillCap(id)`, `proLevel(key)`, `hasManager(id)`, `buyManager(id)` (fame + cash,
emits `manager:hired`), `addOfflineSource(fn)` (+ `refreshOffline(true)`) for offline income of a facility.
`nextPropLevel(id)` -> `{ level, price, fame, label, locked, reason: 'fame' | 'all' | null }`; null when maxed or opening soon.
`isSoon(id)`, `placeWorks(id)` (owned and open for business), `ferryPlaces()`, `managerAvailable(id)`, `crewMult()`; `stats.purchases`, `stats.cashWorked`,
`state.income`, `state.town.safes`. Daily missions: `core/missions.js` (`missions()`, `claimMission(id)`, `purchasesLeft()`, `trackIncome(dt)`).
`state.town` also has `vehicles {}` and `garageDone`. `repairPayout(types, { tier, vip, speedy, mult })`.

### 6a.10 Debug helpers (`window.__game`)
Legacy: `state, world (ctx), player, cars, lifts, stations, staff, owners, pads, timeScale, start(), teleport(x, z),
giveCash(n), spawnCar(opts), unlockAll(n), unlock(id)`. Town: `town, vehicles, facilities, openTown(),
giveFame(levels = 1, xp = 0)`, `buy(id)` (next level of a property / a district, free, full build sequence),
`openDistrict(id = 'main')`, `unlockTown(id | n, facilityId = 'paint')`, `tp(place)` (next to a property / service /
district pad or parking bay; `'garage'`; `{x, z}`), `drive(id = 'tow')` (into a parked vehicle), `places()`.
Feature agents add theirs (`rescue(spotId)`, `spawnPaintCar(opts)`, `spawnVip(opts)`, `event(id)`) in their own
module: `Object.assign(window.__game, { ... })` inside their system factory.
Special jobs: `special('express' | 'mystery', { service, fault, hide })`, `specialState()`, `setByHand(n)`; the dev tool's Play tab has them as buttons.
`?facilitytest` adds the test facility on the paint plot; `?autoplay&save=<slot>` gives a tab its own save.

### 6a.11 Differences from the contract, open points
- Parking bays are painted by the environment; gameplay does not spawn `createParkingBay()`.
- Building sites have no collision; the wash site is two scaffold towers beside the exit lane, so the lane stays open.
- Still open in core: old-save and `shop:changed` checks with the town open, walking all of `TOWN.bounds`, all
  properties bought through their pads, the truck on the ring road, and a performance comparison.
