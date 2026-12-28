// Cars: running engines (three loops per kind, mixed live by revs), how they start, horns, tyres; and the lifts.
import { SR, buf, len, mix, room, eq, sweep, white, pink, shape, decay, warm, lap, lerp, clamp, toPeak, scale, strike, hz } from '../lib/dsp.mjs';
import { plastic, wood, steel, tin, rubber, hiss } from '../lib/things.mjs';

const TAU = Math.PI * 2;
/**
 * cyl     cylinders (one firing each per two turns); uneven = how strong each one is
 * pulse   ms one exhaust pulse lasts (short = sharp); pipe = ms to the end of the exhaust and back, back = how much returns
 * body    [Hz, Q, level] where muffler and body ring; top = where the highs stop
 * skew    firings that come early or late (a V8 burbles), in parts of the gap between two
 * knock   the hard clatter of a diesel; tick = valve gear; air = intake noise
 * revs    idle / low / high loops
 */
const KIND = {
  compact: { cyl: 3, uneven: [1, 0.84, 1.08], pulse: 2.2, pipe: 3.1, back: 0.45, body: [[430, 1.8, 1], [900, 2.4, 0.75], [1850, 2, 0.35]], top: 4200, knock: 0, tick: 0.1, air: 0.22, drive: 1.5, revs: [950, 2000, 3800] },
  sedan: { cyl: 4, uneven: [1, 0.94, 1.04, 0.97], pulse: 2.9, pipe: 4.7, back: 0.5, body: [[320, 1.6, 1], [680, 1.8, 1.15], [1350, 2, 0.45]], top: 3000, knock: 0, tick: 0.06, air: 0.26, drive: 1.3, revs: [800, 1800, 3500] },
  van: { cyl: 4, uneven: [1.08, 0.9, 1, 0.95], pulse: 3.4, pipe: 5.6, back: 0.5, body: [[275, 1.6, 0.9], [560, 1.8, 1.25], [1120, 1.8, 0.7]], top: 3600, knock: 0.6, tick: 0.12, air: 0.2, drive: 1.6, revs: [750, 1500, 2700] },
  sports: { cyl: 8, uneven: [1, 0.68, 0.94, 0.8, 1.06, 0.62, 0.9, 0.86], pulse: 1.5, pipe: 3.9, back: 0.62, body: [[340, 1.4, 1], [780, 1.8, 0.95], [1950, 1.5, 0.6]], top: 5600, knock: 0, tick: 0.05, air: 0.4, drive: 2.3, skew: [0, 0.2, -0.1, 0.16, -0.04, -0.2, 0.1, -0.16], revs: [900, 2200, 4600] },
  // S2: an air-cooled boxer (flutter, valve clatter, a fan) and a big lazy V8 that stumbles at idle
  air: { cyl: 4, uneven: [1, 0.76, 1.1, 0.7], pulse: 2.1, pipe: 2.4, back: 0.4, body: [[470, 2, 1], [1020, 2.6, 0.9], [2150, 2, 0.4]], top: 4400, knock: 0, tick: 0.26, air: 0.42, drive: 1.4, skew: [0, 0.14, 0, -0.12], revs: [800, 1800, 3400], len: [1.2, 0.9, 0.8] },
  v8: { cyl: 8, uneven: [1.1, 0.55, 1, 0.72, 0.95, 0.5, 1.12, 0.66], pulse: 2.8, pipe: 5.2, back: 0.6, body: [[260, 1.4, 0.7], [540, 1.7, 1.5], [1080, 1.8, 0.9]], top: 3600, knock: 0, tick: 0.05, air: 0.3, drive: 2.1, skew: [0, 0.3, -0.12, 0.24, 0, -0.3, 0.16, -0.22], revs: [620, 1400, 3000], len: [1.35, 0.95, 0.8] },
};
/** Seconds the starter turns, and how far the engine flares when it catches. src/audio/sounds.js CRANK has the same seconds. */
const TURN = { compact: 0.3, sedan: 0.32, van: 0.42, sports: 0.24, air: 0.36, v8: 0.34 }, FLARE = { compact: 2500, sedan: 2100, van: 1700, sports: 3600, air: 2300, v8: 2400 };
/** The sound of a list of firings [time, level, cylinder] on `b` (wrap = loop). load 0..1. */
function fire(k, b, hits, r, wrap, load) {
  const ex = b, me = new Float64Array(b.length), w = k.pulse * 0.001 * lerp(1.15, 0.85, load), n = len(w * 3.2);
  for (const [t, a] of hits) {
    const p = new Float64Array(n), W = w * SR * r.pm(0.05);
    for (let i = 0; i < n; i++) { const u = i / W; p[i] = (u < 1 ? Math.sin(Math.PI * u) ** 1.4 : -0.34 * Math.sin(Math.PI * Math.min(1, (u - 1) / 2.2))) + (r() - 0.5) * 0.5 * Math.exp(-u * 1.6) * (u < 1 ? u : 1); }
    mix(ex, p, t, a, wrap);
    if (k.knock) mix(me, strike(0.03, [[1650 * r.pm(0.05), 0.014, 1], [2550 * r.pm(0.05), 0.011, 0.9], [3600 * r.pm(0.06), 0.008, 0.6]], { contact: 0.00022 }), t + r.in(0, 0.0012), k.knock * a * r.pm(0.35) * 1.4, wrap);
    for (let j = 0; j < 2; j++) mix(me, strike(0.012, [[2900 * r.pm(0.12), 0.006, 1], [4700 * r.pm(0.1), 0.004, 0.6]], { contact: 0.00018 }), t + 0.004 + j * 0.0052 * r.pm(0.2), k.tick * r.pm(0.5) * 2, wrap);
  }
  const chain = (x) => {
    const D = Math.round(k.pipe * 0.001 * SR), dl = new Float64Array(D); let at = 0, lp = 0;
    for (let i = 0; i < x.length; i++) { lp += (dl[at] - lp) * 0.22; const y = x[i] - k.back * lp; dl[at] = y; if (++at >= D) at = 0; x[i] = y; }
    const o = eq(Float64Array.from(x), 'lp', 170, 0.8); scale(o, 0.42);
    for (const [f, q, g] of k.body) { const y = eq(Float64Array.from(x), 'bp', f, q); for (let i = 0; i < o.length; i++) o[i] += y[i] * g * 1.7; }
    // intake air breathes with the firing
    let e = 0; const a = white(Float64Array.from(x), r); for (let i = 0; i < a.length; i++) { e += (Math.abs(x[i]) - e) * 0.004; a[i] *= e; } eq(a, 'bp', 1050, 0.7); for (let i = 0; i < o.length; i++) o[i] += a[i] * k.air * 5 * (0.5 + load);
    const pk = toPeakOf(o); for (let i = 0; i < o.length; i++) o[i] /= pk;
    warm(o, k.drive * lerp(0.8, 1.25, load), 0.18);
    return eq(o, 'lp', k.top * lerp(0.75, 1.1, load), 0.7);
  };
  if (wrap) lap(ex, chain, 3); else ex.set(chain(ex));
  return mix(ex, eq(me, 'hp', 900), 0, 1);
}
const toPeakOf = (x) => { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / x.length) * 3.2 + 1e-9; };          // steady level whatever the spikes do

function engineLoop(kind, step, r) {
  const k = KIND[kind], rpm = k.revs[step], want = (k.len || [1.6, 1.15, 1.0])[step], cycles = Math.max(6, Math.round(want * rpm / 120)), L = Math.round(cycles * 120 / rpm * SR / 1200) * 1200, T = L / SR, load = [0.12, 0.45, 0.9][step];
  const hits = [], loose = [0.1, 0.05, 0.03][step];
  for (let c = 0; c < cycles; c++) for (let j = 0; j < k.cyl; j++) hits.push([(c + (j + (k.skew?.[j] || 0) + r.in(-0.5, 0.5) * loose * 0.6) / k.cyl) / cycles * T, (1 + (k.uneven[j] - 1) * (step ? 0.75 : 1.1)) * r.pm(loose)]);
  return fire(k, new Float64Array(L), hits, r, true, load);
}
/** Starter motor, two compressions, it catches, flares and settles. Ends at idle speed: the running loop takes over. */
function start(kind, r) {
  const k = KIND[kind], T = 1.25, b = buf(T), crank = TURN[kind], top = FLARE[kind], idle = k.revs[0], hits = [];
  const rpm = (t) => { const u = t - crank; return u < 0.13 ? lerp(420, top, (u / 0.13) ** 0.8) : idle + (top - idle) * Math.exp(-(u - 0.13) / 0.16); };
  let p = 0, n = 0; for (let t = crank; t < T; t += 1 / SR) { p += rpm(t) / 120 * k.cyl / SR; if (p >= n + 1) { n++; const j = n % k.cyl; hits.push([t, k.uneven[j] * r.pm(0.08) * (n < 3 ? 1.25 : 1)]); } }
  const e = fire(k, buf(T), hits, r, false, 0.45); shape(e, [[0, 1], [crank + 0.25, 1], [T - 0.25, 0.6], [T, 0]]);
  const s = buf(crank + 0.06); let q = 0;
  for (let i = 0; i < s.length; i++) { const t = i / SR, puls = 0.5 + 0.5 * Math.sin(TAU * t * (kind === 'van' ? 8.5 : 11) - 1.2), f = (kind === 'van' ? 330 : 430) * (0.86 + 0.18 * puls); q += f / SR; s[i] = (((q % 1) * 2 - 1) * 0.6 + (((q * 2.5) % 1) * 2 - 1) * 0.3 + (r() - 0.5) * 0.7) * (0.45 + 0.55 * puls); }
  eq(eq(s, 'bp', 980, 0.7), 'lp', 3800); shape(s, [[0, 0], [0.012, 1], [crank, 0.9], [crank + 0.06, 0]]);
  mix(b, toPeak(plastic(r, 900, { ring: 0.02 })), 0, 0.2); mix(b, toPeak(s), 0.012, 0.42); mix(b, e, 0, 1);
  return room(b, { wet: 0.1, rt: 0.24 });
}

/** Car horn: a steel membrane buzzing in a little trumpet; most cars carry two, tuned apart. */
function horn(notes, { edge = 1, dark = 4200, beeps, swell = 0.012 }) {
  const T = beeps[beeps.length - 1][0] + beeps[beeps.length - 1][1] + 0.12, b = buf(T);
  for (const [at, d] of beeps) notes.forEach((n, v) => {
    const f = hz(n), s = buf(d + 0.03), m = Math.min(24, Math.floor(7000 / f)); let p = v * 0.3;
    for (let i = 0; i < s.length; i++) {
      const t = i / SR, off = Math.max(0, t - d), bend = 1 - 0.012 * Math.exp(-t / 0.012) - 0.6 * off; p += f * bend / SR;
      let y = 0; for (let h = 1; h <= m; h++) { const fh = f * h, g = (1 / h ** (1.05 / edge)) * (1 + 1.8 * Math.exp(-(((fh - 1500) / 700) ** 2)) + 0.9 * Math.exp(-(((fh - 2900) / 600) ** 2))); y += g * Math.sin(TAU * p * h + h * h * 0.4); }
      s[i] = y * (t < swell ? t / swell : 1) * (off > 0 ? Math.exp(-off / 0.009) : 1);
    }
    mix(b, s, at, 0.5);
  });
  toPeak(b); warm(b, 1.3); eq(eq(b, 'hp', 260), 'lp', dark);
  return room(b, { wet: 0.12, rt: 0.26, tail: 0.1 });
}
const HORNS = {
  compact: { notes: ['B4', 'D5'], edge: 0.92, dark: 4800, beeps: [[[0, 0.085], [0.14, 0.1]], [[0, 0.07], [0.115, 0.13]], [[0, 0.15]]] },
  sedan: { notes: ['F#4', 'A4'], edge: 1, dark: 4200, beeps: [[[0, 0.11], [0.17, 0.15]], [[0, 0.22]], [[0, 0.09], [0.15, 0.2]]] },
  van: { notes: ['A3', 'D4'], edge: 1.15, dark: 3600, beeps: [[[0, 0.16], [0.24, 0.24]], [[0, 0.34]], [[0, 0.13], [0.21, 0.28]]] },
  sports: { notes: ['D4', 'A4', 'D5'], edge: 1.25, dark: 5400, beeps: [[[0, 0.07], [0.105, 0.16]], [[0, 0.24]], [[0, 0.06], [0.09, 0.06], [0.18, 0.15]]] },
};

/** Lift: oil pump, and the safety latch clacking past its notches as the car goes up (0.55 s, like the lift itself). */
function liftUp(r) {
  const b = buf(1.0), d = 0.66, m = buf(d), tune = r.pm(0.035); let p = 0;
  for (let i = 0; i < m.length; i++) { const t = i / SR, f = tune * lerp(148, 222, clamp(t / 0.55, 0, 1) ** 0.7) * (t > 0.55 ? 1 - (t - 0.55) * 2.4 : 1); p += f / SR; m[i] = Math.sin(TAU * p) * 0.4 + Math.sin(TAU * p * 2) * 0.9 + Math.sin(TAU * p * 3 + 1) * 0.6 + Math.sin(TAU * p * 5 + 2) * 0.35 + Math.sin(TAU * p * 7) * 0.24 + (r() - 0.5) * 1.1; }
  eq(eq(m, 'bp', 720, 0.45), 'lp', 2600); shape(m, [[0, 0], [0.04, 1], [0.5, 0.85], [0.58, 0.5], [d, 0]]);
  mix(b, toPeak(m), 0.01, 0.34); mix(b, hiss(r, 0.1, { from: 3600, to: 2400 }), 0, 0.3);
  [0.195, 0.275, 0.355].forEach((t, i) => { mix(b, toPeak(steel(r, 1020 * r.pm(0.03) * (1 + i * 0.03), { ring: 0.05, contact: 0.0004 })), t + r.in(-0.004, 0.004), 0.4); mix(b, toPeak(wood(r, 360, { ring: 0.03 })), t, 0.2); });
  mix(b, toPeak(steel(r, 560 * r.pm(0.03), { ring: 0.12, contact: 0.0009, dur: 0.3 })), 0.56, 0.75); mix(b, toPeak(wood(r, 205, { ring: 0.08, contact: 0.002 })), 0.56, 0.7); mix(b, toPeak(steel(r, 1380, { ring: 0.06 })), 0.583, 0.2);
  return room(b, { wet: 0.15, rt: 0.28 });
}
/** Down: the latch lets go, the air leaves, the car is back on its tyres after 0.8 s (0.25 s wait + 0.55 s). */
function liftDown(r) {
  const b = buf(1.15);
  mix(b, toPeak(steel(r, 900 * r.pm(0.03), { ring: 0.07, contact: 0.0005 })), 0, 0.6); mix(b, toPeak(wood(r, 300, { ring: 0.04 })), 0, 0.4);
  const h = sweep(pink(0.74, r), (t) => 3400 - 2100 * (t / 0.74), 0.55); shape(eq(h, 'hp', 500), [[0, 0], [0.05, 0.9], [0.3, 1], [0.62, 0.6], [0.74, 0]]); mix(b, toPeak(h), 0.12, 0.36);
  const m = buf(0.6); let p = 0; for (let i = 0; i < m.length; i++) { const t = i / SR; p += lerp(196, 118, t / 0.6) / SR; m[i] = Math.sin(TAU * p * 2) + 0.6 * Math.sin(TAU * p * 3 + 1) + 0.35 * Math.sin(TAU * p * 5); } mix(b, toPeak(shape(eq(m, 'bp', 560, 0.6), [[0, 0], [0.06, 1], [0.5, 0.7], [0.6, 0]])), 0.24, 0.13);
  mix(b, toPeak(rubber(r, 165 * r.pm(0.04), { ring: 0.1, contact: 0.004 })), 0.795, 0.8); mix(b, toPeak(tin(r, 370 * r.pm(0.04), { ring: 0.1, contact: 0.0014 })), 0.8, 0.4); mix(b, hiss(r, 0.09), 0.86, 0.14);
  return room(b, { wet: 0.15, rt: 0.28 });
}
/** Little rubber tyres on concrete: a hum with grain in it. */
function roll(r) {
  const L = 1.6, b = white(L, r), t = white(L, r), o = buf(L);
  lap(b, (w) => eq(eq(w, 'bp', 420, 0.8), 'lp', 1500)); lap(t, (w) => eq(w, 'bp', 1500, 0.9));
  for (let i = 0; i < o.length; i++) { const u = i / o.length; o[i] = b[i] * (1 + 0.2 * Math.sin(TAU * 13 * u)) + t[i] * 0.22 * (0.5 + 0.5 * Math.sin(TAU * 58 * u)) ** 2; }
  for (let i = 0; i < 46; i++) mix(o, decay(eq(white(0.012, r), 'bp', r.in(900, 2600), 1), 0.0006, 0.01), r() * L, r.in(0.05, 0.22), true);           // grit under the wheels
  return o;
}

const out = {};
/** Tappets and chains of an old or a fast engine, laid over a running one: 12 turns of the camshaft at 1800 a minute. */
function valves(r) {
  const L = 0.8, b = buf(L), n = 72; for (let i = 0; i < n; i++) { const own = [1, 0.5, 0.75, 0.4, 0.9, 0.55][i % 6]; mix(b, strike(0.02, [[3100 * (1 + 0.06 * (i % 3)), 0.008, 1], [5200 * r.pm(0.05), 0.005, 0.6], [1900, 0.007, 0.35]], { contact: 0.0002 }), (i + r.in(-0.12, 0.12)) * L / n, own * r.pm(0.15), true); }
  return b;
}
for (const k in KIND) {
  ['idle', 'low', 'high'].forEach((s, i) => { out[`engine_${k}_${s}`] = { cls: 'engine', rate: 24000, keep: 36, loop: true, trim: [-6, -2, 0][i], make: (_, r) => engineLoop(k, i, r), info: { rpm: KIND[k].revs[i] } }; });
  out['start_' + k] = { cls: 'start', make: (_, r) => start(k, r), fout: 0.05 };
  if (KIND[k].len) out['start_' + k].rate = 24000;
  const h = HORNS[k]; if (!h) continue;                                  // the new two borrow a horn (src/audio/sounds.js)
  out['honk_' + k] = { cls: 'alert', tuned: h.notes, beeps: h.beeps, trim: -2, n: 3, make: (i) => horn(h.notes, { ...h, beeps: h.beeps[i] }), fout: 0.03 };
}
export default {
  ...out,
  engine_valves: { cls: 'engine', trim: -6, rate: 24000, keep: 34, loop: true, make: (_, r) => valves(r), info: { rpm: 1800 } },
  tyres: { keep: 32, cls: 'engine', trim: -6, rate: 24000, loop: true, make: (_, r) => roll(r) },
  lift_up: { long: true, cls: 'action', trim: -1, n: 3, make: (_, r) => liftUp(r), fout: 0.06 },
  lift_down: { keep: 34, cls: 'action', trim: -2, n: 3, make: (_, r) => liftDown(r), fout: 0.06 },
};
