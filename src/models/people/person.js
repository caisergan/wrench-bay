// createCharacter: one skinned mesh on the rig, the layers of its animation, tools, paint suit, face.
import * as THREE from 'three';
import { figure } from '../sleep.js';
import { DEFAULT_LOOK, buildOf, fullLook, hatGeometry, personGeometry, vinylMat } from './geometry.js';
import { createBones } from './skeleton.js';
import { CH, NCH, REST, Reach, Rig } from './rig.js';
import { duty, gait, period, stepScale } from './gait.js';
import { FIDGETS, FIDGET_LIST, ONE_SHOTS, SUIT_UP, envelope, sample } from './clips.js';
import { ACTS, SIT, akimbo, sitPose } from './acts.js';
import { GRIPS } from './grips.js';
import { CONTACT } from './shots.js';
import { begin, blend } from './pose.js';
import { boarding } from './boarding.js';
import { MOVES } from './moves.js';
import { NOZZLE, TIPS, toolGeometry, toolMesh } from './tools.js';
import { angDiff, clamp, damp, lerp, ramp, smooth } from './util.js';

const ANCHOR_Y = 0.95, ANCHOR_Z = 0.4, NO = {};
/** Every pose stays inside this ball (arms up in a jump, legs out on a sofa), so nobody is culled at the screen edge. */
const BOUNDS = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0.05), 1.2);
const BOX = new THREE.Box3(new THREE.Vector3(-0.45, 0, -0.45), new THREE.Vector3(0.45, 1.65, 0.6));
// the shadow pass draws the coarse index of the same vertices
function shadowOn(r, o, c, s, g) { if (g.userData.shadowIndex) { g.userData.fullIndex = g.index; g.index = g.userData.shadowIndex; } }
function shadowOff(r, o, c, s, g) { if (g.userData.fullIndex) g.index = g.userData.fullIndex; }

// what an action puts into the hands: [side, tool, colour]; side W: the tool stands in the work itself (rig.place)
const RED = 0xe5484d, BLACK = 0x2b3036;
const PROPS = {
  wrench: [['R', 'wrench']], spray: [['R', 'gun']], polish: [['R', 'cloth']], eat: [['R', 'food']], phone: [['R', 'phone']], radio: [['R', 'radio']],
  tyre: [['W', 'cross']], drain: [['R', 'wrench']], pour: [['R', 'can']], battery: [['R', 'clamp', RED], ['L', 'clamp', BLACK]], engine: [['R', 'wrench']], sand: [['R', 'block']], touchUp: [['R', 'brush'], ['L', 'pot']],
  sip: [['R', 'cup']], cone: [['R', 'cone']], bag: [['R', 'bag']], case: [['R', 'case']], readPhone: [['R', 'phone']], shakeCan: [['R', 'aerosol']], fishWait: [['R', 'rod']], fishBite: [['R', 'rod']], fishPull: [['R', 'rod']], fishShow: [['R', 'rod']],
  feedCat: [['R', 'bowl']], holdUp: [['R', 'trophy']], wipeTable: [['R', 'cloth']],
};
const NONE = [], GOLD_WRENCH = [['R', 'wrench', 1]];
/** Seconds an action takes to fade in; crouching down takes longer than lifting a hand. */
const SLOW = { tyre: 0.42, petCat: 0.45, feedCat: 0.45, drain: 0.36, engine: 0.36, battery: 0.36, sand: 0.34, touchUp: 0.36, pour: 0.34, attention: 0.32, holdUp: 0.3, wipeTable: 0.34, fuel: 0.34, fishBite: 0.16, fishPull: 0.2 };
/** Below this height (m) one-shots that take an opts.height take 1.35 times as long. */
export const LOW = 0.5;
const SHOTS = { ...ONE_SHOTS, ...FIDGETS, ...CONTACT };
export const ACTIVITIES = Object.keys(ACTS);
export const ONE_SHOT_NAMES = Object.keys(SHOTS);

// where the right hand is while it holds the sandwich / the old API's phone: used to lay those props in the hand
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _w = new THREE.Vector3();
const FOOD_Q = new THREE.Quaternion(), FOOD_P = new THREE.Vector3();
{
  const z = new THREE.Vector3(0, -0.25, 1).normalize(), y = new THREE.Vector3(-0.75, -0.6, 0); y.addScaledVector(z, -y.dot(z)).normalize();
  FOOD_Q.setFromRotationMatrix(_m.makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)).invert();
  FOOD_P.set(0.075, 0.016, 0.0).applyQuaternion(FOOD_Q);
}

const SUIT_H = 1.66, SUIT_ON = 0.9, SUIT_OFF = 0.65;                      // metres to wipe over, seconds
const suitCover = (k) => (k < 0.4 ? 0.37 * smooth(k / 0.4) : k < 0.7 ? 0.37 + 0.22 * smooth((k - 0.4) / 0.3) : 0.59 + 0.41 * smooth((k - 0.7) / 0.3));

/** Damped spring towards target in sub-steps (stable at any dt). s = [position, velocity]. */
function spring(s, target, k, c, dt) {
  for (let left = Math.min(dt, 0.5); left > 1e-6;) { const h = Math.min(left, 1 / 60); s[1] += ((target - s[0]) * k - s[1] * c) * h; s[0] += s[1] * h; left -= h; }
}

/** opts.outfits: this character changes clothes (setSuit); its mesh gets the clipping material up front. */
export function createCharacter(look = {}, opts = {}) {
  const l = fullLook(look), p = buildOf(l);
  const group = figure(new THREE.Group(), 5);          // (a tall pile in the arms)
  const { root, bones, skeleton } = createBones(p);
  const rig = new Rig(p, bones), P = new Float32Array(NCH);
  let bareGeo = personGeometry(l, p);
  const skin = (geo, mat) => {
    const m = new THREE.SkinnedMesh(geo, mat);
    m.castShadow = true; m.bind(skeleton, new THREE.Matrix4()); m.boundingSphere = BOUNDS; m.boundingBox = BOX;
    m.onBeforeShadow = shadowOn; m.onAfterShadow = shadowOff;
    return m;
  };
  const body = skin(bareGeo, vinylMat);
  group.add(root, body);
  group.addEventListener('removed', () => skeleton.dispose());             // frees the bone texture; made anew if shown again
  const carryAnchor = new THREE.Object3D();
  carryAnchor.position.set(0, ANCHOR_Y, ANCHOR_Z);
  group.add(carryAnchor);

  // ---- hands: sockets at the palms, tools made when first used
  const socket = (hand, s) => { const o = new THREE.Object3D(); o.position.set(-s * 0.012, -p.palm, 0); hand.add(o); return o; };
  const sockets = { handR: socket(bones.handR, -1), handL: socket(bones.handL, 1) };
  const tools = [];                                                         // { side, kind, mesh, show, now }
  let sprayHex = 0xcccccc, golden = 0;
  const hexOf = (kind, hex) => (kind === 'gun' ? sprayHex : kind === 'wrench' ? hex || golden : hex);
  function tool(side, kind, hex = 0) {
    for (let i = 0; i < tools.length; i++) { const t = tools[i]; if (t.kind !== kind || t.side !== side) continue; if (t.hex !== hex) { t.hex = hex; t.mesh.geometry = toolGeometry(kind, hexOf(kind, hex)); } return t; }
    const mesh = toolMesh(kind, hexOf(kind, hex)), t = { side, kind, hex, mesh, show: 0, now: 0, size: -1 };
    if (kind === 'food') { mesh.quaternion.copy(FOOD_Q); mesh.position.copy(FOOD_P); }
    mesh.visible = false;
    (side === 'W' ? root : side === 'L' ? sockets.handL : sockets.handR).add(mesh);
    tools.push(t);
    return t;
  }
  // The old rig's "arm": gameplay hangs a phone on sprayTip.parent at (0, -0.47, 0.06) and turns its rotation.x / z every
  // frame. Here it is a fixed frame in the palm; the written rotation is read back as "how far is the phone up".
  const armProxy = new THREE.Object3D();
  armProxy.matrixAutoUpdate = false;
  armProxy.matrix.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0)).setPosition(-0.03, -0.47, 0);
  sockets.handR.add(armProxy);
  const sprayTip = new THREE.Object3D();                                    // +z = where the gun points
  _m.makeRotationX(Math.PI / 2).setPosition(NOZZLE[0], NOZZLE[1], NOZZLE[2]).premultiply(new THREE.Matrix4().copy(armProxy.matrix).invert()).decompose(sprayTip.position, sprayTip.quaternion, sprayTip.scale);
  armProxy.add(sprayTip);
  const polishTip = new THREE.Object3D(); polishTip.position.set(0.06, -0.01, 0); sockets.handR.add(polishTip);

  // ---- state
  const seed = Math.random();
  let t = seed * 50, phase = Math.random(), v = 0, vWas = 0, yawWas = null, yawRate = 0, px = NaN, pz = NaN;
  let carry = 0, carryT = 0, carryOn = false, grip = GRIPS.under, gripW, heavy = 0, heavyOn = 0, sit = 0, sitOn = false, away = 0, stood = false, wG = 0, turn = 0;
  let sprayOn = false, polishOn = false, workOn = false, eatOn = false, waveOn = false;
  let named = null, namedO = NO, poke = 0, ride = null;
  // the actions that are visible right now, oldest first; the newest covers the others once it is fully in
  const layers = [], spare = [];
  const lean = [0, 0], roll = [0, 0];
  let shot = null, shotT = 0, shotRate = 1, shotO = NO, shotOne = false, fid = null, fidT = 0, fidNext = 2 + Math.random() * 7, side = 0, sideGoal = 0, sideNext = Math.random() * 4;
  const load = new THREE.Vector3(), base = new Float32Array(NCH), Q = new Float32Array(NCH), rl = new Reach(), rr = new Reach(), bl = new Reach(), br = new Reach();
  const ctx = { legs: 1, free: 1, sit: false, h: null, o: NO, one: false, dir: null }, dirBuf = { yaw: 0, pitch: 0 };
  let blinkT = 1 + Math.random() * 3, mood = 'neutral', happy = 0, angry = 0, feel = 0, feelGoal = 0, lookOn = false, lookW = 0, eyeShown = 1, moodShown = 9;
  const lookAtP = new THREE.Vector3();
  const pokeAct = l.role === 'towdriver' ? 'radio' : 'phone', ref = l.role === 'player' ? 4.8 : 2.4;

  // ---- paint suit
  let clip = null, alt = null, altLook = null, suitK = 0, suitGoal = 0, suitShown = -1, cap = 0, capMesh = null, bald = null;
  function clipMats() {
    if (clip) return clip;
    const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e4), below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
    const mat = (pl) => { const m = vinylMat.clone(); m.clippingPlanes = [pl]; return m; };
    clip = { above, below, base: mat(above), alt: mat(below) };
    body.material = clip.base;
    return clip;
  }
  if (opts.outfits) clipMats();
  function ensureSuit(sl) {
    if (alt && altLook && Object.keys(sl).every((k) => altLook[k] === sl[k])) return;
    altLook = { ...sl };
    const geo = personGeometry({ ...DEFAULT_LOOK, ...sl }, p);
    if (alt) alt.geometry = geo; else { alt = skin(geo, clipMats().alt); alt.visible = false; group.add(alt); }
    if (!capMesh && l.hat !== 'none') {                                     // the hat comes off by itself first
      bald = personGeometry({ ...l, hat: 'none' }, p);
      capMesh = new THREE.Mesh(hatGeometry(l, p), vinylMat);
      capMesh.visible = false; capMesh.castShadow = true;
      bones.head.add(capMesh);
    }
    suitShown = -1;
  }
  function applySuit() {
    if (!alt) return;
    if (capMesh) {
      body.geometry = cap > 0 ? bald : bareGeo;
      capMesh.visible = cap > 0 && cap < 1;
      if (capMesh.visible) { const e = smooth(cap); const k = Math.max(0.001, 1 - e * e); capMesh.scale.setScalar(k); capMesh.position.y = 0.3 * Math.sin(e * Math.PI / 2) + (1 - k) * p.headH * 2; capMesh.rotation.y = e * 1.4; }
    }
    if (suitK === suitShown && (suitK === 0 || suitK === 1)) return;
    suitShown = suitK;
    body.visible = suitK < 1; alt.visible = suitK > 0;
    if (suitK > 0 && suitK < 1) {
      group.getWorldPosition(_w);
      const h = _w.y + P[CH.hop] + suitCover(suitK) * SUIT_H * (p.top / 1.45);
      clip.above.constant = -h; clip.below.constant = h;
    } else { clip.above.constant = 1e4; clip.below.constant = 1e4; }
  }

  // ---- the cap in the hand and in the air (capToss): c = rig.cap, k 0 on the head .. 1 where the movement says
  let freeCap = null;
  function flyCap(c) {
    if (!c || l.hat === 'none' || suitK > 0) { if (freeCap?.visible) { freeCap.visible = false; body.geometry = bareGeo; } return; }
    if (!freeCap) { bald ??= personGeometry({ ...l, hat: 'none' }, p); freeCap = new THREE.Mesh(hatGeometry(l, p), vinylMat); freeCap.castShadow = true; group.add(freeCap); }
    if (!freeCap.visible || body.geometry !== bald) { freeCap.visible = true; body.geometry = bald; }
    bones.head.updateWorldMatrix(true, false);
    _m.copy(group.matrixWorld).invert().multiply(bones.head.matrixWorld).decompose(_v, _q, _w);                  // the head, seen from the group
    freeCap.rotation.set(c.rx, c.ry, c.rz, 'YXZ'); freeCap.quaternion.slerpQuaternions(_q, _q2.copy(freeCap.quaternion), c.k);
    const mid = p.headH * 1.75; _w.set(0, mid, 0).applyQuaternion(_q).add(_v);                                     // it turns about its own middle
    _v.set(c.x, c.y, c.z).sub(_w).multiplyScalar(c.k).add(_w); freeCap.position.copy(_v).sub(_w.set(0, mid, 0).applyQuaternion(freeCap.quaternion));
  }

  // ---- actions
  /** Let action `name` be the one on top (null: none), whatever is going on at the moment. */
  function want(name, o) {
    const top = layers[layers.length - 1];
    if (name === null) { for (const l of layers) l.on = false; return; }
    if (top && top.name === name) { top.on = true; top.o = o; return; }
    if (layers.length > 3) { rig.bridge(0.2); while (layers.length > 1) spare.push(layers.shift()); }        // somebody plays the piano on it
    let T = 0; for (const l of layers) if (l.name === name) T = l.T;
    const l = spare.pop() || { name: '', w: 0, T: 0, o: NO, on: true, h: null, eff: 0, feel: 0, props: NONE, fn: null, slow: 0, placed: false, place: { x: 0, y: 0, z: 0, turn: 0 } };
    l.name = name; l.w = 0; l.T = T; l.o = o; l.on = true; l.h = null; l.props = PROPS[name] || NONE; l.fn = ACTS[name]; l.slow = SLOW[name] || 0; l.placed = l.props.length > 0 && l.props[0][0] === 'W';
    layers.push(l);
  }
  function stepLayers(dt) {
    let busy = 0;
    if (!layers.length) return 0;
    if (layers.length === 1 && layers[0].on && layers[0].w >= 1 && layers[0].h === null && !Number.isFinite(layers[0].o.height)) { layers[0].T += dt; return 1; }      // the usual case
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i], top = i === layers.length - 1;
      if (l.on && top) { if (l.w < 1) l.w = Math.min(1, l.w + dt / (l.slow || 0.26)); } else if (!l.on) l.w = Math.max(0, l.w - dt / (l.slow ? 0.42 : 0.24));
      l.T += dt;
      const h = Number.isFinite(l.o.height) ? l.o.height : null;
      l.h = h === null ? null : l.h === null ? h : l.h + (h - l.h) * damp(9, dt);
      if (l.w > busy) busy = l.w;
    }
    // fully covered or faded out: gone
    for (let i = layers.length - 1; i > 0; i--) if (layers[i].on && layers[i].w >= 1) { for (let k = 0; k < i; k++) spare.push(layers[k]); layers.splice(0, i); break; }
    for (let i = layers.length - 1; i >= 0; i--) if (!layers[i].on && layers[i].w <= 0) { spare.push(layers[i]); layers.splice(i, 1); }
    return smooth(busy);
  }
  /** Write action l into pose array q; its hands go into the rig's own pulls. */
  function act(l, q) {
    rig.pose = q; rig.feel = 0; ctx.h = l.h; ctx.o = l.o;
    begin(q, ctx.legs, p);
    l.fn(rig, l.T, ctx);
    l.feel = rig.feel;
    if (l.placed) { const a = l.place, b = rig.place; a.x = b.x; a.y = b.y; a.z = b.z; a.turn = b.turn; }
  }
  /** All visible actions into P, each over the ones before it. */
  function actions() {
    if (!layers.length) return;
    if (layers.length === 1 && layers[0].w >= 1) { act(layers[0], P); layers[0].eff = 1; return; }
    base.set(P); bl.copy(rig.reachL); br.copy(rig.reachR);                     // every action starts from the same body
    rl.copy(bl); rr.copy(br);
    for (const l of layers) {
      Q.set(base); rig.reachL.copy(bl); rig.reachR.copy(br);
      act(l, Q);
      blend(P, rl, rr, Q, rig.reachL, rig.reachR, smooth(l.w), ctx.legs);
      l.eff = smooth(l.w);
    }
    for (let i = layers.length - 1, k = 1; i >= 0; i--) { const e = layers[i].eff; layers[i].eff = e * k; k *= 1 - e; }
    rig.reachL.copy(rl); rig.reachR.copy(rr);
  }
  /** The one-shot over everything else. */
  function oneShot(dt) {
    shotT += dt * shotRate;
    if (shotT >= shot.dur) { shot = null; return; }
    if (!shot.fn) {
      const e = envelope(shot, shotT);
      sample(shot, shotT, P, e, 1 - carry * 0.85, ctx.legs);
      if (shot.arms) { const f = 1 - e * (1 - carry); rig.reachL.wq = rig.reachL.w *= f; rig.reachR.wq = rig.reachR.w *= f; }
      feelGoal += (shot.feel - feelGoal) * (shot.feel ? e : 0);
      return;
    }
    const e = ramp(shotT, 0, shot.in) * (1 - ramp(shotT, shot.dur - shot.out, shot.dur));
    Q.set(P); rl.copy(rig.reachL); rr.copy(rig.reachR);
    rig.pose = Q; rig.feel = 0; ctx.h = Number.isFinite(shotO.height) ? shotO.height : null; ctx.o = shotO; ctx.one = shotOne; ctx.dir = null;
    if (shotO.at) {                                                          // a point in the world, seen from the shoulders
      const dx = shotO.at.x - group.position.x, dz = shotO.at.z - group.position.z;
      dirBuf.yaw = angDiff(group.rotation.y, Math.atan2(dx, dz)); dirBuf.pitch = Math.atan2(shotO.at.y - group.position.y - p.shY, Math.hypot(dx, dz)); ctx.dir = dirBuf;
    }
    begin(Q, ctx.legs, p);
    shot.fn(rig, shotT, ctx);
    blend(P, rl, rr, Q, rig.reachL, rig.reachR, e, ctx.legs);
    rig.reachL.copy(rl); rig.reachR.copy(rr);
    rig.load.multiplyScalar(e);
    feelGoal += (rig.feel - feelGoal) * (rig.feel ? e : 0);
  }
  /** Tools grow into the hand and out of it with their action. */
  function props() {
    const nt = tools.length;
    for (let i = 0; i < nt; i++) tools[i].show = 0;
    for (let i = 0; i < layers.length; i++) {
      const l = layers[i];
      if (l.o.prop === false || l.eff < 0.02) continue;
      const list = l.o.prop === 'goldWrench' ? GOLD_WRENCH : l.props;
      for (let j = 0; j < list.length; j++) {
        const kind = list[j][1], t = tool(list[j][0], kind, list[j][2] || 0);
        t.show += l.eff;
        if (l.placed) { t.mesh.position.set(l.place.x, l.place.y, l.place.z); t.mesh.rotation.z = l.place.turn; }
        if (kind === 'food') t.now = 1 - 0.1 * (Math.floor(l.T / 2.3 + 0.62) % 6);
      }
    }
    for (let i = 0; i < tools.length; i++) {
      const t = tools[i], k = ramp(t.show, 0.3, 0.62) * (t.now || 1);
      if (k === t.size) continue;
      t.size = k; t.mesh.visible = k > 0.02; if (k > 0.02) t.mesh.scale.setScalar(k);
    }
  }

  // ---- one frame
  function update(dt, speed01 = 0, mps) {
    if (!(dt > 0)) dt = 0;
    t += dt; if (t > 1e4) t -= 1e4;
    if (ride) { mps = ride.move(dt); speed01 = 0; if (ride.over) ride = null; }              // getting in or out of a car: it moves us
    // how fast are we really going? Today's callers cap speed01 at 1: a group that visibly moves faster tells us so
    let s = Number.isFinite(speed01) ? Math.max(0, Math.min(1.3, speed01)) : 0, want01 = s * ref;
    const gx = group.position.x, gz = group.position.z, yawNow = group.rotation.y;
    if (Number.isFinite(mps)) want01 = Math.max(0, mps);
    else if (s >= 0.98 && dt > 0 && px === px) { const m = Math.hypot(gx - px, gz - pz) / dt; if (m > want01 && m < want01 * 2.4) want01 = m; }
    // sitting down and getting up: how far the root went meanwhile, along where we look
    const ahead = (sitOn && sit < 1 || away > 0 || sit > 0) && px === px ? (gx - px) * Math.sin(yawNow) + (gz - pz) * Math.cos(yawNow) : 0;
    if (Math.abs(ahead) > 0.6) away = 0;                                                     // put somewhere else
    else if (sitOn && sit < 1) away = clamp(away - ahead, 0, 0.6);
    else if (!sitOn && away > 0) { const go = Math.max(0, ahead) * (sit > 0 ? 1 : 0.5); away = Math.max(0, away - go); if (sit === 0) want01 *= 0.5; }
    px = gx; pz = gz;
    if (dt > 0) {
      v += (want01 - v) * damp(16, dt);
      if (v < 0.02 && want01 === 0) v = 0;
      const y = yawNow, r = yawWas === null ? 0 : clamp(angDiff(yawWas, y) / dt, -14, 14);
      yawWas = y;
      yawRate += (r - yawRate) * damp(14, dt);
      spring(lean, clamp((v - vWas) / dt * 0.022, -0.3, 0.24), 150, 15, dt);      // leans into a start, back out of a stop
      spring(roll, clamp(-yawRate * v * 0.011, -0.2, 0.2), 120, 15, dt);
      vWas = v;
    }
    carryT = clamp(carryT + (carryOn ? dt : -dt) / 0.2, 0, 1); carry = smooth(carryT);
    heavy += (heavyOn * (carryOn ? 1 : 0) - heavy) * damp(9, dt);
    sit = sitOn ? Math.min(1, sit + dt / SIT.down) : Math.max(0, sit - dt / SIT.up);
    if (sitOn && sit === 1) { away = 0; stood = true; } else if (stood) { stood = false; if (!sitOn && sit > 0) away = SIT.stand; }     // it will stand where its feet are
    const seated = ramp(sit, 0.1, 0.5), g = ramp(v, 0.04, 0.4);
    turn += (clamp((Math.abs(yawRate) - 0.7) / 2.5, 0, 1) * (1 - g) * (1 - seated) * (ride ? 0 : 1) - turn) * damp(12, dt);
    if (wG < 0.02 && g > 0 && turn < 0.05 && dt > 0) phase = duty(v);                       // set off with a step, not in the middle of one
    wG += (g * (1 - seated) - wG) * damp(18, dt);
    if (g === 0 && wG < 0.002) wG = 0;
    if (wG > 0 || turn > 0.01) phase = (phase + dt / lerp(period(v, p.leg, stepScale(heavy, happy, angry)), 0.42, turn)) % 1;

    // which action is on (one at a time; the others fade)
    if (armProxy.rotation.x !== 0) { poke = clamp(armProxy.rotation.x / -1.15, 0, 1); armProxy.rotation.set(0, 0, 0); } else if (dt > 0) poke = 0;
    if (named || layers.length || sprayOn || polishOn || workOn || waveOn || eatOn) want(named ?? (sprayOn ? 'spray' : polishOn ? 'polish' : workOn ? 'wrench' : waveOn ? 'wave' : eatOn ? 'eat' : null), named ? namedO : NO);
    let busy = stepLayers(dt);
    const pw = smooth(poke); if (pw > busy) busy = pw;

    // ---- the pose, layer by layer
    P.set(REST);
    rig.reachL.clear(); rig.reachR.clear(); rig.load.set(0, 0, 0); rig.cap = null; feelGoal = 0;
    const still = (1 - wG) * (1 - seated), calm = still * (1 - busy) * (1 - turn);
    idle(dt, still, calm);
    const gw = Math.max(wG, turn);
    if (gw > 0.001) gait(P, gw, phase, v, p.leg, turn, carry, heavy, happy, angry);
    P[CH.rootZ] = away * (1 - ramp(sit, 0.6, 1));
    rig.pose = P;
    if (sit > 0) sitPose(rig, sit, t + seed * 9, (1 - carry) * (1 - busy));
    if (carry > 0.001) { P[CH.spRx] -= 0.05 * carry * (1 - wG); P[CH.hipY] -= 0.012 * carry * still; P[CH.headRx] -= 0.03 * carry; }
    if (heavy > 0.001) { const k = heavy * still; P[CH.hipRx] -= 0.09 * k; P[CH.spRx] -= 0.09 * k; P[CH.hipZ] += 0.03 * k; P[CH.hipY] -= 0.022 * k; P[CH.headRx] += 0.1 * k; P[CH.fLx] += 0.03 * k; P[CH.fRx] += 0.03 * k; }
    ctx.legs = still * (1 - turn); ctx.free = 1 - carry; ctx.sit = sit > 0.5;
    actions();
    for (let i = 0; i < layers.length; i++) feelGoal += layers[i].feel * layers[i].eff;
    if (pw > 0.001) { Q.set(P); rl.copy(rig.reachL); rr.copy(rig.reachR); rig.pose = Q; ctx.h = null; ctx.o = NO; begin(Q, ctx.legs, p); ACTS[pokeAct](rig, t, ctx); blend(P, rl, rr, Q, rig.reachL, rig.reachR, pw, ctx.legs); rig.reachL.copy(rl); rig.reachR.copy(rr); }
    if (shot) oneShot(dt);
    dress(dt, ctx.legs);
    P[CH.spRx] += lean[0] * (1 - seated) * (1 - 0.6 * carry); P[CH.hipRx] += lean[0] * 0.4 * (1 - seated); P[CH.spRz] += roll[0]; P[CH.hipRz] += roll[0] * 0.5; P[CH.headRz] -= roll[0] * 0.8;
    P[CH.spRx] += Math.sin(t * 2.1 + seed * 6) * 0.012 * (1 - wG);                 // breathing
    if (angry > 0.01) { P[CH.headRx] += 0.09 * angry; P[CH.spRx] += 0.05 * angry * still; }
    if (happy > 0.01) P[CH.headRx] -= 0.06 * happy;

    // the stack rides on the body: a little bounce and sway, hands always under it; one-shots take it along
    if (dt > 0 && (shot || load.x || load.y || load.z)) { _w.copy(rig.load).sub(load); const far = _w.length(), most = 6 * dt; load.addScaledVector(_w, far > most ? most / far : 1); }
    if (carry > 0.001) {
      const by = P[CH.hipY] * 0.75 * wG;
      carryAnchor.position.set(P[CH.hipX] * 0.6 * carry + load.x, ANCHOR_Y + (by + P[CH.hop]) * carry + load.y, ANCHOR_Z + load.z);
      carryAnchor.rotation.set(0, 0, clamp(P[CH.hipRz] * 0.35, -0.03, 0.03) * carry);
      // the hands of a running one-shot: both on the stack while they put it somewhere, or the right one busy elsewhere
      const e = shot && shot.fn ? ramp(shotT, 0, shot.in) * (1 - ramp(shotT, shot.dur - shot.out, shot.dur)) : 0, holds = e && (shot.both || !shotOne) ? e : 0;
      const one = Math.max(busy, holds ? 0 : e), k = carry * (1 - holds), dx = carryAnchor.position.x;
      grip(rig, k, k * (1 - smooth(one)), dx, carryAnchor.position.y, carryAnchor.position.z, one, gripW);
    } else if (carryAnchor.position.y !== ANCHOR_Y || carryAnchor.position.z !== ANCHOR_Z) { carryAnchor.position.set(0, ANCHOR_Y, ANCHOR_Z); carryAnchor.rotation.set(0, 0, 0); }

    if (ride) { Q.set(REST); rl.copy(rig.reachL); rr.copy(rig.reachR); rig.reachL.clear(); rig.reachR.clear(); ride.pose(rig, Q); blend(P, rl, rr, Q, rig.reachL, rig.reachR, ride.k, 0, ride.feet); rig.reachL.copy(rl); rig.reachR.copy(rr); }
    gaze(dt);
    rig.follow = ride ? 0 : ctx.legs * (1 - carry);
    rig.free = !!ride;                                                       // the hand has to be on the handle in time
    rig.apply(P, dt);
    face(dt);
    applySuit();
    if (rig.cap || freeCap) flyCap(rig.cap);
    if (layers.length || tools.length) props();
  }

  /** Standing about: weight from one leg to the other, small head moves, now and then a fidget. Never in step with others. */
  function idle(dt, still, calm) {
    if (dt > 0) {
      sideNext -= dt; if (sideNext <= 0) { sideNext = 2.5 + Math.random() * 5; sideGoal = sideGoal ? (Math.random() < 0.3 ? 0 : -sideGoal) : Math.random() < 0.5 ? 1 : -1; }
      side += (sideGoal - side) * damp(2.6, dt);
      if (calm > 0.9 && carry < 0.1 && !shot && suitK === suitGoal) {
        if (!fid) { fidNext -= dt; if (fidNext <= 0) { fid = FIDGET_LIST[Math.floor(Math.random() * FIDGET_LIST.length)]; fidT = 0; } }
      }
    }
    const k = side * (1 - carry * 0.6), move = Math.abs(sideGoal - side);
    P[CH.hipX] += 0.024 * k; P[CH.hipRz] += 0.05 * k; P[CH.spRz] -= 0.07 * k; P[CH.headRz] += 0.03 * k; P[CH.hipRy] += 0.06 * k; P[CH.hipY] -= 0.004;
    const fr = Math.max(0, k), fl = Math.max(0, -k), up = Math.min(1, move) * 0.02;      // the free leg eases out a little
    P[CH.fRx] += 0.025 * fr; P[CH.fRz] += 0.03 * fr; P[CH.fRyaw] += 0.18 * fr; P[CH.fLx] += 0.025 * fl; P[CH.fLz] += 0.03 * fl; P[CH.fLyaw] += 0.18 * fl;
    P[CH.fRy] += sideGoal > 0 ? up * fr : 0; P[CH.fLy] += sideGoal < 0 ? up * fl : 0;
    P[CH.headRy] += (Math.sin(t * 0.43 + seed * 20) * 0.16 + Math.sin(t * 1.1 + seed * 9) * 0.05) * (1 - wG);
    P[CH.headRx] += Math.sin(t * 0.61 + seed * 13) * 0.04 * (1 - wG);
    const arm = Math.sin(t * 1.05 + seed * 7) * 0.035;
    P[CH.aLlift] += arm; P[CH.aRlift] -= arm * 0.8; P[CH.aLbend] += 0.12 * fl; P[CH.aRbend] += 0.12 * fr;
    if (fid) {
      fidT += dt;
      if (fidT >= fid.dur || calm < 0.3) { fid = null; fidNext = 3 + Math.random() * 8; }
      else sample(fid, fidT, P, envelope(fid, fidT) * calm, 1 - carry, 1);
    }
    if (happy > 0.05 && calm > 0) {                                          // light on the feet: a bounce that comes and goes, chest up
      const k = happy * calm * (1 - carry), on = clamp(Math.sin(t * 0.9 + seed * 6) + 0.6, 0, 1) * k, b = Math.abs(Math.sin(t * 4.6)), s = Math.sin(t * 2.3);
      P[CH.hipY] += (0.022 * b - 0.014) * on; P[CH.fLpitch] += 0.24 * b * on; P[CH.fRpitch] += 0.24 * b * on; P[CH.hipX] += 0.012 * s * on; P[CH.spRz] += 0.05 * s * on; P[CH.headRz] += 0.08 * s * on;
      P[CH.spRx] -= 0.06 * k; P[CH.aLout] += (0.1 + 0.08 * b * on) * k; P[CH.aRout] += (0.1 + 0.08 * b * on) * k; P[CH.aLbend] += 0.3 * k; P[CH.aRbend] += 0.3 * k;
    }
    if (angry > 0.05 && calm > 0) {
      akimbo(rig, angry * calm * (1 - carry));
      const tap = Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 1.3) > -0.3 ? 1 : 0);
      P[CH.fRpitch] -= 0.32 * tap * angry * calm; P[CH.fRz] += 0.05 * angry * calm;
    }
  }

  function dress(dt, legs) {
    if (!alt) return;
    if (suitK !== suitGoal) suitK = suitGoal > suitK ? Math.min(1, suitK + dt / SUIT_ON) : Math.max(0, suitK - dt / SUIT_OFF);
    const goal = suitGoal > 0 || suitK > 0 ? 1 : 0;
    if (cap !== goal) cap = goal > cap ? Math.min(1, cap + dt / 0.28) : Math.max(0, cap - dt / 0.28);
    if (suitK > 0 && suitK < 1) sample(SUIT_UP, suitK, P, ramp(suitK, 0, 0.22) * (1 - ramp(suitK, 0.74, 1)), 1 - carry, legs);
  }

  /** Head (and past a point the chest) towards the look-at target. */
  function gaze(dt) {
    let yaw = 0, pitch = 0;
    lookW += ((lookOn ? 1 : 0) - lookW) * damp(7, dt);
    if (lookOn) {
      group.getWorldPosition(_v);
      const dx = lookAtP.x - _v.x, dz = lookAtP.z - _v.z, dy = lookAtP.y - (_v.y + p.headC);
      yaw = angDiff(group.rotation.y, Math.atan2(dx, dz)); pitch = -Math.atan2(dy, Math.hypot(dx, dz));
      if (Math.abs(yaw) > 2.5) { yaw = 0; pitch = 0; }                       // behind the back: leave it
      const k = damp(8, dt);
      rig.lookPitch += (clamp(pitch, -0.55, 0.5) - rig.lookPitch) * k;
      yaw = clamp(yaw, -1.7, 1.7);
      const chest = Math.sign(yaw) * Math.max(0, Math.abs(yaw) - 0.7) * 0.55;
      rig.chestYaw = (rig.chestYaw || 0) + (chest - (rig.chestYaw || 0)) * k;
      rig.lookYaw += (clamp(yaw - chest, -1.05, 1.05) - rig.lookYaw) * k;
    } else if (lookW > 0.001) { const k = damp(8, dt); rig.lookPitch -= rig.lookPitch * k; rig.lookYaw -= rig.lookYaw * k; rig.chestYaw = (rig.chestYaw || 0) * (1 - k); }
    if (rig.chestYaw) { P[CH.spRy] += rig.chestYaw; if (lookOn) P[CH.headRy] *= 0.3; }
  }

  /** Blinks and the mood of brows and mouth. */
  function face(dt) {
    blinkT -= dt;
    if (blinkT < -0.14) blinkT = 1.6 + Math.random() * 3.6;
    const open = blinkT < 0 ? Math.max(0.08, Math.abs(blinkT + 0.07) / 0.07) : 1;
    if (open !== eyeShown) { eyeShown = open; bones.eyes.scale.y = open; }
    const k = damp(7, dt);
    happy += ((mood === 'happy' ? 1 : 0) - happy) * k; angry += ((mood === 'angry' ? 1 : 0) - angry) * k;
    feel += (feelGoal - feel) * damp(10, dt);                                // what the action itself puts on the face
    const m = clamp(happy - angry + feel, -1, 1), up = Math.max(0, m), dn = Math.max(0, -m);
    if (Math.abs(m - moodShown) > 0.002) {
      moodShown = m;
      for (const [b, sg] of [[bones.browL, 1], [bones.browR, -1]]) { b.rotation.z = sg * dn * 0.42; b.position.y = browY + 0.012 * up - 0.012 * dn; }
      const c = 1 + 0.35 * up - 1.9 * dn;                              // smile 1 .. frown -0.9 (turned over, never inside out)
      bones.mouth.rotation.z = c < 0 ? Math.PI : 0; bones.mouth.scale.set(1 + 0.25 * up, Math.max(0.12, Math.abs(c)), 1);
    }
  }
  const browY = bones.browL.position.y;
  for (const n of ['eyes', 'browL', 'browR', 'mouth']) bones[n].updateMatrix();

  function setNamed(name, o) { named = name && ACTS[name] ? name : null; namedO = o || NO; }
  function play(name, o) {
    const c = name ? SHOTS[name] : null;
    if (shot) rig.bridge(0.26);                                              // cut off half-way: no jump
    shot = c; shotT = 0;
    if (!c) return 0;
    shotO = o || NO; shotRate = shotO.speed || 1; shotOne = carry > 0.5; fid = null;
    if (c.height && Number.isFinite(shotO.height) && shotO.height < LOW) shotRate /= 1.35;    // all the way down takes longer
    return c.dur / shotRate;
  }
  /** Get into (out = false) or out of a car; from now on update() moves the group, see boarding.js. */
  function board(car, out, o) {
    if (!out || group.visible) rig.bridge(0.16);                            // out of hiding there is nothing to blend from
    shot = null;
    ride = boarding(api, car, p, out, o || NO, l.role === 'player', P);
    return ride.total;
  }
  function setSuit(onOff, suitLook, animate = true) {
    if (onOff && suitLook) ensureSuit(suitLook);
    if (!alt) return;
    suitGoal = onOff ? 1 : 0;
    if (!animate) { suitK = cap = suitGoal; applySuit(); }
  }

  const api = {
    group, carryAnchor, update, sprayTip, polishTip, look: l, sockets, bones, rig,
    /** opts.heavy 0..1: how much the load weighs (leaning back, short steps). opts.grip: how the hands hold it (grips.js): 'under' (a pile, default),
     *  'tray' or 'wheel' (opts.wide = its radius). */
    setCarrying(o, opts) { carryOn = !!o; heavyOn = clamp(opts?.heavy || 0, 0, 1); if (carryOn) { grip = GRIPS[opts?.grip] || GRIPS.under; gripW = opts?.wide; } },
    /** Down onto a seat 0.44 m high / up again, 0.6 s / 0.55 s; opts.now: at once. The group stands 0.45 m in front of the seat and is moved
     *  back onto it meanwhile, and forward again while getting up; the feet stay where they are. */
    setSitting(o, opts) { sitOn = !!o; if (opts?.now) { sit = sitOn ? 1 : 0; away = 0; } },
    setWorking(o) { workOn = !!o; },
    setSpraying(o) { sprayOn = !!o; }, setPolishing(o) { polishOn = !!o; }, setWaving(o) { waveOn = !!o; }, setEating(o) { eatOn = !!o; },
    cheer() { play('cheer'); },
    /** Colour of the paint in the gun's cup (hex number). */
    setSprayColor(hex) { sprayHex = hex; for (const q of tools) if (q.kind === 'gun') q.mesh.geometry = toolGeometry('gun', hex); },
    /** Every wrench in this hand is a golden one (an honour of the streak). */
    setGolden(on) { golden = on ? 1 : 0; for (const q of tools) if (q.kind === 'wrench') q.mesh.geometry = toolGeometry('wrench', hexOf('wrench', q.hex)); },
    /** Put the paint suit (look `suitLook`) on / take it off; animate false = at once (e.g. while hidden in a car). */
    setSuit,
    /** Another hat from now on, of the same cut (hat, hatColor, hatBadge); also while it is in the air (capToss). */
    setHat(h) {
      const was = bareGeo; Object.assign(l, h); bareGeo = personGeometry(l, p); if (body.geometry === was) body.geometry = bareGeo;
      for (const m of [capMesh, freeCap]) if (m) m.geometry = hatGeometry(l, p);
    },
    /** One looping action by name (ACTIVITIES) or null. opts.height: where the hands work (m above the floor, may change
     *  while it runs); opts.prop = false: without its tool in the hand. All names and timings: moves.js. */
    setActivity: setNamed,
    /** One-shot by name (ONE_SHOTS), null = stop the running one. opts.speed, .height, .at, .yaw, .side ... Returns its length in seconds. */
    play,
    /** Walk up to the car's door, open it, sit down inside (then hidden) / come out again and shut it. opts: side 'L' | 'R', time, onDone. Returns the seconds it takes. */
    enterCar(car, o) { return board(car, false, o); },
    exitCar(car, o) { return board(car, true, o); },
    /** Break off getting in or out: stands where it is, full size. */
    leaveCar() { if (ride) { ride.cancel(); ride = null; rig.bridge(0.2); } },
    /** World position where the tool in the hand works or ends (sparks, drops, the fishing line). */
    workPoint(out = new THREE.Vector3()) {
      group.updateWorldMatrix(true, true);
      const top = layers[layers.length - 1], q = top && top.props[0], tip = q && TIPS[q[1]];
      return tip && top.o.prop !== false && !['drain', 'engine', 'wrench', 'pour'].includes(top.name) ? out.set(...tip).applyMatrix4(sockets.handR.matrixWorld) : root.localToWorld(out.copy(rig.tip));
    },
    /** Look at a world point (kept until null). */
    lookAt(p3) { lookOn = !!p3; if (p3) lookAtP.copy(p3); fid = null; if (fidNext < 3) fidNext = 3; },
    setMood(m) { mood = m || 'neutral'; },
    get spraying() { return sprayOn; }, get polishing() { return polishOn; },
    /** Fully in the suit (dressing done). */ get suited() { return suitK >= 1; },
    /** Getting into or out of a car right now. */ get boarding() { return !!ride; },
    debug() { return { shot: shot && shot.dur, shotT: +shotT.toFixed(2), carry: +carry.toFixed(2), sit: +sit.toFixed(2), wL: [rig.reachL.w, ...rig.reachL.p, ...rig.reachL.pole].map((x) => +x.toFixed(2)).join(), wR: [rig.reachR.w, ...rig.reachR.p, ...rig.reachR.pole].map((x) => +x.toFixed(2)).join(), layers: layers.map((l) => l.name + l.w.toFixed(2)).join() }; },
    /** A one-shot is running. */ get playing() { return !!shot; },
  };
  update(0, 0);
  return api;
}
createCharacter.ACTIVITIES = ACTIVITIES;
createCharacter.ONE_SHOTS = ONE_SHOT_NAMES;
createCharacter.MOVES = MOVES;
