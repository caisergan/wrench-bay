// What each name of ui.sfx() plays: one or more baked sounds in layers. x = what the soundscape knows about the cause (which part, which
// car, how far along: src/game/soundscape.js) plus run = how many of this name came in a row. db: level against the baked class.
// at: seconds later. note: step on the D major pentatonic scale, 0 = D5, 5 = D6, 10 = D7. v: only this variation, or [first, how many].
// prio: how much it matters when too much goes on (else its class says it, player.js PRIO).
// Fanfares are layered here from notes that are baked once: they cost nothing and are always in the scale. null = heard as nothing.
const tune = (id, db, list) => list.map(([note, at, more = 0]) => ({ id, note, at, db: db + more }));
const LAMP = [1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0];        // how the tail lamps stutter (models/special/fx.js flicker)
const up = (n, from, top) => Math.min(top, from + n);
// bronze, silver, gold (x.band 1..3): the same chord of D, wider each time; and the people who saw it
const band = (x) => Math.min(3, Math.max(1, x.band || 1)), CHORD = [null, [0, 3], [0, 2, 3], [0, 2, 3, 5]], SHINE = [null, [5], [5, 8], [5, 8, 10, 12]];
const CHEER = (at) => [{ id: 'hey', at, db: -3 }, { id: 'voice_yay', v: [6, 2], at: at + 0.22, db: -5 }, { id: 'clapping', at: at + 0.1, db: -9 }];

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
  // tool down, and a wooden note that climbs with the jobs of this car (quiet: a perfect turn has the notes)
  fix: (x) => ({ parts: x.quiet ? [{ id: 'tok', db: -3 }] : [{ id: 'tok' }, { id: 'marimba', note: [0, 2, 3, 5][Math.min(3, x.job || 0)], db: -2, at: 0.02 }] }),
  // the last note stands one step higher for every car of the streak, up to 10
  // (a perfect turn that finishes the car says its two notes first: wait)
  done: (x) => ({ duck: [-6, 0.9], parts: [{ id: 'done', at: x.wait || 0 }, { id: 'glock', note: 3 + Math.min(10, x.streak || 0), db: -1, at: 0.262 + (x.wait || 0) }] }),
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

  // ---- skill: the perfect turn. A latch snaps home, two bright notes; one step higher for every hit in a row (8 of them, then the top answers itself)
  'perfect-turn': (x) => { const row = Math.max(1, x.row || 1), n = 2 + Math.min(8, row); return { bus: 'player', prio: 8, duck: [-5, 0.4], parts: [{ id: 'latch', db: 1 }, { id: 'kalimba', note: n, db: 4, at: 0.03 }, { id: 'coin', note: n + (row > 8 && row % 2 ? 3 : 2), db: -2, at: 0.095 }] }; },

  // ---- the test drive: a mug on the roof, gates, home again
  'drive-go': () => ({ parts: [{ id: 'mug', v: 0 }, ...tune('marimba', -4, [[0, 0.14], [3, 0.24], [5, 0.34]])] }),
  // from D up to a high A over the whole course, however many gates it has: a gate left out is a hole in the tune, and the last note waits for home.
  // The higher the note the shorter it rings: a little louder each time, or the engine covers the end of the tune
  'gate-pass': (x) => { const n = Math.round(8 * Math.min(1, (x.gate || 0) / Math.max(1, (x.of || 7) - 1))); return { parts: [{ id: 'fault_air', db: -9, rate: 0.85 }, { id: 'marimba', note: n, db: -1.5 + n * 0.35 }, { id: 'glock', note: n + 5, db: -6.5 + n * 0.35, at: 0.03 }] }; },
  cone: () => ({ parts: [{ id: 'cone' }] }),
  'tyre-squeal': () => ({ parts: [{ id: 'squeal' }] }),
  'coffee-spill': () => ({ parts: [{ id: 'spill' }] }),
  'coffee-drip': () => ({ parts: [{ id: 'mug', db: -8 }, { id: 'fault_drip', db: 0, at: 0.06 }, { id: 'fault_drip', db: -4, at: 0.23, rate: 1.15 }] }),
  'drive-done': () => ({ duck: [-4, 0.6], parts: [...tune('marimba', -3, [[3, 0], [4, 0.13, -1], [5, 0.27]]), ...tune('kalimba', 0, [[5, 0.27]]), { id: 'mug', db: -5, at: 0.52 }] }),
  // the tune of the gates once more, quickly, and now it gets home to D
  'drive-perfect': () => ({ duck: [-7, 1.3], parts: [...tune('kalimba', 2, [[0, 0], [2, 0.06], [3, 0.12], [5, 0.18], [6, 0.24], [8, 0.31]]), ...tune('marimba', -3, [[3, 0.42], [5, 0.425]]), ...tune('glock', -5, [[10, 0.42], [12, 0.52, -3], [13, 0.6, -5]]), ...tune('bell', -6, [[5, 0.42]]), { id: 'mug', db: -6, at: 0.86 }] }),

  // ---- the star customer
  // the car says hello with its horn at the same moment: the whispers begin when that is over
  'star-arrives': () => ({ bus: 'player', duck: [-6, 1.5], parts: [{ id: 'whisper', db: 5, at: 0.45 }, ...tune('glock', -11, [[8, 0.6], [10, 0.7], [7, 0.84, -2]])] }),
  'step-done': (x) => { const s = Math.min(3, Math.max(1, x.step || 1)) - 1; return { parts: [...tune('marimba', -3, [[s, 0], [s + 2, 0.08]]), ...tune('kalimba', 3, [[s + 5, 0.16]]), ...tune('glock', -8, [[s + 7, 0.22]])] }; },
  // comes with the fanfare: the paper is handed over first, the click falls when the picture is in front of your eyes
  photo: () => ({ parts: [{ id: 'paper', db: 2, at: 0.05 }, { id: 'shutter', db: 3, at: 0.62 }, { id: 'flash', db: -2, at: 0.64 }] }),
  'star-done': () => ({ duck: [-8, 2], parts: [...tune('marimba', 0, [[0, 0], [3, 0.01, -2], [4, 0.17, -1], [3, 0.29, -2], [5, 0.42]]), ...tune('glock', -4, [[5, 0.42], [7, 0.5, -1], [10, 0.6, -2]]), ...tune('bell', -5, [[3, 0.42], [5, 0.43]]),
    ...[[2, 0.5], [6, 0.63], [10, 0.71]].map(([v, at], i) => ({ id: 'voice_yay', v: [v, 2], at, db: -1 - i })), { id: 'applause', db: -7, at: 0.6 }] }),

  // ---- the Flame Rod: only the fire, its engine runs underneath (soundscape). Every pipe that pops calls by itself
  'flame-rev': (x) => ({ parts: [{ id: 'flame_roar', db: x.moving ? -5 : -1, rate: x.moving ? 1.1 : 1 }] }),
  'flame-pop': (x) => ({ parts: [{ id: 'flame_pop', db: x.run ? -3 : 0 }] }),

  // ---- the Platinum Club: slower and lower than the garage
  'club-arrive': () => ({ parts: [...tune('marimba', -3, [[3, 0], [5, 0.32]]), ...tune('glock', -15, [[8, 0.02], [10, 0.34]])] }),
  'club-flash': () => ({ parts: [{ id: 'shutter' }, { id: 'flash', at: 0.03 }] }),
  // three steps of one chord, D F# A; the third brings the whole chord with it
  'star-fill': (x) => { const n = Math.min(3, Math.max(1, x.n || 1)), s = [0, 2, 3][n - 1]; return { duck: n === 3 ? [-5, 1] : undefined, parts: [...tune('marimba', -2, [[s, 0]]), ...tune('glock', -6, [[s + 5, 0.05], [s + 10, 0.13, -4]]), ...(n === 3 ? [...tune('marimba', -4, [[0, 0.13], [5, 0.13]]), ...tune('bell', -8, [[5, 0.13]])] : [])] }; },
  'star-crack': () => ({ parts: [{ id: 'star_crack' }, ...tune('kalimba', -3, [[4, 0.3], [3, 0.47, -2]])] }),
  'polish-wipe': () => ({ parts: [{ id: 'wipe' }] }),
  'polish-sweep': (x) => { const w = x.wait || 0; return { duck: [-4, 0.9 + w], parts: [{ id: 'wipe', db: 5, rate: 0.72, at: w }, ...tune('kalimba', 0, [[3, w + 0.03], [5, w + 0.075], [6, w + 0.12], [8, w + 0.165]]), ...tune('glock', -7, [[10, w + 0.21], [12, w + 0.255, -1], [13, w + 0.3, -2]]), ...tune('bell', -9, [[7, w + 0.21]])] }; },
  'club-goodbye': () => ({ duck: [-6, 1.2], parts: [...tune('marimba', 0, [[0, 0], [3, 0.01, -3], [2, 0.2, -2], [3, 0.36, -1], [5, 0.56]]), ...tune('kalimba', 0, [[5, 0.57]]), ...tune('glock', -8, [[7, 0.62], [8, 0.72, -2]]), ...tune('bell', -6, [[3, 0.56], [5, 0.575]])] }),

  // ---- The Greasy Spoon and the lunch run. row = plates in one go: the note climbs with them, up on the tray and down again on the tables
  'plate-up': () => ({ prio: 5, parts: [{ id: 'ting' }] }),
  'plate-take': (x) => ({ parts: [{ id: 'plate_tin' }, { id: 'kalimba', note: up((x.row || 1) - 1, 2, 10), db: -5, at: 0.014 }] }),
  'plate-down': (x) => ({ parts: [{ id: 'plate_wood' }, ...(x.row ? [{ id: 'kalimba', note: up(x.row - 1, 3, 11), db: -5, at: 0.014 }] : [])] }),
  tip: (x) => ({ parts: tune('coin', -6, [[up(x.run, 6, 10), 0], [up(x.run, 8, 12), 0.075, -2]]) }),
  'terrace-clap': () => ({ bus: 'player', prio: 7, duck: [-4, 1.1], parts: [{ id: 'clapping' }, { id: 'hey', at: 0.16 }, ...tune('kalimba', -2, [[5, 0.02], [7, 0.1], [8, 0.18]])] }),
  'lunch-open': () => ({ parts: [{ id: 'tin_latch' }] }),
  'lunch-table': (x) => ({ parts: [{ id: 'tin_wood' }, { id: 'kalimba', note: up(x.run, 0, 5), db: -6, at: 0.02 }] }),
  'lunch-done': () => ({ parts: [{ id: 'mmh' }, { id: 'mug', db: -6, at: 0.56 }] }),

  // ---- Pump & Go. The flow is a loop (soundscape, live.js); its gulps are single
  'pump-nozzle': () => ({ parts: [{ id: 'nozzle' }] }),
  'pump-flow': () => null,
  'pump-glug': (x) => ({ prio: 5, parts: [{ id: 'glug', rate: 0.86 * 2 ** (x.fill || 0), db: -1.5 * (x.fill || 0) }] }),
  // the same steps as a perfect turn, up to eight in a row, rung on steel bars
  'pump-perfect': (x) => { const n = 2 + Math.min(8, Math.max(1, x.row || 1)); return { bus: 'player', prio: 8, duck: [-5, 0.4], parts: [{ id: 'clack' }, { id: 'kalimba', note: n, db: 3, at: 0.05 }, { id: 'glock', note: n + 2, db: -8, at: 0.13 }] }; },
  'pump-stop': () => ({ prio: 7, parts: [{ id: 'clack', db: -2 }] }),
  'globe-on': () => ({ bus: 'player', prio: 8, duck: [-5, 1.2], parts: [{ id: 'globe' }, ...tune('glock', -12, [[5, 0.42], [7, 0.54], [8, 0.66, -1]])] }),

  // ---- Quick-Fit: the pit stop
  'pit-ready': () => ({ bus: 'player', prio: 7, parts: tune('beep', -3, [[3, 0], [3, 0.19]]) }),
  'pit-go': () => ({ bus: 'player', prio: 8, parts: [...tune('beep', 1, [[5, 0]]), ...tune('glock', -11, [[10, 0.01]])] }),
  'wheel-off': () => ({ parts: [{ id: 'wheel_off' }] }), 'wheel-on': () => ({ parts: [{ id: 'wheel_on' }] }), 'wheel-drop': () => ({ parts: [{ id: 'wheel_drop' }] }),
  'pit-gun': () => ({ parts: [{ id: 'pit_gun' }] }),
  // the clock is stopped, then one chord: two notes for bronze, three for silver; gold spreads over three octaves and the pit cheers
  'pit-done': (x) => { const b = band(x); return { bus: 'player', prio: 9, duck: [-3 - b, 0.5 + 0.35 * b], parts: [{ id: 'latch', db: 2 }, ...tune('marimba', -3, CHORD[b].map((n, i) => [n, 0.06 + i * 0.012])), ...tune('glock', -11 + b, SHINE[b].map((n, i) => [n, 0.09 + i * 0.05, -i])), ...(b === 3 ? CHEER(0.3) : [])] }; },
  // comes with the chord and answers it
  'pit-record': () => ({ bus: 'player', prio: 9, duck: [-6, 1.6], parts: [...tune('kalimba', 3, [[5, 0.62], [7, 0.7], [8, 0.78], [10, 0.9]]), ...tune('glock', -6, [[5, 0.62, -3], [7, 0.7, -3], [8, 0.78, -2], [10, 0.9]]), ...tune('bell', -9, [[7, 0.9]])] }),

  // ---- the street and the ferry's quay
  'bus-stop': () => ({ parts: [{ id: 'bus_stop' }] }), 'bus-go': () => ({ parts: [{ id: 'bus_go' }] }),
  'car-by': () => null,                                                  // a loop that follows the car (soundscape)
  'ferry-in': () => ({ parts: [{ id: 'ferry', db: -14 }, { id: 'dock', at: 0.5 }] }),

  // the voyage: every place that puts its lights on is a note higher; the garage, the last one, a warm chord; the name of the next town in the morning
  'sail-light': (x) => ({ bus: 'player', parts: [...tune('kalimba', 0, [[Math.min(9, x.n || 0), 0]]), ...tune('glock', -13, [[Math.min(12, (x.n || 0) + 3), 0.04]])] }),
  'sail-home': () => ({ bus: 'player', prio: 8, duck: [-5, 1.8], parts: [...tune('marimba', -5, [[0, 0], [2, 0.05], [3, 0.1], [5, 0.16]]), ...tune('kalimba', -3, [[5, 0.24], [7, 0.38], [8, 0.54], [10, 0.74]]), ...tune('bell', -13, [[5, 0.16]])] }),
  'sail-town': () => ({ bus: 'player', prio: 8, duck: [-4, 1.4], parts: [...tune('kalimba', 2, [[0, 0], [3, 0.1], [5, 0.2], [7, 0.34]]), ...tune('glock', -7, [[8, 0.48], [10, 0.6, -2]]), ...tune('bell', -9, [[7, 0.34]])] }),

  // ---- fishing. The bite is the one sound here nobody may miss: always in front, twice quickly. shy = it only nibbles: once, far softer
  'rod-cast': () => ({ parts: [{ id: 'rod_cast' }] }),
  'float-plop': () => ({ parts: [{ id: 'plop' }] }),
  'float-dip': (x) => (x.shy ? { bus: 'player', parts: [{ id: 'dip', db: -9, rate: 0.84 }] } : { bus: 'player', prio: 8, duck: [-3, 0.3], parts: [{ id: 'dip', db: 1 }, { id: 'dip', at: 0.135, rate: 1.12, db: 2 }] }),
  'rod-strike': () => ({ bus: 'player', prio: 7, duck: [-4, 0.4], parts: [{ id: 'strike', db: 3 }] }),
  reel: () => null,
  'fish-out': () => ({ parts: [{ id: 'splash' }] }),
  'fish-away': () => ({ parts: [{ id: 'plop', db: 2, rate: 0.86 }, ...tune('kalimba', -1, [[4, 0.24], [2, 0.42, -2]])] }),
  'catch-new': () => ({ duck: [-4, 0.7], parts: [{ id: 'paper', db: 1, rate: 1.15 }, { id: 'riffle', db: -5, rate: 1.3, at: 0.03 }, ...tune('kalimba', 2, [[5, 0.2], [8, 0.29]]), ...tune('glock', -7, [[10, 0.38]])] }),
  'catch-gold': () => ({ bus: 'player', prio: 9, duck: [-7, 1.6], parts: [...tune('kalimba', 2, [[3, 0], [5, 0.07], [6, 0.14], [8, 0.21]]), ...tune('marimba', -3, [[3, 0.32], [5, 0.33]]), ...tune('glock', -5, [[8, 0.3], [10, 0.38, -1], [11, 0.46, -2], [13, 0.54, -3], [12, 0.68, -6], [13, 0.8, -8]]), ...tune('bell', -6, [[5, 0.34], [8, 0.36, -2]])] }),
  'catch-odd': () => ({ parts: [{ id: 'bonk' }] }),

  // ---- the golden wrenches: two notes so soft that one asks oneself whether they were there; found; the sixteenth
  'wrench-near': () => ({ parts: [...tune('glock', -13, [[10, 0], [12, 0.13, -3]]), { id: 'wrench', db: -16, rate: 1.3, at: 0.02 }] }),
  'wrench-found': () => ({ bus: 'player', prio: 8, duck: [-5, 1], parts: [{ id: 'latch', db: -3 }, ...tune('kalimba', 2, [[3, 0.03], [5, 0.1], [7, 0.17], [8, 0.26]]), ...tune('glock', -6, [[10, 0.34], [12, 0.44, -3]])] }),
  'wrench-all': () => ({ bus: 'player', prio: 9, duck: [-8, 2], parts: [{ id: 'latch', db: -3 }, ...tune('marimba', 0, [[0, 0.03], [3, 0.04, -2], [2, 0.2, -2], [3, 0.33, -1], [5, 0.5]]), ...tune('kalimba', 2, [[5, 0.5], [7, 0.6], [8, 0.7], [10, 0.84]]), ...tune('glock', -5, [[8, 0.5], [10, 0.6, -1], [12, 0.74, -2], [13, 0.88, -3]]), ...tune('bell', -6, [[3, 0.5], [5, 0.51]])] }),

  // ---- the time trial: the pit's clock out in the street, its medals are metal
  'trial-light': () => ({ bus: 'player', prio: 8, parts: tune('beep', 0, [[0, 0]]) }),
  'trial-go': () => ({ bus: 'player', prio: 9, duck: [-3, 0.5], parts: tune('beep_long', 0, [[5, 0]]) }),
  'trial-lap': () => ({ bus: 'player', prio: 7, parts: [{ id: 'whoosh' }, { id: 'latch', db: 3, at: 0.2 }] }),
  'trial-medal': (x) => { const b = band(x); return { bus: 'player', prio: 9, duck: [-3 - b, 0.5 + 0.35 * b], parts: [...tune('bell', -3, CHORD[b].filter((n) => n < 9).map((n, i) => [n + (n < 3 ? 5 : 0), 0.02 + i * 0.03, -i])), ...tune('coin', -3, SHINE[b].map((n, i) => [n, 0.08 + i * 0.06, -i])), ...(b === 3 ? CHEER(0.34) : [])] }; },
  'trial-record': () => ({ bus: 'player', prio: 9, duck: [-6, 1.6], parts: [...tune('coin', 2, [[5, 0.62], [7, 0.7], [8, 0.78], [10, 0.9]]), ...tune('bell', -5, [[5, 0.62, -3], [7, 0.7, -3], [8, 0.78, -2], [10, 0.9]])] }),
  'ghost-by': () => ({ bus: 'player', parts: [{ id: 'ghost' }] }),

  // ---- the garage cat
  'cat-meow': () => ({ parts: [{ id: 'meow' }] }), 'cat-chirp': () => ({ parts: [{ id: 'chirp' }] }),
  'cat-purr': () => null,
  'cat-eat': () => ({ parts: [{ id: 'munch' }] }), 'cat-yawn': () => ({ parts: [{ id: 'yawn' }] }),
  'cat-jump': () => ({ parts: [{ id: 'cat_up' }] }), 'cat-land': () => ({ parts: [{ id: 'cat_down' }] }),
  'cat-coin': () => ({ parts: [{ id: 'tok', db: -9, rate: 1.3 }, ...tune('coin', -4, [[7, 0], [7, 0.11, -7], [7, 0.19, -12]]), { id: 'chirp', at: 0.42, db: -2 }] }),

  // an owner says something without words: who 0..5, mood hm oh yay tsk
  voice: (x) => ({ parts: [{ id: 'voice_' + x.mood, v: x.mood === 'tsk' ? undefined : [x.who * 2, 2], at: x.wait || 0 }] }),
};
/** Shortest time between two of the same name (ms), as before. */
export const MIN_GAP = { charge: 90, pickup: 60, pay: 60, coin: 45, drop: 50, cash: 80, click: 40, clickUp: 40, wrench: 90, honk: 200, engine: 250, lift: 300, fix: 80, spray: 200, wash: 300, polish: 150, winch: 300, radio: 400, gull: 600, coins: 120, thud: 100, build: 160, bell: 200, horn: 250, boothShut: 400, boothOpen: 400, slideDoor: 250, suitUp: 500, suitOff: 500, call: 1000, homecoming: 600, gate: 900, fame: 900, perfect: 900, ferry: 1500, 'express-beat': 200, 'fault-knock': 150, tarp: 500, 'perfect-turn': 120, 'gate-pass': 150, cone: 180, 'flame-rev': 700, 'flame-pop': 60, 'polish-wipe': 120, 'club-flash': 250, 'star-fill': 250, 'star-crack': 400,
  'plate-up': 400, 'plate-take': 60, 'plate-down': 50, tip: 60, 'terrace-clap': 1500, 'lunch-open': 200, 'lunch-table': 80, 'lunch-done': 400, 'pump-nozzle': 200, 'pump-perfect': 200, 'pump-stop': 200, 'globe-on': 1500, 'pit-ready': 600, 'pit-go': 500, 'wheel-off': 90, 'wheel-on': 90, 'wheel-drop': 90, 'pit-gun': 120, 'pit-done': 900, 'pit-record': 1500,
  'bus-stop': 900, 'bus-go': 900, 'ferry-in': 2000, 'rod-cast': 300, 'float-plop': 200, 'float-dip': 300, 'rod-strike': 250, 'fish-out': 300, 'fish-away': 400, 'catch-new': 500, 'catch-gold': 900, 'wrench-near': 700, 'wrench-found': 900, 'wrench-all': 900, 'catch-odd': 300, 'trial-light': 200, 'trial-go': 500, 'trial-lap': 500, 'trial-medal': 900, 'trial-record': 1500, 'ghost-by': 900, 'cat-meow': 500, 'cat-chirp': 400, 'cat-eat': 120, 'cat-jump': 200, 'cat-land': 150, 'cat-coin': 600, 'cat-yawn': 1200 };
/** Two of the same name closer than this (ms) count as a run. */
export const RUN = { coin: 700, cash: 2600, pay: 400, charge: 400, 'classic-crank': 1600, 'fault-flicker': 300, 'fault-wobble': 300, 'flame-pop': 400, tip: 1500, 'lunch-table': 900 };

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
