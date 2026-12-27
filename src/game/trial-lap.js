// The rules of the time trial (trial.js) without any drawing: the way round, the line, gates, pace, times, medals, the ghost. A check drives thousands of laps with it.
//   One lap of the four one-way streets: Main Street west, West Avenue, Harbor Street, East Avenue. A place on it is s (metres from the line, in driving direction)
//   and lat (metres from the middle of the street, + = towards the inside of the bend).
//   const L = createLap({ on })   L.step(dt, x, z, bumped) every frame -> null | 'line' (a lap begins, or one ends and the next begins: L.last) | 'off' (left the road)
//   Pace: every gate taken cleanly lets the car run a little faster (up to TRIAL.pace.most steps); a cone, a gate left out or a bump costs a step. No other punishment.
import { TRIAL as T } from '../config.js';
import { angleDiff, clamp } from './util.js';

const HALF = Math.PI / 2, R = T.corner, { x: X, north: N, south: S } = T.ring;
// ---- the way round: straight, bend to the left, straight ...
const pieces = [];
{
  let x = T.line, z = N, h = -HALF, s = 0;
  const line = (len) => { pieces.push({ s, len, x, z, h }); x += Math.sin(h) * len; z += Math.cos(h) * len; s += len; };
  const bend = () => { const cx = x + Math.cos(h) * R, cz = z - Math.sin(h) * R; pieces.push({ s, len: HALF * R, h, cx, cz, arc: true }); h += HALF; x = cx - Math.cos(h) * R; z = cz + Math.sin(h) * R; s += HALF * R; };
  line(T.line + X - R); bend(); line(S - N - 2 * R); bend(); line(2 * (X - R)); bend(); line(S - N - 2 * R); bend(); line(X - R - T.line);
}
export const LENGTH = pieces.reduce((a, p) => a + p.len, 0);
const wrap = (s) => ((s % LENGTH) + LENGTH) % LENGTH;

/** The place s metres on, lat metres inside the middle of the street -> { x, z, yaw } */
export function place(s, lat = 0, o = {}) {
  s = wrap(s); const p = pieces.find((q) => s < q.s + q.len) || pieces[pieces.length - 1], d = s - p.s;
  if (p.arc) { const h = p.h + d / R, r = R - lat; o.x = p.cx - Math.cos(h) * r; o.z = p.cz + Math.sin(h) * r; o.yaw = h; } else { o.x = p.x + Math.sin(p.h) * d + Math.cos(p.h) * lat; o.z = p.z + Math.cos(p.h) * d - Math.sin(p.h) * lat; o.yaw = p.h; }
  o.yaw = Math.atan2(Math.sin(o.yaw), Math.cos(o.yaw)); return o;
}
/** Where (x, z) is on the way round: the nearest place, no farther than `reach` from where it was (near) -> { s, lat } */
export function locate(x, z, near = null, reach = 14) {
  let best = 1e9, out = null;
  for (const p of pieces) {
    let d, lat;
    if (p.arc) { const vx = p.cx - x, vz = p.cz - z, r = Math.hypot(vx, vz) || 1e-6, h = Math.atan2(-vz / r, vx / r); d = clamp(angleDiff(p.h, h), 0, HALF) * R; lat = R - r; } else { const dx = x - p.x, dz = z - p.z; d = clamp(dx * Math.sin(p.h) + dz * Math.cos(p.h), 0, p.len); lat = dx * Math.cos(p.h) - dz * Math.sin(p.h); }
    const s = p.s + d; if (near !== null && Math.abs(wrap(s - near + LENGTH / 2) - LENGTH / 2) > reach) continue;
    const q = place(s, 0), e = Math.hypot(q.x - x, q.z - z); if (e < best) { best = e; out = { s, lat: Math.abs(lat) > e + 0.01 ? Math.sign(lat) * e : lat, d: e }; }
  }
  return out;
}

/** The gates, in the order one meets them: { i, s, lat, x, z, yaw }. */
export const GATES = T.gates.map(([s, lat], i) => ({ i, s, lat, ...place(s, lat) }));

// ---- times and medals: what a lap asks for depends on how fast the car is
export const targets = (speed) => { const t = {}; for (const k in T.medals) t[k] = Math.round((LENGTH / (speed + T.pace.usual)) * T.medals[k] * 10) / 10; return t; };
export const medalFor = (time, speed) => { const t = targets(speed), at = Math.round(time * 10) / 10; return ['gold', 'silver', 'bronze'].find((k) => at <= t[k]) || null; };
export const RANK = { bronze: 1, silver: 2, gold: 3 };

// ---- the ghost: where the car was every T.ghost.every seconds, two letters each: metres on, metres from the middle
const A = Array.from({ length: 92 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => c !== '"' && c !== '\\').join(''), M = A.length - 1, G = T.ghost;
const DS = G.step / M, DL = (2 * G.side) / M;
/** Writes a lap down while it is driven: add(dt, s, lat); text(). */
export function recorder() {
  let t = 0, said = 0, text = '', t0 = 0, s0 = 0, l0 = 0;
  return { add(time, s, lat) { while (time >= t) { const q = time > t0 ? (t - t0) / (time - t0) : 1, k = clamp(Math.round((s0 + (s - s0) * q - said) / DS), 0, M); said += k * DS; text += A[k] + A[clamp(Math.round((l0 + (lat - l0) * q + G.side) / DL), 0, M)]; t += G.every; } t0 = time; s0 = s; l0 = lat; }, get text() { return text; } };
}
/** A ghost out of its text (null: nothing sensible in it): at(t) -> { x, z, yaw, s, speed } */
export function ghostOf(text) {
  if (typeof text !== 'string' || text.length < 16 || text.length % 2 || text.length > G.most) return null;
  const s = [], l = []; let sum = 0; for (let i = 0; i < text.length; i += 2) { const a = A.indexOf(text[i]), b = A.indexOf(text[i + 1]); if (a < 0 || b < 0) return null; s.push((sum += a * DS)); l.push(b * DL - G.side); }
  if (Math.abs(sum - LENGTH) > 14) return null;
  const n = s.length, get = (q, i) => (i < 0 ? 2 * q[0] - q[Math.min(n - 1, -i)] : i >= n ? 2 * q[n - 1] - q[Math.max(0, 2 * n - 2 - i)] : q[i]), out = {}, b = {};
  const cubic = (q, i, k) => { const p0 = get(q, i - 1), p1 = get(q, i), p2 = get(q, i + 1), p3 = get(q, i + 2), m1 = (p2 - p0) / 2, m2 = (p3 - p1) / 2, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * p1 + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * p2 + (k3 - k2) * m2; };
  return { length: (n - 1) * G.every, at(t, o = out) {
    const u = clamp(t / G.every, 0, n - 1.001), i = Math.floor(u), S0 = cubic(s, i, u - i); place(S0, cubic(l, i, u - i), o);
    const e = Math.min(u, 0.55), w = u - e, i1 = Math.floor(w); if (e > 0.1) place(cubic(s, i1, w - i1), cubic(l, i1, w - i1), b); else { place(S0 - 1, cubic(l, i, u - i), b); }      // (its body comes round a little after its way, like the car's)
    const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz); if (d > 0.05) o.yaw = Math.atan2(dx, dz); o.s = S0; o.speed = e > 0.1 ? d / (e * G.every) : 6; return o; } };
}

/** on(event, data): 'pass' (somebody overtaken cleanly: L.pass(who, s, lat, speed) for every car near, every frame), 'gate' { gate, clean, knocked: -1 | 0 | 1, pace }, 'miss' { gate, pace }, 'slip' (a bump, pace) */
/** stands(gate): false = it could not be put up (a car was there): it counts for nothing. */
export function createLap({ speed = 8.6, half = 0.85, on = () => {}, stands = () => true } = {}) {
  let near = null, run = 0, lost = 0, idx = 0, sum = 0, soft = 0, was = null, rec = null, still = 0, top = -1e9; const beside = new Map();
  const step = (n) => { L.pace = clamp(L.pace + n, 0, T.pace.most); L.kick = n > 0 ? 1 : 0; };
  const L = {
    t: null, pace: 0, last: null, clean: 0, passed: 0, get s() { return near; }, get lat() { return was?.lat ?? 0; }, get next() { return GATES[idx % GATES.length]; }, get after() { return GATES[(idx + 1) % GATES.length]; }, get index() { return idx; },
    speed, kick: 0, /** How much faster than usual the car runs just now. */ get boost() { return 1 + (L.pace * T.pace.step + L.kick * T.pace.kick) / L.speed; },
    /** Metres since the line, for the ghost beside it. */ get run() { return run; },
    /** A start from standing: here it is, before the line. quick: it was off the mark with the lights. */
    begin(x, z, quick = false) { const q = locate(x, z); near = q.s; was = null; run = q.s - LENGTH; if (run < -LENGTH / 2) run += LENGTH; L.t = null; L.pace = L.kick = quick ? 1 : 0; L.clean = L.passed = 0; beside.clear(); idx = 0; lost = still = sum = 0; top = -1e9; rec = null; },
    pass(who, s, lat, v, mine) {
      if (L.t === null || near === null || Math.abs(lat) > 2.2) return; const d = wrap(s - near + LENGTH / 2) - LENGTH / 2, was = beside.get(who); if (d > 0) { if (d < 9 && was !== 'done') beside.set(who, 'ahead'); return; }
      if (was !== 'ahead' || d > -T.pass.from) return; beside.set(who, 'done'); if (d < -6 || Math.abs(lat - L.lat) > T.pass.side || mine - v < T.pass.faster || soft > 0) return; step(1); L.passed++; on('pass', { pace: L.pace });
    },
    step(dt, x, z, push = 0) {
      const q = locate(x, z, near); if (!q) return 'off'; const ds = wrap(q.s - near + LENGTH / 2) - LENGTH / 2, run0 = run; near = q.s; run += ds; soft -= dt; L.kick = Math.max(0, L.kick - dt / T.pace.fade);
      // ---- off the road, turned back, no way made for a while: over
      lost = q.d > (q.lat > 0 ? T.road : T.wide) ? lost + (soft > 0 ? 0 : dt) : 0;      // (pushed off by somebody: a second to come back)
      if (run > top + 1 || run < top - LENGTH / 2) { top = run; still = 0; } else still += dt; sum = ds < 0 ? sum - ds : Math.max(0, sum - ds); if (lost > T.off || still > T.stop || sum > T.back) { L.over = `${lost > T.off ? 'road' : still > T.stop ? 'no way made' : 'back'} at ${near.toFixed(0)}, ${q.lat.toFixed(1)}`; return 'off'; }
      if (push > T.bump.push && soft <= 0) { soft = T.bump.gap; if (L.t !== null && L.pace > 0) step(-1); on('slip', { pace: L.pace }); }
      // ---- gates: where it was and where it is, either side of one
      const g = GATES[idx]; if (g && was && run >= g.s && run0 < g.s) { const k = (g.s - run0) / Math.max(1e-6, run - run0), lat = was.lat + (q.lat - was.lat) * k, off = lat - g.lat, w = T.gate / 2; idx++;
        if (!stands(g)) on('none', { gate: g, pace: L.pace }); else if (Math.abs(off) < w - half - T.cone) { step(1); L.clean++; on('gate', { gate: g, clean: true, knocked: 0, pace: L.pace }); }
        else if (Math.abs(off) < w + half + T.cone) { step(-1); on('gate', { gate: g, clean: false, knocked: Math.sign(off), pace: L.pace }); } else { step(-1); on('miss', { gate: g, pace: L.pace }); } }
      if (L.t !== null) { L.t += dt; rec.add(L.t, run, q.lat); }
      was = q; const end = L.t === null ? 0 : LENGTH; if (run < end || run0 >= end) return null;
      // ---- over the line, to a fraction of a frame
      const over = ((run - end) / Math.max(1e-6, run - run0)) * dt; if (L.t !== null) { rec.add(L.t + G.every, run, q.lat); L.last = { time: L.t - over, ghost: rec.text, clean: L.clean, gates: GATES.length, passed: L.passed }; } else L.last = null;
      run -= end; L.t = over; idx = 0; L.clean = L.passed = 0; beside.clear(); rec = recorder(); rec.add(0, 0, q.lat); return 'line';
    },
  };
  return L;
}
