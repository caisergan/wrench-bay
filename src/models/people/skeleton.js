// Proportions and bones of a person. Rest pose: standing, facing +z, feet on y = 0, arms hanging straight down.
// LEFT IS +X (the person's own left). Every bone rests unrotated, so a bone's inverse is just its rest position.
import * as THREE from 'three';

/** Bones the skin is weighted to (index = skinIndex). neck, root and headTop are joints without skin. */
export const B = {
  hips: 0, spine: 1, chest: 2, head: 3,
  upperArmL: 4, foreArmL: 5, handL: 6, upperArmR: 7, foreArmR: 8, handR: 9,
  thighL: 10, shinL: 11, footL: 12, thighR: 13, shinR: 14, footR: 15,
  eyes: 16, browL: 17, browR: 18, mouth: 19,
};
export const BONE_NAMES = Object.keys(B);

/**
 * Joint positions and thicknesses for a build { h, w } (children, tall, stocky ...). Height goes mostly into legs and
 * trunk, hardly into the head, so a child is a big head on a small body instead of a shrunk adult.
 */
export function proportions(build, shape = 0) {
  const h = build?.h ?? 1, w = build?.w ?? 1;
  const leg = h ** 1.25, trunk = h ** 1.0, head = h ** 0.38, girth = w, limb = 0.45 + 0.55 * w * h ** 0.3, arm = h ** 1.05;
  const ankle = 0.085, thigh = 0.216 * leg, shin = 0.206 * leg;
  const hipJ = ankle + (thigh + shin) * 0.985;          // thigh joints: legs almost straight at rest
  const hipY = hipJ + 0.02;
  const t = (y) => hipY + (y - 0.52) * trunk;           // trunk heights: authored for hips at 0.52
  return {
    key: `${h.toFixed(3)}|${w.toFixed(3)}|${shape}`,
    leg, trunk, head, girth, limb, arm, shape, t,
    ankle, thigh, shin, hipJ, hipY, legX: 0.105 * (0.35 + 0.65 * w),
    spineY: t(0.62), chestY: t(0.8), neckY: t(0.985), headY: t(0.985) + 0.012,
    shX: 0.245 * (0.2 + 0.8 * w), shY: t(0.925), upper: 0.2 * arm, fore: 0.185 * arm, palm: 0.052,
    headH: 0.227 * head,                                // half height of the skull; its centre sits one of these above headY
    get headC() { return this.headY + this.headH; },
    get top() { return this.headY + this.headH * 2; },
  };
}

/** Rest position of every joint in person space (feet at 0). */
export function joints(p) {
  const L = (s) => ({
    [`upperArm${s > 0 ? 'L' : 'R'}`]: [s * p.shX, p.shY, 0],
    [`foreArm${s > 0 ? 'L' : 'R'}`]: [s * p.shX, p.shY - p.upper, 0],
    [`hand${s > 0 ? 'L' : 'R'}`]: [s * p.shX, p.shY - p.upper - p.fore, 0],
    [`thigh${s > 0 ? 'L' : 'R'}`]: [s * p.legX, p.hipJ, 0],
    [`shin${s > 0 ? 'L' : 'R'}`]: [s * p.legX, p.hipJ - p.thigh, 0],
    [`foot${s > 0 ? 'L' : 'R'}`]: [s * p.legX, p.hipJ - p.thigh - p.shin, 0],
  });
  const k = p.headH / 0.227;
  return {
    root: [0, 0, 0], hips: [0, p.hipY, 0], spine: [0, p.spineY, 0], chest: [0, p.chestY, 0], neck: [0, p.neckY, 0], head: [0, p.headY, 0],
    headTop: [0, p.top, 0],
    eyes: [0, p.headC - 0.012 * k, 0.2 * k], browL: [0.088 * k, p.headC + 0.066 * k, 0.2 * k], browR: [-0.088 * k, p.headC + 0.066 * k, 0.2 * k],
    mouth: [0, p.headC - 0.1 * k, 0.2 * k],
    ...L(1), ...L(-1),
  };
}

const PARENT = {
  hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', headTop: 'head', eyes: 'head', browL: 'head', browR: 'head', mouth: 'head',
  upperArmL: 'chest', foreArmL: 'upperArmL', handL: 'foreArmL', upperArmR: 'chest', foreArmR: 'upperArmR', handR: 'foreArmR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', thighR: 'hips', shinR: 'thighR', footR: 'shinR',
};

const inverses = new Map();
/** One set of bones for a person. Returns { root, bones: { name: Bone }, skeleton }. */
export function createBones(p) {
  const J = joints(p), bones = {};
  for (const name of ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'headTop', 'eyes', 'browL', 'browR', 'mouth', 'upperArmL', 'foreArmL', 'handL',
    'upperArmR', 'foreArmR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR']) {
    const b = new THREE.Bone();
    b.name = name;
    const pa = PARENT[name], o = pa ? J[pa] : [0, 0, 0];
    b.position.set(J[name][0] - o[0], J[name][1] - o[1], J[name][2] - o[2]);
    if (pa) bones[pa].add(b);
    bones[name] = b;
  }
  let inv = inverses.get(p.key);
  if (!inv) { inv = BONE_NAMES.map((n) => new THREE.Matrix4().makeTranslation(-J[n][0], -J[n][1], -J[n][2])); inverses.set(p.key, inv); }
  return { root: bones.root, bones, skeleton: new THREE.Skeleton(BONE_NAMES.map((n) => bones[n]), inv) };
}
