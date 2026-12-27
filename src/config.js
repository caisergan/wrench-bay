// Single source of truth for layout, palette and economy.
// World units ~ metres. +x = screen right, +z = towards the camera (screen bottom), +y = up.
// The parts wall is at the back (negative z), the lifts in the middle of the hall, the open garage front at
// z = 1.2, then the forecourt (exit lane, lounge, drop-off lane) and the street at the bottom.
// Yaw convention everywhere: yaw = Math.atan2(dx, dz)  (0 faces +z / the camera, +PI/2 faces +x).

import { LANES } from './config.town.js';

export const PALETTE = {
  floorA: 0xd9e0e3,     // polished concrete light
  floorB: 0xc6d0d5,     // concrete dark tile
  bayLine: 0xf6c453,    // painted bay markings
  hazardA: 0xf6c453,    // hazard stripe yellow
  hazardB: 0x2b3640,    // hazard stripe dark
  wall: 0x2f4858,       // deep navy-teal walls
  wallTrim: 0xf26b5b,   // coral trim
  accent: 0xf6c453,     // mustard
  teal: 0x2a9d8f,
  cream: 0xfff6e6,
  outside: 0x7cc6b3,    // sea-glass green ground outside
  forecourt: 0xe6dcc8,  // warm light concrete in front of the garage
  forecourtB: 0xd9cdb5,
  street: 0x5b5f6b,
  streetLine: 0xf3ead8,
  sidewalk: 0xcfc8bd,
  wood: 0xb07a4f,
  woodDark: 0x7a4f32,
  steel: 0x8f9aa3,
  steelDark: 0x5c6670,
  rubber: 0x2b2f36,
  cash: 0x5fbf6a,
  cashDark: 0x3c8c46,
  padFill: 0xf6c453,
  padBase: 0x2f4858,
};

// ---------------------------------------------------------------- problems / parts
// Every problem needs ONE part of the same id, made by the station of the same id.
export const PART_TYPES = ['tire', 'oil', 'battery', 'engine', 'paint'];
export const PROBLEMS = {
  //         problem label              part name            $ per job  seconds of work   station restock s   accent colour
  tire:    { label: 'Flat tire',      part: 'Tire',        price: 10,  work: 1.6, restock: 2.4, color: 0x3a4250 },
  oil:     { label: 'Oil change',     part: 'Oil can',     price: 12,  work: 2.0, restock: 2.8, color: 0xf6c453 },
  battery: { label: 'Dead battery',   part: 'Battery',     price: 20,  work: 2.4, restock: 3.2, color: 0x5aa9e6 },
  engine:  { label: 'Engine trouble', part: 'Engine kit',  price: 34,  work: 3.0, restock: 4.0, color: 0xf26b5b },
  paint:   { label: 'Paint job',      part: 'Paint',       price: 55,  work: 3.8, restock: 4.8, color: 0x9b8fd4 },
};

// Car body types. tier multiplies the repair price. weight = spawn odds.
export const CAR_TYPES = {
  compact: { tier: 1.0,  weight: 30 },
  sedan:   { tier: 1.15, weight: 26 },
  pickup:  { tier: 1.3,  weight: 18 },
  van:     { tier: 1.45, weight: 14 },
  sports:  { tier: 1.8,  weight: 8 },
};
// Every car model fits inside this box (x across, z along). Use it for collision / parking maths.
export const CAR = { width: 1.5, length: 2.8, radius: 0.85 };

// ---------------------------------------------------------------- layout
export const LAYOUT = {
  // Walkable rectangle (player on foot and while driving is clamped to this).
  bounds: { minX: -8.7, maxX: 8.7, minZ: -10.9, maxZ: 10.4 },
  // Garage hall shell: back wall + two side walls. The FRONT (z = maxZ) is fully open.
  walls: { minX: -9.4, maxX: 9.4, minZ: -11.4, maxZ: 1.2, height: 2.6, thickness: 0.4 },
  // Paved forecourt in front of the hall.
  forecourt: { minX: -11.5, maxX: 11.5, minZ: 1.2, maxZ: 11.0 },
  // Street along the bottom. Arriving and leaving cars both travel in +x.
  street: { z: 13.6, halfWidth: 1.9, sidewalkZ: 11.4 },

  // Part stations along the back wall (footprint up to 2.2 wide x 1.2 deep). 'tire' exists from the start.
  stations: {
    tire:    { x: 0.0,  z: -10.2 },
    oil:     { x: -3.2, z: -10.2 },
    battery: { x: 3.2,  z: -10.2 },
    engine:  { x: -6.4, z: -10.2 },
    paint:   { x: 6.4,  z: -10.2 },
  },
  stationSize: { w: 2.2, d: 1.2 },
  // Pickup mat in front of each station: centre = station.z + stationPickupOffsetZ (it starts 0.12 in front of the
  // counter), size stationMat. docs/pickup-redesign.
  stationPickupOffsetZ: 1.2,
  stationMat: { w: 1.3, d: 0.95 },

  // Lifts. Index 0 exists from the start. A car on a lift is centred here, nose towards -z (yaw = PI).
  lifts: [
    { x: -2.1, z: -3.4 },
    { x: 2.1,  z: -3.4 },
    { x: -6.3, z: -3.4 },
    { x: 6.3,  z: -3.4 },
  ],
  liftPostOffsetX: 1.15,       // the two posts stand at lift.x -/+ this, same z as the lift
  // Player work mat in front of the car's nose (0.35 from the bumper): centre (lift.x, lift.z + liftWorkOffsetZ).
  liftWorkOffsetZ: -2.25,
  liftWorkMat: { w: 1.5, d: 1.0 },
  // Where a hired mechanic stands to work on that lift (relative to the lift centre), facing +z.
  mechanicSpotOffset: { x: -0.7, z: -2.2 },
  // Cash for a finished repair lands here (relative to the lift centre).
  liftCashOffset: { x: 1.65, z: -2.3 },
  // A driven car is captured by a FREE lift when |car.x - lift.x| < captureHalfX and car.z < captureMaxZ.
  liftCapture: { halfX: 1.4, maxZ: -0.6 },
  // Walking lane used by staff between the parts wall and the lifts.
  staffLaneZ: -7.4,

  // Drop-off lane on the forecourt: cars wait here heading +x (yaw = PI/2). Slot 0 is the front.
  queueLaneZ: 7.6,
  queueSlots: [{ x: 3.6 }, { x: 0.2 }, { x: -3.2 }, { x: -6.6 }],
  // Player stands here (relative to a waiting car) to get in: north side of the car.
  queuePickupOffsetZ: -1.55,
  queuePickupRadius: 0.9,
  // Arriving cars: spawn -> along the street -> turn in -> along the drop-off lane to their slot.
  carSpawn: { x: -26, z: LANES.harbor[1] },
  carEntry: [{ x: -12.0, z: LANES.harbor[1] }, { x: -12.0, z: 7.6 }],
  // Leaving cars: reverse straight back from the lift to (lift.x, exitLaneZ), then drive forward along the exit lane
  // to the pickup stop (the owner hops in), then out along carExit.
  exitLaneZ: 3.0,
  pickupStop: { x: 8.3, z: 3.0 },
  ownerCurb: { x: 8.3, z: 4.2 },          // where the owner waits for the car to pull up
  carExit: [{ x: 13.5, z: 3.0 }, { x: 13.5, z: LANES.harbor[0] }, { x: 28, z: LANES.harbor[0] }],

  // Customer lounge (outdoor patio on the right of the forecourt). Owners wait at these spots, facing -z.
  lounge: { minX: 6.0, maxX: 9.2, minZ: 4.5, maxZ: 6.3 },
  loungeSpots: [
    { x: 6.5, z: 5.0 }, { x: 7.3, z: 5.0 }, { x: 8.1, z: 5.0 }, { x: 8.9, z: 5.0 },
    { x: 6.5, z: 5.9 }, { x: 7.3, z: 5.9 }, { x: 8.1, z: 5.9 }, { x: 8.9, z: 5.9 },
  ],
  ownerWalkZ: 6.25,            // owners walk from their car door along this z to the lounge
  coffeeCart: { x: 9.6, z: 7.2 },
  valetStand: { x: 5.2, z: 5.4 },     // valet idles here
  billboard: { x: -8.6, z: 10.9 },
  // Boss spot (game/specials.js): special jobs pull up here, between the ways of lifts 1 and 3 at the open hall front. The only
  // place on the lot no other car drives over: cars reverse out at x 2.1 and 6.3, the exit lane starts at z 2.1. w x d = the
  // painted mark. The west strip (tow drop zone) and the south strip (shut in behind a full drop-off lane) do not work.
  bossSpot: { x: 4.2, z: 0.45, w: 2.5, d: 3.15 },
  bossLaneZ: 4.9,                     // ... and they get there along the free strip between the two lanes

  // Hall extras
  upgradePad: { x: 0, z: -0.9 },      // stepping on it (on foot) opens the upgrades sheet
  toolbox: { x: 0, z: 0.35 },         // decorative tool chest beside the upgrade pad (not an obstacle)
  scrapBin: { x: 8.0, z: -6.4 },      // standing next to it dumps all carried parts
  scrapBinRadius: 1.0,
  mechanicIdle: [{ x: -7.9, z: -7.6 }, { x: -7.9, z: -6.6 }, { x: -7.9, z: -5.6 }],

  playerStart: { x: 0, z: 2.4 },
};

// Ordered unlocks for one garage. Only the next VISIBLE_PADS not-yet-unlocked entries show their pad.
// type: 'station' (key = part type) | 'lift' (index) | 'mechanic' (index) | 'valet' | 'coffee' | 'billboard'
// pad: where the pay pad appears. Defaults: station -> its pickup zone, lift -> the lift centre.
export const UNLOCKS = [
  { id: 'station_oil',     type: 'station', key: 'oil',     price: 25,   label: 'Oil changes unlocked!' },
  { id: 'lift1',           type: 'lift', index: 1,          price: 70,   label: 'New lift!' },
  { id: 'station_battery', type: 'station', key: 'battery', price: 150,  label: 'Battery swaps unlocked!' },
  { id: 'mechanic0',       type: 'mechanic', index: 0,      price: 260,  label: 'Mechanic hired!', pad: { x: -7.0, z: -7.4 } },
  { id: 'lift2',           type: 'lift', index: 2,          price: 420,  label: 'New lift!' },
  { id: 'station_engine',  type: 'station', key: 'engine',  price: 650,  label: 'Engine repairs unlocked!' },
  { id: 'valet',           type: 'valet',                   price: 900,  label: 'Valet hired! Cars park themselves', pad: { x: 5.2, z: 6.2 } },
  { id: 'coffee',          type: 'coffee',                  price: 1200, label: 'Coffee cart! Customers wait longer', pad: { x: 8.2, z: 7.4 } },
  { id: 'lift3',           type: 'lift', index: 3,          price: 1600, label: 'New lift!' },
  { id: 'mechanic1',       type: 'mechanic', index: 1,      price: 2200, label: 'Second mechanic hired!', pad: { x: -7.0, z: -7.4 } },
  { id: 'station_paint',   type: 'station', key: 'paint',   price: 3000, label: 'Paint jobs unlocked!' },
  { id: 'billboard',       type: 'billboard',               price: 4200, label: 'Billboard! More customers and VIPs', pad: { x: -6.8, z: 9.6 } },
  { id: 'mechanic2',       type: 'mechanic', index: 2,      price: 5500, label: 'Third mechanic hired!', pad: { x: -7.0, z: -7.4 } },
];
export const VISIBLE_PADS = 2;

export const ECONOMY = {
  startCash: 0,
  // jobs per car: random in problemsMin..max where max = min(problemsCap, problemsMaxBase + floor(unlockCount / problemsPerUnlocks))
  problemsMin: 1,
  problemsMaxBase: 2,
  problemsCap: 4,
  problemsPerUnlocks: 5,
  stationMax: 4,           // parts a station can hold
  pickupInterval: 0.14,    // seconds between single-part transfers (station -> hands) while the lifts need them
  pickupExtraWait: 0.8,    // nothing (more) needed: stand still on the mat this long, then the "one more" ring fills ...
  pickupExtraInterval: 1.0, // ... one extra part every this many seconds
  deliverInterval: 0.16,   // seconds between single-part transfers (hands -> car)
  spawnInterval: 6.5,      // seconds between car arrivals with one lift (when the drop-off lane has room)
  spawnIntervalPerLift: 1.0, // ... minus this for every extra lift (floor 2.5 s)
  billboardSpawnMult: 0.7, // spawn interval multiplier once the billboard is unlocked
  patience: 55,            // seconds from parking in the drop-off lane until the owner stops being impressed
  patienceQueueRate: 0.35, // cars waiting behind the front of the lane lose patience at this fraction of the normal rate
  coffeePatienceMult: 1.5,
  speedyBonus: 0.5,        // +50% if the car is finished before patience runs out
  streakStep: 0.05,        // each consecutive speedy repair adds +5% ...
  streakMax: 10,           // ... up to +50%
  vipChance: 0.06,         // gold VIP sports car (never two on the lot at once)
  billboardVipMult: 1.6,   // VIP odds multiplier once the billboard is unlocked
  vipMult: 3,              // VIP pays x3 and drops vipGems gems
  vipGems: 1,
  vipPatienceMult: 0.75,
  mechanicRate: 0.8,       // a mechanic works at this fraction of the player's repair speed
  mechanicCarry: 4,
  mechanicSpeed: 3.1,
  valetDelay: 1.2,         // seconds a car waits in the lane before the valet takes it
  carSpeed: 6.5,           // AI cars
  driveSpeed: 7.5,         // player-driven car
  liftTime: 0.55,          // seconds to raise / lower
  exitGap: 1.3,            // minimum seconds between two cars starting to leave their lifts
  padDrainTime: 1.4,       // seconds to fully pay a pad if you have enough cash
  shopMultiplier: 3,       // prices and income x3 per completed garage
  offlineCapHours: 2,
  offlineEfficiency: 0.4,
};

export const PLAYER = {
  speed: 4.8,
  radius: 0.35,
  carryBase: 3,
  enterCarDelay: 0.3,      // seconds standing in a car's pickup zone before hopping in
  stillSpeed: 0.5,         // m/s: slower than this counts as standing still (repairs, extra parts) ...
  stillTime: 0.15,         // ... and repairs start only after this long still (turning round is not a stop)
  matReach: 0.08,          // the player's centre may be this far outside a floor mat and still be on it
};

export const UPGRADES = {
  // level 0 is the base. cost(level) = base * growth^level
  speed:    { label: 'Move speed',     base: 50,  growth: 1.9, max: 8, per: 0.08 },  // +8% per level
  capacity: { label: 'Carry capacity', base: 70,  growth: 2.0, max: 8, per: 1 },     // +1 part per level
  repair:   { label: 'Repair speed',   base: 90,  growth: 1.9, max: 8, per: 0.15 },  // +15% work rate per level (you + mechanics)
  supply:   { label: 'Parts supply',   base: 80,  growth: 1.9, max: 8, per: 0.12 },  // -12% restock time (multiplicative)
  price:    { label: 'Repair price',   base: 140, growth: 2.1, max: 8, per: 0.2 },   // +20% price per level
};

export const BOOSTS = {
  income: { label: '2× Income', duration: 180, cooldown: 300 },
  speed: { label: 'Speed', duration: 90, cooldown: 240 },
};

// Daily missions (core/missions.js): what each one asks for, and the gems.
export const MISSIONS = {
  gems: 10, townGems: 15, townPerDay: 3,
  repair: 15, buy: 2, vip: 2, streak: 5, jobs: 30,
  earnMin: 500,              // "Earn $": at least this much (x shopMult) ...
  earnMinutes: 7,            // ... or this many minutes of what the player really earns
  incomeMemory: 480,         // seconds of play the measured income looks back
  rescue: 3, respray: 5, wash: 10, perfect: 2, tills: 1000, classic: 1,
};

// Special jobs only the player can do (game/specials.js, docs/gameplay-overhaul/ONLY-YOU.md). Times in seconds.
export const SPECIALS = {
  crew: 2,                   // they start with this many mechanics: from then on the garage can run without the player
  first: 60,                 // the first offer comes this long after that ...
  every: [85, 125],          // ... the next one this long after the last one ended: with the job itself about one every 2 to 3 minutes
  lot: 10,                   // the player must have been on the garage lot this long: nobody is called back from town
  wait: 40,                  // the driver waits this long for a yes, then drives off (nothing lost)
  away: 45,                  // on the lift, nobody near it for this long: it becomes a normal car for the crew ...
  stuck: 100,                // ... and also when nothing at all has happened to it for this long
  order: ['express', 'mystery', 'drive', 'star'],      // in turn; a kind that cannot come yet (no town, no wash ...) is passed over
  garage: 12,                // average cars a minute the finished garage brings by itself. What the town brings beyond that ...
  minutes: 2.1,              // ... is paid for this many minutes on top of `mult` (express; the others in proportion to theirs)
  express: {
    mult: [4, 11],           // pay in average cars of this garage: with the second mechanic ... with the garage complete
    jobs: [2, 3],
    human: 1.7,              // a person needs this much longer than the shortest way at their upgrade level (game/special-express.js)
    spare: 0.35,             // ... plus this share on top
    firstBonus: 1.5,         // the very first one is easy
    time: [18, 45],
  },
  mystery: {
    mult: [3, 9],            // pay in average cars of this garage, right the first time
    hide: 0.6,               // chance that one of the fault's signs does not show today (never all): no single spot always tells
    look: 0.8,               // stand still at a check spot this long to see what is there
    // check spots around a car on the lift, relative to the lift (the nose points to -z)
    spots: { nose: { x: -1.5, z: -1.75 }, wheel: { x: -1.5, z: 1.0 }, tail: { x: 0, z: 2.4 }, below: { x: 1.55, z: 1.0 } },
    radius: 0.55,
    // how far the lift lets the car down for a look (1 = on its wheels): to spin the wheel by hand, to see whether it stands level
    lower: { wheel: 0.75, tail: 1 },
    // what each fault shows: 'fine' or a sign (ui/icons-job.js has the same names). Never a lie: tick and knock are close on purpose.
    signs: {
      tire:    { nose: 'fine',  wheel: 'wobble', tail: 'sag',        below: 'fine' },
      oil:     { nose: 'tick',  wheel: 'fine',   tail: 'blueSmoke',  below: 'drips' },
      battery: { nose: 'click', wheel: 'fine',   tail: 'flicker',    below: 'fine' },
      engine:  { nose: 'knock', wheel: 'fine',   tail: 'blackSmoke', below: 'fine' },
    },
  },
};

// Test drive (game/special-drive.js): out of the lot, through the gates of a course, back to the owner. No clock: five sparks and a cup
// of coffee on the roof, every bump and every hard stop costs one.
export const DRIVE = {
  mult: [3.5, 10],           // pay in average cars of this garage with all five sparks (see SPECIALS.express.mult) ...
  share: [0, 0.45, 0.55, 0.7, 0.85, 1],                // ... and the share of it with 0, 1 ... 5 left (one always stays)
  cars: ['compact', 'sedan', 'hatch', 'suv', 'van', 'muscle', 'sports'],       // a flat roof, or the cup slides off
  gate: 2.4,                 // metres between the two cones
  bump: { push: 2.6, speed: 2.5, gap: 1.1 },           // pushed back by more m/s than push while faster than speed; seconds until the next one counts
  stop: { from: 5.4, to: 1.3, time: 0.5 },             // from this fast to this slow within time seconds = everybody hits the belt
  still: 45,                 // seconds without moving: a valet fetches the car, normal pay
  home: { x: 1.25, z: 2.1 }, // this close to the boss spot the car rolls in by itself (half sizes)
  // Gates { x, z, yaw = the way through }. Only where no other car drives or waits: the west alley, the back lane, the two avenues and
  // Main St (not the east alley: washed cars come out of it, and it is one car wide). Never on a crossing (zebras below), a parking bay, a pad or a kerb a rescue needs. needs: district.
  // Crates and skips stand in the alleys: a gate slides up to slide metres along the way to where there is room, or is left out.
  slide: 4, least: 5,        // ... and a course with fewer gates than this is not offered
  // via: the line the course follows. If something solid closes it (no 1.9 m free within 1.2 m of it), the course is not offered.
  courses: [
    { id: 'west', needs: 'harbor',                   // out by the tow yard, behind the Spray Bay, down West Ave, along the harbour
      via: [[4.2, 4.2], [-15, 4.2], [-15, -15.4], [LANES.west[0], -15.4], [LANES.west[0], 13.2], [-12, 13.2], [-12, 4.9], [4.2, 4.9]],
      gates: [{ x: -15.0, z: -6.5, yaw: Math.PI }, { x: -23.0, z: -15.4, yaw: -Math.PI / 2 }, { x: -30.0, z: -15.4, yaw: -Math.PI / 2 },
        { x: -38.0, z: -15.4, yaw: -Math.PI / 2 }, { x: LANES.west[0], z: -8.0, yaw: 0 }, { x: LANES.west[0], z: 3.5, yaw: 0 }] },
    { id: 'east', needs: 'harbor',                   // along the harbour, up East Ave, home by the back lane
      via: [[4.2, 3], [13.5, 3], [13.5, 13.4], [LANES.east[0], 13.4], [LANES.east[0], -15.4], [-15, -15.4], [-15, 4.2], [4.2, 4.9]],
      gates: [{ x: LANES.east[0], z: 4.0, yaw: Math.PI }, { x: LANES.east[0], z: -7.0, yaw: Math.PI }, { x: 36.0, z: -15.4, yaw: -Math.PI / 2 },
        { x: 25.0, z: -15.2, yaw: -Math.PI / 2 }, { x: 10.5, z: -15.4, yaw: -Math.PI / 2 }, { x: -4.5, z: -15.2, yaw: -Math.PI / 2 }, { x: -15.0, z: -6.0, yaw: 0 }] },
    { id: 'main', needs: 'main',                     // the big lap: East Ave, Main Street, the west alley
      via: [[4.2, 3], [13.5, 3], [13.5, 13.4], [LANES.east[0], 13.4], [LANES.east[0], -22], [-15, -22], [-15, 4.2], [4.2, 4.9]],
      gates: [{ x: LANES.east[0], z: 2.0, yaw: Math.PI }, { x: LANES.east[0], z: -9.0, yaw: Math.PI }, { x: 34.0, z: -21.3, yaw: -Math.PI / 2 },
        { x: 18.0, z: -22.3, yaw: -Math.PI / 2 }, { x: 6.0, z: -21.3, yaw: -Math.PI / 2 }, { x: -6.0, z: -22.3, yaw: -Math.PI / 2 }, { x: -15.0, z: -6.0, yaw: 0 }] },
  ],
  // zebra crossings as painted by models/world/streets.js: { minX, maxX, minZ, maxZ }
  zebras: [
    { minX: -31.5, maxX: -28.9, minZ: 11.7, maxZ: 15.5 }, { minX: 2.2, maxX: 4.8, minZ: 11.7, maxZ: 15.5 }, { minX: 34.0, maxX: 36.6, minZ: 11.7, maxZ: 15.5 },
    { minX: -16.3, maxX: -13.7, minZ: -23.9, maxZ: -20.1 }, { minX: 24.4, maxX: 27.0, minZ: -23.9, maxZ: -20.1 },
    { minX: -49.9, maxX: -46.1, minZ: 8.6, maxZ: 10.6 }, { minX: -49.9, maxX: -46.1, minZ: -17.6, maxZ: -15.6 },
    { minX: 46.1, maxX: 49.9, minZ: 8.6, maxZ: 10.6 }, { minX: 46.1, maxX: 49.9, minZ: -17.6, maxZ: -15.6 },
  ],
};

// Star customer (game/special-star.js): a celebrity's car gets everything, the player drives it from shop to shop. No clock.
export const STAR = {
  mult: [2, 4.5],            // pay in average cars of this garage for each shop it goes through (see SPECIALS.express.mult)
  fame: 12,                  // fame points for each shop
  jobs: 2, cans: 2,          // different repairs; cans of paint
  away: 60,                  // nobody near it for this long, or it stands still on the road: the crew finishes it, normal pay
  gems: 40,                  // all twelve signed photos
  near: 24,                  // this close to the next shop a place is kept free for it ...
  hold: 25,                  // ... for this many seconds at most: nobody waits longer than one car takes
  fans: 3,
  // where the star meets the fans while the car is away, and where they stand; the kerb at the way out of the wash, and where the car stops there
  kerb: { x: 7.45, z: 9.35, by: 5.3, fans: [{ x: 6.55, z: 10.7 }, { x: 7.5, z: 11.05 }, { x: 8.4, z: 10.7 }] },      // by: the way there, past the front of the drop-off lane
  out: { x: 24.2, z: 8.0, car: { x: 25.7, z: 7.2 }, pile: { x: 24.2, z: 5.6 }, by: 26.95, fans: [{ x: 27.75, z: 6.3 }, { x: 28.1, z: 7.4 }, { x: 27.75, z: 8.5 }] },      // (the fans on the lawn across the alley)
};

// Perfect turn (game/turn.js): walk off the mat while the job's ring runs through its bright stretch and the job is done at once.
export const TURN = {
  after: 3,                  // not before this many things were bought: the first steps are lesson enough
  arc: 0.14,                 // how long the stretch is, as a share of the ring; it lies somewhere in the second half ...
  end: 0.95,                 // ... and is over by here
  least: 0.15,               // seconds: with fast tools the stretch is never shorter than this
  grace: 0.05,               // seconds after its end that still count: eye, thumb and screen are never quite on time
  lead: 0.35,                // seconds of ring there must be before the second half begins
  shortest: 0.8,             // seconds: a ring is never shorter than this, quicker jobs share one
  tip: 0.3,                  // each pays this share of an average car on top (the time saved alone is worth about 1 % of income)
  row: 3, narrow: 0.1, tipRow: 0.6,      // after this many in a row the stretches are this long and pay this much
  tipJobs: 2.5,              // one ring for several jobs pays for each of them, up to this many
  bubble: 2.5,               // the job bubble moves up by this much, so the player shows inside the ring
};

// The garage cat (game/cat.js, cat-acts.js, cat-walk.js). Seconds of play on the lot. Places are free of every way people walk and cars drive (measured).
export const CAT_LIFE = {
  crew: 2,                   // comes once this many mechanics are there ...
  visits: [150, 90, 70],     // ... this long after that; then the next visit, a bit nearer; then it sits by the bowl for good
  places: [[{ x: 8.45, z: 1.6 }, { x: -9.3, z: 2.7 }], [{ x: 8.6, z: -1.8 }, { x: -8.75, z: -2.6 }]],      // where it sits on the first visit (outside, by the pillars) and on the second (inside, by the wall): the side the player sees
  seen: 5, again: 25,        // a visit counts when it was in the picture this long; else it comes again so soon
  from: [{ x: -15.2, z: 10.4 }, { x: -15.2, z: 3.4 }, { x: 15.6, z: 11.2 }],      // where it comes from and goes to, whichever is off the screen
  stay: 45, shy: 2.4,        // a visit lasts this long, or until somebody is this near
  bowl: { x: -9.2, z: 1.78, reach: 1.05 },        // in front of the west pillar: behind it the camera would not see it
  tin: 0.1,                  // price of a tin, in average cars (or a lunch box from the hatch)
  meal: 420,                 // hungry again this long after a meal; it only asks then, every `asks` seconds
  asks: [40, 70],
  sun: [{ x: -10.1, z: 2.3, yaw: 1.1 }, { x: 8.6, z: -1.8, yaw: -0.9 }, { x: -8.75, z: -2.6, yaw: 1.4 }],      // in the sun by the door
  bench: { x: 0.06, y: 0.442, z: 0.62, side: 0.92 },      // on the south bench of the crew table (its own space), up and down at its east end: a mechanic stands in front of it
  bonnet: { every: [70, 130], lie: [20, 32], warm: 6, far: 19 },      // a car at the front of the lane that has just parked; far: from every place in `sun` it has to be near enough (the one by the west wall is 17.5 m away)
  follow: { every: [25, 50], last: [18, 35], near: 1.5, miss: 20, see: 9 },      // miss, see: this long overdue it gets up from its nap when the player is on foot this near
  rub: { still: 4, every: 45 },            // round the player's legs when they have stood still this long
  pet: { reach: 0.95, still: 0.35 },
  gift: { after: [70, 140], gem: 0.35, minutes: 0.5, least: 10 },      // once a day: a gem, or this many minutes of what the town brings
  tell: { every: [240, 420] },             // sits down and looks towards the nearest golden wrench not found yet
  names: ['Biscuit', 'Gasket', 'Pepper', 'Piston', 'Nutmeg', 'Rusty', 'Sprocket', 'Mochi', 'Olive', 'Bolt'],
};

// Fishing off the end of the pier opposite the garage (game/fishing.js, the tussle itself: game/fish-fight.js). A pastime: nobody has to, nothing is ever lost.
export const FISHING = {
  stand: { x: 0.12, z: 25.5, yaw: 0.84, from: 24.55, still: 0.3 },      // where one stands (whoever stops on the pier beyond `from` goes there), and how long before the line goes out by itself
  rest: { x: -0.3, z: 26.02 }, bucket: { x: -0.42, z: 24.85 }, board: { x: 2.35, z: 24.4, y: -0.02, scale: 0.66, yaw: -0.16, lean: 0.34 },
  crate: { x: 0.5, z: 18.35, reach: 1.45, empty: { x: 0.52, z: 19.05 } },      // the diner's fish box at the pier's foot: the cook pays for what is put in; the empty bucket waits beside it
  water: -0.4, deck: 0.09, far: 3.35, near: 1.95, wide: 0.55,      // metres ahead of the boss: where the float lands, where a fish comes out; to both sides of that
  cam: { wait: [1.15, 26.6, 0.46], fight: [1.3, 26.6, 0.42], show: [0.85, 25.3, 0.34], fresh: [1.3, 25.3, 0.4], tilt: 0.245 },      // x, z, zoom: while waiting, in the tussle, while the catch is held up, with the whole board
  wait: [2, 6.2], again: [1.6, 4], bite: 1.05, leave: 0.42,      // seconds to the bite; after a miss; the float stays under this long; the stick held this long while nothing is on the line = walk away
  first: { wait: 3.2, bite: 4, len: 4.5 },                     // the first fish of a life: patient, close, never gets away
  absent: 14,                                                  // seconds without a pull on the stick: the fish swims off
  share: 0.04,                                                 // an average catch brings this part of a special job: a minute of it stays below a minute of one's own hands in the garage at every stage (tools/balance/toys.mjs)
  fresh: 2.8, gold: 38,                                        // kinds not on the board yet come this much more often; the golden one after so many catches at the latest
  gems: { bottle: 1, all: 25 },
  shoal: { after: [6, 10], fish: [3, 4], wait: [0.7, 1.3] },   // now and then a shoal comes by: so many bite one after the other, without looking twice
  gulp: { from: 7, chance: 0.2, of: ['sprat', 'perch'], by: ['pike', 'pike', 'catfish'] },      // and sometimes a big one swallows the small one on the hook
  treat: 40,                                                   // so long one of them stays in the bucket for a hungry cat
  // w how often, pay against the average, cm, size of its shadow, len seconds of plain pulling, calm / run seconds between and in its runs, force how hard it
  // pulls, hold how long the rod stands it when you pull against a run, leap how often it jumps in a run, shy nibbles before the bite, bite x the usual time
  kinds: {
    sprat: { w: 15, pay: 0.45, cm: [9, 17], size: 0.55, len: 3.4, calm: [1.6, 2.6], run: [0.5, 0.8], force: 0.15, hold: 1.6, leap: 0.7, shy: [0, 2], bite: 0.95 },
    perch: { w: 14, pay: 0.7, cm: [18, 44], size: 0.8, len: 5.4, calm: [1.4, 2.2], run: [0.8, 1.2], force: 0.4, hold: 0.95, leap: 0.4, shy: [1, 2], bite: 1 },
    flounder: { w: 11, pay: 0.8, cm: [22, 58], size: 0.95, len: 7.4, calm: [2.2, 3.2], run: [1.0, 1.5], force: 0.5, hold: 1.0, leap: 0, shy: [1, 3], bite: 1.2, flat: 1 },
    pike: { w: 7, pay: 1.5, cm: [48, 118], size: 1.35, len: 8.2, calm: [1.2, 1.9], run: [1.1, 1.7], force: 0.85, hold: 0.9, leap: 0.6, shy: [0, 1], bite: 0.85 },
    puffer: { w: 9, pay: 0.9, cm: [14, 38], size: 0.75, len: 6.2, calm: [1.2, 1.9], run: [0.7, 1.1], force: 0.45, hold: 0.95, leap: 0.3, shy: [2, 4], bite: 1.05, round: 1 },
    eel: { w: 8, pay: 1.0, cm: [40, 105], size: 1.2, len: 6.8, calm: [0.8, 1.3], run: [0.6, 0.9], force: 0.6, hold: 0.8, leap: 0.15, shy: [1, 3], bite: 0.95, thin: 1 },
    moonfish: { w: 5, pay: 1.8, cm: [35, 90], size: 1.15, len: 8.2, calm: [1.3, 2.0], run: [1.0, 1.5], force: 0.75, hold: 0.95, leap: 0.5, shy: [1, 2], bite: 0.9, round: 1 },
    catfish: { w: 5, pay: 2.0, cm: [55, 160], size: 1.5, len: 10, calm: [1.6, 2.4], run: [1.4, 2.0], force: 1, hold: 1.0, leap: 0, shy: [2, 4], bite: 1.2 },
    goldfish: { w: 1.1, pay: 9, cm: [30, 64], size: 0.95, len: 8.8, calm: [0.9, 1.5], run: [0.9, 1.3], force: 0.8, hold: 0.85, leap: 1, shy: [2, 3], bite: 0.85, gold: 1 },
    boot: { w: 6, pay: 0.15, size: 0, len: 4.4, force: 0.55 }, hubcap: { w: 4.5, pay: 1.0, size: 0, len: 4.0, force: 0.45 }, bottle: { w: 3.5, pay: 0.3, size: 0, len: 3.0, force: 0.12 },
    steering: { w: 3.5, pay: 0.8, size: 0, len: 4.8, force: 0.6 }, duck: { w: 3.5, pay: 0.4, size: 0, len: 2.6, force: 0.05 },
  },
};

// The time trial (game/trial.js; the rules without drawing: game/trial-lap.js): once round the four streets against one's own best lap. A pastime: nobody has to.
export const TRIAL = {
  needs: 'main',
  // the way round: middle of the streets, their corners rounded with `corner`; it runs with the traffic: Main Street west, West Avenue, Harbor Street, East Avenue
  ring: { x: 48, north: -22, south: 13.6 }, corner: 2.8,
  line: 15,                                  // x of the line on Main Street, right after the showroom and the academy
  // gates [metres from the line, metres from the middle of the street, + = the lane on the inside]: from lane to lane, on the inside in the bends. The outer cone stands at the kerb, not where people walk. None on a crossing or where somebody
  // drives out, and none on Harbor Street: the customers' cars come and go there in both lanes. (The one at its western corner stands on the inner lane, theirs is the outer one there; at its eastern corner they fill the street, that gate stands behind the crossing on East Avenue.) Whoever overtakes one there without touching it gets a step of pace instead.
  gates: [[16.2, 0.6], [25.5, -0.8], [36, 0.6], [52.2, -0.8], [63.2, 0.4], [76.5, -0.8], [87, -0.8], [96, 0.4], [198, 0.4], [205.5, -0.8], [213.5, 0.6], [225, 0.4], [239.2, -0.8]],      // (no lamp, tree or street sign between the camera and cones, bar, arrows: q.hidden in page-trial.mjs)
  gate: 2.7, coneSize: 0.35, cone: -0.03,                     // metres between two cones; how much of a cone counts (a light brush of its foot does not)
  pace: { step: 0.5, most: 5, usual: 1.7, kick: 1.8, fade: 0.7 },      // every clean gate lets it run this much faster (m/s), up to so many steps; a cone, a gate left out, a bump costs one; usual = what the medals reckon with. kick: and a shove on top of it that is over after `fade` seconds
  pass: { side: 2.5, faster: 1.5, from: 1.2 },      // overtaken: this near beside it, so much faster (m/s); it counts once it is this far behind (and once a lap)
  bump: { push: 2.6, gap: 1.1 },             // pushed back by more m/s than this; seconds until the next one counts
  road: 3.4, wide: 6, off: 0.8, stop: 4, back: 7,      // over without a word: this far from the middle of the street on the inside, or on the outside (too fast in a bend is no end), for so long; no way made for so long; so many metres back
  medals: { gold: 0.97, silver: 1.05, bronze: 1.25 },      // 1 = all the way round at its own speed + pace.usual (check trialRules)
  ghost: { every: 0.25, step: 7.5, side: 4.6, most: 480, opacity: 0.55 },      // written down every so many seconds; most metres in that time; most letters for one lap
  // the start: the box to stop in (metres before the line, in the inner lane), the arch (metres after it, its post a hand off the people's way), the board
  box: 4.6, lane: 0.98, arch: 1.5, post: 0.3, board: { x: 17.0, y: 1.15, z: -18.45 }, stopBox: { x: 1.7, z: 0.85, time: 0.3 },
  near: 18, again: 4,                        // the lamps run while somebody who could drive a lap is this near; after a lap it begins again once he has been this far away
  kerb: 4.5, traffic: 0,                     // most cars on the street from the moment somebody is near (whoever is in the picture drives on out of it). kerb: nobody steps onto a crossing he reaches within so many seconds
  // where he turns onto a street: metres on the way, and where cars that come along it wait (x, their lanes) while he is within `time` seconds of it, until `past` metres after it
  corners: { time: 2.3, past: 5, list: [{ s: 96.8, x: -50.2, lanes: 'harbor' }, { s: 226, x: 50.2, lanes: 'main' }] },
  aside: { see: 1.1, room: 0.5, step: 1.1, speed: 2.7, kerb: 1.9, air: 0.36, push: 7 },      // people on a pavement he comes onto: seconds before he is there; nearer than this to his side they step back, so far off him, m/s; metres from the middle of the street to its kerb; where they cannot, he is kept this far off them (m/s)
  lamp: 0.62, hold: 0.5, quick: 0.5,         // seconds from lamp to lamp, from the third to green; the stick pushed no longer than this before green (or just after) = a quick start
  leave: 0.35, hints: 3,                     // the stick leads somewhere else for so long: he drives on; so many starts with the white stick
  look: { time: 1.35, half: 6.78, room: 2.9, north: 4, south: 8, lag: 0.2, zoom: [1.4, 0.03, 9], most: 1.62, punch: 0.06 },      // the camera looks to where the car will be in so many seconds; half = metres from the middle to the picture's edge on a phone, room = left behind the car, lag = seconds the camera trails; zoom: at 9 m/s, more for every m/s above it, at most, and at every shove
  prize: { minutes: [0.5, 1, 2], least: 20, gems: 1 },      // once a day for the best medal of the day: minutes of what the town brings (bronze, silver, gold); gems for gold
};

// Cars finished in time with the player's own hand on them, in a row (game/honours.js). Each honour shows as long as the count holds.
export const BY_HAND = {
  special: 3,                // a special job won counts this many
  wrench: 15, boots: 25, frame: 40, applause: 60, applauseEvery: 20,
};

export const SHOP_NAMES = ['Wrench Bay', 'Piston Pier', 'Gearbox Grove', 'Turbo Terrace'];

// Harbor Town expansion (layout, properties, economy): see TOWN.md
export * from './config.town.js';
