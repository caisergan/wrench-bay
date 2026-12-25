// Two-post car lift. The arms are swung out beside the posts while the bay is empty, so a car can drive in; with the first
// centimetres of travel they turn under the car and their rubber pads meet its sills, then car and arms rise together.
// Two looks, one machine: `red` for the garage, `gold` for the Platinum Club (navy posts, gold caps and arms, its lamp is a ring of light in the floor).
import * as THREE from 'three';
import { crowd } from '../crowd.js';
import { LAYOUT as L } from '../../config.js';
import { Sculpt, softMat } from './sculpt.js';
import { undersides, ground, contact } from './shade.js';
import { TONE, darker, lighter, mix } from './color.js';

export const LIFT_RISE = 0.9;            // how far a car goes up at setHeight(1)
const X = L.liftPostOffsetX, H = 2.2;
/** Where a pad touches the car (its x and z from the lift's centre) and how high the sills of a normal car are. */
export const LIFT_PAD = { x: 0.5, z: 0.4, y: 0.205 };
const PIVOT = { x: X - 0.22, z: 0.1 };
const REACH = Math.hypot(PIVOT.x - LIFT_PAD.x, LIFT_PAD.z - PIVOT.z), IN = Math.atan2(PIVOT.x - LIFT_PAD.x, LIFT_PAD.z - PIVOT.z), OUT = 0.06, FOLD = 0.87;
const TAKE = 0.08;                       // the part of the travel in which the arms swing in
const RED = [0xd05a4a, 0xec7565], INK = 0x26313b, NAVY = [0x1b2c3b, 0x2a4256], GOLD = [0xb98f45, 0xd3ad66];

let base = null, arm = {}, dome = null, cast = null, goldBase = null, ring = null;
function baseGeo() {
  if (base) return base;
  const k = new Sculpt({ shades: [undersides(), ground({ y0: 0, h: 0.5, k: 0.18 }), ...[-1, 1].map((s) => contact({ x: s * X, z: 0, rx: 0.34, k: 0.2 }))] });
  // cable cover on the floor between the posts, with ramps for the wheels
  k.extrude([[-0.19, 0], [0.19, 0], [0.11, 0.036, 0.02], [-0.11, 0.036, 0.02]], 2 * X - 0.54, 0x7f8c96, X - 0.27, 0, 0, { ry: -Math.PI / 2, bevel: 0, fade: 0 });
  for (const s of [-1, 1]) k.at(s * X, 0, 0, s < 0 ? Math.PI : 0, () => {            // local -x looks at the car
    k.box(0.52, 0.045, 0.52, INK, 0, 0, 0, { r: 0.018, open: 'y' });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(0.034, 0.036, 0.03, TONE.steel, a * 0.2, 0.045, b * 0.2, { seg: 6, r: 0 });
    // the column: a steel channel, open towards the car, with the lifting chain in the slot
    const w = 0.15, q = 0.055, d = 0.03;
    k.extrude([[-w, -w, d], [w, -w, d], [w, w, d], [-w, w, d], [-w, q], [-w + 0.12, q], [-w + 0.12, -q], [-w, -q]], H, RED, 0, 0.045, 0, { flat: true, bevel: 0.012, fade: 0.12 });
    k.box(0.02, H - 0.1, 0.108, INK, -w + 0.112, 0.06, 0, { r: 0, open: 'yYXzZ', fade: 0 }); k.box(0.03, H - 0.1, 0.034, TONE.steelMid, -w + 0.09, 0.06, 0, { r: 0, open: 'yYX', fade: 0 });
    // warning sleeve at bumper height, on the three outer sides
    for (let i = 0; i < 4; i++) k.curtain([[-w, w + 0.007], [w + 0.007, w + 0.007, 0.03], [w + 0.007, -w - 0.007, 0.03], [-w, -w - 0.007]], [0, 0.12], i % 2 ? INK : TONE.mustard, 0, 0.14 + i * 0.12, 0, {});
    // stiffener behind the foot, head plate with the chain wheel's cover
    k.box(0.05, 0.3, 0.1, RED[0], w + 0.045, 0.04, 0, { r: 0.02, open: 'xy' });
    k.box(0.37, 0.075, 0.37, TONE.mustard, 0, 0.045 + H, 0, { r: 0.028, open: 'y', fade: 0 });
    k.box(0.21, 0.035, 0.21, TONE.mustardDeep, 0, 0.115 + H, 0, { r: 0.014, open: 'y', fade: 0 });
  });
  // left post: control panel facing the player, motor and oil tank on the outside, hose to the floor
  k.at(-X, 0, 0, 0, () => {
    k.box(0.24, 0.36, 0.09, TONE.cream, 0, 0.98, 0.19, { r: 0.025, open: 'z', fade: 0.08 });
    k.box(0.17, 0.09, 0.014, 0x2c5061, 0, 1.2, 0.236, { r: 0.006, open: 'z', fade: 0 });
    for (const [x, c] of [[-0.05, 0x4fb565], [0.05, 0xd94848]]) k.drum(0.034, 0.03, c, x, 1.08, 0.24, { axis: 'z', seg: 9, r: 0.008 });
    k.cyl(0.085, 0.085, 0.3, 0x50606d, -0.25, 1.42, 0, { seg: 11, r: 0.03, open: '' }); k.box(0.17, 0.34, 0.2, TONE.navy, -0.235, 1.07, 0, { r: 0.03 });
    k.tube([[-0.24, 1.08, 0.05], [-0.24, 0.3, 0.06], [-0.17, 0.09, 0.06]], 0.018, INK, 0, 0, 0, { sides: 5, bend: 0.1 });
  });
  k.cyl(0.085, 0.1, 0.05, INK, X, 0.145 + H, 0, { seg: 10, r: 0.012 });               // foot of the beacon
  return (base = k.geometry());
}
/** What throws the shadow: plain boxes hidden inside columns, head plates and motor (the shadow pass costs more than the picture). */
function castGeo() {
  if (cast) return cast;
  const k = new Sculpt(), c = 0x2b3037, o = { r: 0, open: 'y', fade: 0 };
  for (const s of [-1, 1]) { k.box(0.165, H, 0.28, c, s * (X + 0.06), 0.02, 0, o); k.box(0.34, 0.05, 0.34, c, s * X, 0.055 + H, 0, { r: 0, fade: 0 }); }
  k.box(0.13, 0.6, 0.13, c, -X - 0.24, 1.09, 0, { r: 0, fade: 0 });
  return (cast = k.geometry());
}
/** The club's posts: the same places, sizes and lifting chain, but closed, smooth and dark, with one gold cap each and no warning stripes. */
function goldGeo() {
  if (goldBase) return goldBase;
  const k = new Sculpt({ shades: [undersides(), ground({ y0: 0, h: 0.5, k: 0.18 })] });
  k.extrude([[-0.19, 0], [0.19, 0], [0.11, 0.036, 0.02], [-0.11, 0.036, 0.02]], 2 * X - 0.54, 0x3a4c5b, X - 0.27, 0, 0, { ry: -Math.PI / 2, bevel: 0, fade: 0 });
  for (const s of [-1, 1]) k.at(s * X, 0, 0, s < 0 ? Math.PI : 0, () => {            // local -x looks at the car
    k.box(0.52, 0.045, 0.52, NAVY[0], 0, 0, 0, { r: 0.02, open: 'y' });
    const w = 0.15, q = 0.055, d = 0.05;
    // in two lengths: the joint at 0.9 m gives the post corners at door height, where people/doors.js measures it
    const post = [[-w, -w, 0.02], [w, -w, d, 2], [w, w, d, 2], [-w, w, 0.02], [-w, q], [-w + 0.12, q], [-w + 0.12, -q], [-w, -q]], mid = mix(NAVY[0], NAVY[1], 0.4), J = 0.855;
    k.extrude(post, J, [NAVY[0], mid], 0, 0.045, 0, { flat: true, bevel: 0, fade: 0.12 }); k.extrude(post, H - J, [mid, NAVY[1]], 0, 0.045 + J, 0, { flat: true, bevel: 0.012, fade: 0 });
    k.box(0.02, H - 0.1, 0.108, 0x101b25, -w + 0.112, 0.06, 0, { r: 0, open: 'yYXzZ', fade: 0 }); k.box(0.03, H - 0.1, 0.034, GOLD[0], -w + 0.09, 0.06, 0, { r: 0, open: 'yYX', fade: 0 });
    k.box(0.38, 0.09, 0.38, GOLD, 0, 0.045 + H, 0, { r: 0.035, n: 2, open: 'y', fade: 0 });
  });
  // left post: a small panel facing the player, the drive in one closed housing outside
  k.at(-X, 0, 0, 0, () => {
    k.box(0.2, 0.3, 0.05, NAVY[1], 0, 1.0, 0.17, { r: 0.02, open: 'z', fade: 0 }); k.box(0.13, 0.08, 0.012, 0x9ed4d8, 0, 1.17, 0.196, { r: 0.005, open: 'z', fade: 0 });
    for (const [x, c] of [[-0.04, 0x4fb565], [0.04, 0xd94848]]) k.drum(0.026, 0.026, c, x, 1.08, 0.2, { axis: 'z', seg: 8, r: 0.006 });
    k.box(0.19, 0.78, 0.24, NAVY, -0.23, 0.92, 0, { r: 0.05, n: 2, fade: 0.1 });
  });
  return (goldBase = k.geometry());
}
/** Ring of light in the floor round the bay, and a small light on each cap: one mesh, its material carries the colour of the state. */
export const LIFT_RING = { r: 1.66, w: 0.085 };
function ringGeo() {
  if (ring) return ring;
  const k = new Sculpt(), N = 72, a = LIFT_RING.r - LIFT_RING.w / 2, b = LIFT_RING.r + LIFT_RING.w / 2;
  k.lathe([[b, 0.02], [a, 0.02]], 0xffffff, 0, 0, 0, { seg: N, fade: 0 });
  for (const s of [-1, 1]) k.cyl(0.075, 0.075, 0.03, 0xffffff, s * X, 0.135 + H, 0, { seg: 10, r: 0.01, fade: 0 });
  return (ring = k.geometry());
}
/** One arm: hinge at the origin, reaching along +z. Same shape for all four, so they are instances of one mesh.
 *  The hinge ends at 0.195: an open door's lower edge (0.21 and up) passes over it. */
function armGeo(look) {
  if (arm[look]) return arm[look];
  const k = new Sculpt({ shades: [undersides()] }), gold = look === 'gold';
  k.cyl(0.092, 0.092, 0.135, gold ? NAVY : [RED[0], 0xd95f4f], 0, 0.035, 0, { seg: 10, r: 0.016 }); k.cyl(0.045, 0.045, 0.03, gold ? GOLD[1] : TONE.steel, 0, 0.165, 0, { seg: 6, r: 0 });
  k.box(0.112, 0.075, 0.26, gold ? GOLD[0] : 0x52616e, 0, 0.052, 0.2, { r: 0.016, open: 'yz' }); k.box(0.078, 0.05, 0.25, gold ? GOLD[1] : TONE.steel, 0, 0.062, REACH - 0.09, { r: 0.012, open: 'yz' });
  k.cyl(0.05, 0.055, 0.035, 0x52616e, 0, 0.105, REACH, { seg: 8, r: 0 }); k.cyl(0.032, 0.032, 0.05, TONE.steel, 0, 0.13, REACH, { seg: 6, r: 0, open: 'yY' });
  k.cyl(0.078, 0.07, 0.04, 0x2b3037, 0, LIFT_PAD.y - 0.04, REACH, { seg: 10, r: 0.01 });
  return (arm[look] = k.geometry());
}
/** Beacon: ribbed dome. White: its material carries the colour of the state. */
function domeGeo() {
  if (dome) return dome;
  const k = new Sculpt();
  k.lathe([[0.075, 0], [0.078, 0.1, 0.03], [0.045, 0.165, 0.04], [0, 0.175]], 0xffffff, 0, 0, 0, { seg: 10, fade: 0 });
  for (const s of [0, 1]) k.box(0.18, 0.12, 0.035, 0xffffff, 0, 0.005, 0, { r: 0.012, ry: s * Math.PI / 2, open: 'y', fade: 0 });
  return (dome = k.geometry());
}
const LAMP = {
  idle: new THREE.MeshLambertMaterial({ color: 0x8f9aa3 }), amber: new THREE.MeshBasicMaterial({ color: 0xffb21e }),
  amberDim: new THREE.MeshLambertMaterial({ color: 0x9a6a1a }), green: new THREE.MeshBasicMaterial({ color: 0x6dff8a }),
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
const _ray = new THREE.Raycaster(), _o = new THREE.Vector3(), sills = new Map();

/** Colours of the gold lift's ring: calm warm white, a slow amber breath while the lift works, green when the car is done. */
const GLOW = { idle: new THREE.Color(0xf6dfb0), amber: new THREE.Color(0xffb21e), dim: new THREE.Color(0xa87320), green: new THREE.Color(0x6dff8a) };

export function createLift(look = 'red') {
  const group = new THREE.Group(), gold = look === 'gold';
  const body = new THREE.Mesh(gold ? goldGeo() : baseGeo(), softMat); crowd(body).receiveShadow = true;
  const caster = new THREE.Mesh(castGeo(), softMat); crowd(caster).castShadow = true;
  const arms = new THREE.InstancedMesh(armGeo(look), softMat, 4); arms.receiveShadow = true;
  arms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  arms.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 1.8); arms.boundingBox = new THREE.Box3(new THREE.Vector3(-1.1, 0, -0.8), new THREE.Vector3(1.1, 0.4 + LIFT_RISE, 0.8));
  const lamp = gold ? new THREE.Mesh(ringGeo(), new THREE.MeshBasicMaterial({ color: GLOW.idle })) : new THREE.Mesh(domeGeo(), LAMP.idle); if (!gold) crowd(lamp); if (!gold) lamp.position.set(X, 0.19 + H, 0);
  const platform = new THREE.Object3D();
  group.add(body, caster, arms, lamp, platform);
  let state = 'idle', t = 0, last = -1, sill = LIFT_PAD.y, lastSill = 0;

  function setHeight(h) {
    const v = Math.max(0, Math.min(1, h || 0));
    platform.position.y = v * LIFT_RISE;
    if (v === last && sill === lastSill) return;
    last = v; lastSill = sill;
    const u = Math.min(1, v / TAKE), k = u * u * (3 - 2 * u), a = OUT + (IN - OUT) * k, y = v * LIFT_RISE + (sill - LIFT_PAD.y) * k;
    _s.set(1, 1, FOLD + (1 - FOLD) * k);
    for (let i = 0; i < 4; i++) {
      const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1;
      arms.setMatrixAt(i, _m.compose(_p.set(sx * PIVOT.x, y, sz * PIVOT.z), _q.setFromAxisAngle(UP, Math.atan2(-sx * Math.sin(a), sz * Math.cos(a))), _s));
    }
    arms.instanceMatrix.needsUpdate = true;
  }
  /** Height of the underside of the sills when the car stands on its wheels: the pads meet it exactly. null = a normal car. */
  function setSill(y) { sill = y == null ? LIFT_PAD.y : Math.max(0.15, Math.min(0.34, y)); if (last >= 0) setHeight(last); }
  /** Measure the car that is about to go up (a car object with `group` and `look`); once per car type. */
  function fitTo(car) { setSill(car ? sillOf(car) : null); }
  function setLight(s) {
    state = s === 'busy' || s === 'done' ? s : 'idle';
    if (gold) return void lamp.material.color.copy(state === 'done' ? GLOW.green : state === 'busy' ? GLOW.amber : GLOW.idle);
    lamp.material = state === 'done' ? LAMP.green : state === 'busy' ? LAMP.amber : LAMP.idle;
  }
  function update(dt = 0.016) {
    t += dt;
    if (gold) { if (state === 'busy') lamp.material.color.lerpColors(GLOW.dim, GLOW.amber, 0.5 + 0.5 * Math.cos(t * 3.2)); return; }
    if (state === 'busy') { lamp.material = t % 0.8 < 0.45 ? LAMP.amber : LAMP.amberDim; lamp.rotation.y += dt * 4; }
    lamp.scale.setScalar(state === 'done' ? 1 + Math.max(0, Math.sin(t * 6)) * 0.15 : 1);
  }
  setHeight(0);
  return { group, platform, setHeight, setLight, setSill, fitTo, update };
}

/** Lowest point of the car's body above a lift pad, from the ground its wheels stand on. */
export function sillOf(car) {
  const type = car.look?.type ?? car.look?.id, g = car.group;
  const known = (car.dims ?? car.model?.dims)?.padY;          // new cars say it themselves, whatever state they are in
  if (known > 0) return known;
  if (type && sills.has(type)) return sills.get(type);
  g.updateWorldMatrix(true, true);
  let y = Infinity;
  for (const z of [-LIFT_PAD.z, LIFT_PAD.z]) {
    _ray.set(g.localToWorld(_o.set(LIFT_PAD.x, -0.3, z)), UP); _ray.far = 0.9;
    for (const h of _ray.intersectObject(g, true)) if (h.object.visible) y = Math.min(y, h.distance - 0.3);
  }
  const v = Number.isFinite(y) && y > 0.02 ? y : LIFT_PAD.y;
  // two or more flat tyres let the whole body down by up to 10 cm: such a car says nothing about its type
  if (car.types?.filter((t) => t === 'tire').length > 1) return Math.max(v, LIFT_PAD.y);
  if (type) sills.set(type, v);
  return v;
}
