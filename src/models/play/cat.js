// The garage cat. createCat('ginger' | 'tuxedo' | 'calico'): walks, trots and runs by itself as its group moves, sits, licks a paw, stretches, rubs
// along somebody's legs, jumps onto things, sleeps curled up, looks up, eats, carries a coin in its mouth. Body: cat-body.js, poses: cat-poses.js.
import * as THREE from 'three';
import { vinylMat } from '../people/geometry.js';
import { Mesher } from '../people/mesher.js';
import { angDiff, clamp, damp, lerp, ramp } from '../people/util.js';
import { lathe } from './lathe.js';
import { B, BONES, COATS, J, TAIL, TAIL_STEP, catGeometry, catSkeleton } from './cat-body.js';
import { BACK, BOWL_AT, C, COIN_DOWN, FOOT, NC, REST, SHOTS, STAND, STATES, gaitOf, go, leap } from './cat-poses.js';

export const CAT_COATS = Object.keys(COATS), CAT_STATES = Object.keys(STATES);
/** back = height of its back (petCat / holdUp take it as opts.height), bowl = middle of the bowl ahead of it, rub = its path round somebody's legs, coin = where a dropped coin lies ahead of it. */
export const CAT = { back: BACK, bowl: BOWL_AT, rub: 0.37, coin: 0.47, walk: 0.7, trot: 2.2, run: 4.6, reach: 1.15 };
/** Seconds from one state into the other (where it comes from counts for half of it when that is longer). */
const INTO = { stand: 0.45, sit: 0.75, lookUp: 0.55, lick: 0.6, eat: 0.6, sleep: 1.7, enjoy: 0.4, go: 0.26 }, OUT = { sleep: 1.3, sit: 0.55, lick: 0.55, lookUp: 0.5 };
/** How much a state lets the head follow lookAt. */
const LOOKS = { stand: 1, sit: 1, lookUp: 0.6, go: 0.75, enjoy: 0.15 };
const BOUNDS = new THREE.Sphere(new THREE.Vector3(0, 0.3, 0), 0.85), BOX = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.75), new THREE.Vector3(0.5, 0.8, 0.55));
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), R = Object.fromEntries(BONES.map((n) => [n, new THREE.Vector3(...J[n])])), UP = new THREE.Vector3(0, 1, 0);
const _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = Q(), _q2 = Q(), _v = V(), _w = V(), _d = V(), _n = V(), _x = V(), _m = new THREE.Matrix4(), _s = V(), _t = V(), _pole = V(), _elbow = V();
const turn = (q, x, y, z) => q.setFromEuler(_e.set(x, y, z));
const shadowOn = (r, o, c, s, g) => { if (g.userData.shadowIndex) { g.userData.fullIndex = g.index; g.index = g.userData.shadowIndex; } }, shadowOff = (r, o, c, s, g) => { if (g.userData.fullIndex) g.index = g.userData.fullIndex; };

/** The way a bone points at rest: a frame of its direction and the plane its joint bends in. */
function frame(out, dir, pole) { _x.crossVectors(pole, dir).normalize(); _n.crossVectors(dir, _x); return out.setFromRotationMatrix(_m.makeBasis(_x, _n, dir)); }
const LEGS = [['armUL', 'armFL', 'pawFL', -1], ['armUR', 'armFR', 'pawFR', -1], ['thighL', 'shinL', 'footL', 1], ['thighR', 'shinR', 'footR', 1]].map(([a, b, c, dir], i) => {
  const A = R[a], E = R[b], F = R[c], pole = V().set(0, 0, dir), rest = (p, q) => frame(Q(), V().subVectors(q, p).normalize(), pole).invert();
  return { i, a: B[a], b: B[b], c: B[c], la: A.distanceTo(E), lb: E.distanceTo(F), ra: rest(A, E), rb: rest(E, F), hind: dir > 0, side: i % 2 ? -1 : 1, from: dir > 0 ? V().subVectors(A, R.hips) : V().subVectors(A, R.chest), paw: dir > 0 ? B[i % 2 ? 'pawHR' : 'pawHL'] : B[c] };
});
const PAW_F = V().subVectors(R.pawFL, _v.set(...STAND[0])), PAW_H = V().subVectors(R.pawHL, _v.set(...STAND[2])), HOCK = V().subVectors(R.footL, R.pawHL); PAW_F.x = PAW_H.x = HOCK.x = 0;

let coinGeo = null;
/** The coin the cat brings: flat, 12 cm across, a darker rim and a round mark. Lies on its side y = 0.012. */
function coinGeometry() {
  if (coinGeo) return coinGeo; const m = new Mesher({ skinned: false }), G = 0xf2bb3c, D = 0xd9942a;
  lathe(m, [[0, -0.012], [0.062, -0.0119], [0.062, 0.0119], [0.049, 0.012], [0.046, 0.006], [0, 0.0061]], (i) => (i < 3 ? D : G), { seg: 12, hard: [1, 2, 3, 4] });
  m.tube([[0, 0.004, 0], [0, 0.0105, 0], [0, 0.0106, 0]], [0.02, 0.018, 0], D, 0, { seg: 6, up: [0, 0, 1], hard: [1], shadow: false }); return (coinGeo = m.build());
}

/** createCat(coat): { group, update(dt, metresPerSecond?), setState(name), ... }. The group stands on the floor and is moved by the game; only jump() and rub() move it themselves (`busy`). */
export function createCat(coat = 'ginger') {
  const name = COATS[coat] ? coat : CAT_COATS[(+coat || 0) % CAT_COATS.length], group = new THREE.Group(), rig = new THREE.Group(), { bones, skeleton } = catSkeleton(), mesh = new THREE.SkinnedMesh(catGeometry(name), vinylMat);
  for (const b of bones) mesh.add(b); mesh.castShadow = true; mesh.bind(skeleton, new THREE.Matrix4()); mesh.boundingSphere = BOUNDS; mesh.boundingBox = BOX; mesh.onBeforeShadow = shadowOn; mesh.onAfterShadow = shadowOff;
  const coin = new THREE.Mesh(coinGeometry(), vinylMat); coin.visible = false; coin.castShadow = true; rig.add(mesh, coin); group.add(rig);
  const pos = bones.map(() => V()), rot = bones.map(() => Q()), now = new Float32Array(NC), aim = new Float32Array(NC), from = new Float32Array(NC); now.set(REST);
  const rnd = () => Math.random(), glance = { a: 0, b: 0 }, goal = { a: 0, b: 0 };
  let state = 'stand', shown = 'stand', T = rnd() * 20, st = T, k = 1, dur = 0.4, phase = rnd(), speed = 0, spin = 0, yaw0 = null, x0 = 0, z0 = 0, look = null, lx = 0, ly = 0, lk = 0, nextLook = 1, blinkAt = 2, blink = 9, slow = false, twitchAt = 1.5, twitch = 9, ear = 0, shot = null, sT = 0, leapT = null, rubT = null, walkT = null, coinIn = false, coinK = 0;
  const upAim = V().copy(UP), upNow = V().copy(UP), upFrom = V().copy(UP);

  function enter(next, secs) { dur = secs ?? Math.max(INTO[next] ?? 0.45, OUT[shown] ?? 0); from.set(now); shown = next; k = 0; if (next !== 'go' && next !== 'stand') st = 0; }
  function setState(next, opts = {}) { if (!STATES[next]) throw new Error('cat: no state ' + next); if (state === next && !shot) return; const was = shown; state = next; if (leapT || walkT) return; shot = null;                    // in a jump: when it has landed
    if (shown !== next && shown !== 'go') enter(next, opts.now ? 1e-3 : Math.max(INTO[next], OUT[was] ?? 0)); }
  /** 'stretch' | 'drop' once, then back to the state it was in. Returns the seconds it takes (0: not now, it is in a jump). */
  function play(n) { const s = SHOTS[n]; if (!s || leapT || walkT) return 0; const was = shown; enter('stand', Math.max(0.3, OUT[was] ?? 0)); shot = s; sT = 0; return s.dur; }

  function pose(dt) {
    aim.set(REST);
    if (shot) { sT += dt; shot.f(aim, Math.min(sT, shot.dur)); if (shot === SHOTS.drop && sT >= COIN_DOWN) coinIn = false; if (sT >= shot.dur) { shot = null; enter(state); } }
    else if (shown === 'go') { const v = speed, period = go(aim, phase, v, spin, T); phase = (phase + dt / period) % 1; if (rubT) rubbing(aim); }
    else STATES[shown](aim, st, glance);
    if (k < 1) {                                            // from the pose it had into the new one, the paws one after the other
      k = Math.min(1, k + dt / dur); const e = k * k * (3 - 2 * k);
      for (let i = 0; i < NC; i++) aim[i] = from[i] + (aim[i] - from[i]) * e;
      if (dur > 0.3) for (let i = 0; i < 4; i++) {
        const f = FOOT[i], a = [0, 0.5, 0.25, 0.7][i] * 0.6, q = clamp((k - a) / 0.45, 0, 1), g = q * q * (3 - 2 * q), goalX = e > 1e-4 ? (aim[f] - from[f]) / e + from[f] : from[f], goalZ = e > 1e-4 ? (aim[f + 2] - from[f + 2]) / e + from[f + 2] : from[f + 2], far = Math.hypot(goalX - from[f], goalZ - from[f + 2]);
        aim[f] = from[f] + (goalX - from[f]) * g; aim[f + 2] = from[f + 2] + (goalZ - from[f + 2]) * g; aim[f + 1] += Math.min(0.035, far * 0.6) * Math.sin(Math.PI * q);
      }
    }
    now.set(aim);
  }

  /** Idle life on top of every pose: blinking, an ear that twitches, breath, the head following something. */
  function life(dt) {
    nextLook -= dt; if (nextLook < 0) { nextLook = 1.6 + rnd() * 3.4; goal.a = rnd() * 2 - 1; goal.b = rnd() * 2 - 1; } const g = damp(4, dt); glance.a += (goal.a - glance.a) * g; glance.b += (goal.b - glance.b) * g;
    blinkAt -= dt; if (blinkAt < 0) { blinkAt = 2.6 + rnd() * 4.5; blink = 0; slow = shown !== 'go' && rnd() < 0.45; } blink += dt;
    const b = slow ? ramp(blink, 0, 0.35) * (1 - ramp(blink, 0.65, 1.15)) : ramp(blink, 0, 0.07) * (1 - ramp(blink, 0.09, 0.2)); now[C.shut] = Math.max(now[C.shut], b);
    twitchAt -= dt; if (twitchAt < 0) { twitchAt = shown === 'sleep' ? 1.4 + rnd() * 3.5 : 2 + rnd() * 5; twitch = 0; ear = rnd() < 0.5 ? 0 : 1; } twitch += dt;
    if (twitch < 0.42) { const q = Math.sin(twitch * 45) * (1 - twitch / 0.42) * 0.42; now[ear ? C.earRf : C.earLf] += q; now[ear ? C.earRo : C.earLo] += Math.abs(q) * 0.7; }
    // the head turns to what it looks at, the neck helps
    const want = look && !shot && !leapT ? LOOKS[shown] ?? 0 : 0; lk += (want - lk) * damp(5, dt);
    if (look) {
      _v.copy(look); group.worldToLocal(_v); _v.y -= 0.4; _v.z -= 0.2; const away = Math.hypot(_v.x, _v.z), ty = clamp(Math.atan2(_v.x, _v.z), -1.35, 1.35), tx = clamp(-Math.atan2(_v.y, Math.max(away, 0.08)), -0.95, 0.6); ly += (ty - ly) * damp(6, dt); lx += (tx - lx) * damp(6, dt);
    }
    if (lk > 0.002) { now[C.nry] += ly * 0.42 * lk; now[C.kry] = lerp(now[C.kry], ly * 0.58, lk); now[C.nrx] += lx * 0.35 * lk; now[C.krx] += lx * 0.65 * lk; }
  }

  function solve() {
    const p = now, set = (i, parent, rx, ry, rz) => { const r = R[BONES[i]], f = R[BONES[parent]]; pos[i].subVectors(r, f).applyQuaternion(rot[parent]).add(pos[parent]); rot[i].copy(rot[parent]).multiply(turn(_q, rx, ry, rz)); };
    pos[B.hips].copy(R.hips).add(_v.set(p[C.hx], p[C.hy], p[C.hz])); turn(rot[B.hips], p[C.hrx], p[C.hry], p[C.hrz]);
    set(B.loin, B.hips, p[C.lrx], p[C.lry], 0); set(B.spine, B.loin, p[C.srx], p[C.sry], 0); set(B.chest, B.spine, p[C.crx], p[C.cry], p[C.crz]); set(B.neck, B.chest, p[C.nrx], p[C.nry], 0); set(B.head, B.neck, p[C.krx], p[C.kry], p[C.krz]);
    pos[B.head].lerp(pos[B.neck], 0.6 * p[C.duck]).add(_v.set(0, 0, p[C.nz]).applyQuaternion(rot[B.head]));
    set(B.earL, B.head, p[C.earLf], 0, -p[C.earLo]); set(B.earR, B.head, p[C.earRf], 0, p[C.earRo]); set(B.eyes, B.head, 0, 0, 0); set(B.lids, B.head, 0, 0, 0);
    const shut = clamp(p[C.shut], 0, 1); bones[B.eyes].scale.set(1, Math.max(0.03, 1 - shut * 1.02), 1); pos[B.lids].add(_v.set(0, 0, -0.05 * (1 - ramp(shut, 0.72, 0.94))).applyQuaternion(rot[B.head]));                  // open: the lids wait inside the head
   
    const deep = 0.55 + 0.45 * p[C.breath], air = 1 + 0.022 * deep * Math.sin(T * lerp(2.6, 1.9, p[C.breath])); const fat = 0.16 * p[C.wide]; bones[B.hips].scale.set(1 + fat, 1 + fat * 0.5, 1); bones[B.loin].scale.set(air + fat * 0.8, air + fat * 0.3, 1); bones[B.spine].scale.set(air, air, 1);
    // tail: its root is level with the ground whatever the hips do; no joint goes below the floor
    _v.subVectors(R.tail0, R.hips).applyQuaternion(rot[B.hips]).add(pos[B.hips]); pos[B.tail0].copy(_v); const root = clamp(p[C.tp0], -0.8, 0.8); turn(rot[B.tail0], root, p[C.hry] + p[C.ty0], 0);      // a steep root bends over two joints
   
    for (let i = 0; i < TAIL; i++) {
      const a = B.tail0 + i; if (i) rot[a].copy(rot[a - 1]).multiply(turn(_q, p[C.tp0 + i * 2] + (i === 1 ? p[C.tp0] - root : 0), p[C.ty0 + i * 2], 0));
      _d.set(0, 0, -1).applyQuaternion(rot[a]); const low = (0.036 - pos[a].y) / TAIL_STEP;
      if (_d.y < low) { _w.copy(_d); const y = clamp(low, -0.98, 0.98), h = Math.hypot(_d.x, _d.z) || 1e-4, c = Math.sqrt(1 - y * y) / h; _d.set(_d.x * c, y, _d.z * c); rot[a].premultiply(_q.setFromUnitVectors(_w, _d)); }
      if (i < TAIL - 1) pos[a + 1].copy(pos[a]).addScaledVector(_d, TAIL_STEP);
    }
    // legs: from the shoulder or hip to the paw on the ground
    for (const L of LEGS) {
      const f = FOOT[L.i], P = L.hind ? B.hips : B.chest, pitch = p[f + 3], yaw = L.hind ? p[C.hry] : p[C.hry] + (p[C.lry] + p[C.sry] + p[C.cry]) * 0.8;
      _s.copy(L.from); _s.y -= L.hind ? 0 : 0.03 * p[C.sh]; _s.applyQuaternion(rot[P]).add(pos[P]);
      _t.set(p[f], p[f + 1] + (pitch > 0 ? 0.045 * Math.sin(Math.min(pitch, 1.57)) : 0.02 * -Math.sin(Math.max(pitch, -1.57))), p[f + 2]);
      turn(_q2, pitch, yaw, 0); _t.add(_v.copy(L.hind ? PAW_H : PAW_F).applyQuaternion(_q2)); pos[L.paw].copy(_t); rot[L.paw].copy(_q2);
      if (L.hind) { turn(_q, p[f + 4], yaw, 0); _t.add(_v.copy(HOCK).applyQuaternion(_q)); pos[L.c].copy(_t); rot[L.c].copy(_q); }
      if (!L.hind) _t.z = Math.max(_t.z, _s.z + 0.1 * ramp(_t.y, 0.1, 0.2) - (1 - ramp(_t.y, 0.09, 0.11)));        // a raised paw stays ahead of its shoulder
      _d.subVectors(_t, _s); const D = Math.max(1e-4, _d.length()), full = (L.la + L.lb) * 0.999, s = Math.max(1, D / full), a = L.la * s, b = L.lb * s; _d.multiplyScalar(1 / D);
      const x = clamp((a * a - b * b + D * D) / (2 * D), -a, a), h = Math.sqrt(Math.max(0, a * a - x * x));
      _w.set(Math.cos(yaw), 0, -Math.sin(yaw)); if (L.hind) _pole.crossVectors(_d, _w); else _pole.crossVectors(_w, _d);       // knees bend forward, elbows back, always square to the leg: nothing can flip
      _pole.normalize().addScaledVector(_w, L.side * 0.25); _pole.addScaledVector(_d, -_pole.dot(_d)).normalize();
      _elbow.copy(_s).addScaledVector(_d, x).addScaledVector(_pole, h);
      pos[L.a].copy(_s); frame(rot[L.a], _w.subVectors(_elbow, _s).normalize(), _pole).multiply(L.ra); pos[L.b].copy(_elbow); frame(rot[L.b], _w.subVectors(_t, _elbow).normalize(), _pole).multiply(L.rb);
    }
    for (let i = 0; i < bones.length; i++) { bones[i].position.copy(pos[i]); bones[i].quaternion.copy(rot[i]); }
    // the coin between its lips, or on its way down to the floor
    if (coin.visible) {
      _v.set(0, -0.012, 0.242).applyQuaternion(rot[B.head]).add(pos[B.head]); _q.copy(rot[B.head]).multiply(turn(_q2, 0.85, 0, 0));
      if (!coinIn) { const q = coinK; _v.lerp(_w.set(0, 0.013, CAT.coin), q); _q.slerp(_q2.identity(), q); } coin.position.copy(_v); coin.quaternion.copy(_q);
    }
  }

  // ---- things in which the cat moves its own group
  /**
   * Jumps to a place (in the space of the group's parent; up to about 1.15 m higher or lower): turns, crouches, leaps, lands. opts.up: the way up of the
   * surface there (a sloping bonnet), opts.edge: walk to this place first and leap from there (down from a car: spot.edge(side)), opts.yaw: turned to this way in the end (a list: to the nearest of them). Returns the seconds until it stands; until then `busy`.
   */
  function jump(to, { up = null, yaw = null, edge = null } = {}) {
    if (edge) { const p = group.position, d = Math.hypot(edge.x - p.x, edge.z - p.z), turn = Math.abs(angDiff(group.rotation.y, Math.atan2(edge.x - p.x, edge.z - p.z))); if (d > 0.04) { walkT = { edge: edge.clone(), to: to.clone(), opts: { up, yaw }, y: p.y, d, t: 0 }; shot = null; state = 'stand'; return d / 0.55 + turn / 4 + flight(to.y - edge.y).air + 1.04; } }
    const a = group.position, dx = to.x - a.x, dz = to.z - a.z, rise = to.y - a.y, { G, vy, air } = flight(rise);
    const L = { x: a.x, y: a.y, z: a.z, dx, dz, to: V().copy(to), vy, air, yaw: Math.hypot(dx, dz) > 0.02 ? Math.atan2(dx, dz) : group.rotation.y, end: yaw, y0: group.rotation.y, wait: 0.62, land: 0.42, t: 0, G };
    if (Array.isArray(yaw)) L.end = yaw.reduce((a, b) => (Math.abs(angDiff(L.yaw, b)) < Math.abs(angDiff(L.yaw, a)) - 0.1 ? b : a));
    leapT = L; shot = null; upFrom.copy(upNow); upAim.copy(UP); if (up) { upAim.copy(up); } L.up = upAim.clone(); state = state === 'go' ? 'stand' : state; if (shown !== 'stand') enter('stand', 0.35); return L.wait + air + L.land;
  }
  /** Real gravity: how fast it leaves the ground and how long it flies, a little higher than it has to. */
  function flight(rise) { const G = 9.8, top = Math.max(rise, 0) + (rise > 0 ? 0.16 : 0.12), vy = Math.sqrt(2 * G * top); return { G, vy, air: vy / G + Math.sqrt((2 * (top - rise)) / G) }; }
  /** A few steps to the edge it leaps from. */
  function stepping(dt) {
    const W = walkT, p = group.position, dx = W.edge.x - p.x, dz = W.edge.z - p.z, d = Math.hypot(dx, dz); W.t += dt; if (d < 0.015 || W.t > 4) { walkT = null; jump(W.to, W.opts); return 0; }
    const e = angDiff(group.rotation.y, Math.atan2(dx, dz)), v = d > 0.05 ? 0.55 * Math.max(0, Math.cos(e)) ** 3 : 0.3; if (d > 0.05) group.rotation.y += clamp(e * damp(9, dt), -4 * dt, 4 * dt); const s = Math.min(d, v * dt); p.x += (dx / d) * s; p.z += (dz / d) * s; p.y = lerp(W.edge.y, W.y, clamp((d - s) / W.d, 0, 1)); return v;
  }
  function leaping(dt) {
    const L = leapT; L.t += dt; const t = L.t, u = (t - L.wait) / L.air, done = t >= L.wait + L.air + L.land;
    group.rotation.y = L.y0 + angDiff(L.y0, L.yaw) * ramp(t, 0, 0.3); aim.set(REST);
    if (u < 0) { STATES.stand(aim, st, glance); const c = ramp(t, 0.12, 0.42) * (1 - ramp(t, L.wait - 0.07, L.wait + 0.02) * 0.6); const w = 0.012 * Math.sin(t * 30) * (t > 0.36 && t < 0.52 ? 1 : 0); leap(aim, c, -1, 0, 0); aim[C.hx] = w; }
    else if (u < 1) {
      const s = u * L.air; group.position.set(L.x + L.dx * u, L.y + L.vy * s - 0.5 * L.G * s * s, L.z + L.dz * u);
      const vh = Math.max(0.5, Math.hypot(L.dx, L.dz) / L.air), slope = clamp(Math.atan2(L.vy - L.G * s, vh) * 0.72, -0.8, 1.0); leap(aim, 0, u, 0, slope * (1 - ramp(u, 0.68, 0.98) * 0.8));
    } else { group.position.copy(L.to); const s = t - L.wait - L.air; leap(aim, 0, -1, ramp(s, 0, 0.09) * (1 - ramp(s, 0.1, L.land)), 0); }
    if (L.end != null && u > 0) group.rotation.y = L.yaw + angDiff(L.yaw, L.end) * ramp(t, L.wait + 0.3 * L.air, L.wait + L.air + 0.05);
    upNow.copy(upFrom).lerp(L.up, ramp(u, 0.2, 0.8)).normalize();
    const quick = u > 0 && u < 0.2 ? 24 : 16, d = damp(quick, dt); for (let i = 0; i < NC; i++) now[i] += (aim[i] - now[i]) * d;
    const floor = u < 0.3 ? L.y - group.position.y : u > 0.5 ? L.to.y - group.position.y : -9; for (const f of FOOT) now[f + 1] = Math.max(now[f + 1], floor);     // no paw below the ground it leaves or the one it reaches
    if (done) { leapT = null; from.set(now); k = 0; dur = INTO[state] ?? 0.45; shown = state; st = 0; yaw0 = null; }
  }
  /**
   * Once round somebody's legs, close along the shins and the calves with cheek, flank and tail, wider at the sides where the hands hang. who: the person's
   * group (or anything with position and rotation.y, same parent as the cat). Bring the cat within about a metre first. opts: turns = how far round (0.85),
   * side = 1 legs on its left, -1 on its right (default: the way it is heading). Returns the seconds it takes.
   */
  function rub(who, { turns = 0.85, side = 0, speed: v = 0.55 } = {}) {
    const c = who.position ?? who, yaw = who.rotation?.y ?? 0, dx = group.position.x - c.x, dz = group.position.z - c.z, a0 = Math.atan2(dx, dz), s = side || (Math.sin(group.rotation.y - a0) > 0 ? 1 : -1);
    rubT = { x: c.x, z: c.z, yaw, a0, a: 0, d0: 0, end: turns * Math.PI * 2, s, v, near: 0 }; rubT.d0 = Math.max(0, Math.hypot(dx, dz) - ring(rubT, 0)); shot = null; state = 'stand'; let t = 0; for (let a = 0; a < rubT.end; t += 0.02) a += onward(rubT, a) * 0.02; return t;
  }
  // its path, seen from the person: an oval, 0.37 m ahead of and behind the legs, 0.5 m at the sides; at first further out, at the end leaving
  const ring = (M, a) => { const q = M.a0 + M.s * a - M.yaw; return 1 / Math.hypot(Math.sin(q) / 0.5, Math.cos(q) / CAT.rub); };
  const radius = (M, a) => ring(M, a) + M.d0 * (1 - ramp(a, 0, 1.3)) + 0.2 * ramp(a, M.end - 0.7, M.end), onward = (M, a) => { const r = radius(M, a); return M.v / Math.hypot(r, (radius(M, a + 0.01) - r) / 0.01); };
  function circling(dt) {
    const M = rubT; M.a += onward(M, M.a) * dt; const a = M.a0 + M.s * M.a, q = radius(M, M.a), nx = M.x + Math.sin(a) * q, nz = M.z + Math.cos(a) * q, hx = nx - group.position.x, hz = nz - group.position.z, to = Math.hypot(hx, hz) > 1e-6 ? Math.atan2(hx, hz) : group.rotation.y;
    group.position.x = nx; group.position.z = nz; const d = angDiff(group.rotation.y, to); group.rotation.y += clamp(d * damp(11, dt), -4.5 * dt, 4.5 * dt);
    M.near = ramp(M.a, 0.4, 1.2) * (1 - ramp(M.a, M.end - 0.7, M.end)) * ramp(Math.abs(Math.cos(a - M.yaw)), 0.35, 0.8); if (M.a >= M.end) rubT = null; return M.v;
  }
  function rubbing(p) {
    const M = rubT, n = M.near, s = M.s, w = Math.sin(M.a * 3.2); p[C.hrz] -= 0.12 * s * n; p[C.crz] -= 0.1 * s * n; p[C.nry] += s * n * 0.12; p[C.krz] -= s * n * (0.34 + 0.12 * w); p[C.krx] -= n * (0.1 + 0.1 * w); p[C.nrx] += 0.2 * n; p[C.earLf] -= 0.25 * n; p[C.earRf] -= 0.25 * n; p[C.shut] = Math.max(p[C.shut], n * 0.85);
    for (let i = 0; i < TAIL; i++) p[C.ty0 + i * 2] += s * n * 0.09;
  }

  function update(dt, mps) {
    if (dt > 0) {
      T += dt; st += dt; const g = group.position; let v = mps;
      if (leapT) leaping(dt);
      else {
        if (rubT) v = circling(dt); if (walkT) v = stepping(dt); if (yaw0 === null) { yaw0 = group.rotation.y; x0 = g.x; z0 = g.z; }
        if (v === undefined) { const d = Math.hypot(g.x - x0, g.z - z0) / dt; v = d > 9 ? 0 : d; } let w = angDiff(yaw0, group.rotation.y); w = Math.abs(w) > 0.7 ? 0 : clamp(w / dt, -7, 7); const d = damp(14, dt); speed += (v - speed) * d; spin += (w - spin) * d; if (v < 0.02 && speed < 0.08) speed = 0;
        const going = speed > 0.08 || Math.abs(spin) > 0.7; if (going) shot = null; if (going && shown !== 'go') enter('go', shown === 'stand' ? 0.26 : 0.4); else if (!going && shown === 'go') { const c = state; enter(c, c === 'stand' ? 0.34 : INTO[c]); } pose(dt);
        upNow.lerp(upAim, damp(8, dt)).normalize();
      }
      yaw0 = group.rotation.y; x0 = g.x; z0 = g.z; life(dt); if (coin.visible && !coinIn) coinK = Math.min(1, coinK + dt / 0.16);
    }
    // stand square to the ground below (a bonnet slopes)
    _v.copy(upNow).applyAxisAngle(UP, -group.rotation.y); rig.quaternion.setFromUnitVectors(UP, _v); solve();
  }
  update(0); life(0); solve();
  return {
    group, mesh, coat: name, update, setState, play, jump, rub,
    get state() { return state; }, get busy() { return !!(leapT || rubT || walkT); }, get playing() { return !!shot; }, get speed() { return speed; },
    /** Look at a place in the world (Vector3, read every frame) or null. */ lookAt(v) { look = v; },
    /** The coin in its mouth; play('drop') lays it down CAT.coin ahead, setCoin(false) takes it away. */ setCoin(on) { coin.visible = !!on; coinIn = !!on; coinK = 0; solve(); }, get coin() { return coin.visible ? (coinIn ? 'mouth' : 'ground') : null; }, coinMesh: coin,
    /** The ground slopes here: its way up in the parent's space; null = level. */ setGround(up) { upAim.copy(up ?? UP); },
    /** The round about somebody's legs is over: they have walked off. */ stop() { rubT = null; },
    slowBlink() { blink = 0; slow = true; }, twitch() { twitch = 0; ear = rnd() < 0.5 ? 0 : 1; }, bones: Object.fromEntries(BONES.map((n, i) => [n, bones[i]])), gait: () => gaitOf(speed),
    dispose() { group.removeFromParent(); skeleton.dispose(); },
  };
}

const bowls = new Map();
/** The cat's bowl: createCatBowl(full) -> group with setFood(0..1). Its middle belongs CAT.bowl ahead of the cat, 28 cm across, 7 cm high. */
export function createCatBowl(full = 1) {
  const geo = (food) => { const key = food ? 'f' : 'e'; let g = bowls.get(key); if (g) return g; const m = new Mesher({ skinned: false }), BLUE = 0x3f8fd0;
    if (food) { m.tube([[0, 0.03, 0], [0, 0.0301, 0], [0, 0.044, 0], [0, 0.062, 0]], [0, 0.074, 0.076, 0], 0x9a5a34, 0, { seg: 10, up: [0, 0, 1], hard: [1] }); for (const [x, z, y] of [[0.03, 0.02, 0.054], [-0.034, 0.012, 0.053], [0.004, -0.036, 0.053], [-0.006, 0.042, 0.051]]) m.blob([x, y, z], 0.015, 0.01, 0.015, 0xc88045, 0, { seg: 5, rings: 2 }); }
    else lathe(m, [[0, 0], [0.098, 0.0001], [0.104, 0.012], [0.112, 0.066], [0.104, 0.071], [0.094, 0.066], [0.07, 0.028], [0, 0.026]], (i) => (i < 3 ? BLUE : i === 3 || i === 4 ? 0xf7f1e4 : 0x8fc3e8), { seg: 14, hard: [1, 3, 5] });
    bowls.set(key, (g = m.build())); return g; };
  const group = new THREE.Group(), pot = new THREE.Mesh(geo(false), vinylMat), food = new THREE.Mesh(geo(true), vinylMat); pot.castShadow = true; group.add(pot, food);
  group.setFood = (f) => { food.visible = f > 0.02; const s = clamp(f, 0, 1); food.scale.set(0.9 + 0.35 * s, 0.35 + 0.65 * s, 0.9 + 0.35 * s); food.position.y = 0.026 * (1 - (0.35 + 0.65 * s)); }; pot.scale.set(1.25, 1, 1.25); group.setFood(full); return group;
}
