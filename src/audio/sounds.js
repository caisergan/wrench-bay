// What each name of ui.sfx() plays: one or more baked sounds in layers. x = what the soundscape knows about the cause (which part, which
// car, how far along: src/game/soundscape.js) plus run = how many of this name came in a row. db: level against the baked class.
// at: seconds later. note: step on the D major pentatonic scale, 0 = D5, 5 = D6, 10 = D7.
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
};
/** Shortest time between two of the same name (ms), as before. */
export const MIN_GAP = { charge: 90, pickup: 60, pay: 60, coin: 45, drop: 50, cash: 80, click: 40, clickUp: 40, wrench: 90, honk: 200, engine: 250, lift: 300, fix: 80, spray: 200, wash: 300, polish: 150, winch: 300, radio: 400, gull: 600, coins: 120, thud: 100, build: 160, bell: 200, horn: 250, boothShut: 400, boothOpen: 400, slideDoor: 250, suitUp: 500, suitOff: 500, call: 1000, homecoming: 600 };
/** Two of the same name closer than this (ms) count as a run. */
export const RUN = { coin: 700, cash: 2600, pay: 400, charge: 400 };

/** Seconds the starter turns before the engine catches (tools/sound/recipes/cars.mjs): the running loop comes in after it. */
export const CRANK = { compact: 0.3, sedan: 0.32, van: 0.42, sports: 0.24 };

// ---- cars: which engine and horn, and how much smaller (faster) or bigger (slower) than its model it runs
const K = (kind, tune = 1) => ({ kind, tune });
const KINDS = {
  compact: K('compact'), hatch: K('compact', 0.95), bubble: K('compact', 1.12), sedan: K('sedan'), pickup: K('sedan', 0.9), suv: K('sedan', 0.86), classic: K('sedan', 1.05), limo: K('sedan', 0.88), gsuv: K('sedan', 0.84), taxi: K('sedan', 1.02),
  woody: K('sedan', 0.92), van: K('van'), camper: K('van', 1.06), delivery: K('van', 0.95), surfvan: K('van', 1.1), tow: K('van', 0.86), sports: K('sports'), muscle: K('sports', 0.78), roadster: K('sports', 1.05), rally: K('sports', 1.1), supercar: K('sports', 1.16), hotrod: K('sports', 0.76), finback: K('sports', 0.8), gt: K('sports', 1.12),
};
export const kindOf = (type) => KINDS[type] || KINDS.sedan;
