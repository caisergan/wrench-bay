// tyres: no part of the body, or of anything lying on it, enters a tyre: healthy, flat, worn, on the spare, towed, and
// with the front wheels steered to both limits. The tyre's real shape is measured (rounded shoulders, squash at the
// floor), so nothing here depends on how the car is built. Extends docs/town-agents/tools/cars-test/tyre-clearance.mjs.
import { CAR_STATES, lenient } from '../../../src/models/lab/registry.js';
import { parts, triangles, effectParts, keyOf, partMatrix } from '../lib/mesh.mjs';
import { findWheels, ofWheel } from '../lib/wheels.mjs';

const XB = 0.005, NX = 120, NA = 72, TOL = 0.003, RIM = 0.5;   // RIM: inside half the radius is rim and axle, not tyre
const STATES = ['ok', 'flat1', 'flat2', 'flat3', 'flat4', 'spare', 'worn', 'flat3drive', 'flat1reverse', 'towedFlat', 'restore0', 'wreckTowed', 'restore1', 'everything', 'foam', 'rinse', 'masked', 'dirt3', 'driver'];
const STEERED = ['ok', 'flat4', 'spare', 'everything'];

export default {
  id: 'tyres',
  kinds: ['car', 'vehicle'],
  run(ctx) {
    if (ctx.id === 'ferry') return;
    const found = new Map();
    const test = (state, steer) => {
      const a = ctx.make(), wheels = findWheels(a);
      if (!wheels.length) { ctx.fail('no turning wheels found: the wheels must be separate parts that roll'); return false; }
      for (const w of wheels) hub(w);
      let speed = 0;
      if (ctx.kind === 'car') {
        const s = CAR_STATES[state];
        s.run(lenient(a.api)); speed = s.drive ?? 0;
        for (let i = 0; i < Math.round((s.settle ?? 1.5) * 60); i++) a.update(1 / 60, speed);
      }
      const fx = effectParts(a, speed ? 0.2 : 1.6);
      let angle = 0;
      if (steer) {
        for (let i = 0; i < 80; i++) { a.group.rotation.y += (steer * 1.4) / 60; a.group.position.x += Math.sin(a.group.rotation.y) * 0.05; a.group.position.z += Math.cos(a.group.rotation.y) * 0.05; a.update(1 / 60, 3); }
        angle = steerAngle(a, wheels);
        if (Math.abs(angle) < 0.02) return false;   // this car does not steer
      } else if (speed) for (let i = 0; i < 7; i++) a.update(1 / 60, speed);
      a.group.updateMatrixWorld(true);
      const list = parts(a.group), body = list.filter((p) => !ofWheel(p, wheels) && !fx.has(keyOf(p)));
      const t = triangles(body);
      for (const w of wheels) {
        // masked: the paper cover may touch the body, the tyre under it may not
        const own = list.filter((p) => ofWheel(p, w) === w && (state !== 'masked' || w.spin.some((q) => q.mesh === p.mesh)));
        if (!own.length) continue;
        const h = intrude(t, envelope(w, triangles(own)));
        if (!h.n) continue;
        const k = `${w.front ? 'front' : 'rear'} ${w.side}`, name = steer ? `${state} steered ${steer > 0 ? 'left' : 'right'}` : state;
        const f = found.get(k) ?? { n: 0, deep: 0, states: [] };
        if (h.deep > f.deep) { f.deep = h.deep; f.at = h.at; }
        f.n = Math.max(f.n, h.n); f.states.push(name);
        found.set(k, f);
      }
      return Math.abs(angle);
    };
    for (const s of ctx.kind === 'car' ? STATES : ['ok']) { if (ctx.kind === 'car' && CAR_STATES[s].has && !CAR_STATES[s].has(ctx.make().api)) continue; if (test(s, 0) === false && s === 'ok' && !found.size) { if (!findWheels(ctx.make()).length) return; } }
    let max = 0;
    for (const s of ctx.kind === 'car' ? STEERED : ['ok']) for (const d of [1, -1]) max = Math.max(max, test(s, d) || 0);
    ctx.info(max ? `front wheels steer to ${((max * 180) / Math.PI).toFixed(0)} degrees` : 'front wheels do not steer');
    // 5 mm is as fine as the tyre's shape is measured: that little is a warning
    for (const [k, f] of found) ctx[f.deep > XB + 1e-6 ? 'fail' : 'warn'](`something enters the ${k} tyre: ${f.n} sample points, up to ${(f.deep * 1000).toFixed(0)} mm deep, at ${f.at.map((x) => x.toFixed(2)).join(', ')} [${f.states.length > 5 ? `${f.states.slice(0, 4).join(', ')}, +${f.states.length - 4}` : f.states.join(', ')}]`);
  },
};

/** Remember the wheel's centre and axle in its rolling part's own space, while it stands straight at the origin. */
export function hub(w) {
  const p = w.spin[0], e = partMatrix(p.mesh, p.instance), rows = inv3(e), d = [0, 1, 2].map((i) => w.centre[i] - e[12 + i]);
  w.hubL = rows.map((r) => r[0] * d[0] + r[1] * d[1] + r[2] * d[2]);
  w.axleL = rows.map((r) => r[0]);
}
/** Wheel frame now: { c: centre, x: axle (outwards is not guaranteed), y: up-ish, z }. */
export function frame(w) {
  const p = w.spin[0], e = partMatrix(p.mesh, p.instance), h = w.hubL, a = w.axleL;
  const c = [0, 1, 2].map((i) => e[i] * h[0] + e[4 + i] * h[1] + e[8 + i] * h[2] + e[12 + i]);
  const x = norm([0, 1, 2].map((i) => e[i] * a[0] + e[4 + i] * a[1] + e[8 + i] * a[2]));
  const z = norm(cross(x, [0, 1, 0])), y = cross(z, x);
  return { c, x, y, z };
}
/** Steering angle of the front wheels against the car, left positive (mean). */
export function steerAngle(a, wheels) {
  a.group.updateMatrixWorld(true);
  const g = a.group.matrixWorld.elements, f = wheels.filter((w) => w.front);
  let s = 0;
  for (const w of f) { const x = frame(w).x; s += Math.atan2(-(x[0] * g[8] + x[1] * g[9] + x[2] * g[10]), x[0] * g[0] + x[1] * g[1] + x[2] * g[2]); }
  return f.length ? s / f.length : 0;
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function inv3(e) {
  const m = [[e[0], e[4], e[8]], [e[1], e[5], e[9]], [e[2], e[6], e[10]]], c0 = cross(m[1], m[2]), det = m[0][0] * c0[0] + m[0][1] * c0[1] + m[0][2] * c0[2];
  const c1 = cross(m[2], m[0]), c2 = cross(m[0], m[1]);
  return [0, 1, 2].map((i) => [c0[i] / det, c1[i] / det, c2[i] / det]);
}

/** Every point of the triangles, `step` apart: fn(x, y, z, triangle). */
function sampleTris(t, step, fn, skip) {
  const p = t.p;
  for (let i = 0, a = 0; i < t.n; i++, a += 9) {
    if (skip?.(i)) continue;
    const n1 = Math.max(1, Math.ceil(Math.hypot(p[a + 3] - p[a], p[a + 4] - p[a + 1], p[a + 5] - p[a + 2]) / step)), n2 = Math.max(1, Math.ceil(Math.hypot(p[a + 6] - p[a], p[a + 7] - p[a + 1], p[a + 8] - p[a + 2]) / step));
    for (let u = 0; u <= n1; u++) for (let v = 0; v <= n2; v++) {
      const s = u / n1, r = v / n2;
      if (s + r > 1 + 1e-9) continue;
      fn(p[a] + (p[a + 3] - p[a]) * s + (p[a + 6] - p[a]) * r, p[a + 1] + (p[a + 4] - p[a + 1]) * s + (p[a + 7] - p[a + 1]) * r, p[a + 2] + (p[a + 5] - p[a + 2]) * s + (p[a + 8] - p[a + 2]) * r, i);
    }
  }
}
/** The wheel's outer shape now: the largest radius per slice across the tyre and per angle around it. */
export function envelope(w, t) {
  const f = frame(w), raw = new Float32Array(NX * NA);
  let R = 0;
  const loc = (x, y, z) => { const d = [x - f.c[0], y - f.c[1], z - f.c[2]]; return [d[0] * f.x[0] + d[1] * f.x[1] + d[2] * f.x[2], d[0] * f.y[0] + d[1] * f.y[1] + d[2] * f.y[2], d[0] * f.z[0] + d[1] * f.z[1] + d[2] * f.z[2]]; };
  sampleTris(t, 0.005, (x, y, z) => {
    const l = loc(x, y, z), rho = Math.hypot(l[1], l[2]), xi = Math.floor(l[0] / XB) + NX / 2, ai = Math.floor(((Math.atan2(l[1], l[2]) / Math.PI + 1) / 2) * NA) % NA;
    R = Math.max(R, rho);
    if (xi >= 0 && xi < NX && rho > raw[xi * NA + ai]) raw[xi * NA + ai] = rho;
  });
  // tread blocks turn past every angle (+-1 bin); a slice counts only when its neighbours across the tyre are filled too
  const env = new Float32Array(NX * NA);
  for (let x = 1; x < NX - 1; x++) for (let a = 0; a < NA; a++) {
    const at = (dx) => Math.max(raw[(x + dx) * NA + a], raw[(x + dx) * NA + ((a + 1) % NA)], raw[(x + dx) * NA + ((a + NA - 1) % NA)]);
    env[x * NA + a] = Math.min(at(-1), at(0), at(1));
  }
  return { env, loc, R, c: f.c, r: w.r };
}
function intrude(t, e) {
  const reach = e.R + 0.35, res = { n: 0, deep: 0, at: null };
  const far = (i) => { for (let c = 0; c < 3; c++) { const a = t.p[i * 9 + c], b = t.p[i * 9 + 3 + c], d = t.p[i * 9 + 6 + c]; if (Math.min(a, b, d) > e.c[c] + reach || Math.max(a, b, d) < e.c[c] - reach) return true; } return false; };
  sampleTris(t, 0.01, (x, y, z) => {
    const l = e.loc(x, y, z), rho = Math.hypot(l[1], l[2]);
    if (rho > e.R || rho < e.r * RIM) return;
    const xi = Math.floor(l[0] / XB) + NX / 2;
    if (xi < 0 || xi >= NX) return;
    const ai = Math.floor(((Math.atan2(l[1], l[2]) / Math.PI + 1) / 2) * NA) % NA;
    let d = e.env[xi * NA + ai] - rho;
    if (d <= TOL) return;
    // depth = the shortest way out, over the tread or sideways through a sidewall
    for (let k = 1; k * XB < d; k++) if (!(e.env[(xi + k) * NA + ai] > rho) || !(e.env[(xi - k) * NA + ai] > rho)) { d = k * XB; break; }
    { res.n++; if (d > res.deep) { res.deep = d; res.at = [x, y, z]; } }
  }, far);
  return res;
}
