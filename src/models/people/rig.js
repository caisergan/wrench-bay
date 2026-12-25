// The rig: turns a flat array of pose numbers into bone transforms. Animation code only ever writes numbers; all bone
// maths is here. Legs are always solved from foot targets (so planted feet stay planted whatever the hips do); arms are
// posed by angles and can be pulled to a point in space (so hands touch what they hold).
//
// Conventions: person space, +z ahead, +y up, LEFT = +x. Angles in radians. For both sides alike:
//   lift  arm raised forwards (0 hanging, PI/2 ahead, PI up)     out   away from the body, sideways
//   twist forearm turned towards the belly                        bend  elbow
//   foot x: outwards from its rest place, y: lifted, z: ahead, pitch: heel up (+) / toes up (-), yaw: toes outwards
import * as THREE from 'three';
import { clamp } from './util.js';

const NAMES = [
  'hop', 'hipX', 'hipY', 'hipZ', 'hipRx', 'hipRy', 'hipRz', 'spRx', 'spRy', 'spRz', 'headRx', 'headRy', 'headRz',
  'aLlift', 'aLout', 'aLtwist', 'aLbend', 'aLhx', 'aLhy', 'aLhz', 'aRlift', 'aRout', 'aRtwist', 'aRbend', 'aRhx', 'aRhy', 'aRhz',
  'fLx', 'fLy', 'fLz', 'fLpitch', 'fLyaw', 'fRx', 'fRy', 'fRz', 'fRpitch', 'fRyaw', 'kneeOut', 'rootZ',
];
/** Channel name -> index in a pose array. */
export const CH = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const NCH = NAMES.length;
/** Channels that belong to the arms (an upper-body action owns them), the trunk + head, and the legs. */
export const isArm = NAMES.map((n) => /^a[LR]/.test(n)), isLeg = NAMES.map((n) => /^(f[LR]|knee|hip|hop|root)/.test(n));

/** Standing at rest. */
export const REST = new Float32Array(NCH);
for (const s of ['L', 'R']) { REST[CH[`a${s}lift`]] = 0.06; REST[CH[`a${s}out`]] = 0.085; REST[CH[`a${s}bend`]] = 0.24; REST[CH[`a${s}twist`]] = 0.25; REST[CH[`f${s}yaw`]] = 0.14; }
REST[CH.headRx] = -0.13;                              // chin up a little: faces show from the high camera

/** How far the top of the head / a hand goes when a bone of its chain turns by one radian; the speeds allowed, m/s. */
const LEVER_T = [0.95, 0.75, 0.6, 0.38, 0.3], LEVER_A = [0.5, 0.27, 0.07], FAST_T = 5.8, FAST_A = 16;

/** A pull on one hand: palm at p with weight w; q: the hand's orientation (weight wq); pole: where the elbow points. */
export class Reach {
  constructor() { this.w = 0; this.wq = 0; this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.pole = new THREE.Vector3(0, -1, 0); }
  clear() { this.w = 0; this.wq = 0; }
  copy(b) { this.w = b.w; this.wq = b.wq; this.p.copy(b.p); this.q.copy(b.q); this.pole.copy(b.pole); return this; }
  /** Blend a target in with weight w, over whatever was asked before. thumb / fingers: directions of the hand. */
  to(w, x, y, z, tx, ty, tz, fx, fy, fz, px, py, pz) {
    if (w <= 0.001) return this;
    if (w > 1) w = 1;
    handQuat(_q0, tx, ty, tz, fx, fy, fz);
    if (this.w < 0.001) { this.p.set(x, y, z); this.q.copy(_q0); this.pole.set(px, py, pz); }
    else { this.p.lerp(_v0.set(x, y, z), w); this.q.slerp(_q0, w); this.pole.lerp(_v0.set(px, py, pz), w); }
    this.w = this.wq = 1 - (1 - this.w) * (1 - w);
    return this;
  }
  /** Become a mix of this pull and another one, k = 0..1 towards b (either may be no pull at all). */
  mix(b, k) {
    const w = this.w + (b.w - this.w) * k;
    if (w < 0.001) { this.clear(); return; }
    const share = clamp((b.w * k) / Math.max(1e-6, b.w * k + this.w * (1 - k)), 0, 1);
    this.p.lerp(b.p, share); this.q.slerp(b.q, share); this.pole.lerp(b.pole, share);
    this.w = this.wq = w;
  }
}
const _q0 = new THREE.Quaternion(), _v0 = new THREE.Vector3(), _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
/** Hand orientation: its thumb side (+z) along t, its fingers (-y) as near to f as that allows. */
function handQuat(out, tx, ty, tz, fx, fy, fz) {
  _z.set(tx, ty, tz).normalize();
  _y.set(-fx, -fy, -fz).addScaledVector(_z, fx * _z.x + fy * _z.y + fz * _z.z).normalize();
  _x.crossVectors(_y, _z);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

const _e = new THREE.Euler(), qH = new THREE.Quaternion(), qC = new THREE.Quaternion(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qT = new THREE.Quaternion(), qU = new THREE.Quaternion(), qE = new THREE.Quaternion(), qH2 = new THREE.Quaternion();
const pH = new THREE.Vector3(), pC = new THREE.Vector3(), S = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3(), F = new THREE.Vector3();
const X1 = new THREE.Vector3(1, 0, 0), SL = new THREE.Vector3(), SR = new THREE.Vector3(), TL = new THREE.Vector3(), TR = new THREE.Vector3();

/** Write a bone's rotation without three's quaternion -> Euler sync (nobody reads bone.rotation; this runs 20x a person). */
function setQ(bone, q) { const b = bone.quaternion; b._x = q.x; b._y = q.y; b._z = q.z; b._w = q.w; }
const euler = (q, x, y, z, order) => q.setFromEuler(_e.set(x, y, z, order));

/**
 * Two-bone chain from S to T with lengths a, b; N holds the direction the middle joint points to. Leaves the upper
 * bone's orientation in qU (its -y along the bone, +z = the way the lower bone folds when fold = 1, away when -1) and
 * returns the bend angle.
 */
function solve2(a, b, fold) {
  D.subVectors(T, S);
  let d = D.length();
  if (d < 1e-5) { D.set(0, -1, 0); d = 1e-5; } else D.multiplyScalar(1 / d);
  d = clamp(d, Math.abs(a - b) + 0.02, (a + b) * 0.9985);
  const along = (a * a + d * d - b * b) / (2 * d), off = Math.sqrt(Math.max(0, a * a - along * along));
  N.addScaledVector(D, -N.dot(D));
  if (N.lengthSq() < 1e-8) N.set(0, 0, 1).addScaledVector(D, -D.z);
  N.normalize();
  U.copy(D).multiplyScalar(along).addScaledVector(N, off).multiplyScalar(1 / a);      // direction of the upper bone
  _y.copy(U).negate();
  _z.copy(N).multiplyScalar(-fold); _z.addScaledVector(U, -_z.dot(U)).normalize();
  _x.crossVectors(_y, _z);
  qU.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  return Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
}

export class Rig {
  constructor(p, bones) {
    this.p = p; this.b = bones;
    this.reachL = new Reach(); this.reachR = new Reach();
    this.lookYaw = 0; this.lookPitch = 0; this.dt = 0; this.follow = 0;                // follow 0..1: may the hips move to help the hands
    this.elbowL = new THREE.Vector3(); this.elbowR = new THREE.Vector3(); this.knowL = false; this.knowR = false;      // where they point, when known
    // what an action writes besides its pose: the pose array in use, where its tool works, a tool standing in the work,
    // how far the carried stack goes along, the face that belongs to it
    this.pose = null; this.tip = new THREE.Vector3(); this.place = { x: 0, y: 0, z: 0, turn: 0 }; this.load = new THREE.Vector3(); this.feel = 0; this.cap = null;
    this.chestQ = new THREE.Quaternion(); this.chestP = new THREE.Vector3();
    // bridge over a cut: how far every bone was from the new motion when it started, fading out
    this.list = [bones.hips, bones.spine, bones.chest, bones.neck, bones.head, bones.upperArmL, bones.foreArmL, bones.handL, bones.upperArmR, bones.foreArmR, bones.handR,
      bones.thighL, bones.shinL, bones.footL, bones.thighR, bones.shinR, bones.footR];
    this.gap = null; this.gapT = 0; this.gapLen = 0; this.gapNew = false;
    this.gapHip = new THREE.Vector3(); this.gapRoot = new THREE.Vector3();
    // the pose shown last (trunk and arms), for the speed limit
    this.last = this.list.slice(0, 11).map(() => new THREE.Quaternion()); this.lastHip = new THREE.Vector3(); this.known = false; this.free = false;
  }
  /** Nobody moves faster than a person can, whatever was cut off by what: the trunk (at the top of the head) and each hand get
   *  there a few frames later instead of jumping. No single movement reaches these speeds by itself. */
  brake(dt, P) {
    const L = this.list, Q = this.last, hip = this.b.hips.position;
    if (this.known && !this.free && dt > 0 && dt < 0.1) {
      if (this.slow(0, 5, LEVER_T, hip.distanceTo(this.lastHip), FAST_T * dt) && !(this.gapLen > 0)) {       // the feet stay where they are
        pH.copy(hip); qH.copy(this.b.hips.quaternion);
        this.leg(P, 1, CH.fLx, this.b.thighL, this.b.shinL, this.b.footL); this.leg(P, -1, CH.fRx, this.b.thighR, this.b.shinR, this.b.footR);
      }
      this.slow(5, 8, LEVER_A, 0, FAST_A * dt); this.slow(8, 11, LEVER_A, 0, FAST_A * dt);
    }
    for (let i = 0; i < 11; i++) Q[i].copy(L[i].quaternion);
    this.lastHip.copy(hip); this.known = true;
  }
  slow(from, to, lever, sum, most) {
    const L = this.list, Q = this.last;
    // angle between two turns a hair apart = 2 * sqrt(1 - dot^2)
    for (let i = from; i < to; i++) { const d = L[i].quaternion.dot(Q[i]); sum += lever[i - from] * 2 * Math.sqrt(Math.max(0, 1 - d * d)); }
    if (sum <= most) return false;
    const k = most / sum;
    for (let i = from; i < to; i++) setQ(L[i], qB.copy(Q[i]).slerp(L[i].quaternion, k));
    if (from === 0) this.b.hips.position.lerpVectors(this.lastHip, this.b.hips.position, k);
    return true;
  }
  /** The next pose may be anything: the body gets there smoothly within `secs` instead of jumping. */
  bridge(secs = 0.22) {
    this.gap ??= this.list.map(() => new THREE.Quaternion());
    for (let i = 0; i < this.list.length; i++) this.gap[i].copy(this.list[i].quaternion);
    this.gapHip.copy(this.b.hips.position); this.gapRoot.copy(this.b.root.position);
    this.gapT = 0; this.gapLen = secs; this.gapNew = true;
  }
  /** Fade the gap of the last cut (after a pose has been applied). */
  heal(dt) {
    const L = this.list, G = this.gap;
    if (this.gapNew) {                                    // old pose -> old minus new
      this.gapNew = false;
      for (let i = 0; i < L.length; i++) G[i].premultiply(qA.copy(L[i].quaternion).invert());
      this.gapHip.sub(this.b.hips.position); this.gapRoot.sub(this.b.root.position);
    } else this.gapT += dt;
    const u = clamp(this.gapT / this.gapLen, 0, 1), k = 1 - u * u * (3 - 2 * u);
    if (k <= 0) { this.gapLen = 0; return; }
    for (let i = 0; i < L.length; i++) setQ(L[i], qB.copy(L[i].quaternion).multiply(qA.identity().slerp(G[i], k)));
    this.b.hips.position.addScaledVector(this.gapHip, k); this.b.root.position.addScaledVector(this.gapRoot, k);
  }
  /** Pose array -> bones. */
  apply(P, dt = 0) {
    const p = this.p, b = this.b;
    this.dt = dt;
    b.root.position.y = P[CH.hop]; b.root.position.z = P[CH.rootZ]; b.root.position.x = 0;
    // trunk
    pH.set(P[CH.hipX], p.hipY + P[CH.hipY], P[CH.hipZ]);
    b.hips.position.copy(pH);
    euler(qH, P[CH.hipRx], P[CH.hipRy], P[CH.hipRz], 'YXZ'); setQ(b.hips, qH);
    euler(qA, P[CH.spRx] * 0.5, P[CH.spRy] * 0.5, P[CH.spRz] * 0.5, 'YXZ'); setQ(b.spine, qA); setQ(b.chest, qA);
    qT.multiplyQuaternions(qH, qA);
    pC.set(0, p.spineY - p.hipY, 0).applyQuaternion(qH).add(pH).add(_v0.set(0, p.chestY - p.spineY, 0).applyQuaternion(qT));
    qC.multiplyQuaternions(qT, qA);
    // shoulders and wrists asked for (used again by arm)
    const L = this.reachL.w > 0.001, R = this.reachR.w > 0.001;
    if (L) this.ends(1, this.reachL, SL, TL);
    if (R) this.ends(-1, this.reachR, SR, TR);
    // hands that would not get there: the body goes along, from the hips, a few centimetres (arms are never stretched)
    if (this.follow > 0.01) {
      const max = (p.upper + p.fore) * 0.985, m2 = max * max;
      if (R && SR.distanceToSquared(TR) > m2) this.lean(TR, SR, this.reachR.w, max);
      if (L && SL.distanceToSquared(TL) > m2) this.lean(TL, SL, this.reachL.w, max);
      b.hips.position.copy(pH);
    }
    this.chestQ.copy(qC); this.chestP.copy(pC);
    const hx = P[CH.headRx] + this.lookPitch, hy = P[CH.headRy] + this.lookYaw, hz = P[CH.headRz];
    euler(qA, hx * 0.35, hy * 0.4, hz * 0.4, 'YXZ'); setQ(b.neck, qA);
    euler(qA, hx * 0.65, hy * 0.6, hz * 0.6, 'YXZ'); setQ(b.head, qA);
    this.arm(P, 1, CH.aLlift, b.upperArmL, b.foreArmL, b.handL, this.reachL);
    this.arm(P, -1, CH.aRlift, b.upperArmR, b.foreArmR, b.handR, this.reachR);
    this.leg(P, 1, CH.fLx, b.thighL, b.shinL, b.footL);
    this.leg(P, -1, CH.fRx, b.thighR, b.shinR, b.footR);
    if (this.gapLen > 0) this.heal(dt);
    this.brake(dt, P);
  }

  /** Where a shoulder is, and where the wrist has to go for this pull: the palm's place minus the palm's offset in the hand. */
  ends(s, r, sh, wr) {
    const p = this.p;
    sh.set(s * p.shX, p.shY - p.chestY, 0).applyQuaternion(qC).add(pC);
    wr.set(-s * 0.012, -p.palm, 0).applyQuaternion(r.q).negate().add(r.p);
  }
  lean(wr, sh, w, max) {
    const d = D.subVectors(wr, sh).length();
    D.multiplyScalar((w * this.follow * 0.16 * (1 - Math.exp((max - d) / 0.13))) / d);
    if (D.y > 0.012) D.y = 0.012;
    pH.add(D); pC.add(D); SL.add(D); SR.add(D);
  }

  arm(P, s, c, up, fore, hand, r) {
    const p = this.p;
    // R = Rx(-lift) Rz(out) Ry(twist)
    euler(qA, -P[c], -s * P[c + 2], s * P[c + 1], 'XZY');
    let bend = P[c + 3];
    euler(qB, P[c + 4], s * P[c + 5], s * P[c + 6], 'XYZ');              // hand, relative to the forearm
    if (r.w > 0.001) {
      S.copy(s > 0 ? SL : SR); T.copy(s > 0 ? TL : TR);
      const w = r.w > 0.999 ? 1 : r.w;                                       // (nearly always 1)
      N.copy(r.pole); if (w < 1) N.normalize();
      qH2.copy(r.q);
      if (w < 1) {
        // half-way: from where the wrist and the elbow would be without the pull. Points are blended, not angles: two
        // arm poses can be half a turn apart, and the shorter way round would flip from one frame to the next.
        qU.multiplyQuaternions(qC, qA);                                   // upper arm in person space
        qT.multiplyQuaternions(qU, qE.setFromAxisAngle(X1, -bend));       // forearm
        F.set(0, -p.upper, 0).applyQuaternion(qU).add(S).add(_v0.set(0, -p.fore, 0).applyQuaternion(qT));
        T.lerpVectors(F, T, w);
        N.lerp(_v0.set(0, 0, -1).applyQuaternion(qU), 1 - w); N.x += s * 0.5 * w * (1 - w); N.y -= 0.3 * w * (1 - w);
        qH2.multiplyQuaternions(qT, qB).slerp(r.q, r.wq);
      }
      const near = D.subVectors(T, S).length();                           // on its way the hand passes the shoulder in front, not through it
      if (near < 0.2) { T.x += s * 0.6 * (0.2 - near); T.z += 1.4 * (0.2 - near); }
      // the elbow swings round at a human speed, also where the asked direction flips (arm nearly in line with its pole)
      if (near < 0.2) D.subVectors(T, S);
      D.normalize(); N.addScaledVector(D, -N.dot(D));
      const was = s > 0 ? this.elbowL : this.elbowR;
      if (N.lengthSq() < 1e-6) N.copy(was);
      N.normalize();
      if (s > 0 ? this.knowL : this.knowR) {
        // (nearly always it hardly moved: 1 - dot = angle squared / 2)
        const most = 13 * this.dt;
        if (1 - was.dot(N) > most * most * 0.4 + 1e-7 && F.copy(was).addScaledVector(D, -was.dot(D)).lengthSq() > 1e-4) {
          const a = F.normalize().angleTo(N);
          if (a > most + 1e-4) { const side = _v0.crossVectors(F, N); if (side.lengthSq() < 1e-6) side.copy(D); N.copy(F).applyAxisAngle(side.normalize(), most); }
        }
      }
      was.copy(N); if (s > 0) this.knowL = true; else this.knowR = true;
      bend = solve2(p.upper, p.fore, 1);
      qA.copy(qC).invert().multiply(qU);                                  // into chest space
      // the hand keeps its asked orientation in person space
      qB.multiplyQuaternions(qC, qA).multiply(qE.setFromAxisAngle(X1, -bend)).invert().multiply(qH2);
    }
    else if (s > 0) this.knowL = false; else this.knowR = false;
    setQ(up, qA);
    setQ(fore, qT.setFromAxisAngle(X1, -bend));
    setQ(hand, qB);
  }

  leg(P, s, c, thigh, shin, foot) {
    const p = this.p, pitch = P[c + 3], yaw = s * P[c + 4];
    // the ankle over a sole that lies flat at (x, y, z), rolled over the toe cap (heel up) or the heel (toes up)
    const zp = (pitch > 0 ? 0.137 : -0.077) * (0.5 + 0.5 * p.limb), dy = p.ankle, dz = -zp, cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y = dy * cp - dz * sp, z = zp + dy * sp + dz * cp;
    T.set(s * (p.legX + P[c]) + Math.sin(yaw) * z, P[c + 1] + y, P[c + 2] + Math.cos(yaw) * z);
    S.set(s * p.legX, p.hipJ - p.hipY, 0).applyQuaternion(qH).add(pH);
    const out = yaw * 0.7 + s * P[CH.kneeOut];
    N.set(Math.sin(out), 0, Math.cos(out)).applyQuaternion(qT.copy(qH).slerp(qA.identity(), 0.5));
    const bend = solve2(p.thigh, p.shin, -1);
    // foot in person space: yaw then pitch
    euler(qB, pitch, yaw, 0, 'YXZ');
    qA.multiplyQuaternions(qU, qT.setFromAxisAngle(X1, bend));             // shin
    qB.premultiply(qA.invert());
    setQ(foot, qB);
    setQ(shin, qT);
    setQ(thigh, qA.copy(qH).invert().multiply(qU));
  }
}
