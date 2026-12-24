// createCharacter: one skinned mesh on the rig, the layers of its animation, tools, paint suit, face.
import * as THREE from 'three';
import { DEFAULT_LOOK, buildOf, fullLook, hatGeometry, personGeometry, vinylMat } from './geometry.js';
import { createBones } from './skeleton.js';
import { CH, NCH, REST, Rig } from './rig.js';
import { duty, gait, period } from './gait.js';
import { FIDGETS, FIDGET_LIST, ONE_SHOTS, SUIT_UP, envelope, sample } from './clips.js';
import { ACTS, akimbo, carryHands, sitPose } from './acts.js';
import { NOZZLE, toolGeometry, toolMesh } from './tools.js';
import { angDiff, clamp, damp, lerp, ramp, smooth } from './util.js';

const ANCHOR_Y = 0.95, ANCHOR_Z = 0.4;
/** Every pose stays inside this ball (arms up in a jump, legs out on a sofa), so nobody is culled at the screen edge. */
const BOUNDS = new THREE.Sphere(new THREE.Vector3(0, 0.85, 0.05), 1.2);
const BOX = new THREE.Box3(new THREE.Vector3(-0.45, 0, -0.45), new THREE.Vector3(0.45, 1.65, 0.6));
// the shadow pass draws the coarse index of the same vertices
function shadowOn(r, o, c, s, g) { if (g.userData.shadowIndex) { g.userData.fullIndex = g.index; g.index = g.userData.shadowIndex; } }
function shadowOff(r, o, c, s, g) { if (g.userData.fullIndex) g.index = g.userData.fullIndex; }

const ACT_LIST = Object.keys(ACTS), NA = ACT_LIST.length;
const PROP = { wrench: 'wrench', spray: 'gun', polish: 'cloth', eat: 'food', phone: 'phone', radio: 'radio' };
export const ACTIVITIES = ACT_LIST.slice();
export const ONE_SHOT_NAMES = [...Object.keys(ONE_SHOTS), ...Object.keys(FIDGETS)];

// where the right hand is while it holds the sandwich / the old API's phone: used to lay those props in the hand
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _w = new THREE.Vector3();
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
  const group = new THREE.Group();
  const { root, bones, skeleton } = createBones(p);
  const rig = new Rig(p, bones), P = new Float32Array(NCH);
  const bareGeo = personGeometry(l, p);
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
  const tools = {};
  let sprayHex = 0xcccccc;
  function tool(kind) {
    let t = tools[kind];
    if (!t) {
      t = tools[kind] = toolMesh(kind, kind === 'gun' ? sprayHex : 0);
      if (kind === 'food') { t.quaternion.copy(FOOD_Q); t.position.copy(FOOD_P); }
      t.visible = false;
      sockets.handR.add(t);
    }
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
  let carry = 0, carryOn = false, sit = 0, sitOn = false, wG = 0, turn = 0;
  let sprayOn = false, polishOn = false, workOn = false, eatOn = false, waveOn = false;
  let named = null, namedProp = true, poke = 0;
  const w = new Float32Array(NA), T = new Float32Array(NA);
  const lean = [0, 0], roll = [0, 0];
  let shot = null, shotT = 0, shotRate = 1, fid = null, fidT = 0, fidNext = 2 + Math.random() * 7, side = 0, sideGoal = 0, sideNext = Math.random() * 4;
  let blinkT = 1 + Math.random() * 3, mood = 'neutral', happy = 0, angry = 0, lookOn = false, lookW = 0, eyeShown = 1, moodShown = 9;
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

  // ---- one frame
  function update(dt, speed01 = 0, mps) {
    if (!(dt > 0)) dt = 0;
    t += dt; if (t > 1e4) t -= 1e4;
    // how fast are we really going? Today's callers cap speed01 at 1: a group that visibly moves faster tells us so
    let s = Number.isFinite(speed01) ? Math.max(0, Math.min(1.3, speed01)) : 0, want = s * ref;
    const gx = group.position.x, gz = group.position.z;
    if (Number.isFinite(mps)) want = Math.max(0, mps);
    else if (s >= 0.98 && dt > 0 && px === px) { const m = Math.hypot(gx - px, gz - pz) / dt; if (m > want && m < want * 2.4) want = m; }
    px = gx; pz = gz;
    if (dt > 0) {
      v += (want - v) * damp(16, dt);
      if (v < 0.02 && want === 0) v = 0;
      const y = group.rotation.y, r = yawWas === null ? 0 : clamp(angDiff(yawWas, y) / dt, -14, 14);
      yawWas = y;
      yawRate += (r - yawRate) * damp(14, dt);
      spring(lean, clamp((v - vWas) / dt * 0.022, -0.3, 0.24), 150, 15, dt);      // leans into a start, back out of a stop
      spring(roll, clamp(-yawRate * v * 0.011, -0.2, 0.2), 120, 15, dt);
      vWas = v;
    }
    const kA = damp(11, dt);
    carry += ((carryOn ? 1 : 0) - carry) * damp(13, dt);
    sit += ((sitOn ? 1 : 0) - sit) * damp(9, dt);
    const g = ramp(v, 0.04, 0.4);
    turn += (clamp((Math.abs(yawRate) - 0.7) / 2.5, 0, 1) * (1 - g) * (1 - sit) - turn) * damp(12, dt);
    if (wG < 0.02 && g > 0 && turn < 0.05 && dt > 0) phase = duty(v);                       // set off with a step, not in the middle of one
    wG += (g * (1 - sit) - wG) * damp(18, dt);
    if (g === 0 && wG < 0.002) wG = 0;
    if (wG > 0 || turn > 0.01) phase = (phase + dt / lerp(period(v, p.leg), 0.42, turn)) % 1;

    // which action is on (one at a time; the others fade)
    if (armProxy.rotation.x !== 0) { poke = clamp(armProxy.rotation.x / -1.15, 0, 1); armProxy.rotation.set(0, 0, 0); } else if (dt > 0) poke = 0;
    const on = named ?? (sprayOn ? 'spray' : polishOn ? 'polish' : workOn ? 'wrench' : waveOn ? 'wave' : eatOn ? 'eat' : null);
    let busy = 0;
    for (let i = 0; i < NA; i++) {
      const goal = ACT_LIST[i] === on ? 1 : 0;
      if (goal && w[i] < 0.01) T[i] = 0;
      w[i] += (goal - w[i]) * kA;
      if (!goal && w[i] < 0.004) w[i] = 0;
      if (w[i] > 0) T[i] += dt;
      if (w[i] > busy) busy = w[i];
    }
    const pw = smooth(poke); if (pw > busy) busy = pw;

    // ---- the pose, layer by layer
    P.set(REST);
    rig.reachL.clear(); rig.reachR.clear();
    const still = 1 - Math.max(wG, sit), calm = still * (1 - busy) * (1 - turn);
    idle(dt, still, calm);
    const gw = Math.max(wG, turn);
    if (gw > 0.001) gait(P, gw, phase, v, p.leg, turn, carry);
    if (sit > 0.001) sitPose(rig, P, smooth(sit), t + seed * 9, (1 - carry) * (1 - busy));
    if (carry > 0.001) { P[CH.spRx] -= 0.05 * carry * (1 - wG); P[CH.hipY] -= 0.012 * carry * still; P[CH.headRx] -= 0.03 * carry; }
    const legs = still * (1 - turn), free = 1 - carry;
    for (let i = 0; i < NA; i++) if (w[i] > 0) ACTS[ACT_LIST[i]](rig, P, smooth(w[i]), T[i], legs, free, sit > 0.5);
    if (pw > 0.001) ACTS[pokeAct](rig, P, pw, t, legs, free, sit > 0.5);
    if (shot) {
      shotT += dt * shotRate;
      if (shotT >= shot.dur) shot = null;
      else { const e = envelope(shot, shotT); sample(shot, shotT, P, e, 1 - carry * 0.85, legs); if (carry < 0.5) { rig.reachL.w *= 1 - e; rig.reachR.w *= 1 - e; } }
    }
    dress(dt, legs);
    P[CH.spRx] += lean[0] * (1 - sit) * (1 - 0.6 * carry); P[CH.hipRx] += lean[0] * 0.4 * (1 - sit); P[CH.spRz] += roll[0]; P[CH.hipRz] += roll[0] * 0.5; P[CH.headRz] -= roll[0] * 0.8;
    P[CH.spRx] += Math.sin(t * 2.1 + seed * 6) * 0.012 * (1 - wG);                 // breathing
    if (angry > 0.01) { P[CH.headRx] += 0.09 * angry; P[CH.spRx] += 0.05 * angry * still; }
    if (happy > 0.01) P[CH.headRx] -= 0.06 * happy;

    // the stack rides on the body: a little bounce and sway, hands always under it
    if (carry > 0.001) {
      const by = P[CH.hipY] * 0.75 * wG;
      carryAnchor.position.set(P[CH.hipX] * 0.6 * carry, ANCHOR_Y + (by + P[CH.hop]) * carry, ANCHOR_Z);
      carryAnchor.rotation.set(0, 0, clamp(P[CH.hipRz] * 0.35, -0.03, 0.03) * carry);
      const one = Math.max(busy, 0);
      carryHands(rig, carry, carry * (1 - smooth(one)), carryAnchor.position.y, ANCHOR_Z, one);
      rig.reachL.p.x += carryAnchor.position.x; if (one < 0.5) rig.reachR.p.x += carryAnchor.position.x;
    } else if (carryAnchor.position.y !== ANCHOR_Y) { carryAnchor.position.set(0, ANCHOR_Y, ANCHOR_Z); carryAnchor.rotation.set(0, 0, 0); }

    gaze(dt);
    rig.apply(P);
    face(dt);
    applySuit();
    // tools
    for (let i = 0; i < NA; i++) {
      const kind = PROP[ACT_LIST[i]];
      if (!kind) continue;
      const show = w[i] > 0.35 && (namedProp || named !== ACT_LIST[i]);
      if (show || tools[kind]) { const o = tool(kind); o.visible = show; if (show && kind === 'food') o.scale.setScalar(1 - 0.1 * (Math.floor(T[i] / 2.3 + 0.62) % 6)); }
    }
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
    const m = happy - angry;
    if (Math.abs(m - moodShown) > 0.002) {
      moodShown = m;
      for (const [b, sg] of [[bones.browL, 1], [bones.browR, -1]]) { b.rotation.z = sg * angry * 0.42; b.position.y = browY + 0.012 * happy - 0.012 * angry; }
      const c = 1 + 0.35 * happy - 1.9 * angry;                              // smile 1 .. frown -0.9 (turned over, never inside out)
      bones.mouth.rotation.z = c < 0 ? Math.PI : 0; bones.mouth.scale.set(1 + 0.25 * happy, Math.max(0.12, Math.abs(c)), 1);
    }
  }
  const browY = bones.browL.position.y;
  for (const n of ['eyes', 'browL', 'browR', 'mouth']) bones[n].updateMatrix();

  function setNamed(name, o) { named = name && ACTS[name] ? name : null; namedProp = o?.prop !== false; }
  function play(name, o = {}) {
    const c = ONE_SHOTS[name] || FIDGETS[name];
    if (!c) return 0;
    shot = c; shotT = 0; shotRate = o.speed || 1; fid = null;
    return c.dur / shotRate;
  }
  function setSuit(onOff, suitLook, animate = true) {
    if (onOff && suitLook) ensureSuit(suitLook);
    if (!alt) return;
    suitGoal = onOff ? 1 : 0;
    if (!animate) { suitK = cap = suitGoal; applySuit(); }
  }

  update(0, 0);
  return {
    group, carryAnchor, update, sprayTip, polishTip, look: l, sockets, bones,
    setCarrying(o) { carryOn = !!o; }, setSitting(o) { sitOn = !!o; }, setWorking(o) { workOn = !!o; },
    setSpraying(o) { sprayOn = !!o; }, setPolishing(o) { polishOn = !!o; }, setWaving(o) { waveOn = !!o; }, setEating(o) { eatOn = !!o; },
    cheer() { play('cheer'); },
    /** Colour of the paint in the gun's cup (hex number). */
    setSprayColor(hex) { sprayHex = hex; if (tools.gun) tools.gun.geometry = toolGeometry('gun', hex); },
    /** Put the paint suit (look `suitLook`) on / take it off; animate false = at once (e.g. while hidden in a car). */
    setSuit,
    /** One looping action by name (ACTIVITIES) or null; opts.prop = false: without its tool in the hand. */
    setActivity: setNamed,
    /** One-shot by name (ONE_SHOTS); opts.speed. Returns its length in seconds. */
    play,
    /** Look at a world point (kept until null). */
    lookAt(p3) { lookOn = !!p3; if (p3) lookAtP.copy(p3); fid = null; if (fidNext < 3) fidNext = 3; },
    setMood(m) { mood = m || 'neutral'; },
    get spraying() { return sprayOn; }, get polishing() { return polishOn; },
    /** Fully in the suit (dressing done). */ get suited() { return suitK >= 1; },
  };
}
createCharacter.ACTIVITIES = ACTIVITIES;
createCharacter.ONE_SHOTS = ONE_SHOT_NAMES;
