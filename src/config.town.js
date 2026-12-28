// Harbor Town expansion: layout, properties and economy. Design + contracts: TOWN.md.
// Same conventions as config.js: world units ~ metres, +x = screen right (east), +z = towards the camera (south),
// yaw = Math.atan2(dx, dz). Every number of the expansion lives here; never hard-code positions elsewhere.
// This file has no imports on purpose (config.js re-exports it).
//
// Map (not to scale; z grows downwards = south = towards the camera):
//
//   x: -61   -48        -16.5 -13.5        11.4  24.2 27.6        48    61
//  z=-37.5 +----+---------------------------------------------------+----+
//          |fill| junkyard | depot | diner | academy |   showroom   |fill|   north plots (face south)
//  z=-25.1 +----+---------------------------------------------------+----+
//  z=-22   ====================== MAIN STREET (one-way, west) ============    <- district 'main' (paid gate)
//  z=-18.9 +----+ . . . . . . . . . back lane . . . . . . . . . . . +----+
//          |fill| paint shop  |a| tow |  GARAGE  | lounge |a|  VIP  |fill|
//          |    |  (hall +    |l| shed|  (home   | annex  |l|  club |    |   home block (all face south)
//          | gas|  forecourt) |l|     |   lot)   |wash >>>|l|       |q.fit   wash: drive-through heading east,
//          |    |             |l|     |          |  park  |l|       |        out via the east alley (WASH)
//  z=11    +----+---------------------------------------------------+----+
//  z=13.6  ====================== HARBOR STREET (one-way, east) ==========    <- district 'harbor'
//  z=16.7  ~~~~~~~~~~~~~~~~~~~~~~~~ quay, water ~~~~~~~~~~~~~~~~~~~ [ferry]
//
// West Avenue (x = -48, one-way south) and East Avenue (x = 48, one-way north) close the traffic ring:
// Harbor St east -> East Ave north -> Main St west -> West Ave south.

// Lane centre lines of the four one-way streets, [the lane next to the block in the middle, the other one]: 0.98 m to each side of the middle of a street
// 3.8 m wide. A car (1.5 m) in one lane leaves 0.36 m of air to the tow truck (1.7 m) in the other one, more when it hugs the kerb (PASS). Every
// place that drives on them takes its number from here or from TOWN.roads.
const LANE = 0.98;
export const LANES = { harbor: [13.6 - LANE, 13.6 + LANE], main: [-22 + LANE, -22 - LANE], west: [-48 + LANE, -48 - LANE], east: [48 - LANE, 48 + LANE] };

// ---------------------------------------------------------------- town shell
export const TOWN = {
  // Player (on foot or in a vehicle) is clamped to this rectangle once the town is open.
  // Before that the legacy LAYOUT.bounds applies.
  bounds: { minX: -61, maxX: 61, minZ: -37.6, maxZ: 26.4 },
  // Camera target clamp while the town is open.
  camClamp: { minX: -57, maxX: 57, minZ: -33, maxZ: 15.5 },
  // AI cars spawn / despawn here, hidden inside the tunnel mouths at x = +/-64.
  edge: { westX: -72, eastX: 72, tunnelX: 64 },

  // One-way roads. `lanes` are the lane centre lines; dir = travel direction along the axis (+1 / -1).
  roads: {
    harbor: { axis: 'x', z: 13.6, halfWidth: 1.9, from: -72, to: 72, dir: 1, lanes: LANES.harbor },
    main:   { axis: 'x', z: -22,  halfWidth: 1.9, from: -72, to: 72, dir: -1, lanes: LANES.main },
    west:   { axis: 'z', x: -48,  halfWidth: 1.9, from: -23.9, to: 11.7, dir: 1, lanes: LANES.west },
    east:   { axis: 'z', x: 48,   halfWidth: 1.9, from: -23.9, to: 11.7, dir: -1, lanes: LANES.east },
  },
  sidewalkWidth: 1.2,           // Harbor St near sidewalk keeps its legacy 0.7 (z 11.0 .. 11.7)
  // Paved lanes the player may walk AND drive on (AI traffic never uses them).
  alleys: {
    west: { minX: -16.5, maxX: -13.5, minZ: -18.9, maxZ: 11.0 },
    east: { minX: 24.2, maxX: 27.2, minZ: -18.9, maxZ: 11.0 },
    back: { minX: -44.9, maxX: 44.9, minZ: -18.9, maxZ: -12.5 },   // service lane behind the home block
  },
  // Home block between the two streets and the two avenues.
  homeBlock: { minX: -44.9, maxX: 44.9, minZ: -18.9, maxZ: 11.0 },
  // Block east of the exit driveway: the car wash (WASH, north part) and a small park (south part, walkable).
  garden: { minX: 15.4, maxX: 23.6, minZ: 2.4, maxZ: 10.8 },
  // Extra paving between the forecourt and the west alley: the tow truck's way in and out of its shed (it reverses in
  // from here) and the west part of the tow drop zone (RESCUE.drop). Keep it empty.
  towApron: { minX: -13.5, maxX: -9.6, minZ: 1.0, maxZ: 6.4 },

  // Solid scenery blocks: filler buildings stand here, nobody walks here (one obstacle box each).
  fillers: [
    { minX: -61, maxX: -51.1, minZ: -18.9, maxZ: -7.0 },     // west of West Ave, north of the gas station
    { minX: 51.1, maxX: 61, minZ: -18.9, maxZ: -7.0 },       // east of East Ave, north of Quick-Fit
    { minX: -61, maxX: -45.5, minZ: -37.6, maxZ: -25.1 },    // north-west corner
    { minX: 45.5, maxX: 61, minZ: -37.6, maxZ: -25.1 },      // north-east corner
  ],
  // Harbor water inside the bounds rectangle (obstacle). The ferry plaza (x >= 50.5) is land.
  water: [{ minX: -61, maxX: 50.4, minZ: 17.0, maxZ: 27 }, { minX: 50.4, maxX: 61, minZ: 23.5, maxZ: 27 }],
  // The timber pier opposite the garage: people may walk on it (half: too narrow for every car), the fishing place is at its end (FISHING).
  pier: { x: 0, half: 0.62, minZ: 17.0, maxZ: 26.35 },
  ferryPlaza: { minX: 50.5, maxX: 61, minZ: 15.5, maxZ: 23.5 },

  // Player vehicles can only be left in a parking bay (3.6 x 2.0, painted blue "P"). yaw = rest heading.
  parking: [
    // in the west alley beside the tow shed (user's call 2026-11-13; it used to stand in front of the shed, where the
    // drop zone is now). Parking here: the truck drives round onto the apron and backs into its shed by itself.
    { id: 'home',     x: -14.6, z: -1.2,  yaw: 0 },
    { id: 'paint',    x: -38.5, z: 4.7,   yaw: Math.PI / 2 },
    { id: 'garden',   x: 19.5,  z: 9.6,   yaw: Math.PI / 2 },  // lounge, wash, VIP club
    { id: 'junkyard', x: -27.5, z: -26.4, yaw: -Math.PI / 2 },
    { id: 'depot',    x: -11.5, z: -26.4, yaw: -Math.PI / 2 },
    { id: 'diner',    x: -5.7,  z: -26.4, yaw: -Math.PI / 2 },  // beside the hatch with the lunch boxes (was x 4.5, where the guests' tables stand now)
    { id: 'academy',  x: 19.5,  z: -26.4, yaw: -Math.PI / 2 },
    { id: 'showroom', x: 25.5,  z: -26.4, yaw: -Math.PI / 2 },
    { id: 'gas',      x: -58.9, z: 8.8,   yaw: Math.PI / 2 },   // west of the way the visitors take out (was x -56, on it)
    { id: 'quickfit', x: 59.1,  z: 10.2,  yaw: Math.PI / 2 },   // the south-east corner: visitors come and go west of it (was x 56, in their way)
    { id: 'ferry',    x: 55.1,  z: 17.95, yaw: 0 },            // between the ferry's way out and the ticket house
  ],

  // The start of the time trial on Main Street (TRIAL in config.js): no tree, lamp or bin here (minX, maxX, minZ, maxZ): before the arch and the box, where the board stands.
  trialStart: [[11.4, 23.4, -20.2, -19.0], [15.4, 18.6, -19.0, -17.9]],

  // Bus stops on the kerb on the right of the travel direction (shelter on the sidewalk, glass so the camera sees
  // through it). The bus (traffic) stops in the kerb lane next to it and opens its doors. Keep 3 m either side free.
  busStops: [
    { id: 'harbor', x: -6.0, z: 16.1, road: 'harbor', lane: LANES.harbor[1] },   // quay side of Harbor St
    { id: 'main',   x: 9.5,  z: -24.5, road: 'main',  lane: LANES.main[1] },  // north side of Main St
  ],
  // 16 golden wrenches hidden around town (game/wrenches.js). `d` = district that must be open. Each one lies where somebody left it, on or against something that is there in every
  // state of the town: x, z = its middle, y = the height of its underside there, yaw = where the jaw points, lean = how far it stands up (against an edge or a wall). Check: findsPlaces.
  wrenches: [
    { id: 'w01', x: 4.29,   z: -17.2,   y: 0.856, yaw: 2.25,  d: 'harbor' },                 // behind the garage, across two oil drums
    { id: 'w02', x: -27.66, z: -16.93,  y: 0.368, yaw: Math.PI, lean: 1.01, d: 'harbor' },   // behind the Spray Bay, against the painter's table
    { id: 'w03', x: 35.44,  z: -17.26,  y: 0.006, yaw: 0.05,  d: 'harbor' },                 // behind the club, parked in the empty bicycle stand
    { id: 'w04', x: -14.22, z: -9.89,   y: 0.354, yaw: Math.PI, lean: 0.96, d: 'harbor' },   // west alley, against the crates
    { id: 'w05', x: 34.2,   z: 9.7,     y: 0.012, yaw: 1.45,  d: 'harbor' },                 // behind the club's hedge
    { id: 'w06', x: 20.51,  z: 6.64,    y: 0.432, yaw: 0.7,   d: 'harbor' },                 // in the park, on the rim of the fountain
    { id: 'w07', x: -44.13, z: -8.36,   y: 0.458, yaw: 0.06,  d: 'harbor' },                 // forgotten on the bench by the Spray Bay
    { id: 'w08', x: 10.62,  z: 16.7,    y: 0.235, yaw: 1.6,   d: 'harbor' },                 // on the quay, in a box of fish
    { id: 'w09', x: 0.5,    z: 22.6,    y: 0.172, yaw: 0.9,   d: 'harbor' },                 // on the pier, in the coil of rope
    { id: 'w10', x: -61.6,  z: 10.2,    y: -0.014, yaw: 0.7,  d: 'harbor' },                 // in the grass by the west tunnel
    { id: 'w11', x: 59.9,   z: -6.4,    y: 0.008, yaw: 1.9,   d: 'harbor' },                 // behind Quick-Fit's second bay
    { id: 'w12', x: 60.2,   z: 23.1,    y: 0.4,   yaw: Math.PI, lean: 1.187, d: 'harbor' },  // ferry square, against somebody's luggage
    { id: 'w13', x: -33.05, z: -34.9,   y: 0.012, yaw: 0.5,   d: 'main' },                   // salvage yard, between the wrecks
    { id: 'w14', x: -8.9,   z: -31.2,   y: 1.047, yaw: 0.04,  d: 'main' },                   // beside the diner, on the lid of the skip
    { id: 'w15', x: 6.0,    z: -33.3,   y: 0.03,  yaw: 0.12,  d: 'main' },                   // the far corner of the diner's terrace
    { id: 'w16', x: 22.3,   z: -36.88,  y: 0.012, yaw: 0.35,  d: 'main' },                   // beside the showroom, half under a bush
  ],
  // reach: he takes it from here. glint: seconds between two flashes (shine: of the golden cap); hear: the first soft notes within this distance, again after `again` metres. hold: seconds he shows it (a push of the stick ends it at once).
  wrench: { reach: 1.25, glint: [2.6, 5.2], shine: [4, 9], hear: 5, again: 9, hold: 1.5 },
  wrenchGems: 3, wrenchFame: 5, wrenchSetGems: 30,
};

// ---------------------------------------------------------------- gulls at the harbour (game/gulls.js; TOWN.md 4.10)
export const GULLS = {
  max: 8, view: 11,             // birds in all; metres to each side of the picture's middle within which one is seen
  // where one can sit: x, z, y (what is under its feet there), slide = how far it may step aside along the rail or the roof. Check: gullsPerch.
  perches: [
    ...[-44, -54.5, -35.5, -13.5, -11.2, -9.2, 3, 6.9, 15, 20.2, 22.6, 35.2].map((x) => ({ x, z: 16.84, y: 0.966, slide: 0.3 })),      // the rail along the quay
    ...[[-0.9, 18.32], [0.9, 18.32], [0.9, 20.87], [-0.9, 23.42], [30.25, 18.32], [27.75, 20.87], [30.25, 20.87], [27.75, 23.42], [30.25, 23.42]].map(([x, z]) => ({ x, z, y: 0.52 })),      // the piers' piles
    ...[[50.85, 17.9], [50.85, 22.9], [52.1, 23.15], [54.6, 23.15], [57.1, 23.15], [-27.8, 16.62]].map(([x, z]) => ({ x, z, y: 0.45 })),      // mooring posts
    { x: 28.5, z: 18.75, y: 3.16 }, { x: -6.7, z: 16.3, y: 2.38, slide: 0.3 }, { x: 25.9, z: 16.48, y: 1.79, slide: 0.3 }, { x: 12.58, z: 16.72, y: 0.92 }, { x: 59.25, z: 16.2, y: 2.77 },      // hut, bus shelter, bait sign, crates, ticket house
  ],
  bucket: 15,                   // index of the pile beside the fisherman's bucket: one likes to sit there while fish are in it
  // what stands up into the air there: x, z, radius, height (houses, shelters, lamps, masts, the lighthouse)
  tall: [[-6.1, 15.9, 2.0, 2.5], [51.3, 16.6, 1.3, 4.0], [58, 16.6, 2.4, 6.2], [41.2, 20.3, 2.8, 4.6], [45.2, 20.3, 2.8, 4.6], [28.4, 18.7, 1.3, 3.5], [-53.7, 25.2, 1.5, 6.2], [-1.9, 21.9, 1.6, 4.6], [9.2, 21.6, 1.8, 4.6], [-17.5, 21.3, 1.8, 4.6], [15.5, 21.4, 1.8, 4.6], [-45.1, 20, 1.8, 4.6], [-30.4, 18.6, 3, 3], [31.5, 21.3, 2.4, 3.2], [-48.4, 15.3, 1, 3.9], [25.9, 16.6, 1, 1.85]],
  scare: { foot: 1.9, run: 2.6, walker: 0.6, car: 2.6, fast: 8, honk: 7, flock: 3.5 },      // metres: somebody walking, running, a passer-by, a car faster than `fast` m/s, a horn; one that goes up takes others within `flock` along
  air: [7, 16], sit: [25, 80], speed: 5.4, high: [6.9, 9.9],      // seconds in the air, seconds on a perch before it moves by itself, m/s, cruising height
};

// ---------------------------------------------------------------- districts
// 'lot' = the garage lot (legacy bounds). 'harbor' opens for free the moment the valet AND one mechanic are hired
// (the shop can run without you). `withTown: true` districts open at the same moment (2026-11-13: the whole map is
// open with the town, so the tow truck has the whole ring to answer calls on). Without `withTown` a district is
// bought at its gate pad (price, fame, noGo, hoarding and booms below; town.js builds the gate while it is locked).
export const DISTRICTS = {
  harbor: { label: 'Harbor Street' },
  main: {
    label: 'Main Street', withTown: true, price: 20000, fame: 5, icon: 'map',
    pad: { x: -15.0, z: -16.6 },                                // west alley, just before the hoarding
    // While locked the player cannot pass this box. Hoarding fence along its south edge, boom gates on the avenues.
    noGo: { minX: -61, maxX: 61, minZ: -37.6, maxZ: -18.3 },
    hoarding: { z: -18.6, minX: -44.9, maxX: 44.9 },
    booms: [{ x: -48, z: -18.6 }, { x: 48, z: -18.6 }],
  },
};

// ---------------------------------------------------------------- fame (town-wide reputation level)
export const FAME = {
  maxLevel: 25,
  // XP needed to go from level L to L + 1 (L starts at 0): round(base * (L + 1) ^ exp)
  base: 20, exp: 1.4,
  pricePerLevel: 0.03,          // every level: +3% on every payout (repairs, resprays, VIP, wash, tills)
  gemsPerLevel: 2,
  xp: { repair: 1, speedy: 2, vip: 8, vipPerfect: 16, rescue: 8, respray: 3, washT3: 1, loungeT3: 1, restore: 30, wrench: 5 },
};

// New customer car classes. They join the normal arrivals once the fame level is reached.
// (Kept out of CAR_TYPES so legacy code that iterates CAR_TYPES keeps working; gameplay merges both tables.)
export const TOWN_CAR_TYPES = {
  hatch:    { tier: 1.1,  weight: 22, fame: 2,  label: 'Hatchbacks' },
  suv:      { tier: 1.6,  weight: 14, fame: 4,  label: 'SUVs' },
  muscle:   { tier: 2.0,  weight: 8,  fame: 6,  label: 'Muscle cars' },
  camper:   { tier: 1.7,  weight: 9,  fame: 8,  label: 'Camper vans' },
  roadster: { tier: 2.3,  weight: 6,  fame: 10, label: 'Roadsters' },
  rally:    { tier: 2.6,  weight: 4,  fame: 13, label: 'Rally cars' },
};
// VIP club arrivals (all fit the CAR box 1.5 x 2.8).
export const VIP_CAR_TYPES = {
  supercar: { tier: 2.4, weight: 3 },
  limo:     { tier: 2.6, weight: 2 },   // long luxury saloon
  classic:  { tier: 2.2, weight: 2 },   // open-top classic
  gsuv:     { tier: 2.3, weight: 2 },   // luxury 4x4
};
// Ambient traffic only (never serviced). size = [width, length].
export const TRAFFIC_TYPES = {
  taxi:     { weight: 5, size: [1.5, 2.8] },
  delivery: { weight: 4, size: [1.6, 3.4] },
  bus:      { weight: 2, size: [1.8, 5.2] },
  police:   { weight: 1, size: [1.5, 2.8] },
  icecream: { weight: 1, size: [1.6, 3.2] },
  garbage:  { weight: 1, size: [1.8, 4.2] },
  scooter:  { weight: 3, size: [0.6, 1.5] },
  car:      { weight: 6, size: [1.5, 2.8] },         // ordinary people on their way (looks from randomCarLook; the real size comes from the model)
};
export const TRAFFIC = {
  max: 9, maxBeforeMain: 4, speed: 6.4, spawnEvery: 4.2, activeRadius: 48,
  speeds: { bus: 5.2, garbage: 4.8, icecream: 5.0, delivery: 6.0, scooter: 6.8, taxi: 6.8 },      // m/s, the others drive `speed`
  // Harbour Street in front of the drives (minX, maxX): Spray Bay in and out, garage in and out, wash, club in and out. Nobody stops there.
  clear: [[-43.7, -40.7], [-20.2, -17.2], [-13.7, -10.4], [12.0, 15.1], [25.1, 28.1], [27.9, 30.9], [42.1, 45.1]],
  tow: 4, drive: 0, star: 2,                          // most cars on the street while the player tows, drives a customer's car through the town, has a star customer
};
// People on the pavement (game/pedestrians.js). lines = where one walks: [axis, the other coordinate, from, to, how far they stray from it (0.16)]; crossings are DRIVE.zebras.
// spots = what they walk to: yaw = where they look, sit = a bench, act = what they do there, bus = the shelter where they wait for it.
export const PEDESTRIANS = {
  max: 12, inView: 5, speed: 1.75, activeRadius: 40, wave: { near: 13, rest: 40 },
  lines: [['x', 11.33, -45.5, 45.5], ['x', 11.33, -57, -50.5], ['x', 11.33, 50.5, 57], ['x', 15.92, -57, 49.3, 0.1], ['x', -19.86, -45.5, 45.5, 0.03], ['x', -24.35, -44.2, 44.2],
    ['z', -45.5, -19.86, 11.33], ['z', -50.5, -19.4, 11.33], ['z', 45.5, -19.86, 11.33], ['z', 50.5, -19.4, 11.33]],
  spots: [
    { x: -36.0, z: 16.5, yaw: 0 }, { x: -12.0, z: 16.5, yaw: 0 }, { x: 14.4, z: 16.5, yaw: 0 }, { x: 27.5, z: 16.5, yaw: 0 }, { x: 45.0, z: 16.5, yaw: 0 },                      // the sea
    { x: -42.6, z: 16.45, yaw: 0, sit: true }, { x: -23.4, z: 16.45, yaw: 0, sit: true }, { x: 21.2, z: 16.45, yaw: 0, sit: true }, { x: 32.2, z: 16.45, yaw: 0, sit: true },
    { x: -37.5, z: -19.3, yaw: Math.PI, sit: true }, { x: -2.5, z: -19.3, yaw: Math.PI, sit: true }, { x: 43.5, z: -19.3, yaw: Math.PI, sit: true },
    { x: 29.6, z: -25.0, yaw: Math.PI }, { x: 38.6, z: -25.0, yaw: Math.PI }, { x: 37.4, z: -25.0, yaw: Math.PI }, { x: 7.7, z: -25.0, yaw: Math.PI }, { x: -30.6, z: -25.0, yaw: Math.PI }, { x: 16.2, z: -25.0, yaw: Math.PI },      // showroom, diner, yard, academy
    { x: -28.4, z: 11.25, yaw: Math.PI }, { x: -1.2, z: 11.25, yaw: Math.PI }, { x: 38.0, z: 11.25, yaw: Math.PI }, { x: 18.4, z: 11.25, yaw: Math.PI },      // Spray Bay, garage, club, park
    { x: -6.9, z: 15.75, yaw: Math.PI, bus: 'harbor' }, { x: -6.0, z: 15.75, yaw: Math.PI, bus: 'harbor' }, { x: 10.4, z: -24.15, yaw: 0, bus: 'main' }, { x: 9.5, z: -24.15, yaw: 0, bus: 'main' },
  ],
};

// Cars with something to do at the kerb (game/street-stops.js). every = seconds between two of a kind.
export const STOPS = {
  every: { bus: [38, 60], icecream: [120, 200], garbage: [110, 180], taxi: [100, 170] },
  // the ice-cream van in the lay-by at the park: its way in and out, where the queue stands (first one at the hatch, the others to the west), seconds it stays
  van: { stay: 62, inn: [{ x: 13.4, z: LANES.harbor[0] }, { x: 16.6, z: 10.4 }, { x: 18.4, z: 9.75 }, { x: 19.9, z: 9.75 }], out: [{ x: 19.9, z: 9.75 }, { x: 20.5, z: 9.8 }, { x: 23.4, z: LANES.harbor[0] }], queue: { x: 19.3, z: 11.12, gap: 0.72 } },
  skip: { x: -8.3, stay: 8 },
  taxi: { x: 7.4, stay: 26, way: [{ x: 7.4, z: 11.3 }, { x: 10.6, z: 10.6 }, { x: 10.6, z: 4.4 }, { x: 10.6, z: 2.6 }, { x: 13.6, z: 1.9 }, { x: 13.9, z: 0.6 }] },
};

// The ferry (game/ferry.js, the ship's way: game/ferry-way.js; TOWN.md 4.15). Berth: FERRY_DOCK of the model; all places in world coordinates with the ship at its berth.
export const FERRY = {
  first: 9, quay: 108, away: 80,                                         // seconds: after the town has opened it comes; at the quay (people may stretch it); out of sight
  reach: 40,                                                             // m: farther away than this and out of the picture nobody comes or goes, only the clock runs
  gate: { x: 53.8, minZ: 20.05, maxZ: 22.4 },                            // the barrier across the waiting lane
  ramp: { minX: 50.0, maxX: 51.2, minZ: 18.45, maxZ: 22.2 },              // where the ramp comes down: free, or it waits
  lane: { z: 21.2, nose: 54.25, gap: 1.25, inn: 61.5, radius: 1.9, call: [66, 40] },  // cars that go aboard: the nose of the first one, metres between two, where they turn in, seconds before it lands when they set off
  slots: [[44.33, 21.29], [44.33, 19.31], [47.28, 19.32]], out: { x: 52.88, shift: 19.5 },             // places on the deck; the way out for those who come off, and where the southern lane swings over to on the ramp
  wait: [[51.3, 17.05], [50.9, 17.3], [51.3, 17.72], [51.35, 17.4]],     // people who wait for it, at the edge of the glass roof: not farther east, cars that come off pass there
  walk: { from: [[47.5, 15.95], [50.9, 15.95]], ramp: [51.15, 18.35] },  // their way from the quay's pavement to the ramp
  people: { on: [3, 4], off: [3, 4] }, honk: [5, 11],                    // how many; seconds until the horn when somebody stands in the way, seconds between two
  look: { minX: 49.6, minZ: 15.2, maxZ: 27, side: [2.5, 6.6, 9.6], down: 8, zoom: [1.12, 1.48, 1.62], turn: [11, 26] },      // whoever stands on the square sees the ship: metres the picture moves to the side and down, how far it draws back (without, with a ship, while it turns: seconds of its way in)
};

// ---------------------------------------------------------------- properties
// Everything the player can buy in town. levels[0] = buying it, later entries = upgrades (pay pad reappears).
// plot = land reserved for it (environment keeps it clear; gameplay spawns the building from models).
// pad = for-sale / upgrade pay pad. kind: 'vehicle' | 'addon' | 'facility' | 'project' | 'business' | 'goal'.
// icon = ui ICON key for the pad's ground tag and pay dock (src/ui/icons.js).
// NPC-run places (no price): see SERVICES.
// soon: true = "opening soon": the place has no gameplay yet, so it is not for sale. No pay pad (a sign says so), "Soon"
// without a price on the map, not a goal, not counted, not needed for the ferry, no manager, missions or fame news. A save
// that owns one keeps it ("Yours, opening soon"). Delete the flag once the place's system or facility is registered:
// everything comes back by itself. Dev builds warn when flag and code disagree (registry.js auditPlaces).
export const PROPERTIES = {
  tow: {
    name: 'Tow Truck', kind: 'vehicle', district: 'harbor', icon: 'tow',
    blurb: 'Answer rescue calls around town',
    plot: { minX: -13.4, maxX: -10.0, minZ: -5.6, maxZ: 1.0 }, pad: { x: -12.5, z: 5.4 },   // pad x -11.7 -> -12.5 (2026-11-13): clear of the drop zone
    levels: [
      { price: 1500, fame: 0, label: 'Tow truck bought! Rescue calls incoming' },
      { price: 15000, fame: 6, label: 'Heavy wrecker! Faster, better paid rescues' },
      { price: 60000, fame: 11, label: 'Dispatcher hired! Calls get answered for you' },
    ],
  },
  wash: {
    name: 'Car Wash', kind: 'addon', district: 'harbor', icon: 'wash',
    blurb: 'Every car leaving the garage pays for a wash',
    // drive-through on the north part of the garden block (WASH); the rest of the garden stays a park
    plot: { minX: 15.0, maxX: 23.6, minZ: 1.8, maxZ: 5.6 }, pad: { x: 16.4, z: 7.3 },
    levels: [
      { price: 3500, fame: 0, label: 'Car wash open!' },
      { price: 15000, fame: 4, label: 'Wax & polish! Wash pays double' },
      { price: 60000, fame: 9, label: 'Turbo dry! Sparkling cars, more fame' },
    ],
  },
  lounge: {
    name: 'Harbor Lounge', kind: 'addon', district: 'harbor', icon: 'lounge',
    blurb: 'Indoor waiting room: customers wait longer, happy ones tip',
    plot: { minX: 11.4, maxX: 23.4, minZ: -9.8, maxZ: 0.6 }, pad: { x: 15.0, z: -1.6 }, upgradePad: { x: 21.6, z: -1.2 },
    levels: [
      { price: 6000, fame: 2, label: 'Harbor Lounge open! Customers wait longer and tip' },
      { price: 25000, fame: 7, label: 'Grand Lounge! Espresso bar, aquarium, bigger tips' },
    ],
  },
  paint: {
    name: 'Spray Bay', kind: 'facility', district: 'harbor', icon: 'paintShop',
    blurb: 'Paint shop: respray cars in the colour they ask for',
    plot: { minX: -43.5, maxX: -17.5, minZ: -12.5, maxZ: 11.0 }, pad: { x: -30.5, z: 5.0 },
    levels: [{ price: 18000, fame: 3, label: 'Spray Bay paint shop open!' }],
  },
  vip: {
    name: 'Platinum Club', kind: 'facility', district: 'harbor', icon: 'crown',
    blurb: 'VIP area: luxury cars, white-glove service, big money',
    plot: { minX: 27.6, maxX: 44.6, minZ: -12.5, maxZ: 11.0 }, pad: { x: 36.0, z: 5.0 },
    levels: [{ price: 60000, fame: 8, label: 'Platinum Club open! VIPs have their own entrance' }],
  },
  junkyard: {
    name: 'Rust & Gold Salvage', kind: 'project', district: 'main', icon: 'junk',
    blurb: 'Buy wrecks, restore them, sell them for a fortune',
    plot: { minX: -44.5, maxX: -25.5, minZ: -37.5, maxZ: -25.1 }, pad: { x: -35.0, z: -26.4 },
    levels: [{ price: 18000, fame: 6, label: 'Salvage yard is yours! Pick a wreck to restore' }],
  },
  diner: {
    name: 'The Greasy Spoon', kind: 'business', district: 'main', icon: 'diner',
    blurb: 'Diner: earns by itself. Bring lunch to your crew',
    plot: { minX: -7.5, maxX: 6.5, minZ: -37.5, maxZ: -25.1 }, pad: { x: 3.4, z: -26.4 }, upgradePad: { x: -8.5, z: -26.4 },   // (out of the way of whoever carries plates)
    levels: [
      { price: 20000, fame: 7, label: 'The Greasy Spoon is yours!' },
      { price: 35000, fame: 8, label: 'Terrace open! More guests at once' }, { price: 55000, fame: 10, label: 'Second waitress! The big sign brings more guests' },
      { price: 80000, fame: 12, label: 'Milkshake car! Another table on the terrace' }, { price: 110000, fame: 18, label: 'Roof terrace and a third waitress! The busiest place in town' },
    ],
  },
  showroom: {
    name: 'Bay Classics', kind: 'project', district: 'main', icon: 'showroom',
    blurb: 'Showroom: restored classics sell for much more',
    plot: { minX: 23.5, maxX: 44.5, minZ: -37.5, maxZ: -25.1 }, pad: { x: 34.0, z: -26.4 },
    levels: [{ price: 80000, fame: 10, label: 'Bay Classics showroom open!' }],
  },
  gas: {
    name: 'Pump & Go', kind: 'business', district: 'harbor', icon: 'pump',
    blurb: 'Gas station: earns by itself, sends you customers',
    plot: { minX: -61, maxX: -51.1, minZ: -7.0, maxZ: 11.0 }, pad: { x: -52.6, z: 9.4 },
    levels: [
      { price: 60000, fame: 12, label: 'Pump & Go is yours!' },
      { price: 70000, fame: 13, label: 'Second pump! Two cars at once, two attendants' }, { price: 95000, fame: 14, label: 'Third pump! The attendants fill faster' },
      { price: 130000, fame: 17, label: 'Charging points! Scooters come to charge' }, { price: 165000, fame: 19, label: 'Harbor market! The garage gets a fifth more customers' },
    ],
  },
  quickfit: {
    name: 'Quick-Fit Express', kind: 'business', district: 'harbor', icon: 'quickfit',
    blurb: 'Your second workshop, run by its own crew',
    plot: { minX: 51.1, maxX: 61, minZ: -7.0, maxZ: 11.0 }, pad: { x: 52.6, z: 9.4 },
    levels: [
      { price: 100000, fame: 15, label: 'Quick-Fit Express open!' },
      { price: 120000, fame: 16, label: 'Second bay! Two cars at once, two more mechanics' }, { price: 160000, fame: 17, label: 'Tyre tower! The crew works faster' },
      { price: 210000, fame: 18, label: 'Glass roof! Faster lifts, faster crew' }, { price: 270000, fame: 20, label: 'Crew floor! The quickest pit crew in town' },
    ],
  },
  ferry: {
    name: 'Ferry Ticket', kind: 'goal', district: 'harbor', icon: 'ferry',
    blurb: 'Sail to the next town: everything there is worth 3x',
    plot: { minX: 50.5, maxX: 61, minZ: 15.5, maxZ: 23.5 }, pad: { x: 57.4, z: 19.2 },      // before the ticket window, off every car's way
    requiresAll: true,          // every other property at level >= 1 and the garage complete
    levels: [{ price: 4000000, fame: 21, label: 'All aboard!' }],
  },
};
// NPC-run places on Main Street (open with the district, nothing to buy; they sell upgrades).
export const SERVICES = {
  depot:   { name: 'Harbor Parts Co.', plot: { minX: -23.5, maxX: -9.5, minZ: -37.5, maxZ: -25.1 }, pad: { x: -16.5, z: -26.4 } },
  academy: { name: 'Wrench Academy',   plot: { minX: 8.5, maxX: 21.5, minZ: -37.5, maxZ: -25.1 }, pad: { x: 13.0, z: -26.4 }, managerPad: { x: 16.4, z: -26.4 } },
};
export const BUILD_TIME = 3.5;   // seconds a construction site stays up before the building pops in

// ---------------------------------------------------------------- tow truck + rescue calls
export const RESCUE = {
  firstDelay: 5,                // first call after buying the truck (always spot 'h3', close to home)
  interval: [50, 90],           // seconds between calls (after the previous one is delivered)
  intervalMultLv2: 0.75,
  callTime: 75,                 // "fast rescue" window: hook the car within this time for the tip + gem
  jobs: [3, 4],                 // problems on a rescued car
  payMult: [2.5, 3.75, 3.75],   // by truck level: multiplies the whole repair payout of that car
  tipFast: 0.5,                 // +50% on top when hooked within callTime
  gemFast: 1,
  hookRadius: 2.4, hookMaxSpeed: 2.0,
  hookAngle: 1.2,               // rad: truck heading vs car heading allowed when stopping in the hook ring
  maxCalls: 1,                  // open calls at once (a storm event may raise it)
  maxArticulation: 1.25,        // rad: towed car heading vs truck heading, never more (no folding into the truck)
  waveDist: 18,                 // the stranded owner waves at the truck within this distance
  // Tow drop zone (user's call 2026-11-13, replaces the ring in the driveway): the paved patch in front of the tow
  // shed and the garage's west end, between the apron and the drop-off lane. The truck stops with its centre inside
  // the rectangle, heading east (yaws[0], the normal way in: up the driveway, right turn into the zone) or north
  // (yaws[1]) within dropAngle; the towed car is lowered there and drives into the drop-off lane (its path must not
  // cross the truck). maxX keeps clear of cars reversing off the west lift (x -6.3). x / z = the zone centre.
  // pose = where the dispatcher stops (truck centre + heading); from there the truck backs straight into its shed.
  drop: { minX: -11.6, maxX: -7.4, minZ: 1.7, maxZ: 6.4, x: -9.5, z: 4.05, yaw: Math.PI / 2, yaws: [Math.PI / 2, Math.PI],
    // (z 4.0 -> 5.3: after the drop the truck pulls ~1 m on to get its cradles out; further south its nose passes below
    // the cars reversing off the west lift, which stop at z 3.0 + half a car)
    pose: { x: -9.4, z: 5.3, yaw: Math.PI / 2 } },
  dropAngle: 0.8,
  // Level 3: the hired tow driver (dispatcher.js) takes the truck out when the player is not using it.
  dispatcher: { delay: 4, speed: 6.5, cornerSpeed: 3.2, kerbSpeed: 2.2, brakeDist: 4.5, honkAfter: 1.5 },
  truck: { speed: [8.6, 10.0, 10.0], radius: 1.0, length: 3.6, width: 1.7, home: { x: -11.7, z: -2.4, yaw: 0 } },
  // Stranded cars sit fully on the kerb. yaw = car heading. d = district that must be open.
  // keep: what a call needs clear along the kerb (m, measured along the car's heading from the spot): the warning
  // triangle and the owner behind the car (back), the tow truck at its hook-up stop pose ahead of it (ahead), across
  // the full kerb width. For the environment (props / lamp posts / meters must leave this clear; today they only leave
  // +-2 m). (rescue 2026-11-13: h3 x 22 -> 18 off the FRESH BAIT stall; h6 / h7 x +-50.6 -> +-50.25, the truck's
  // stop pose overlapped the gas station / Quick-Fit plots.)
  // (lead 2026-11-13: the environment now keeps exactly this clear, see rescueKeepRect; quay spots re-planned so each
  // stretch misses the zebra landings, the bus stop, the bait stall, piers and wrenches: h1 -36 -> -40, h3 18 -> 17.5,
  // h4 35 -> 41.5, h5 -55 -> -57.5, wrench w09 -> the ferry plaza; boats there moved to mooring balls)
  keep: { back: 4.4, ahead: 7.2 },
  spots: [
    { id: 'h1', x: -40, z: 16.0, yaw: Math.PI / 2, d: 'harbor' }, { id: 'h2', x: -20, z: 16.0, yaw: Math.PI / 2, d: 'harbor' },
    { id: 'h3', x: 17.5, z: 16.0, yaw: Math.PI / 2, d: 'harbor' },  { id: 'h4', x: 41.5, z: 16.0, yaw: Math.PI / 2, d: 'harbor' },
    { id: 'h5', x: -57.5, z: 16.0, yaw: Math.PI / 2, d: 'harbor' }, { id: 'h6', x: -50.25, z: 2.0, yaw: 0, d: 'harbor' },
    { id: 'h7', x: 50.25, z: -3.0, yaw: Math.PI, d: 'harbor' },
    { id: 'm1', x: -34, z: -24.6, yaw: -Math.PI / 2, d: 'main' }, { id: 'm2', x: -2, z: -24.6, yaw: -Math.PI / 2, d: 'main' },
    { id: 'm3', x: 20, z: -24.6, yaw: -Math.PI / 2, d: 'main' },  { id: 'm4', x: 34, z: -24.6, yaw: -Math.PI / 2, d: 'main' },
  ],
};
/**
 * The stretch of kerb a rescue call needs clear (RESCUE.keep along the spot's heading: the triangle and owner behind
 * the car, the tow truck at its stop pose ahead of it), halfW across. Spots are axis-aligned, so this is a box.
 */
export function rescueKeepRect(s, halfW = 0.95) {
  const fx = Math.round(Math.sin(s.yaw)), fz = Math.round(Math.cos(s.yaw)), K = RESCUE.keep;
  const ax = s.x - fx * K.back, bx = s.x + fx * K.ahead, az = s.z - fz * K.back, bz = s.z + fz * K.ahead;
  return { minX: Math.min(ax, bx) - Math.abs(fz) * halfW, maxX: Math.max(ax, bx) + Math.abs(fz) * halfW,
    minZ: Math.min(az, bz) - Math.abs(fx) * halfW, maxZ: Math.max(az, bz) + Math.abs(fx) * halfW };
}

// ---------------------------------------------------------------- car wash "Suds & Shine" (drive-through, garden block)
// Its own building on the north part of the garden block, east of the garage exit driveway. Cars drive through it
// heading east (+x), so the camera sees the whole sequence side-on, left to right. A washing car leaves its lift as
// usual, picks its owner up at LAYOUT.pickupStop, then carries on east past the exit driveway (x 13.5) to the pay
// kiosk, rolls slowly through soap -> brushes -> rinse -> blower, leaves at the east end into the east alley and
// turns south to Harbor St (then east like every leaving car). Cars that do not wash take the exit driveway as before.
export const WASH = {
  laneZ: 3.7,                                   // tunnel axis (car centre line, heading +x)
  // pickupStop -> kiosk: along the exit lane, past the exit driveway, a gentle shift north onto the tunnel axis
  approach: [{ x: 12.2, z: 3.0 }, { x: 14.6, z: 3.3 }, { x: 16.4, z: 3.7 }],
  kioskStop: { x: 16.4, z: 3.7 },               // car centre while the driver pays (window at the kiosk)
  kiosk: { x: 16.3, z: 2.32 },                  // pay terminal on the driver's side (north; front faces the car, +z)
  payTime: 1.3,                                 // seconds stopped at the kiosk
  // x of each stage along the lane, in drive order (the model and the car effects both read these)
  stations: { soap: 18.6, brush: 19.85, rinse: 20.95, dryer: 22.15 },
  tunnel: { minX: 17.7, maxX: 22.9, halfW: 1.55, height: 2.75 },   // open steel gantry, see-through roof
  slowSpeed: 1.15,                              // m/s through the tunnel
  gap: 3.7,                                     // a car enters the tunnel only when the one ahead is this far on
  // tunnel exit -> east alley -> Harbor St lane (then east along it to TOWN.edge.eastX)
  exit: [{ x: 23.8, z: 3.7 }, { x: 25.0, z: 4.1 }, { x: 25.7, z: 5.4 }, { x: 25.7, z: 10.4 }, { x: 26.7, z: LANES.harbor[0] }],
  // walk-blocking parts are the model's own solids; this is the drive lane (kept clear by the environment)
  zone: { minX: 14.6, maxX: 23.6, minZ: 2.6, maxZ: 4.8 },
  fee: [18, 40, 80],            // by tier; x car tier x price upgrade x shopMult x fame
  dirtyChance: 0.6,             // share of arriving garage cars that are visibly dirty (setDirt 0.3 .. 1)
  cleanCarsFromLevel: 2,        // level 1: only dirty cars take a wash; from this level every leaving car does
  pile: { x: 23.05, z: 6.35 },  // coins land here (south of the tunnel exit, on the park side)
  vacuums: [{ x: 17.15, z: 9.0 }, { x: 21.85, z: 9.0 }],   // coin-op vacuum pillars either side of the garden P bay
};

// ---------------------------------------------------------------- waiting lounge (annex east of the hall)
// Tier 0 = the legacy patio (LAYOUT.loungeSpots). Tier 1 / 2 = property 'lounge' level 1 / 2.
export const LOUNGE = {
  walls: { minX: 11.4, maxX: 23.4, minZ: -9.8, maxZ: 0.6, height: 2.6, thickness: 0.3 },   // front (maxZ) open
  tiers: [
    { patience: 1.0, tip: 0, vending: 0 },
    { patience: 1.35, tip: 0.08, vending: 3 },
    { patience: 1.7, tip: 0.15, vending: 6 },
  ],
  vendingAfter: 10,             // seconds seated before a customer buys a snack ($vending x shopMult, once)
  // 12 sofa seats, sitting, facing west (yaw -PI/2) towards the TV on the west wall.
  seats: [
    { x: 15.2, z: -8.2 }, { x: 15.2, z: -7.0 }, { x: 15.2, z: -5.8 }, { x: 15.2, z: -4.6 }, { x: 15.2, z: -3.4 }, { x: 15.2, z: -2.2 },
    { x: 18.8, z: -8.2 }, { x: 18.8, z: -7.0 }, { x: 18.8, z: -5.8 }, { x: 18.8, z: -4.6 }, { x: 18.8, z: -3.4 }, { x: 18.8, z: -2.2 },
  ],
  seatYaw: -Math.PI / 2,
  aisleX: [13.9, 17.5],         // walk along this x to reach a seat of column 0 / 1
  door: { x: 13.6, z: 1.4 },    // owners enter / leave through the open front here
  // Zebra crossing over the exit lane. Cars stop while an owner is on it.
  crossing: { minX: 9.9, maxX: 11.3, minZ: 2.1, maxZ: 3.9, x: 10.6 },
  tipTray: { x: 13.0, z: -0.9 },                              // reception desk; tips pile up here
  vending: { x: 21.0, z: -9.2 }, vendingPile: { x: 21.0, z: -7.9 },
  tv: { x: 11.6, z: -5.2 },
  // tier 2 extras
  bar: { x: 22.6, z: -5.0 }, aquarium: { x: 15.0, z: -9.4 }, arcade: { x: 12.1, z: -8.6 },
};

// ---------------------------------------------------------------- paint shop "Spray Bay"
// Same floor plan grammar as the garage (LAYOUT): stations on the back wall, bays in the middle, work zone in
// front of the car's nose, drop-off lane on the forecourt heading +x, exit lane at z = 3.
export const PAINT_COLORS = {
  red:    { hex: 0xe5484d, label: 'Signal red' },
  blue:   { hex: 0x3b82c4, label: 'Harbor blue' },
  white:  { hex: 0xf4f1ea, label: 'Pearl white' },
  lime:   { hex: 0x9bcf3a, label: 'Lime' },
  teal:   { hex: 0x2a9d8f, label: 'Sea teal' },
  black:  { hex: 0x2b2f36, label: 'Midnight' },
  gold:   { hex: 0xd9a521, label: 'Metallic gold', premium: true },
  purple: { hex: 0x8e5bd1, label: 'Candy purple', premium: true },
};
export const PAINT = {
  walls: { minX: -41.2, maxX: -19.8, minZ: -11.4, maxZ: 1.2, height: 2.6, thickness: 0.4 },
  forecourt: { minX: -43.5, maxX: -17.5, minZ: 1.2, maxZ: 11.0 },
  // Spray booths (index 0 from the start). Car centred here, nose towards -z (yaw = PI).
  // A booth is 3.6 x 6.1: the car drives in at the south end (glazed bi-fold doors fold shut while spraying and
  // curing); the north end is the personnel end with automatic sliding doors (open for anyone walking through, shut
  // while the booth works), where the painter stands, so the work mat in front of the nose (bay.z + workOffsetZ) is
  // inside the glass. Design: docs/town-agents/briefs/painthall.txt.
  bays: [{ x: -34.6, z: -3.4 }, { x: -27.4, z: -3.4 }],
  boothHalfW: 1.8, boothZ: [-6.9, -0.8],                        // glass side walls (obstacles); north end clear of the staff lane
  bayPostOffsetX: 1.8,
  workOffsetZ: -2.25, workMat: { w: 1.5, d: 1.0 },
  staffSpotOffset: { x: -0.7, z: -2.2 },
  cashOffset: { x: 2.6, z: -2.3 },
  capture: { halfX: 1.4, maxZ: -0.6 },
  staffLaneZ: -7.4,
  // Paint feed rack against the outside of each booth's west glass wall, just south of its control column (offsets
  // from the bay = car centre). Canisters are loaded into it from its mat (outside the booth); then the painter goes in
  // through the north end and sprays from the work mat: the rack feeds the gun through the wall.
  feed: { x: -2.1, z: -1.95 }, feedMat: { x: -2.87, z: -1.95, w: 0.95, d: 1.3 },
  chip: { y: 0.3, dz: 0.75 },                                   // booth status chip: height, metres in front of the booth's mouth
  // Paint tanks along the back wall, keyed by colour id. red / blue / white exist from the start.
  stations: {
    red: { x: -39.2, z: -10.2 }, blue: { x: -36.7, z: -10.2 }, white: { x: -34.2, z: -10.2 }, lime: { x: -31.7, z: -10.2 },
    teal: { x: -29.2, z: -10.2 }, black: { x: -26.7, z: -10.2 }, gold: { x: -24.2, z: -10.2 }, purple: { x: -21.7, z: -10.2 },
  },
  stationSize: { w: 1.9, d: 1.2 }, stationPickupOffsetZ: 1.2, stationMat: { w: 1.3, d: 0.95 },
  // Slots sit west of the prep desk and the shelter (as the garage's do), so the prep tech's route to a booth
  // clears them: slot -> (x + 0.4, laneZ - 2.4) -> booth.
  queueLaneZ: 7.6, queueSlots: [{ x: -28.0 }, { x: -31.6 }, { x: -35.2 }],
  queuePickupOffsetZ: -1.55, queuePickupRadius: 0.9,
  carEntry: [{ x: -42.2, z: LANES.harbor[1] }, { x: -42.2, z: 7.6 }],
  exitLaneZ: 3.0, pickupStop: { x: -21.6, z: 3.0 }, ownerCurb: { x: -21.6, z: 4.2 },
  carExit: [{ x: -18.7, z: 3.0 }, { x: -18.7, z: LANES.harbor[0] }],       // then east along Harbor St to TOWN.edge.eastX
  // Customers wait under the awning in front of the hall.
  loungeSpots: [
    { x: -23.6, z: 5.0 }, { x: -22.8, z: 5.0 }, { x: -22.0, z: 5.0 }, { x: -21.2, z: 5.0 }, { x: -23.6, z: 5.9 }, { x: -22.8, z: 5.9 },
  ],
  ownerWalkZ: 6.25,
  valetStand: { x: -25.0, z: 5.4 },                             // prep tech idles here
  staffIdle: [{ x: -39.8, z: -3.0 }, { x: -39.8, z: -2.0 }],    // painters wait by their lockers (the drum has the corner)
  // Player may drive a customer's car anywhere inside this rectangle (not out into town).
  driveArea: { minX: -43.5, maxX: -17.5, minZ: -10.9, maxZ: 11.0 },
  // Waste-paint drum against the west wall at the end of the walkway, next to the first tank: walking up to it with
  // canisters dumps them (wrong colours). Trigger = radius + player radius + 0.15, kept clear of the red tank's ring.
  scrapBin: { x: -40.7, z: -7.3 }, scrapBinRadius: 0.55,
  // Upgrade board pad (game/board.js) on the colour lab's floor, in front of its counter. Far enough from the lab's
  // south wall that its slate base and window band never hide the pad from the game camera.
  board: { x: -21.95, z: -0.75 },

  // Fixed fittings of the hall (createPaintHall reads these; gameplay keeps its own positions above clear of them).
  decor: {
    sign: { x: -30.5, w: 5.4, h: 1.35 },                        // "SPRAY BAY" board on top of the back wall
    stacks: [{ x: -36.9, z: -12.15 }, { x: -24.1, z: -12.15 }], // booth exhaust stacks behind the back wall
    stackH: 4.4, stackR: 0.28,
    // plant yard outside the west wall (front +x, towards the wall): compressor, air receiver, dryer, flammables
    compressor: { x: -42.55, z: -9.0 }, receiver: { x: -42.55, z: -6.3 }, dryer: { x: -42.55, z: -4.2 },
    flammables: { x: -42.55, z: -2.0 },
    airLineY: 2.3, manifoldY: 1.72,                             // blue air line / paint supply manifold on the walls
    // glass-walled mixing room in the front-east corner ("the office": the upgrade board is inside), automatic
    // sliding door in its west wall, shop window onto the forecourt
    colourLab: { minX: -23.4, maxX: -19.8, minZ: -2.8, maxZ: 1.2, doorZ: -1.0, doorW: 0.9 },
    // painters' corner along the west wall
    lockers: { x: -40.95, z0: -3.4, z1: -1.6 },                 // three PPE lockers against the wall
    suitRack: { x: -41.05, z0: -1.3, z1: -0.3 },                // wall hooks: overalls + respirators
    gunWash: { x: -40.3, z: 0.45 },                             // spray-gun washer cabinet
    maskTrolley: { x: -38.3, z: -0.9 },                         // masking-paper trolley beside booth 1
    // waiting shelter on the forecourt island (cantilevered clear roof, posts at the two ends only)
    shelter: { minX: -24.3, maxX: -20.2, minZ: 4.55, maxZ: 6.3, roofY: 2.35, postZ: 5.45 },
    prepDesk: { x: -25.0, z: 4.6 },                             // prep tech's key podium (the prep tech idles at valetStand)
    planters: [{ x: -38.0 }, { x: -33.5 }, { x: -29.0 }, { x: -24.5 }, { x: -21.0 }], planterZ: 10.6,
  },

  // economy
  spawnInterval: 9, spawnIntervalPerBay: 3,                     // seconds between paint customers
  spawnPerColor: 0.03,                                          // each colour stocked beyond 3: 3% shorter interval
  sameColorDist: 70,                                            // RGB distance under which a colour counts as the car's own
  patience: 75,
  cans: { default: 2, pickup: 3, van: 3, suv: 3, camper: 3, limo: 3 },   // canisters per car type
  pricePerCan: 55, work: 2.4, restock: 3.4, stationMax: 4,
  cure: 6.0, cureIR: 3.0,                                       // seconds under the lamps after spraying
  // booth doors: release = seconds after curing before the car may back out (the bi-fold doors fold open in 0.9 s);
  // north sliding doors: open for anyone within bandOut m outside / bandIn m inside the leaves, or walking up to them
  // fast enough to get there within lead s; shut hold s after the last one went through
  doors: { release: 1.0, bandOut: 0.36, bandIn: 0.45, lead: 0.45, hold: 0.5 },
  premiumMult: 1.6,                                             // gold / purple jobs
  stripeChance: 0.3, stripeMult: 1.5,                           // two-tone: +1 canister of a second colour
  offlineCarTime: 24,                                           // offline: seconds one painter + booth needs per car
};
// Unlock chain inside the paint shop (pay pads, the next VISIBLE_PADS shown; same grammar as UNLOCKS).
// type: 'tank' (key = colour) | 'bay' (index) | 'painter' (index) | 'preptech' | 'irlamps' | 'stripes'
export const PAINT_UNLOCKS = [
  { id: 'paint_lime',    type: 'tank', key: 'lime',    price: 2500,  label: 'Lime paint in stock!' },
  { id: 'painter0',      type: 'painter', index: 0,    price: 7000,  label: 'Painter hired!', pad: { x: -39.8, z: -4.8 } },
  { id: 'paint_teal',    type: 'tank', key: 'teal',    price: 8000,  label: 'Sea teal paint in stock!' },
  { id: 'paint_bay1',    type: 'bay', index: 1,        price: 13000, label: 'Second spray booth!' },
  { id: 'paint_black',   type: 'tank', key: 'black',   price: 11000, label: 'Midnight paint in stock!' },
  { id: 'preptech',      type: 'preptech',             price: 18000, label: 'Prep tech hired! Cars roll into the booths', pad: { x: -25.0, z: 6.2 } },
  { id: 'irlamps',       type: 'irlamps',              price: 10000, label: 'Infra-red lamps! Paint cures twice as fast', pad: { x: -31.0, z: -0.4 } },
  { id: 'painter1',      type: 'painter', index: 1,    price: 15000, label: 'Second painter hired!', pad: { x: -39.8, z: -4.8 } },
  { id: 'paint_gold',    type: 'tank', key: 'gold',    price: 36000, label: 'Metallic gold! Premium resprays' },
  { id: 'paint_purple',  type: 'tank', key: 'purple',  price: 48000, label: 'Candy purple! Premium resprays' },
  { id: 'stripes',       type: 'stripes',              price: 65000, label: 'Stripe kit! Two-tone jobs pay more', pad: { x: -31.0, z: -0.4 } },
];

// ---------------------------------------------------------------- VIP area "Platinum Club"
export const VIP = {
  walls: { minX: 28.4, maxX: 43.8, minZ: -11.4, maxZ: 1.2, height: 2.6, thickness: 0.4 },
  forecourt: { minX: 27.6, maxX: 44.6, minZ: 1.2, maxZ: 11.0 },
  bays: [{ x: 32.2, z: -3.4 }, { x: 36.6, z: -3.4 }],           // gold lifts (index 0 from the start)
  bayPostOffsetX: 1.15,
  workOffsetZ: -2.25, workMat: { w: 1.5, d: 1.0 },
  staffSpotOffset: { x: -0.7, z: -2.2 },
  cashOffset: { x: 1.65, z: -2.3 },
  capture: { halfX: 1.4, maxZ: -0.6 },
  staffLaneZ: -7.4,
  stations: { premium: { x: 34.4, z: -10.2 } },                 // premium parts cabinet: one "premium kit" fits any VIP job
  stationSize: { w: 2.2, d: 1.2 }, stationPickupOffsetZ: 1.2, stationMat: { w: 1.3, d: 0.95 },
  queueLaneZ: 8.0, queueSlots: [{ x: 39.6 }, { x: 36.0 }],      // red-carpet drop-off
  queuePickupOffsetZ: -1.55, queuePickupRadius: 0.9,
  carEntry: [{ x: 29.4, z: LANES.harbor[1] }, { x: 29.4, z: 8.0 }],
  // After the repair the car backs out of the lift onto the detailing turntable.
  turntable: { x: 35.0, z: 4.1, r: 2.0 },
  polishRing: { inner: 2.1, outer: 3.3 },                       // walk a lap in this ring to polish the 4 sides
  carExit: [{ x: 43.6, z: 4.1 }, { x: 43.6, z: LANES.harbor[0] }],         // then east along Harbor St
  redCarpet: { x: 40.8, zFrom: 7.0, zTo: 1.2, width: 1.2 },
  // VIP lounge inside the hall (sitting, facing west towards the lifts).
  loungeSpots: [{ x: 40.3, z: -8.0 }, { x: 41.9, z: -8.0 }, { x: 40.3, z: -5.6 }, { x: 41.9, z: -5.6 }],
  bar: { x: 43.0, z: -6.8 },
  ownerWalkZ: 6.65,
  valetStand: { x: 41.6, z: 9.7 },                              // host
  staffIdle: [{ x: 29.3, z: -7.6 }, { x: 29.3, z: -6.4 }],      // master tech, detailer
  driveArea: { minX: 27.6, maxX: 44.6, minZ: -10.9, maxZ: 11.0 },
  // ---- people and things of the game (game/club*.js)
  doorman: { x: 39.3, z: -2.6 },                                // there from the start: greets, and drives the cars from the lift onto the turntable
  host: { x: 41.55, z: 9.15 },                                  // behind his desk
  tray: { x: 39.7, z: -1.0 },                                   // where an owner leaves the money when the boss is not at the car
  look: { x: 37.95, z: 2.45 },                                  // where the owner stands to look at the car on the turntable
  detailer: { x: 30.3, z: 3.75 },                               // beside her trolley
  hostDelay: 3.5,                                               // seconds a guest's car stands before the host takes it: the boss may be faster
  techPace: 0.42,                                               // the master tech's share of a mechanic's pace: careful rather than quick (one car in time, two at once with the bar)
  detailerPace: 2.2,                                            // times VIP.polishTime she needs for a side
  finishWait: { near: 9, away: 14, busy: 1 },                   // seconds the last side is left to the boss: in the club / somewhere else / somewhere else and the next car needs the turntable
  polishWait: { near: 45, away: 12, busy: 4 },                  // seconds a car waits on the turntable for the cloth: as above

  // economy
  spawnInterval: 45, paparazziMult: 0.5,
  patience: 30, barPatienceMult: 1.5,   // the sand of the fast star, from the moment somebody takes the car: two or three faults in one go, four with the bar or good upgrades
  jobs: [2, 4],                 // jobs per VIP car, any garage problem type (shown with gold icons)
  mult: 2.2,                    // club cars pay x2.2 (replaces ECONOMY.vipMult); with three stars twice what the staff's two bring
  kitRestock: 3.2, kitMax: 4, work: 2.6,
  // 3 stars: careful (no bump while you drive it), fast (patience left), spotless (all 4 sides polished).
  starBonus: [0, 0.35, 0.6, 2.2],     // none, one, two, all three stars: the last one, always by the player's hand, is most of it
  shineBonus: 0.1,              // a polished side pays this much also when the third star is not reached
  bumpSpeed: 1.5,               // an impact faster than this while driving a VIP car costs the "careful" star
  polishTime: 0.9,              // seconds to polish one side while walking along it (standing still: twice that)
  polishReach: 1.6, polishSpeed: 3.2,   // how close to the paint (m), and nobody runs with a cloth in the hand (m/s)
  gems: 0, gemsPerfect: 1,
};
// type: 'bar' | 'tech' | 'host' | 'bay' (index) | 'detailer' | 'paparazzi'
export const VIP_UNLOCKS = [
  { id: 'vip_bar',      type: 'bar',          price: 20000,  label: 'Sparkling bar! VIPs wait longer', pad: { x: 42.4, z: -3.4 } },
  { id: 'vip_tech',     type: 'tech',         price: 35000,  label: 'Master tech hired!', pad: { x: 30.0, z: -7.2 } },
  { id: 'vip_host',     type: 'host',         price: 45000,  label: 'Host hired! VIP cars are parked with care', pad: { x: 41.6, z: 9.7 } },
  { id: 'vip_paparazzi', type: 'paparazzi',   price: 60000,  label: 'Paparazzi wall! More VIPs arrive', pad: { x: 43.0, z: 2.1 } },
  { id: 'vip_bay1',     type: 'bay', index: 1, price: 70000, label: 'Second gold lift!' },                  // (more guests first, then somewhere to put them)
  { id: 'vip_detailer', type: 'detailer',     price: 60000, label: 'Detailer hired! Cars get polished for you', pad: { x: 30.6, z: 2.2 } },
];

// ---------------------------------------------------------------- side businesses (earn by themselves)
// income = $ per minute at level 1..5 (x shopMult x fame), with or without the player. Measured against the town (tools/gameplay-check/place-income.mjs): the first level
// adds 10 to 20 % when it can be bought and pays back in 15 minutes, the later ones in 28 to 50 (docs/gameplay-overhaul/reports/balance.md). The till holds at most capMinutes of it (game/business.js).
export const BUSINESS = {
  diner:    { income: [1100, 2100, 3400, 4900, 6700], capMinutes: 10, till: { x: -0.35, z: -26.9 } },
  gas:      { income: [2900, 4200, 5900, 7900, 10100], capMinutes: 10, till: { x: -53.4, z: -2.2 }, spawnBonusPerLevel: 0.04 },
  quickfit: { income: [4100, 6200, 8800, 11800, 15200], capMinutes: 10, till: { x: 53.0, z: 0.6 } },
};
// The Greasy Spoon (game/diner.js). Guests exist only while somebody can see them (`live` m from the hatch); the money is the same without them.
export const DINER = {
  live: 27, near: 12,                                      // m: guests exist; the player is "there", so the staff leave the plates to them for a while
  counter: { z: -27.76, y: 1.07, minX: -3.55, maxX: 0.17, front: -27.65 },      // the hatch's shelf
  plates: [-2.16, -1.8, -1.44, -1.08],                     // x of the plates on it
  hatch: { x: -1.62, z: -26.95, w: 1.5, d: 0.95 },         // the mat in front of the plates
  // tables with two seats each (west and east): the first `tables[level - 1]` of them stand there
  spots: [{ x: 3.35, z: -26.35 }, { x: 5.45, z: -26.35 }, { x: 4.2, z: -30.1 }, { x: 4.2, z: -31.95 }, { x: 4.2, z: -33.6 }],
  tables: [2, 3, 4, 5, 5], roof: [0, 0, 0, 0, 5],          // roof: guests on the roof terrace, only to look at
  waitresses: [1, 1, 2, 2, 3],
  cook: [0.7, 1.4], think: [0.6, 1.2], eat: [5, 7.5],    // seconds
  leave: 12,                                               // seconds a plate is left to the player while they are there; else the waitress comes at once
  reach: 1.45, every: 0.16,                                // m from the player to the dish's place; seconds between two dishes
  tip: 1, run: 4, runTip: 1.5,                           // average garage cars per dish / dishes in one go / extra for such a run
};
// Lunch run (game/lunch.js): carry lunch boxes from the diner to the crew table in the garage. One box = one of the crew (mechanics, valet) works and walks x buff for
// `duration` s. mat: where the player takes them; table: the crew table; wait: s after which somebody eats although a car waits.
export const LUNCH = {
  pickup: { x: -2.6, z: -27.0 }, mat: { x: -3.12, z: -26.95, w: 1.05, d: 0.95 }, shelf: [-3.36, -2.93, -2.5],
  table: { x: -7.9, z: -8.9 }, boxes: 3, restock: 30, max: 6, buff: 1.4, duration: 180, eat: 5.5, wait: 25,
};

// Pump & Go (game/gas.js). Cars stop under the canopy, their tank flap towards the pumps; places = z of the car's middle, front one first, by level.
export const GAS = {
  live: 30, near: 12, mid: { x: -55.6, z: 3.4 },           // m: cars come; the player is "there", so the attendants leave the nozzle to them for a while
  lane: -54.75,                                            // x of the cars: 0.95 m from the island, room for one person
  places: [[4.0], [5.65, 2.4], [5.65, 2.4], [5.65, 2.4], [5.65, 2.4]],
  fill: [15, 14, 11, 10, 9],                               // seconds an attendant needs for a car, by level
  leave: 9, topUp: 0.4,                                    // seconds a car is left to the player while they are there; ... when they let go too early
  reach: 0.85, still: 0.12,                                // m from the place at the flap; seconds standing still
  // the exact fill (game/exact.js): share a second = speed x (fast - slow x share): quick at first, slower towards the end
  speed: 0.325, fast: 1.75, slow: 1.25, arc: 0.1, narrow: 0.072, least: 0.2, from: 0.7, end: 0.94, grace: 0.05,
  round: [20, 30, 40, 50],                                 // $ on the counter
  row: 3, globe: 60,                                       // round numbers in a row that light the globe on the roof; seconds it stays lit without another one
  tip: 3, tipRow: 3.8,                                   // average garage cars per round number / while the globe is lit
  toGarage: 4,                                             // every so many cars drives on to the garage as a customer (instead of the next one that would come)
  // the hatch of the kiosk and, from level 5, the fruit in front of it (game/gas-shop.js): only to look at, they pay with what the place earns anyway
  shop: {
    chance: 0.5, out: 2, pace: 1.9, hurry: 1.45,           // this part of the drivers gets out while the car is filled, so many at once; m/s, and so much faster once the car is full
    first: [6, 14], every: [14, 26], shoppers: 2, far: 45, // s until somebody on the pavement (at most `far` m away) comes over for some fruit; so many at once
    gate: { x: -56.5, z: 10.9 }, inn: [{ x: -56.55, z: 8.5 }, { x: -56.85, z: 7.5 }, { x: -58.15, z: 7.3 }, { x: -58.0, z: 5.6 }, { x: -58.0, z: 0.7 }],      // between the P bay and the cars, then along the pumps' far side
    off: [{ x: -58.25, z: 0.5 }, { x: -58.25, z: 7.4 }, { x: -56.95, z: 7.55 }, { x: -56.75, z: 8.5 }, { x: -56.7, z: 10.9 }],
  },
};

// Quick-Fit Express (game/quickfit.js). Bay 0 is where the player's pit stop is, bay 1 comes with level 2. Ways: in, and out again: they back off the lift, tail to one
// side, and leave forwards; one car at a time moves on the forecourt.
export const QUICKFIT = {
  live: 30, near: 11, mid: { x: 55.6, z: 4.6 },
  ways: [
    { inn: [{ x: 56.0, z: LANES.harbor[0] }, { x: 56.0, z: 3.0 }], away: [{ back: true, pts: [{ x: 56.0, z: 3.0 }, { x: 56.0, z: 7.2 }, { x: 58.6, z: 7.2 }] }, { pts: [{ x: 58.6, z: 7.2 }, { x: 54.3, z: 7.2 }, { x: 54.3, z: LANES.harbor[0] }] }] },
    { inn: [{ x: 56.0, z: LANES.harbor[0] }, { x: 56.0, z: 8.9 }, { x: 59.2, z: 6.4 }, { x: 59.2, z: 3.0 }], away: [{ back: true, pts: [{ x: 59.2, z: 3.0 }, { x: 59.2, z: 7.2 }, { x: 53.9, z: 7.2 }] }, { pts: [{ x: 53.9, z: 7.2 }, { x: 56.3, z: 7.2 }, { x: 56.3, z: LANES.harbor[0] }] }] },
  ],
  rise: 0.35, pace: [1, 1, 1.2, 1.35, 1.5],                // m the car goes up; how fast the crew works and walks, by level
  crew: { off: 0.9, swap: 0.5, on: 0.9, gun: 1.3, walk: 1.9, race: 1.45 },      // seconds a grip; m/s; times faster in a pit stop
  // the pit stop: step on the mat while it is lit (`offer` s after the car is up); the crew does the front, the player the back
  mat: { x: 53.5, z: 5.8, size: 1.35 }, offer: 9, rack: { x: 52.1, z: 4.9, reach: 1.55 }, reach: 0.78,
  hand: { off: 0.42, swap: 0.3, on: 0.42, gun: 0.55 },     // seconds: no grip takes longer
  bands: { gold: 12, silver: 16, bronze: 23 },             // seconds; slower than bronze is fine as well
  tip: { gold: 21, silver: 17, bronze: 14, none: 8 },     // average garage cars
};

// AI visits (traffic cars that pull in). Paths in world coordinates; `stop` = index of the waypoint they wait at.
export const VISITS = {
  gas:      { from: 'west', path: [{ x: LANES.west[1], z: -2.8 }, { x: GAS.lane, z: -0.2 }, { x: GAS.lane, z: 4.0 }, { x: GAS.lane, z: 9.3 }, { x: -53.0, z: LANES.harbor[0] }], stop: 2, wait: 6 },
  quickfit: { from: 'harbor', path: [{ x: 56.0, z: LANES.harbor[0] }, { x: 56.0, z: 3.0 }], stop: 1, wait: 8, away: QUICKFIT.ways[0].away },
};

// ---------------------------------------------------------------- project cars (junkyard -> restore -> showroom)
// price = wreck at the junkyard, value = sale price when restored (x shopMult x fame; x showroomMult if you own
// the showroom).
// Values measured 2026-12-25 (tools/balance/hands.mjs): working on one car after the other brings 1.3 to 1.7 times what the town earns alone.
export const CLASSICS = [
  { id: 'bubble',  name: 'Bubble 58',     price: 2000,   value: 20000 },
  { id: 'woody',   name: 'Woody Wagon',   price: 6000,   value: 34000 },
  { id: 'surfvan', name: 'Surf Bus',      price: 15000,  value: 52000 },
  { id: 'hotrod',  name: 'Flame Rod',     price: 40000,  value: 75000 },
  { id: 'finback', name: 'Finback Eight', price: 100000, value: 110000 },
  { id: 'gt',      name: 'Gran Corsa',    price: 250000, value: 185000 },
];
export const PROJECT = {
  stands: [{ x: -41.0, z: -33.0 }, { x: -36.0, z: -33.0 }, { x: -31.0, z: -33.0 }],   // wrecks on offer (yaw PI: nose north)
  standPadOffsetZ: 3.0,         // pay pad in front of each stand
  refresh: 300,                 // seconds until a stand nobody bought from rolls a new wreck (never the only one missing in the collection)
  reach: [0.35, 4],             // offers fit the purse: a price between these two times what the player has (cash) or earned lately
  mechJobs: ['tire', 'tire', 'oil', 'battery', 'engine', 'engine'],   // stage 1 on any garage lift (needs all 5 stations)
  paintCans: 3,                 // stage 2 in a spray booth: first colour you deliver decides the colour
  showroomMult: 1.3,
  noPaint: 0.75,                // sale price of a car that never got a colour (no Spray Bay)
  minSale: 1.05,                // ... but never less than this times what the wreck cost: nobody loses money on a restored car
  collectionBonus: 0.02,        // each different classic restored once: +2% on every payout, forever
  collectionGems: 50,           // all six
  sellTime: [30, 90],           // seconds on a showroom turntable until a buyer takes it
  // Where a wreck waits for the truck: on the kerb in front of the yard's gate, like a car of a rescue call (yaw = heading of the
  // street). gateX = the line the yard man backs it out along, turnR = the bend onto the kerb.
  kerb: { x: -33.4, z: -24.6, yaw: -Math.PI / 2, gateX: -35.8, turnR: 2.2, speed: 1.7 },
  // The marked place on the lot (game/project.js): the wreck is put down here, the running car stands here, without a showroom it is
  // polished here. Between two flower beds on the south edge: the lane ends at z 8.35, the beds start at 10.25. x -2.5 .. 1.3 is the
  // only place on the lot no lane, no way to the lounge and no truck needs, with room to walk round the car, and it can be left to the west when the lane is full.
  lot: { x: -0.6, z: 9.65, yaw: Math.PI / 2, w: 3.7, d: 1.95, along: 2.3, side: 1.1, angle: 0.7, truckZ: 9.27, care: 0.5 },     // along / side / angle: how far off the wreck may stop, it rolls the rest; care: a truck with the wreck goes this much slower over it; truckZ: the yard's truck passes the beds here
  visitors: 0.02,               // every different classic in the showroom: the garage's customers come this much more often (+6 % at most)
  yardTruck: 20,                // no truck of your own: seconds until the yard's truck comes for it
  push: { speed: 2.35, accel: 2.6, turn: 1.5, reach: 0.75 },            // m/s, rad/s at that speed; how close you stand to grab it
  crewAfter: 60,                // untouched on a lift or in a booth this long while customers wait: the crew takes over
  hopIn: 6,                     // it runs: seconds it waits on the lift for you to get in before the crew parks it
  speed: 9.4,                   // driving it (m/s)
  polish: { dull: 0, time: 3.4, walk: 1.7, reach: 1.4, arm: 0.43 },    // gloss at the start, seconds a side standing still, x while walking, metres; arm: they stand this far from the panel
  // showroom interior
  showroom: { walls: { minX: 25.0, maxX: 43.0, minZ: -37.0, maxZ: -27.6, height: 2.6 }, door: { minX: 31.0, maxX: 37.0 },
    turntables: [{ x: 28.5, z: -32.0 }, { x: 34.0, z: -32.0 }, { x: 39.5, z: -32.0 }], desk: { x: 41.5, z: -29.4 } },
  yardEast: -29.6,              // the yard's fence on the east side (its plot goes on to -25.5: office, P bay)
  junkOffice: { x: -28.0, z: -35.0 }, junkGate: { minX: -37.0, maxX: -33.0, z: -25.3 },
};

// ---------------------------------------------------------------- services: Pro Gear (depot) + Academy
// Second upgrade sheet, same rules as UPGRADES (cost = base * growth^level * shopMult).
export const PRO_UPGRADES = {
  stock:  { label: 'Deep shelves',   base: 6000,  growth: 2.15, max: 6, per: 1 },     // +1 part / canister / kit per station
  crew:   { label: 'Crew training',  base: 9000,  growth: 2.15, max: 6, per: 0.1 },   // +10% staff work + walk speed
  tips:   { label: 'Service charm',  base: 7500,  growth: 2.25, max: 6, per: 0.03 },  // +3% tips on every payout
  truck:  { label: 'Truck tuning',   base: 12000, growth: 2.15, max: 5, per: 0.06 },  // +6% vehicle speed
  renown: { label: 'Word of mouth',  base: 10500, growth: 2.35, max: 5, per: 0.15 },  // +15% fame XP
};
// Floor managers carry the cash from every bay of their facility to one safe (game/manager.js). The Spray Bay also earns in
// full while you are away once it has one (half without); the garage always does. property = the place a manager needs.
// MANAGER: walking speed (m/s, x Crew training), seconds to pick up one pile, seconds between two looks for cash.
export const MANAGER = { speed: 2.6, pickup: 0.35, idle: 1.2 };
export const MANAGERS = {
  garage: { price: 25000, fame: 6,  safe: { x: 7.9, z: -8.8 },    label: 'Garage manager hired!' },
  paint:  { price: 40000, fame: 8,  property: 'paint', safe: { x: -20.4, z: -6.4 },  label: 'Paint shop manager hired!' },   // was inside the purple tank's pickup zone
  vip:    { price: 90000, fame: 11, property: 'vip', safe: { x: 29.6, z: -9.4 },   label: 'Club manager hired!' },
};

// ---------------------------------------------------------------- town events (late game pulse)
export const TOWN_EVENTS = {
  every: [360, 480],            // seconds between events (only once 'main' is open)
  rush:   { label: 'Rush hour!', duration: 45, spawnMult: 0.5 },
  convoy: { label: 'VIP convoy!', duration: 60, vipSpawnMult: 0.33, needs: 'vip' },
  storm:  { label: 'Storm! Breakdowns everywhere', duration: 90, rescues: 3, needs: 'tow' },
  sale:   { label: 'Parts sale at the depot!', duration: 60, discount: 0.25 },
};
