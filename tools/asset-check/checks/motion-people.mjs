// The human half of the motion check: walking, every pose, every activity and one-shot of the animation engine.
import { bonePoints, corners, moved, brokenNode } from '../lib/track.mjs';
import { parts, worldVerts, keyOf } from '../lib/mesh.mjs';
import { POSES, activities, oneShots, lenient } from '../../../src/models/lab/registry.js';

const cm = (m) => `${(m * 100).toFixed(1)} cm`;
const LIMB = 12, CORE = 5, SLACK = 0.01;     // m/s a hand or foot / the trunk may move against the person
const TRUNK = /^(root|hips|spine|chest|neck|head|headTop)$/;
const FLOOR = -0.01, SLIDE_FAIL = 25, SLIDE_WARN = 12;   // m; cm/s of a planted foot
const TOOL_POSES = ['working', 'spraying', 'polishing', 'eating'];

export default function run(ctx) {
  const first = ctx.make(), skeleton = bonePoints(first).size > 0;
  // walkers reach speed01 = 1 at 2.4 m/s, the player at 4.8 m/s
  const top = ctx.id.startsWith('player') ? 4.8 : 2.4;
  for (const fps of [60, 30]) for (const k of [0.5, 1]) walk(ctx, fps, k * top, k);
  walk(ctx, 60, 0.75 * top, 0.75, { carry: true });

  const clips = [['idle', null], ...Object.entries(POSES).map(([n, set]) => [n, (p, on) => set(p, on)])];
  if (first.api.setActivity) for (const n of activities(ctx.M)) clips.push([`activity ${n}`, (p, on) => p.setActivity(on ? n : null)]);
  const shots = [['cheer', (p) => { p.cheer(); return 0.75; }]];
  if (first.api.play) for (const n of oneShots(ctx.M)) shots.push([`one-shot ${n}`, (p) => p.play(n)]);
  if (ctx.id === 'player') { shots.push(['suit on', (p) => { p.setSuit(true, ctx.M.H.paintSuitLook(p.look)); return 0.9; }], ['suit off', (p) => { p.setSuit(true, ctx.M.H.paintSuitLook(p.look), false); p.update(0, 0); p.setSuit(false); return 0.7; }]); }

  for (const [name, set] of clips) for (const fps of [60, 30]) clip(ctx, skeleton, name, set, fps, name === 'idle' ? 20 : 8, 1.5);
  for (const [name, go] of shots) for (const fps of [60, 30]) shot(ctx, skeleton, name, go, fps);
  if (first.api.lookAt) lookLimits(ctx);
  frozen(ctx, skeleton, clips);
  hold(ctx);
}

const settle = (a, n = 60, speed = 0) => { for (let i = 0; i < n; i++) a.update(1 / 60, speed); };
const snap = (a, skeleton) => (skeleton ? bonePoints(a) : corners(a));

/** Steps the person and watches jumps, broken numbers and feet in the floor. */
function watcher(ctx, a, skeleton, name, fps) {
  let last = snap(a, skeleton), f = 0;
  const worst = { limb: { d: 0 }, core: { d: 0 } }, dt = 1 / fps;
  let low = 0, reach = 0, dead = false;
  return {
    step(speed = 0, mps) {
      if (dead) return;
      a.update(dt, speed, mps); f++;
      if (brokenNode(a.group)) { dead = true; ctx.fail(`${name}: broken numbers (NaN) after ${(f * dt).toFixed(1)} s at ${fps} fps`); return; }
      const now = snap(a, skeleton);
      for (const [k, q] of now) {
        const p = last.get(k); if (!p) continue;
        const m = moved(new Map([[k, p]]), new Map([[k, q]])).d, w = skeleton && TRUNK.test(k) ? worst.core : worst.limb;
        if (m > w.d) Object.assign(w, { d: m, k: skeleton ? k : 'a part', t: f * dt });
      }
      last = now;
      if (f % 6 === 0) for (const p of parts(a.group)) {
        const v = worldVerts(p.mesh, p.instance), gx = a.group.position.x, gz = a.group.position.z;
        for (let i = 0; i < v.length; i += 3) { if (v[i + 1] < low) low = v[i + 1]; const r = Math.hypot(v[i] - gx, v[i + 2] - gz); if (r > reach) reach = r; }
      }
    },
    end() {
      if (dead) return;
      for (const [w, l] of [[worst.limb, LIMB], [worst.core, CORE]]) if (w.d > l * dt + SLACK) ctx.fail(`${name}: ${w.k} jumps ${cm(w.d)} in one frame at ${w.t.toFixed(2)} s (${fps} fps, limit ${cm(l * dt + SLACK)})`);
      if (low < FLOOR) ctx.fail(`${name}: reaches ${cm(-low)} below the floor (${fps} fps)`);
      if (reach > 1.3) ctx.fail(`${name}: something is ${reach.toFixed(2)} m away from the person`);
    },
  };
}
function clip(ctx, skeleton, name, set, fps, secs, out) {
  const a = ctx.make(); settle(a);
  const w = watcher(ctx, a, skeleton, name, fps);
  set?.(lenient(a.api), true);
  for (let i = 0; i < secs * fps; i++) w.step();
  set?.(lenient(a.api), false);
  for (let i = 0; i < out * fps; i++) w.step();
  w.end();
}
function shot(ctx, skeleton, name, go, fps) {
  const a = ctx.make(); settle(a);
  const w = watcher(ctx, a, skeleton, name, fps), secs = go(lenient(a.api));
  if (!(secs > 0 && secs < 30)) { ctx.fail(`${name}: play() returned ${secs}, it must return the length in seconds`); return; }
  for (let i = 0; i < (secs + 1) * fps; i++) w.step();
  w.end();
}

/** Indices of the sole's vertices of each foot, found in the rest pose. */
function soles(a) {
  a.group.updateMatrixWorld(true);
  const list = parts(a.group).map((p) => ({ p, v: worldVerts(p.mesh, p.instance) }));
  let floor = Infinity;
  for (const { v } of list) for (let i = 1; i < v.length; i += 3) floor = Math.min(floor, v[i]);
  const feet = [];
  for (const sx of [1, -1]) {
    const f = [];
    for (const { p, v } of list) { const idx = []; for (let i = 0; i < v.length / 3; i++) if (v[i * 3 + 1] < floor + 0.015 && v[i * 3] * sx > 0) idx.push(i); if (idx.length) f.push({ p, idx }); }
    feet.push(f);
  }
  return feet;
}
const solePoints = (foot) => { const o = []; for (const { p, idx } of foot) o.push(...worldVerts(p.mesh, p.instance, idx)); return o; };

/** Walks 20 s over the ground at the real speed. The planted foot must stand still on it. */
function walk(ctx, fps, mps, speed01, { carry = false } = {}) {
  const a = ctx.make(), feet = soles(a), dt = 1 / fps, name = `walking ${mps.toFixed(1)} m/s${carry ? ' carrying' : ''}`;
  if (carry) lenient(a.api).setCarrying(true);
  if (!feet[0].length || !feet[1].length) { ctx.warn(`${name}: could not find the soles of both feet`); return; }
  const w = watcher(ctx, a, bonePoints(a).size > 0, name, fps), slide = [];
  let last = null, air = 0, n = 0;
  for (let i = 0; i < 20 * fps; i++) {
    a.group.position.z += mps * dt;
    w.step(speed01, mps);
    a.group.updateMatrixWorld(true);
    const now = feet.map(solePoints);
    if (last && i > fps) {   // after the first second it is in its stride
      n++;
      let best = null;
      now.forEach((q, f) => {
        // points of this sole that touch the floor in both frames
        let sx = 0, sz = 0, c = 0, y = Infinity;
        for (let k = 0; k < q.length; k += 3) { y = Math.min(y, q[k + 1]); if (q[k + 1] < 0.012 && last[f][k + 1] < 0.012) { sx += q[k] - last[f][k]; sz += q[k + 2] - last[f][k + 2]; c++; } }
        if (c && (!best || y < best.y)) best = { y, v: (Math.hypot(sx, sz) / c / dt) * 100 };
      });
      if (best) slide.push(best.v); else if (Math.min(...now.map((q) => Math.min(...q.filter((_, k) => k % 3 === 1)))) > 0.02) air++;
    }
    last = now;
  }
  w.end();
  slide.sort((x, y) => x - y);
  const med = slide[slide.length >> 1] ?? 0, p90 = slide[Math.floor(slide.length * 0.9)] ?? 0, mean = slide.reduce((s, x) => s + x, 0) / (slide.length || 1);
  if (fps === 60) ctx.info(`${name}: planted foot slides ${mean.toFixed(0)} cm/s on average, ${med.toFixed(0)} median, ${p90.toFixed(0)} at worst (90 %); both feet off the floor ${((air / n) * 100).toFixed(0)} % of the time`);
  if (!slide.length) ctx.fail(`${name}: no foot ever touches the floor`);
  else if (mean > SLIDE_FAIL) ctx.fail(`${name}: the planted foot slides ${mean.toFixed(0)} cm/s (${fps} fps, limit ${SLIDE_FAIL})`);
  else if (mean > SLIDE_WARN) ctx.warn(`${name}: the planted foot slides ${mean.toFixed(0)} cm/s (${fps} fps, aim for less than ${SLIDE_WARN})`);
  if (speed01 <= 0.5 && air / n > 0.15) ctx.fail(`${name}: both feet are off the floor ${((air / n) * 100).toFixed(0)} % of the time, a walk always has one down`);
}

/** Head and chest follow lookAt only as far as a neck can. */
function lookLimits(ctx) {
  const a = ctx.make(), { Vector3 } = ctx.M.THREE;
  let head = null; a.group.traverse((o) => { if (o.isBone && o.name === 'head') head = o; });
  if (!head) return;
  settle(a);
  const dir = () => { a.group.updateMatrixWorld(true); return new Vector3(0, 0, 1).transformDirection(head.matrixWorld); };
  const rest = dir();
  a.api.lookAt(new Vector3(3, 1.3, 3)); settle(a, 90);
  const side = dir();
  if (side.x < 0.15) ctx.fail('lookAt a point on the left (+x) does not turn the head there');
  a.api.lookAt(new Vector3(0.4, 1.3, -4)); settle(a, 120);
  const back = (rest.angleTo(dir()) * 180) / Math.PI;
  if (back > 110) ctx.fail(`lookAt a point behind turns the head ${back.toFixed(0)} degrees: beyond a human neck`);
  a.api.lookAt(null); settle(a, 120);
  if (dir().angleTo(rest) > 0.5) ctx.fail('lookAt(null) does not bring the head back');
}

/** dt = 0 changes nothing; dt = 0.25 breaks nothing. */
function frozen(ctx, skeleton, clips) {
  for (const [name, set] of clips) {
    const a = ctx.make(); settle(a, 20);
    set?.(lenient(a.api), true); settle(a, 25, name === 'idle' ? 1 : 0);
    const sp = name === 'idle' ? 1 : 0;
    a.update(0, sp);
    const p = snap(a, skeleton);
    for (let i = 0; i < 4; i++) a.update(0, sp);
    const d = moved(p, snap(a, skeleton)).d;
    if (!(d < 1e-4)) ctx.fail(`${name}: update(0) moves the body by ${cm(d)}: a paused person must not change`);
    for (let i = 0; i < 40; i++) a.update(0.25, sp);
    if (brokenNode(a.group)) ctx.fail(`${name}: broken numbers (NaN) with dt = 0.25`);
    let top = 0, far = 0;
    for (const q of parts(a.group)) { const v = worldVerts(q.mesh, q.instance); for (let i = 0; i < v.length; i += 3) { top = Math.max(top, v[i + 1]); far = Math.max(far, Math.hypot(v[i], v[i + 2])); } }
    if (top > 2.6 || far > 1.3) ctx.fail(`${name}: the body flies apart with dt = 0.25 (${top.toFixed(1)} m high, ${far.toFixed(1)} m wide)`);
  }
}

/** The right palm: its socket, or the end of the old arm. */
export function palm(ctx, a, side = 'R') {
  const { Vector3 } = ctx.M.THREE, s = a.api.sockets?.[`hand${side}`];
  if (s) return s.getWorldPosition(new Vector3());
  let bone = null; a.group.traverse((o) => { if (o.isBone && o.name === `hand${side}`) bone = o; });
  if (bone) return bone.getWorldPosition(new Vector3());
  const armR = a.api.sprayTip.parent, arm = side === 'R' ? armR : armR.parent.children.find((o) => o !== armR && o.position.x === -armR.position.x && o.position.y === armR.position.y);
  return arm.localToWorld(new Vector3(0, -0.45, 0));
}
/** Hands stay on the tool while it is used, and under the stack while carrying. */
function hold(ctx) {
  const { M } = ctx, a = ctx.make(); settle(a);
  const idle = new Set(parts(a.group).map(keyOf));
  const poses = TOOL_POSES.map((n) => [n, (on) => POSES[n](lenient(a.api), on)]);
  if (a.api.setActivity) for (const n of activities(M)) poses.push([`activity ${n}`, (on) => a.api.setActivity(on ? n : null)]);
  for (const [name, set] of poses) {
    set(true); settle(a, 60);
    let worst = 0, seen = false;
    for (let i = 0; i < 120; i++) {
      a.update(1 / 60, 0);
      if (i % 6) continue;
      a.group.updateMatrixWorld(true);
      const tool = parts(a.group).filter((p) => !idle.has(keyOf(p)) && !p.mesh.isSkinnedMesh);
      if (!tool.length) continue;
      seen = true;
      worst = Math.max(worst, Math.min(...['R', 'L'].map((s) => { const h = palm(ctx, a, s); return Math.min(...tool.map((p) => distance(h, p))); })));
    }
    set(false); settle(a, 60);
    if (worst > 0.03) ctx.fail(`${name}: the hand is ${cm(worst)} away from its tool, limit 3 cm`);
    if (!seen && TOOL_POSES.includes(name)) ctx.fail(`${name}: no tool to be seen`);
  }
  if (!M.P?.createPart) return;
  const box = M.P.createPart('tire');
  lenient(a.api).setCarrying(true); a.api.carryAnchor.add(box); settle(a, 90);
  a.group.updateMatrixWorld(true);
  const load = parts(box), d = ['R', 'L'].map((s) => { const h = palm(ctx, a, s); return Math.min(...load.map((p) => distance(h, p))); });
  if (Math.max(...d) > 0.08) ctx.warn(`carrying: the hands are ${d.map(cm).join(' and ')} away from the bottom part of the stack`);
}
/** Distance from a point to the surface of a part. */
function distance(q, part) {
  const v = worldVerts(part.mesh, part.instance), idx = part.mesh.geometry.index, n = idx ? idx.count : v.length / 3;
  let best = Infinity;
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => { const j = (idx ? idx.getX(i + k) : i + k) * 3; return [v[j], v[j + 1], v[j + 2]]; });
    best = Math.min(best, triDist([q.x, q.y, q.z], a, b, c));
  }
  return best;
}
function triDist(p, a, b, c) {
  const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const seg = (s, e) => { const d = sub(e, s), k = Math.max(0, Math.min(1, dot(sub(p, s), d) / (dot(d, d) || 1))); return Math.hypot(p[0] - s[0] - d[0] * k, p[1] - s[1] - d[1] * k, p[2] - s[2] - d[2] * k); };
  const u = sub(b, a), v = sub(c, a), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
  let d = Math.min(seg(a, b), seg(b, c), seg(c, a));
  if (l > 1e-12) {
    const w = sub(p, a), h = dot(w, n) / l, uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), D = uv * uv - uu * vv, s = (uv * wv - vv * wu) / D, t = (uv * wu - uu * wv) / D;
    if (s >= 0 && t >= 0 && s + t <= 1) d = Math.min(d, Math.abs(h));
  }
  return d;
}
