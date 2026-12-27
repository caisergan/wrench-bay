// The ferry's way in and out (TOWN.md 4.15), worked out once: where its middle is and where its bow looks at every moment. The ship lies at its berth with the bow to the
// west. In: from the south, slower, round to port close before the quay until its stern looks at the berth, stop, then backwards on an arc, softer and softer. Out: forwards on
// the same arc and off to the south. All of it lies so far north that whoever stands on the square, or drives by, sees it.
//   SAIL: the player's own voyage (ferry-voyage.js): the same arc, and then round to the south-east, so that whoever stands at the stern looks along the whole town. APPROACH: how it comes to the next one.
//   IN, OUT, SAIL, APPROACH: { time, at(t, out) -> { x, z, yaw, v (m/s, < 0 = backwards), turn (rad/s), s, line } }      LINES: [round, back, berth] = the lines on the water, for the wake
import { FERRY_DOCK as D } from '../models/vehicles/ferry.js';

const R = 8, LEAD = 3, X = D.x - R, FAR = 84, Y0 = D.z + R, STEP = 0.05, PAST = 1.0, r = 5.4;      // LEAD: see turned(); PAST: how far past west it turns, r: how tight
const bow = [-Math.cos(PAST), Math.sin(PAST)], TAN = [D.x - R * Math.sin(PAST), D.z + R * (1 - Math.cos(PAST))], ON = 2.6, STOP = [TAN[0] + bow[0] * ON, TAN[1] + bow[1] * ON], SWING = 1.2;      // where it turns off the arc; where it stops
const C = [STOP[0] - bow[0] * SWING + r * Math.sin(PAST), STOP[1] - bow[1] * SWING + r * Math.cos(PAST)];      // middle of its turn
const arc = (cx, cz, q, a, b, n) => Array.from({ length: n }, (_, i) => { const u = a + ((b - a) * (i + 1)) / n; return [cx + Math.cos(u) * q, cz + Math.sin(u) * q]; });
const run = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5); return Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]); };
/** A line in metres: at(s) -> place and direction, softened so that the ship never starts to turn from one moment to the next. */
function line(pts, lead = 0, soft = 1.6) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const len = L.at(-1);
  const raw = (s) => { let a = 0, b = L.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (L[m] <= s) a = m; else b = m - 1; } const k = (s - L[a]) / (L[a + 1] - L[a]); return [pts[a][0] + (pts[a + 1][0] - pts[a][0]) * k, pts[a][1] + (pts[a + 1][1] - pts[a][1]) * k]; };
  const mid = (s) => { const w = Math.min(soft, s, len - s); let x = 0, z = 0; for (const q of [-1, -0.5, 0, 0.5, 1]) { const p = raw(s + q * w); x += p[0] / 5; z += p[1] / 5; } return [x, z]; };
  return { len, at(s) { s = Math.max(0, Math.min(len, s)); const p = mid(s), a = mid(Math.max(0, s - 0.3)), b = mid(Math.min(len, s + 0.3)); return { x: p[0], z: p[1], dir: Math.atan2(b[0] - a[0], b[1] - a[1]), look: lead ? this.turned(s) : null }; },
    /** Near the quay it lies straight before it is there: it looks the way the line goes `lead` metres nearer to the quay, and slides in sideways. */
    turned(s) { const k = Math.max(0, Math.min(1, (9.5 - (len - s)) / 5)), e = Math.min(len, s + lead * k * k * (3 - 2 * k)), a = mid(Math.max(0, e - 0.3)), b = mid(Math.min(len, e + 0.3)); return Math.atan2(b[0] - a[0], b[1] - a[1]); } };
}
const round = line([[C[0] + r, FAR], ...run([C[0] + r, FAR], [C[0] + r, C[1]]), ...arc(C[0], C[1], r, 0, -Math.PI / 2 - PAST, 26), ...run([STOP[0] - bow[0] * SWING, STOP[1] - bow[1] * SWING], STOP)]);
const back = line([STOP, ...run(STOP, TAN), ...arc(D.x, Y0, R, -Math.PI / 2 - PAST, -Math.PI / 2, 20)], LEAD);
const EAST = 12, sea = Array.from({ length: 60 }, (_, i) => { const z = FAR + 6 - i, u = Math.max(0, Math.min(1, (z - Y0 - 1) / 27)); return [X + EAST * u * u * (3 - 2 * u), z]; }).filter((p) => p[1] > Y0 + 0.5);      // (off the arc it swings back to the east: so it stays longer in the picture)
const berth = line([...sea, [X, Y0], ...arc(D.x, Y0, R, -Math.PI, -Math.PI / 2, 24)], LEAD);      // between the quay and the open water
const LEFT = 0.75, R2 = 19;
const E0 = [X + R2 - R2 * Math.cos(LEFT), Y0 + R2 * Math.sin(LEFT)], away = line([...run([E0[0] + Math.sin(LEFT) * 52, E0[1] + Math.cos(LEFT) * 52], E0), ...arc(X + R2, Y0, R2, Math.PI - LEFT, Math.PI, 24), ...arc(D.x, Y0, R, -Math.PI, -Math.PI / 2, 24)], LEAD);
const coming = line([[60.6, 91], ...run([60.6, 91], [30, 43])]);
export const LINES = [round, back, berth, away, coming];

/** legs: [{ line, from, to, back, top(s left, s done) = m/s it wants there, acc, brake }] -> a table over time. */
function table(legs) {
  const T = []; let t = 0;
  for (const l of legs) {
    const way = Math.sign(l.to - l.from), len = Math.abs(l.to - l.from); let s = 0, v = l.v0 || 0;
    for (; s < len - 1e-3 && t < 200; t += STEP) { const p = l.line.at(l.from + s * way), left = len - s; T.push([p.x, p.z, (p.look ?? p.dir) + (way < 0 ? Math.PI : 0) + (l.back ? Math.PI : 0), v * (l.back ? -1 : 1), l.from + s * way, LINES.indexOf(l.line)]); const want = Math.min(l.top(left, s), Math.sqrt(2 * l.brake * left) + 0.05); v += Math.max(-l.brake * 1.5 * STEP, Math.min(l.acc * STEP, want - v)); s = Math.min(len, s + Math.max(0.02, v) * STEP); }
    const e = l.line.at(l.to); for (let k = 0; k <= (l.rest || 0) / STEP; k++, t += STEP) T.push([e.x, e.z, (e.look ?? e.dir) + (way < 0 ? Math.PI : 0) + (l.back ? Math.PI : 0), 0, l.to, LINES.indexOf(l.line)]);
  }
  for (let i = 1; i < T.length; i++) { while (T[i][2] - T[i - 1][2] > Math.PI) T[i][2] -= Math.PI * 2; while (T[i][2] - T[i - 1][2] < -Math.PI) T[i][2] += Math.PI * 2; }      // (never round the long way)
  const n = T.length;
  return { time: (n - 1) * STEP, at(sec, out = {}) {
    const f = Math.max(0, Math.min(n - 1.001, sec / STEP)), i = Math.floor(f), k = f - i, a = T[i], b = T[i + 1], c = T[Math.max(0, i - 6)], d = T[Math.min(n - 1, i + 7)];
    out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; out.yaw = a[2] + (b[2] - a[2]) * k; out.v = a[3] + (b[3] - a[3]) * k; out.line = a[5]; out.s = a[4] + (b[5] === a[5] ? b[4] - a[4] : 0) * k; out.turn = (d[2] - c[2]) / (13 * STEP); return out;
  } };
}
const stop = round.len - SWING - (Math.PI / 2 + PAST) * r;      // metres of the way in until the turn begins
export const IN = table([
  { line: round, from: 14, to: round.len, v0: 5.2, acc: 0.5, brake: 0.5, rest: 0.6, top: (left, s) => (s + 14 > stop - 3 ? 2.4 : Math.min(5.6, Math.sqrt(2.4 * 2.4 + 2 * 0.36 * (stop - 3 - s - 14)))) },
  { line: back, from: 0, to: back.len, back: true, acc: 0.42, brake: 0.15, rest: 0, top: () => 1.9 },
]);
export const OUT = table([{ line: berth, from: berth.len, to: 6, acc: 0.42, brake: 60, rest: 0, top: (left, s) => (s < 12 ? 2.0 : 6.4) }]);
export const SAIL = table([{ line: away, from: away.len, to: 2, acc: 0.95, brake: 60, rest: 0, top: (left, s) => (s < 9 ? 3.4 : 7) }]);
export const APPROACH = table([{ line: coming, from: 6, to: coming.len, v0: 5.6, acc: 0.5, brake: 60, rest: 0, top: () => 5.6 }]);
