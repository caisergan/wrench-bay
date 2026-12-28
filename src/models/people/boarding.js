// Getting into and out of a car. Everything is worked out in the car's own frame from what the car says about itself:
// doorSpot(side) and seatSpot(). L = the car's left (local +x). The person's group is moved by this; the feet are planted
// at places on the ground, the hand is on the handle while the door starts to move, the head ducks under the roof.
//
// The way in:  A = beside the handle, clear of the opening door  ->  B = in the opening  ->  the seat. The way out: back to A.
// A car's cabin is built for its own small driver (0.64 of a person): on the way through the door the person shrinks to
// that size, so nothing sticks out through the roof. A cab with its seat above 0.75 m has a step (a truck).
import * as THREE from 'three';
import { CH } from './rig.js';
import { SIT } from './acts.js';
import { clamp, lerp, ramp } from './util.js';
import { begin, posture } from './pose.js';
import { doorOf } from './doors.js';

export const FIT = 0.64;                                  // size of a person behind the wheel
export const TIME = { player: 0.45, other: 0.8, playerOut: 0.5, otherOut: 0.8, truck: 1.3 };
const TURN = 0.3;                                         // through a narrow opening: the share of the way in at which the body turns round the frame's edge
const DOOR_T = 0.18, CLEAR = 0.16;                        // the door takes this long (all models); how far the body keeps from its swinging edge
const _e = { x: 0, z: 0 }, _v = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
const pulse = (u, a, b, c, d) => ramp(u, a, b) * (1 - ramp(u, c, d));

/**
 * car: { group, doorSpot, seatSpot, setDoor?, setDriver?, dims? }; opts.spots = { doorSpot, seatSpot } instead of the car's own. opts: side 'L' | 'R'; time (seconds at the door);
 * onSeated(): in the seat, the car may drive off (the door falls shut meanwhile); onDone(); driver: colour for car.setDriver (false = leave it alone); hide = false: stay visible in the seat;
 * yaw: where to look after getting out (world, default away from the car).
 * open: 0..1: the door opens only this share of its full angle, because something stands beside the car (default 1).
 * post: { x, z }: something stands beside the door (a lift's post: its inner face at |x|, half its depth z, car's frame): out behind it.
 * to: { x, z } world: once out, run on to this place (still part of the ride).
 * The car may still roll or be lifted meanwhile: everything is worked out in its frame, the ground stays the ground.
 */
export function boarding(who, car, p, out, o, isPlayer, now) {
  const side = o.side === 'R' ? 'R' : 'L', q = side === 'L' ? 1 : -1, g = who.group, cg = car.group;
  cg.updateWorldMatrix(true, false);
  const inv = _m.copy(cg.matrixWorld).invert(); let cYaw = Math.atan2(cg.matrixWorld.elements[8], cg.matrixWorld.elements[10]);
  // a vehicle that does not say where its door and seat are (the models from before the remake): the usual place, from its size
  const at = o.spots || car, wide = (car.dims?.width ?? 1.28) / 2;
  const D = (at.doorSpot ? at.doorSpot(side, _d.clone()).applyMatrix4(inv) : new THREE.Vector3(q * (wide + 0.48), 0, -0.14));
  const S = (at.seatSpot ? at.seatSpot(_s.clone()).applyMatrix4(inv) : new THREE.Vector3(q * 0.27, 0.44, -0.04)); let floor = -cg.matrixWorld.elements[13];
  if (Math.sign(S.x) !== q && Math.abs(S.x) > 0.05) S.x = -S.x;                       // the other seat
  const K = o.spots ? null : doorOf(car), high = S.y - floor > 0.75, hull = K ? K.x - 0.015 : wide + 0.07;
  // the handle (it sinks with the body on a flat tyre), the hinge, and how far from the hinge the hand and the door's edge are
  const H = K ? { x: q * K.x, y: K.y + S.y - K.seatY, z: K.z } : { x: q * (hull + 0.015), y: S.y + (high ? 0.1 : 0.135), z: S.z - 0.03 };
  const hinge = K ? { x: q * K.hx, z: K.hz } : { x: q * (hull - 0.05), z: H.z + 0.44 }, ajar = clamp(o.open ?? 1, 0, 1), SWING = (K ? K.open : 1.05) * ajar, handR = hinge.z - H.z, handX = Math.abs(H.x - hinge.x), edgeR = K ? K.hz - K.rear : handR + 0.09;
  // A: beside the handle, out of the reach of the door's edge, clear of the rear wheel; B: in the opening
  const ax = Math.max(hull + 0.33, 0.95), clear = edgeR + CLEAR, dx = ax - Math.abs(hinge.x);
  const A = { x: q * ax, z: Math.min(H.z, D.z, hinge.z - Math.sqrt(Math.max(0, clear * clear - dx * dx)) + 0.24) - 0.24 }, bx = Math.min(Math.abs(D.x), hull + 0.26);
  const B = { x: q * bx, z: Math.min(D.z + 0.02, A.z + 0.33, hinge.z - (0.2 + (bx - Math.abs(hinge.x)) * Math.cos(SWING)) / Math.sin(SWING)) };       // 20 cm behind the open door
  // beside a lift's post: up to the handle through the gap between car and post, out again behind the post. G = the point in the narrow
  // opening (the door is only ajar) where the body turns round the rear edge of the frame, N = the corner to walk round.
  let G = null, N = null;
  if (o.post) {
    const lane = o.post.x - 0.16, back = -o.post.z - 0.2, rear = hinge.z - edgeR, tip = { x: Math.sin(SWING) * edgeR, z: edgeR * (1 - Math.cos(SWING)) }, l = Math.hypot(tip.x, tip.z) || 1, gx = tip.x / l, gz = tip.z / l + 1, m = Math.hypot(gx, gz);
    B.x = q * Math.min(Math.abs(B.x), lane);
    if (out) { A.x = q * Math.max(Math.abs(A.x), 1.12); A.z = Math.min(A.z, -o.post.z - 0.47); }
    else { const near = Math.min(Math.abs(A.x), lane), e = near - Math.abs(hinge.x); A.x = q * near; A.z = Math.min(H.z - 0.2, hinge.z - Math.sqrt(Math.max(0, clear * clear - e * e))); }
    if ((out ? B : A).z > back) N = { x: q * lane, z: back - 0.12 };
    const gr = Math.min(0.13, l * 0.2); G = { x: hinge.x + q * gr * gx / m, z: rear + gr * gz / m };
  }
  /** The handle's place (or `far` metres nearer to the edge) when the door is open by angle a. */
  const onDoor = (a, far = 0) => { const R1 = handR + far, c = Math.cos(a), sn = Math.sin(a); _e.x = hinge.x + q * (sn * R1 + c * handX); _e.z = hinge.z - c * R1 + sn * handX; return _e; };
  const swung = (k) => { k = clamp(k, 0, 1); return SWING * k * k * (3 - 2 * k); };
  const seatRoot = { x: S.x, y: S.y - 0.44 * FIT, z: S.z - SIT.feet * FIT }, foot = Math.max(S.y - 0.17, floor + 0.08), wheel = { x: S.x, y: S.y + 0.27, z: S.z + 0.2 };
  const step = { x: q * (hull + 0.05), y: floor + (S.y - floor) * 0.42, z: D.z + 0.04, yaw: 0 };
  const yawA = Math.atan2(-q, o.post ? Math.max(0.42, (H.z - A.z + 0.1) / Math.max(0.05, Math.abs(A.x - H.x))) : 0.42), yawOut = out && o.to ? Math.atan2(o.to.x - cg.matrixWorld.elements[12], o.to.z - cg.matrixWorld.elements[14]) - cYaw : Number.isFinite(o.yaw) ? Math.atan2(Math.sin(o.yaw - cYaw), Math.cos(o.yaw - cYaw)) : q * 1.35;
  const dur = (o.time ?? (out ? (isPlayer ? TIME.playerOut : TIME.otherOut) : isPlayer ? TIME.player : TIME.other)) * (high && !o.time ? TIME.truck : 1);

  // the door starts to move at this share of the time (sooner when there is little of it); nobody goes in before it is out of the way
  const hasty = !isPlayer && dur < 0.5, OPEN = isPlayer ? 0.15 : hasty ? 0.15 : 0.19, GO = hasty ? Math.max(0.46, OPEN + DOOR_T / dur - 0.03) : 0.46;
  // the walk up to the door, from wherever the person stands now
  const from = { x: 0, z: 0, yaw: 0 };
  let near = 0, via = null, first = 0;
  if (!out) {
    _v.setFromMatrixPosition((g.updateWorldMatrix(true, false), g.matrixWorld)).applyMatrix4(inv);
    from.x = _v.x; from.z = _v.z; from.yaw = g.rotation.y - cYaw;
    // standing before the nose or behind the tail: round the corner of the car, not through it
    if (Math.abs(from.x) < 0.95 && Math.abs(from.z) > 1.15) via = { x: q * 1.12, z: Math.sign(from.z) * Math.max(1.5, Math.abs(from.z) - 0.4) };
    if (N && Math.abs(from.x) > Math.abs(N.x) + 0.05) via = N;
    first = via ? Math.hypot(via.x - from.x, via.z - from.z) : 0;
    const d = first + Math.hypot(A.x - (via ?? from).x, A.z - (via ?? from).z); first /= d;
    near = d < (isPlayer ? 0.7 : 0.5) ? 0 : isPlayer ? Math.min(0.28, (d - 0.35) / 6.5) : d / 2.4;       // closer than that it is one step, done while the hand goes out
  }
  // ... and the way on after getting out
  let far = 0; const E = { x: 0, z: 0, yaw: 0 };
  if (out && o.to) { _v.set(o.to.x, 0, o.to.z).applyMatrix4(inv); E.x = _v.x; E.z = _v.z; const d = Math.hypot(E.x - A.x, E.z - A.z); far = d < 0.05 ? 0 : d / (isPlayer ? 5.5 : 2.6); E.yaw = Math.atan2(E.x - A.x, E.z - A.z); }
  const R = { x: 0, y: 0, z: 0, yaw: 0, k: 1 };           // the person's root in the car's frame
  const legX = p.legX, plant = (at, yaw, s, o2) => { const w = legX + 0.012; o2.x = at.x + s * w * Math.cos(yaw); o2.z = at.z - s * w * Math.sin(yaw); o2.y = floor; o2.yaw = yaw; return o2; };
  // where each foot stands: outer = the leg away from the car once inside (the left one on the left side)
  const F = { a: { o: {}, i: {} }, b: { o: {}, i: {} }, c: { o: {}, i: {} } }, yB = q * (o.post ? -0.3 : 0.25), yO = q * (o.post ? 0.2 : 0.9);       // beside a post the body does not turn (and bend) towards it
  if (out) { plant(A, yawOut, q, F.a.o); plant(A, yawOut, -q, F.a.i); plant(B, yO, q, F.b.o); plant(B, yO, -q, F.b.i); }
  else { plant(A, yawA, q, F.a.o); plant(A, yawA, -q, F.a.i); plant(B, yB * 0.4, q, F.b.o); plant(B, yB * 0.4, -q, F.b.i); }
  const F0 = { o: {}, i: {} };                                                         // where the feet are now
  if (near) { plant(A, yawA, q, F0.o); plant(A, yawA, -q, F0.i); }
  else if (!out) for (const [f, s] of [[F0.o, q], [F0.i, -q]]) {
    const c = s > 0 ? CH.fLx : CH.fRx, x = s * (legX + now[c]), z = now[c + 2], co = Math.cos(from.yaw), si = Math.sin(from.yaw);
    f.x = from.x + x * co + z * si; f.z = from.z - x * si + z * co; f.y = floor; f.yaw = from.yaw + s * now[c + 4];
  }
  Object.assign(F.c.o, { x: S.x + q * 0.055, y: foot, z: S.z + 0.27, yaw: 0 }); Object.assign(F.c.i, { x: S.x - q * 0.055, y: foot, z: S.z + 0.29, yaw: 0 });

  let u = 0, t = 0, opened = false, shut = false, finished = false, sat = false;
  const face = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  /** From b to the seat (k 0..1): straight, or round the frame's edge through G. */
  const inside = (b, seat, g, k) => (g === null ? lerp(b, seat, k) : (1 - k) * (1 - k) * b + k * (1 - k) * (g - (1 - TURN) * (1 - TURN) * b - TURN * TURN * seat) / (TURN * (1 - TURN)) + k * k * seat);
  function rootAt(w) {
    if (!out) {
      const ab = ramp(w, isPlayer ? 0.26 : 0.24, isPlayer ? 0.68 : 0.6), a0 = near ? 1 : ramp(w, 0, isPlayer ? 0.23 : 0.2), ax = lerp(from.x, A.x, a0), az = lerp(from.z, A.z, a0), bc = ramp(w, GO, 0.98), up = ramp(w, high ? 0.42 : 0.54, 0.96);
      R.x = inside(lerp(ax, B.x, ab), seatRoot.x, G && G.x, bc); R.z = inside(lerp(az, B.z, ab), seatRoot.z, G && G.z, bc); R.y = lerp(floor, seatRoot.y, up);
      R.yaw = face(face(near ? yawA : face(from.yaw, yawA, a0), yB, ramp(w, 0.24, 0.66)), 0, ramp(w, 0.6, 0.95)); R.k = lerp(1, FIT, G ? ramp(w, 0.4, 0.8) : ramp(w, 0.46, 0.94));
    } else {
      const cb = ramp(w, 0.04, 0.62), ba = ramp(w, 0.5, 0.88), dn = ramp(w, 0.06, high ? 0.66 : 0.56);
      R.x = inside(B.x, seatRoot.x, G && G.x, 1 - cb); R.z = inside(B.z, seatRoot.z, G && G.z, 1 - cb);
      if (N) { const k = ba * 2; R.x = k < 1 ? lerp(R.x, N.x, k) : lerp(N.x, A.x, k - 1); R.z = k < 1 ? lerp(R.z, N.z, k) : lerp(N.z, A.z, k - 1); } else { R.x = lerp(R.x, A.x, ba); R.z = lerp(R.z, A.z, ba); } R.y = lerp(seatRoot.y, floor, dn);
      R.yaw = face(yO * ramp(w, 0.08, 0.48), yawOut, ramp(w, 0.6, 1)); R.k = lerp(FIT, 1, G ? ramp(w, 0.24, 0.72) : ramp(w, 0.08, 0.6));
    }
  }
  /** The car has moved or is on its way up: its ground is somewhere else in its own frame now. */
  function follow() {
    cg.updateWorldMatrix(true, false);
    const e = cg.matrixWorld.elements, f = -e[13], d = f - floor;
    cYaw = Math.atan2(e[8], e[10]);
    if (Math.abs(d) < 1e-5) return;
    floor = f; step.y = floor + (S.y - floor) * 0.42;
    for (const q of [F.a.o, F.a.i, F.b.o, F.b.i, F0.o, F0.i]) q.y = floor;
  }
  function put() {
    _v.set(R.x, R.y, R.z).applyMatrix4(cg.matrixWorld);
    if (g.parent) g.parent.worldToLocal(_v);
    g.position.copy(_v); g.rotation.y = cYaw + R.yaw; g.scale.setScalar(R.k);
  }
  /** Car frame -> person space. */
  const local = (x, y, z) => { const c = Math.cos(R.yaw), s = Math.sin(R.yaw), dx = x - R.x, dz = z - R.z; return _v.set((dx * c - dz * s) / R.k, (y - R.y) / R.k, (dx * s + dz * c) / R.k); };
  function setFoot(P, s, f, lift, pitch) {
    const c = s > 0 ? CH.fLx : CH.fRx, l = local(f.x, f.y, f.z);
    P[c] = s * l.x - legX; P[c + 1] = Math.max(l.y + lift, (0 + floor - R.y) / R.k); P[c + 2] = l.z; P[c + 3] = pitch; P[c + 4] = clamp(s * Math.atan2(Math.sin(f.yaw - R.yaw), Math.cos(f.yaw - R.yaw)), -0.7, 1);
  }
  const m = {}, mixFoot = (a, b, k) => { m.x = lerp(a.x, b.x, k); m.y = lerp(a.y, b.y, k); m.z = lerp(a.z, b.z, k); m.yaw = lerp(a.yaw, b.yaw, k); return m; };
  const n = {}, swing = (a, b, k, h) => { mixFoot(a, b, ramp(k, 0.07, 0.93)); m.y += h * Math.sin(Math.PI * k); return Object.assign(n, m); };

  const shutDoor = () => { if (!shut) { shut = true; car.setDoor?.(side, false); } };
  const ride = {
    total: near + dur + far, k: 0, feet: near ? -1 : 1, over: false,
    /** Seconds from the call until the door starts to move. */ door: near + (out ? 0 : dur * OPEN),
    move(dt) {
      t += dt; u = clamp((t - near) / dur, 0, 1);
      follow();
      if (far && t > dur && !finished) {                                   // out and on the way
        const k = clamp((t - dur) / far, 0, 1);
        shutDoor(); ride.k = 0; ride.feet = -1; rootAt(1);
        R.x = lerp(A.x, E.x, k); R.z = lerp(A.z, E.z, k); R.yaw = face(yawOut, E.yaw, ramp(k, 0, 0.5)); put();
        if (k >= 1) { finished = true; ride.over = true; g.scale.setScalar(1); o.onDone?.(); }
        return Math.hypot(E.x - A.x, E.z - A.z) / far;
      }
      if (t < near) {                                                      // still walking up to the door
        const k = t / near, one = k < first, a = via && !one ? via : from, b = one ? via : A, j = one ? k / first : (k - first) / (1 - first), dx = b.x - a.x, dz = b.z - a.z, yw = Math.atan2(dx, dz);
        R.x = a.x + dx * j; R.z = a.z + dz * j; R.y = floor; R.k = 1; R.yaw = face(via ? face(R.yaw, yw, Math.min(1, dt * 16)) : face(from.yaw, yw, ramp(k, 0, 0.35)), yawA, ramp(k, 0.6, 1));
        ride.k = 0; put();
        return Math.hypot(dx, dz) / Math.max(1e-3, near * (one ? first : 1 - first));
      }
      if (out) ride.feet = -1;
      ride.k = out ? 1 - ramp(u, 0.86, 1) : ramp(u, 0, 0.18);
      if (!opened && u >= (out ? 0 : OPEN)) { opened = true; car.setDoor?.(side, ajar); if (out && o.driver !== false) car.setDriver?.(null); }
      if (out && u >= 0.74) shutDoor();
      if (!out && !sat && u >= 0.88) { sat = true; car.setDoor?.(side, false); o.onSeated?.(); }
      rootAt(u); put();
      if (u >= 1 && !finished && !far) {
        finished = true; ride.over = true;
        if (!out) {
          car.setDoor?.(side, false);
          if (o.driver !== false) car.setDriver?.(Number.isFinite(o.driver) ? o.driver : who.look.outfitColor ?? who.look.shirt);
          if (o.hide !== false) g.visible = false;
        }
        if (o.hide !== false || out) { g.scale.setScalar(1); if (!out) { _v.setFromMatrixPosition(cg.matrixWorld); if (g.parent) g.parent.worldToLocal(_v); g.position.set(_v.x, 0, _v.z); } }
        else ride.over = false;
        o.onDone?.();
      }
      return 0;
    },
    /** The whole body at this moment, into pose array P (it starts as standing at rest). */
    pose(r, P) {
      begin(P, 1, p);
      const sitK = out ? 1 - ramp(u, 0.08, 0.6) : ramp(u, 0.52, 0.95), duck = out ? pulse(u, 0.0, 0.16, 0.24, 0.62) : pulse(u, 0.3, 0.6, 0.72, 0.98);
      P[CH.headRx] = -0.05; P[CH.hipY] = -0.015;
      if (!out && u < 0.64) {                                               // beside the handle: bent as far as it asks
        const k = 1 - ramp(u, 0.3, 0.64), save = [P[CH.hipY], P[CH.hipRx], P[CH.spRx], P[CH.hipZ], P[CH.headRx]], pull = ramp(u, OPEN, OPEN + 0.2);
        posture(Math.max(0.46, H.y - floor + 0.02));
        const ch = [CH.hipY, CH.hipRx, CH.spRx, CH.hipZ, CH.headRx];
        for (let i = 0; i < 5; i++) P[ch[i]] = lerp(save[i], P[ch[i]], k);
        P[CH.hipZ] -= 0.07 * pull * k; P[CH.spRx] -= 0.16 * pull * k; P[CH.spRy] = -q * 0.25 * pull * k;
      }
      P[CH.hipY] = lerp(P[CH.hipY], SIT.hips - p.hipY, sitK); P[CH.hipZ] = lerp(P[CH.hipZ], SIT.feet, sitK);
      P[CH.hipRx] += (-0.12 - P[CH.hipRx]) * sitK + 0.3 * duck; P[CH.spRx] += (0.08 - P[CH.spRx]) * sitK + 0.5 * duck; P[CH.headRx] += 0.1 * duck;
      P[CH.spRz] -= q * (o.post ? -0.1 : 0.2) * duck; P[CH.hipRz] = -q * 0.08 * duck;
      // feet
      const fo = q, fi = -q;
      if (!out) {
        const s1 = ramp(u, 0.26, 0.48), s2 = ramp(u, 0.72, 0.98);
        const a = s2 > 0 ? swing(F.b.o, F.c.o, s2, 0.1) : swing(F0.o, F.b.o, s1, 0.05); setFoot(P, fo, a, 0, 0.35 * Math.sin(Math.PI * (s2 || s1)));
        const i0 = near ? 1 : ramp(u, 0, 0.19), i1 = ramp(u, high ? 0.34 : 0.46, high ? 0.5 : 0.74), i2 = high ? ramp(u, 0.68, 0.9) : 0;
        const b = i1 <= 0 ? swing(F0.i, F.a.i, i0, 0.04) : high ? (i2 > 0 ? swing(step, F.c.i, i2, 0.06) : swing(F.a.i, step, i1, 0.08)) : swing(F.a.i, F.c.i, i1, 0.16); setFoot(P, fi, b, 0, 0.3 * Math.sin(Math.PI * (i2 || i1)));
      } else {
        const s1 = ramp(u, 0.08, 0.36), s2 = ramp(u, 0.6, 0.8), i0 = high ? ramp(u, 0.2, 0.42) : 0, i1 = ramp(u, high ? 0.5 : 0.3, high ? 0.7 : 0.56), i2 = ramp(u, 0.74, 0.94);
        const a = s2 > 0 ? swing(F.b.o, F.a.o, s2, 0.05) : swing(F.c.o, F.b.o, s1, 0.08); setFoot(P, fo, a, 0, 0.25 * Math.sin(Math.PI * (s2 || s1)));
        const b = i2 > 0 ? swing(F.b.i, F.a.i, i2, 0.05) : high && i1 <= 0 ? swing(F.c.i, step, i0, 0.06) : swing(high ? step : F.c.i, F.b.i, i1, 0.1); setFoot(P, fi, b, 0, 0.25 * Math.sin(Math.PI * (i2 || i1 || i0)));
      }
      // hands: the one next to the hinge works the door, later both go to the wheel
      const near1 = q > 0 ? r.reachL : r.reachR, both = out ? 1 - ramp(u, 0.02, 0.14) : ramp(u, 0.7, 0.95);
      if (!out) {
        const w = ramp(u, 0, 0.12) * (1 - ramp(u, 0.36, 0.48)), e = onDoor(Math.min(swung((u - OPEN) * dur / DOOR_T), 0.62)), l = local(e.x, H.y, e.z);
        near1.to(w, l.x, l.y, l.z, -q * 0.9, 0.35, 0, 0, -0.15, 1, q * 0.8, -0.7, -0.1);
        if (high) { const l2 = local(q * hull, S.y + 0.42, D.z + 0.26), w2 = pulse(u, 0.34, 0.46, 0.68, 0.8); near1.to(w2, l2.x, l2.y, l2.z, 0, 1, 0, 0, 0, 1, q, -0.3, -0.3); }
      } else {
        const l0 = local(q * (hull - 0.05), S.y + (high ? 0.42 : 0.2), D.z + 0.24), w0 = pulse(u, 0.1, 0.2, 0.36, 0.5); near1.to(w0, l0.x, l0.y, l0.z, 0, 1, 0, -q * 0.3, 0, 1, q, -0.4, -0.2);
        // a push at the door's edge while stepping back
        const e = onDoor(swung(1 - (u - 0.74) * dur / DOOR_T), 0.04), l = local(e.x, H.y + 0.03, e.z), w = pulse(u, 0.6, 0.72, 0.82, 0.94);
        near1.to(w, l.x, l.y, l.z, 0, 1, 0, -q * 0.5, 0.2, 1, q, -0.6, 0);
      }
      if (both > 0) for (const s of [1, -1]) { const l = local(wheel.x + s * 0.085, wheel.y, wheel.z); (s > 0 ? r.reachL : r.reachR).to(both, l.x, l.y, l.z, -s * 0.8, 0.5, 0.2, 0, -0.3, 1, s, -0.7, -0.2); }
    },
    cancel() { if (opened) car.setDoor?.(side, false); g.scale.setScalar(1); g.visible = true; _v.setFromMatrixPosition(cg.matrixWorld); if (g.parent) g.parent.worldToLocal(_v); g.position.y = _v.y + floor; },
  };
  if (out) { g.visible = true; rootAt(0); put(); ride.k = 1; } else R.yaw = from.yaw;
  return ride;
}
