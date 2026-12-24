// What each name of ui.sfx() plays: one or more baked sounds in layers. x = what the soundscape knows about the cause (which part, which
// car, how far along: src/game/soundscape.js) plus run = how many of this name came in a row. db: level against the baked class.
// at: seconds later. note: step on the D major pentatonic scale, 0 = D5, 5 = D6, 10 = D7. v: only this variation, or [first, how many].
// Fanfares are layered here from notes that are baked once: they cost nothing and are always in the scale. null = heard as nothing.
const tune = (id, db, list) => list.map(([note, at, more = 0]) => ({ id, note, at, db: db + more }));
const LAMP = [1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0];        // how the tail lamps stutter (models/special/fx.js flicker)
const up = (n, from, top) => Math.min(top, from + n);

export const MADE = {
  click: () => ({ bus: 'ui', parts: [{ id: 'click' }] }),
  clickUp: () => ({ bus: 'ui', parts: [{ id: 'click_up' }] }),
  // the part itself, and a note that climbs with the pile in your arms
  pickup: (x) => ({ parts: x.car ? [{ id: 'seat', db: -3, rate: 1.12 }, { id: 'tap_battery', db: -4, rate: 0.9, at: 0.055 }]      // into the car: the door
    : [{ id: 'tap_' + (x.part || 'battery'), db: -2, rate: 1.05 }, ...(x.count ? [{ id: 'kalimba', note: up(x.count - 1, 0, 9), db: -2, at: 0.012 }] : [])] }),
  drop: (x) => (x.capture ? { parts: [{ id: 'onlift' }] } : { parts: [{ id: 'tap_' + (x.part || 'battery'), db: -3, rate: 0.94 }, { id: 'seat', db: -2, at: 0.006 }] }),
  // money: every bundle that lands is one note higher; the piles you collect one after the other climb too
  coin: (x) => ({ parts: [{ id: 'paper' }, { id: 'coin', note: up(x.run, 3, 11), db: -6, at: 0.008 }] }),
  cash: (x) => { const b = up(x.run, 5, 9); return { parts: [{ id: 'riffle', db: 0 }, { id: 'coin', note: b, db: -1, at: 0.075 }, { id: 'coin', note: b + 2, db: 1, at: 0.15 }] }; },
  // paying a pad: bills counted off, a quiet note now and then that rises to the end of the ring
  pay: (x) => { const k = x.progress ?? Math.min(1, x.run / 20); return { parts: [{ id: 'pay', rate: 0.96 + 0.14 * k }, ...(x.run % 3 === 0 ? [{ id: 'kalimba', note: Math.round(k * 9), db: -8 }] : [])] }; },
  charge: (x) => ({ bus: 'ui', parts: [{ id: 'wind', rate: 1 + 0.03 * x.run, db: -6 }, { id: 'kalimba', note: up(x.run * 2, 0, 9), db: -6, at: 0.03 }] }),
  upgrade: () => ({ bus: 'ui', duck: [-6, 0.7], parts: [{ id: 'upgrade' }] }),
  unlock: () => ({ bus: 'ui', duck: [-9, 1.5], parts: [{ id: 'unlock' }] }),
  error: () => ({ bus: 'ui', parts: [{ id: 'error', db: -2 }] }),
  // tool down, and a wooden note that climbs with the jobs of this car
  fix: (x) => ({ parts: [{ id: 'tok' }, { id: 'marimba', note: [0, 2, 3, 5][Math.min(3, x.job || 0)], db: -2, at: 0.02 }] }),
  // the last note stands one step higher for every car of the streak, up to 10
  done: (x) => ({ duck: [-6, 0.9], parts: [{ id: 'done' }, { id: 'glock', note: 3 + Math.min(10, x.streak || 0), db: -1, at: 0.262 }] }),
  // a VIP: a few high bells after the chord (from the same notes, so they never fight)
  vip: () => ({ parts: [6, 8, 10, 12].map((note, i) => ({ id: 'glock', note, db: -9 - i, at: 0.36 + i * 0.07 })) }),
  lift: (x) => ({ parts: [{ id: x.down ? 'lift_down' : 'lift_up', db: -4 }] }),
  honk: (x) => ({ parts: [{ id: 'honk_' + (x.kind || 'sedan'), db: -3 }] }),
  step: (x) => ({ parts: [{ id: 'step_' + x.ground, rate: x.heavy ? 0.93 : 1, db: (x.db || 0) - 3 }] }),
  engine: (x) => ({ parts: [{ id: 'start_' + (x.kind || 'sedan'), rate: x.tune || 1, db: -4 }] }),

  // ---- hands, doors and machines of the town
  wrench: () => ({ parts: [{ id: 'wrench' }] }),
  trash: () => ({ parts: [{ id: 'trash' }] }),
  build: () => ({ parts: [{ id: 'build' }] }),
  thud: () => ({ parts: [{ id: 'thud' }] }),
  winch: (x) => ({ parts: [{ id: x.up ? 'winch_up' : 'winch_down' }] }),
  slideDoor: () => ({ parts: [{ id: 'slide_door' }] }), boothShut: () => ({ parts: [{ id: 'booth_shut' }] }), boothOpen: () => ({ parts: [{ id: 'booth_open' }] }),
  suitUp: () => ({ parts: [{ id: 'suit_on' }] }), suitOff: () => ({ parts: [{ id: 'suit_off' }] }),
  spray: () => null,                                                     // the gun is a loop now (soundscape)
  cure: () => ({ parts: [{ id: 'cure' }] }),
  wash: () => ({ parts: [{ id: 'wash_on' }] }),
  coins: () => ({ parts: tune('coin', -4, [[6, 0], [8, 0.06], [7, 0.13], [10, 0.21, -2]]) }),
  radio: () => ({ bus: 'ui', parts: [{ id: 'radio' }] }),
  ferry: () => ({ bus: 'ui', parts: [{ id: 'ferry' }] }), horn: () => ({ parts: [{ id: 'honk_van', db: -3 }] }), bell: () => ({ parts: tune('bell', -4, [[7, 0]]) }),
  gull: () => ({ parts: [{ id: 'gull' }] }), farHorn: () => ({ parts: [{ id: 'ferry', db: -13 }] }), espresso: () => ({ parts: [{ id: 'espresso' }] }),
  // the shop-door bell: two notes down, a third apart, as it always was (now F# and D)
  call: () => ({ bus: 'ui', parts: tune('bell', 0, [[7, 0], [5, 0.24]]) }),
  gate: () => ({ bus: 'ui', parts: [{ id: 'gate' }] }),
  // fame: wood climbs, bells answer from above
  fame: () => ({ bus: 'ui', duck: [-7, 1.1], parts: [...tune('marimba', -1, [[0, 0], [2, 0.08], [3, 0.16], [5, 0.25]]), ...tune('glock', -3, [[7, 0.33], [10, 0.41, -2]]), ...tune('bell', -5, [[5, 0.33]])] }),
  // a fast rescue: quick, light, straight up
  perfect: () => ({ bus: 'ui', duck: [-6, 0.9], parts: [...tune('kalimba', 5, [[0, 0], [2, 0.07], [3, 0.14], [5, 0.21], [7, 0.28]]), ...tune('glock', -4, [[8, 0.36], [10, 0.44, -2]])] }),
  // the first pile after a trip: coins tumble, the till rings and opens
  homecoming: () => ({ parts: [...tune('coin', 0, [[5, 0], [8, 0.05], [6, 0.1], [9, 0.15], [7, 0.21], [10, 0.27]]), { id: 'till', at: 0.3, db: 1 }, ...tune('glock', -4, [[5, 0.5], [7, 0.56]])] }),

  // ---- jobs only you can do
  offer: (x) => ({ parts: [{ id: 'honk_' + (x.kind || 'sedan'), v: 0, db: -3 }] }),                                   // variation 0 of every horn is the double one
  'offer-bye': () => ({ parts: tune('kalimba', 0, [[4, 0], [3, 0.15, -2]]) }),
  siren: () => ({ parts: [{ id: 'siren' }] }),
  'express-go': () => ({ parts: tune('bell', -3, [[3, 0], [3, 0.15], [3, 0.3, 1]]) }),
  'express-beat': () => ({ bus: 'player', parts: [{ id: 'clock' }] }),
  'express-late': () => ({ bus: 'player', parts: [...tune('marimba', -3, [[2, 0], [1, 0.17, -1], [0, 0.36, -2]]), { id: 'wind', rate: 0.8, db: -8 }] }),
  // comes after the chord of "done"
  'special-won': () => ({ duck: [-6, 1.3], parts: [...tune('marimba', 0, [[3, 0.5], [3, 0.6, -2], [3, 0.68, -2], [5, 0.8]]), ...tune('glock', -4, [[7, 0.8], [8, 0.86, -1], [10, 0.92, -2]])] }),
  'check-found': () => ({ parts: [...tune('kalimba', 3, [[3, 0], [5, 0.09]]), ...tune('glock', -9, [[8, 0.18]])] }),
  'check-fine': () => ({ parts: [{ id: 'tok', db: -4 }, ...tune('kalimba', -3, [[0, 0.02]])] }),
  // the clues, in time with the picture. Heard where you stand: they are what you came to look for.
  'fault-tick': () => ({ bus: 'player', parts: [{ id: 'fault_tick' }] }),
  'fault-knock': () => ({ bus: 'player', parts: [{ id: 'fault_knock' }] }),
  'fault-click': () => ({ bus: 'player', parts: [{ id: 'fault_click' }] }),
  'fault-wobble': (x) => ({ bus: 'player', parts: [...(x.run % 2 ? [] : [{ id: 'tap_tire', rate: 1.3, db: -5 }]), { id: 'fault_air', db: -7 }] }),
  'fault-sag': () => ({ bus: 'player', parts: [{ id: 'fault_air', rate: 0.9 }] }),
  'fault-blueSmoke': () => ({ bus: 'player', parts: [{ id: 'fault_putter' }] }),
  'fault-blackSmoke': () => ({ bus: 'player', parts: [{ id: 'fault_cough' }] }),
  'fault-flicker': (x) => (LAMP[x.run % 16] ? { bus: 'player', parts: [{ id: 'fault_crackle' }] } : null),
  'fault-drips': () => ({ bus: 'player', parts: [{ id: 'fault_drip' }] }),
  'fault-fine': () => null,
  'mystery-right': () => ({ parts: [{ id: 'seat', db: -3 }, ...tune('kalimba', 4, [[5, 0.06], [7, 0.13]]), ...tune('glock', -5, [[10, 0.2]])] }),
  'mystery-wrong': () => ({ parts: [{ id: 'nope' }] }),
  honour: () => ({ duck: [-7, 1.2], parts: [...tune('marimba', -1, [[0, 0], [3, 0.01]]), ...tune('glock', -4, [[5, 0.05], [7, 0.1, -1], [8, 0.15, -2], [10, 0.21, -2], [12, 0.29, -3]]), ...tune('bell', -6, [[8, 0.36]])] }),
  applause: () => ({ bus: 'player', parts: [{ id: 'applause' }] }),

  // ---- the project car
  tarp: () => ({ parts: [{ id: 'tarp' }] }),
  'classic-crank': (x) => ({ bus: 'player', parts: [{ id: 'wreck_crank', v: Math.min(1, x.run), rate: x.turn || 1 }] }),
  'classic-bang': (x) => ({ parts: [{ id: 'wreck_bang', rate: x.turn || 1 }] }),
  'classic-runs': (x) => ({ parts: [{ id: 'wreck_runs', rate: x.turn || 1 }] }),
  polish: () => ({ parts: [{ id: 'polish' }] }),
  'polish-side': () => ({ parts: [...tune('kalimba', 2, [[5, 0]]), ...tune('glock', -8, [[8, 0.07], [10, 0.14, -1]])] }),
  // a proud little fanfare, slower and lower than the one for a customer's car
  'classic-done': () => ({ duck: [-8, 1.8], parts: [...tune('marimba', 1, [[0, 0], [3, 0.01, -2], [0, 0.2, -2], [2, 0.3, -1], [3, 0.4], [5, 0.56]]), ...tune('glock', -3, [[3, 0.4, -4], [5, 0.56], [7, 0.64, -1], [10, 0.74, -2]]), ...tune('bell', -4, [[3, 0.56], [5, 0.57]])] }),
  'classic-sold': () => ({ duck: [-6, 0.9], parts: [{ id: 'till', db: 2 }, ...tune('coin', -1, [[7, 0.38], [8, 0.45], [10, 0.54]]), ...tune('marimba', -2, [[3, 0.5], [5, 0.51]]), { id: 'tok', at: 0.72, db: -2 }] }),
  'sign-flip': () => ({ parts: [{ id: 'sign' }] }),

  // an owner says something without words: who 0..5, mood hm oh yay tsk
  voice: (x) => ({ parts: [{ id: 'voice_' + x.mood, v: x.mood === 'tsk' ? undefined : [x.who * 2, 2], at: x.wait || 0 }] }),
};
/** Shortest time between two of the same name (ms), as before. */
export const MIN_GAP = { charge: 90, pickup: 60, pay: 60, coin: 45, drop: 50, cash: 80, click: 40, clickUp: 40, wrench: 90, honk: 200, engine: 250, lift: 300, fix: 80, spray: 200, wash: 300, polish: 150, winch: 300, radio: 400, gull: 600, coins: 120, thud: 100, build: 160, bell: 200, horn: 250, boothShut: 400, boothOpen: 400, slideDoor: 250, suitUp: 500, suitOff: 500, call: 1000, homecoming: 600, gate: 900, fame: 900, perfect: 900, ferry: 1500, 'express-beat': 200, 'fault-knock': 150, tarp: 500 };
/** Two of the same name closer than this (ms) count as a run. */
export const RUN = { coin: 700, cash: 2600, pay: 400, charge: 400, 'classic-crank': 1600, 'fault-flicker': 300, 'fault-wobble': 300 };

/** Seconds the starter turns before the engine catches (tools/sound/recipes/cars.mjs): the running loop comes in after it. */
export const CRANK = { compact: 0.3, sedan: 0.32, van: 0.42, sports: 0.24, air: 0.36, v8: 0.34 };

// ---- cars. Six baked engines, tuned and dressed for every body: tune = smaller (faster) or bigger (slower) than its model; tone = darker
// (a big quiet muffler) or brighter; valves = dB of the tappets laid over it (old or fast engines), none by default; horn = whose horn.
const K = (kind, tune = 1, o = {}) => ({ kind, tune, tone: 1, valves: null, horn: { air: 'compact', v8: 'van' }[kind] || kind, ...o });
const KINDS = {
  compact: K('compact'), hatch: K('compact', 0.93, { tone: 0.85 }), roadster: K('compact', 0.88, { tone: 1.35, valves: -8 }),
  sedan: K('sedan'), classic: K('sedan', 0.95, { valves: -6 }), taxi: K('sedan', 1.02, { valves: -12 }), pickup: K('sedan', 0.86, { tone: 1.2, valves: -11 }),
  van: K('van'), camper: K('van', 1.08, { tone: 0.8 }), delivery: K('van', 0.95), icecream: K('van', 1.02, { tone: 0.9 }), garbage: K('van', 0.74), bus: K('van', 0.7, { tone: 0.85 }), police: K('sedan', 1.08, { valves: -14 }), tow: K('van', 0.8, { tone: 1.15, valves: -11 }), yardtruck: K('van', 0.84, { tone: 1.2, valves: -8 }),
  sports: K('sports'), rally: K('sports', 1.08, { tone: 1.15, valves: -8 }), supercar: K('sports', 1.2, { tone: 1.35 }),
  suv: K('v8', 1.02, { tone: 0.6, horn: 'sedan' }), gsuv: K('v8', 0.92, { tone: 0.75 }), limo: K('v8', 0.88, { tone: 0.5 }), muscle: K('v8', 1.06, { tone: 1.3, horn: 'sports' }),
  // the six classics
  bubble: K('air', 1.22), surfvan: K('air', 0.9, { tone: 0.9, horn: 'van' }), woody: K('sedan', 0.78, { tone: 0.75, valves: -3 }),
  hotrod: K('v8', 0.96, { tone: 1.45, valves: -9, horn: 'sports' }), finback: K('v8', 0.78, { tone: 0.65 }), gt: K('sports', 1.14, { tone: 1.2, valves: -4 }),
};
export const kindOf = (type) => KINDS[type] || KINDS.sedan;
