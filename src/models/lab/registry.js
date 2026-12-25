// Every asset of the game by set and id, and every state its API knows. Shared by the lab page (browser) and by
// tools/asset-check (Node), so both always look at the same things. No DOM, no renderer, no engine import: the models
// come in as `M` = { THREE, C (cars.js), H (characters.js), V (vehicles.js), P (props.js), cfg (config.js), ... }.
// To add a set (props, buildings, ...) add one entry to SETS below.

import { STRIPS, makeStrip } from './ground.js';
import { HOME, homeBudget, makeHome } from './home.js';
import { CLUB_SET, makeClub, clubBudget } from './club.js';
import { MAIN, mainBudget, makeMain } from './main.js';
import { PLAY, playBudget, makePlay } from './play.js';

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

/** Run fn with Math.random replaced: a number = always that value, a function = that source. */
export function withRandom(src, fn) {
  const orig = Math.random;
  Math.random = typeof src === 'function' ? src : () => src;
  try { return fn(); } finally { Math.random = orig; }
}
/** Repeatable random numbers. */
export function seeded(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const N_CUSTOMERS = 56, N_VIPS = 14, N_PEDS = 96;   // the pools of today's characters.js
const GOLD = 0xf0b429;

const STAFF = {
  valet: (H) => H.valetLook(), 'painter-0': (H) => H.painterLook(0), 'painter-1': (H) => H.painterLook(1),
  'painter-2': (H) => H.painterLook(2), 'painter-3': (H) => H.painterLook(3), preptech: (H) => H.prepTechLook(),
  host: (H) => H.hostLook(), mastertech: (H) => H.masterTechLook(), detailer: (H) => H.detailerLook(),
  'manager-garage': (H) => H.managerLook('garage'), 'manager-paint': (H) => H.managerLook('paint'),
  'manager-vip': (H) => H.managerLook('vip'), barista: (H) => H.baristaLook(), buyer: (H) => H.buyerLook(),
  towdriver: (H) => H.towDriverLook(),
  cook: (H) => H.cookLook(), 'waitress-0': (H) => H.waitressLook(0), 'waitress-1': (H) => H.waitressLook(1), attendant: (H) => H.attendantLook(), 'pitcrew-0': (H) => H.pitCrewLook(0), 'pitcrew-1': (H) => H.pitCrewLook(1),
};
const PEOPLE = {
  player: (H) => H.playerLook(), 'player-gold': (H) => H.playerLook({ goldCap: true }), 'player-suit': (H) => H.playerLook(),
  'mechanic-0': (H) => H.mechanicLook(0), 'mechanic-1': (H) => H.mechanicLook(1), 'mechanic-2': (H) => H.mechanicLook(2),
};

const M_ = 'src/models/';
/**
 * The table of everything that can be looked at and checked: set name -> entry. One entry makes a set show up in the lab
 * and gives it the budget, coplanar, mesh and leaks checks. An entry:
 *   kind      'car' | 'person' | 'vehicle' (all checks, needs the API of today's factories) or 'model' (anything else)
 *   group     the word run.mjs takes for several sets at once (default: the set's own name)
 *   modules   { NAME: 'src/models/file.js' }: extra modules this set needs; they arrive as M.NAME
 *   ids(M)    the list of asset ids
 *   create(M, id, opts) -> an Object3D, or an object with { group, update?(dt, ...) }
 *   budget    { tris, calls, shadow } or (id) => that; leave a number out for "no limit"
 *   view      { dist, floor } hints for the lab's close camera (metres; floor colour)
 * Example:  props: { kind: 'model', modules: { P2: M_ + 'props-town.js' }, ids: () => ['safe', 'bench'],
 *             create: (M, id) => (id === 'safe' ? M.P2.createSafe() : M.P2.createBusStop()), budget: { tris: 1500, calls: 3 } },
 */
export const SETS = {
  cars: { kind: 'car', group: 'cars', ids: (M) => Object.keys(M.cfg.CAR_TYPES), create: makeCar },
  town: { kind: 'car', group: 'cars', ids: (M) => Object.keys(M.cfg.TOWN_CAR_TYPES), create: makeCar },
  vip: { kind: 'car', group: 'cars', ids: (M) => [...Object.keys(M.cfg.VIP_CAR_TYPES), 'sports-gold'], create: makeCar },
  classics: { kind: 'car', group: 'cars', ids: (M) => M.cfg.CLASSICS.map((c) => c.id), create: makeCar },
  service: { kind: 'car', group: 'cars', ids: (M) => (M.C.SERVICE_IDS ?? []).map((s) => 'service-' + s), create: (M, id) => M.C.createCar({ service: id.slice(8), vip: false }) },
  people: { kind: 'person', group: 'people', ids: () => Object.keys(PEOPLE), create: makePerson },
  staff: { kind: 'person', group: 'people', ids: () => Object.keys(STAFF), create: makePerson },
  customers: { kind: 'person', group: 'people', create: makePerson,
    ids: () => [...range(N_CUSTOMERS, (i) => `customer-${i}`), ...range(N_VIPS, (i) => `vip-${i}`)] },
  peds: { kind: 'person', group: 'people', ids: () => range(N_PEDS, (i) => `ped-${i}`), create: makePerson },
  // the world remake: kit sample boards (kit-*), the finished parts of the garage, and the props made with the kit
  props: { kind: 'model', modules: { W: M_ + 'world/gallery.js' }, ids: (M) => (M.W ? Object.keys(M.W.BOARDS) : []), create: (M, id) => M.W.BOARDS[id](),
    budget: (id) => (id === 'garage' ? { tris: 36000, calls: 9, shadow: 9000 } : {}), view: { dist: 13, half: 3, look: 1, el: 35, az: 20 } },
  // the home block: car wash, spray bay, lounge, tow shed, turntable (its table is lab/home.js)
  home: { kind: 'model', modules: { BH: M_ + 'buildings-home.js' }, ids: (M) => (M.BH ? Object.keys(HOME) : []), create: makeHome, budget: homeBudget, view: { dist: 14, half: 3, look: 1, el: 40, az: 15 } },
  // the Platinum Club: hall and equipment (lab/club.js)
  club: { kind: 'model', modules: { BH: M_ + 'buildings-home.js' }, ids: (M) => (M.BH ? Object.keys(CLUB_SET) : []), create: makeClub, budget: clubBudget, view: { dist: 8, half: 2, look: 0.7, el: 38, az: 18 } },
  // Main Street: depot, academy (its table is lab/main.js)
  main: { kind: 'model', modules: { BM: M_ + 'buildings-main.js' }, ids: (M) => (M.BM ? Object.keys(MAIN) : []), create: makeMain, budget: mainBudget, view: { dist: 26, half: 7, look: 2, el: 45, az: 10 } },
  ground: { kind: 'model', modules: { ENV: M_ + 'environment.js' }, ids: (M) => (M.ENV ? STRIPS : []), create: makeStrip, view: { dist: 40, half: 14, look: 0, el: 55, az: 10 } },
  // the guide: pin, zone, trail (needs a browser: the pictures are icons)
  guide: { kind: 'model', modules: { GB: M_ + 'world/guide-board.js' }, ids: (M) => (M.GB ? Object.keys(M.GB.GUIDE_BOARDS) : []), create: (M, id) => M.GB.GUIDE_BOARDS[id](), budget: {}, view: { dist: 13, half: 3, look: 1, el: 59, az: 0 } },
  // things to play with: dishes, fuel hose, pit stop, and a scene per game (its table is lab/play.js)
  play: { kind: 'model', modules: { PL: M_ + 'play/index.js', BM: M_ + 'buildings-main.js' }, ids: (M) => (M.PL && M.BM ? Object.keys(PLAY) : []), create: makePlay, budget: playBudget, view: { dist: 2.4, half: 0.6, look: 0.12, el: 40, az: 15 } },
  vehicles: { kind: 'vehicle', ids: (M) => ['tow-1', 'tow-2', ...Object.keys(M.cfg.TRAFFIC_TYPES), 'ferry'], create: makeVehicle },
};
/** Modules every set may use; an entry's own `modules` come on top. */
export const BASE_MODULES = { C: M_ + 'cars.js', H: M_ + 'characters.js', V: M_ + 'vehicles.js', P: M_ + 'props.js', L: M_ + 'leak.js', cfg: 'src/config.js' };
export const allModules = () => Object.assign({}, BASE_MODULES, ...Object.values(SETS).map((s) => s.modules));

/** { set: [ids] } */
export const assetSets = (M) => Object.fromEntries(Object.entries(SETS).map(([k, s]) => [k, s.ids(M)]));
export const kindOf = (set) => SETS[set].kind;
export const groupOf = (set) => SETS[set].group ?? set;

/** The look a person id stands for (pools are drawn with a pinned Math.random, so an id is always the same person). */
export function personLook(M, id) {
  const H = M.H, fn = PEOPLE[id] ?? STAFF[id];
  if (fn) return fn(H);
  const [name, n] = id.split('-'), i = +n || 0;
  if (name === 'customer') return withRandom((i + 0.5) / N_CUSTOMERS, () => H.randomCustomerLook());
  if (name === 'vip') return withRandom((i + 0.5) / N_VIPS, () => H.vipCustomerLook());
  return H.pedestrianLook(i);
}
export function carLook(M, id, color = null) {
  if (id === 'sports-gold') return { type: 'sports', color: color ?? GOLD, vip: true };
  return withRandom(0.02, () => M.C.lookOf(id, color == null ? {} : { color }));
}

function makeCar(M, id, { color = null } = {}) { return M.C.createCar(carLook(M, id, color)); }
function makePerson(M, id, { color = null, look = null } = {}) {
  const l = personLook(M, id), opts = id.startsWith('player') ? { outfits: true } : {};
  if (color != null) { if (l.outfit) l.outfitColor = color; else l.shirt = color; }
  const api = M.H.createCharacter({ ...l, ...look }, opts);
  if (id === 'player-suit') { api.setSuit(true, M.H.paintSuitLook(api.look), false); api.update(0, 0); }
  return api;
}
function makeVehicle(M, id) {
  if (id.startsWith('tow-')) return M.V.createTowTruck(+id.slice(4));
  return id === 'ferry' ? M.V.createFerry() : M.V.createTrafficVehicle(id);
}

/**
 * Build one asset. Returns { kind, id, set, api, group, update(dt, speed, mps) }; opts.look overrides fields of a person's
 * look, opts.color repaints it. Cars get a random tyre story and engine phase: seed Math.random when that matters.
 */
export function createAsset(M, set, id, opts = {}) {
  const { kind, create } = SETS[set], made = create(M, id, opts);
  const api = made.isObject3D ? { group: made } : made;
  let t = 0;
  const update = kind === 'person' ? (dt, speed = 0, mps) => api.update(dt, speed, mps)
    : kind === 'model' || id === 'ferry' ? (dt) => { t += dt; api.update?.(dt, t); } : (dt, speed = 0) => api.update(dt, speed);
  return { kind, set, id, api, group: api.group, update };
}

/** The 5 repair jobs, as setProblems takes them. */
export const PROBLEMS = ['tire', 'oil', 'battery', 'engine', 'paint'];
export const TYRE_STORIES = ['flat', 'spare', 'worn'];

/** One-look states of a car, used by the checks: name -> { run(car), settle seconds, drive: speed while it settles }. */
export const CAR_STATES = {
  ok: { run() {} },
  flat1: { run: (c) => { c.setProblems(['tire']); c.setTyreStory('flat'); } },
  flat2: { run: (c) => { c.setProblems(['tire', 'tire']); c.setTyreStory('flat'); } },
  flat3: { run: (c) => { c.setProblems(['tire', 'tire', 'tire']); c.setTyreStory('flat'); } },
  flat4: { run: (c) => { c.setProblems(['tire', 'tire', 'tire', 'tire']); c.setTyreStory('flat'); } },
  spare: { run: (c) => { c.setProblems(['tire', 'tire']); c.setTyreStory('spare'); } },
  worn: { run: (c) => { c.setProblems(['tire', 'tire']); c.setTyreStory('worn'); } },
  flat3drive: { run: (c) => { c.setProblems(['tire', 'tire', 'tire']); c.setTyreStory('flat'); }, drive: 3, settle: 2.28 },
  flat1reverse: { run: (c) => { c.setProblems(['tire']); c.setTyreStory('flat'); }, drive: -2, settle: 2.5 },
  oil: { run: (c) => c.setProblems(['oil']) },
  battery: { run: (c) => c.setProblems(['battery']), settle: 3 },
  engine: { run: (c) => c.setProblems(['engine']) },
  paint: { run: (c) => c.setProblems(['paint']) },
  everything: { settle: 3, run: (c) => { c.setProblems(PROBLEMS); c.setTyreStory('flat'); c.setDirt(1); c.setWet(true); c.setHazard(true); c.setGloss([0.1, 0.9, 0.1, 0.9]); } },
  dirt1: { run: (c) => c.setDirt(0.2) }, dirt2: { run: (c) => c.setDirt(0.5) }, dirt3: { run: (c) => c.setDirt(1) },
  foam: { run: (c) => c.setFoam(1) },
  foamTri: { run: (c) => c.setFoam(1, { tri: true }) },
  rinse: { settle: 0.3, run: (c) => { c.setFoam(1); for (let i = 0; i < 90; i++) c.update(1 / 60, 0); c.setFoam(0); } },
  wet: { run: (c) => c.setWet(true) },
  masked: { run: (c) => c.setMasked(true) },
  stripe: { run: (c) => c.setStripe(0xffffff) },
  dull: { run: (c) => c.setGloss([0, 0.3, 0, 0.3]) },
  mirror: { run: (c) => c.setGloss([1, 0.8, 1, 0.8]) },
  hazard: { run: (c) => c.setHazard(true) },
  sweep: { run: (c) => c.setColor(0x3b82c4, 0.5) },
  towed: { run: (c) => c.setTowed(1) },
  towedFlat: { run: (c) => { c.setTowed(1); c.setProblems(['tire', 'tire']); c.setTyreStory('flat'); }, drive: 3 },
  restore0: { run: (c) => c.setRestore(0) }, restore1: { run: (c) => c.setRestore(1) },
  restore2: { run: (c) => c.setRestore(2) }, restore3: { run: (c) => c.setRestore(3) },
  wreckTowed: { run: (c) => { c.setRestore(0); c.setTowed(1); } },
  shine: { run: (c) => c.setShine(true) },
  driver: { has: (c) => typeof c.setDriver === 'function', run: (c) => c.setDriver(0xf26b5b) },
};
/** The same API, but calling something it does not have (yet) does nothing. The api check is what reports the gap. */
export const lenient = (api) => new Proxy(api, { get: (o, k) => (k in o ? o[k] : () => {}) });
/** Put a fresh car into a state and let it settle. */
export function settleCar(asset, state) {
  const s = CAR_STATES[state];
  s.run(lenient(asset.api));
  const n = Math.round((s.settle ?? 1.5) * 60);
  for (let i = 0; i < n; i++) asset.update(1 / 60, s.drive ?? 0);
  return asset;
}

/** Poses every person has had since before the remake: name -> setter(api, on). */
export const POSES = {
  carrying: (p, on) => p.setCarrying(on), sitting: (p, on) => p.setSitting(on), working: (p, on) => p.setWorking(on),
  spraying: (p, on) => p.setSpraying(on), polishing: (p, on) => p.setPolishing(on), waving: (p, on) => p.setWaving(on),
  eating: (p, on) => p.setEating(on),
};
/** Names the new animation engine offers ([] for the old one). */
export const activities = (M) => [...(M.H.createCharacter.ACTIVITIES ?? [])];
export const oneShots = (M) => [...(M.H.createCharacter.ONE_SHOTS ?? [])];
