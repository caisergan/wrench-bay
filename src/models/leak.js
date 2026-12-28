// Oil leak fx in WORLD space. A leaking car calls leakDrop() every so often: a drop falls from under its engine and
// lands as a dark spot on the floor, where it stays (the oil never rides along with the car). A moving car loses a small
// drop every 1.5 to 2.5 m (cars call as often as they like, most of those drops are skipped here), gone after 8 to 10 s;
// a parked car keeps hitting the same spot, which spreads into a puddle that stays behind when the car drives off. Every car shares three InstancedMeshes (falling
// drops, drip spots, puddles), so the whole effect costs 3 draw calls. updateLeaks(dt) must be called once per frame
// (gameplay's car system does it; the model preview calls it from its own loop). No engine import on purpose: the
// models stay usable without the game (preview, icon renderer).
import * as THREE from 'three';
import { rowSeen } from './crowd.js';
import { litMat } from './voxel.js';
import { blobGeo, dropGeo } from './world/puddle.js';

const MAX_SPOTS = 240;
const MAX_PUDDLES = 24;
const MAX_DROPS = 48;
const FLOOR_Y = 0.042;     // just above the painted floor markings (they top out at ~0.037)
const GRAVITY = 12;
const DROP_R = 0.11;       // radius of the spot one drop leaves
const PUDDLE_AT = 0.2;     // a spot this big is drawn as a puddle
const PUDDLE_R = 0.6;      // a puddle stops growing here (just wide enough to peek out from under a parked car)
const GROW = 1.2;          // area one drop adds to a puddle, in DROP_R^2 units
const MERGE = 0.22;        // a drop landing within (radius + MERGE) of its car's newest spot grows that spot
const SPOT_LIFE = [6.4, 8]; // seconds a spot stays at full size (every drop that lands on it restarts the clock); with SHRINK it is gone after 8 to 10
const TRAIL = [1.5, 2.5];  // metres between two drops of a car that moves
const STAYS = 0.36;        // drops within this of each other: the car stands
const PUDDLE_LIFE = 16;
const SHRINK = 1.8;        // seconds to shrink away

// unit radius, flat, scaled in x/z per instance (shapes: world/puddle.js)
export const dripGeo = blobGeo({ seg: 12, wobble: (a) => 1 + 0.08 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 3), glint: [3, 3, 0.45, 0.7] });
export const puddleGeo = blobGeo({ seg: 26, wobble: (a) => 1.1 + 0.13 * Math.sin(a * 2 + 0.4) + 0.1 * Math.sin(a * 3 + 1.9) + 0.06 * Math.sin(a * 5 + 0.8), glint: [7, 5, 0.68, 0.8] });
const fallGeo = dropGeo(0.042, 0.15, 0x232a34, 0x8ea4bf);

let parent = null, dripMesh = null, puddleMesh = null, dropMesh = null;
const spots = [];   // { x, z, y, rot, sx, sz, r, target, age, life, owner }
const drops = [];   // { x, y, z, vy, owner }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
let layer = 0;
const span = (r) => r[0] + Math.random() * (r[1] - r[0]);
let cars = new WeakMap();   // owner -> { x, z: where it was at its last calls, n: how many of them there, ox, oz: its last drop on the road, next: metres to the next one }

/** Does this drop fall? A car that stands loses every one of them, a car that drives one now and then. */
function falls(x, z, owner) {
  let c = cars.get(owner);
  if (!c) { cars.set(owner, c = { x, z, n: 0, ox: x, oz: z, next: span([0.4, 1.6]) }); return false; }
  if (Math.hypot(x - c.x, z - c.z) > STAYS) { c.x = x; c.z = z; c.n = 0; } else c.n++;
  if (c.n < 2 && Math.hypot(x - c.ox, z - c.oz) < c.next) return false;
  c.ox = x; c.oz = z; c.next = span(TRAIL);
  return true;
}

function instanced(geo, n) {
  const m = new THREE.InstancedMesh(geo, litMat, n);
  m.castShadow = false;
  m.receiveShadow = true;
  rowSeen(m);
  m.count = 0;
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.name = 'oil-leak';
  return m;
}

function ensure(p) {
  if (!dripMesh) {
    dripMesh = instanced(dripGeo, MAX_SPOTS);
    puddleMesh = instanced(puddleGeo, MAX_PUDDLES);
    dropMesh = instanced(fallGeo, MAX_DROPS);
    dropMesh.receiveShadow = false;
  }
  if (parent !== p) {   // first use, or the world was rebuilt: start clean in the new parent
    spots.length = 0; drops.length = 0; cars = new WeakMap();
    parent = p;
    p.add(dripMesh, puddleMesh, dropMesh);
  }
}

/**
 * One drop of oil from a leaking car. (x, y, z) in `p`'s space (the car's parent): the point under the engine it
 * falls from. `owner` is any object unique to the car (drops of the same car merge into one puddle).
 */
export function leakDrop(p, x, y, z, owner) {
  if (!p) return;
  ensure(p);
  if (drops.length >= MAX_DROPS || (owner && !falls(x, z, owner))) return;
  drops.push({ x, y, z, vy: -0.4, owner });
}

function land(d) {
  let s = null;
  for (let i = spots.length - 1; i >= 0; i--) if (spots[i].owner === d.owner) { s = spots[i]; break; }
  if (s && s.age < s.life && Math.hypot(d.x - s.x, d.z - s.z) < s.target + MERGE) {
    s.target = Math.min(PUDDLE_R, Math.sqrt(s.target * s.target + GROW * DROP_R * DROP_R));
    s.age = 0;
    s.life = s.target >= PUDDLE_AT ? PUDDLE_LIFE : span(SPOT_LIFE);
    return;
  }
  if (spots.length >= MAX_SPOTS) spots.shift();   // oldest goes first
  layer = (layer + 1) % 12;
  spots.push({
    x: d.x, z: d.z, y: FLOOR_Y + layer * 0.0007, rot: Math.random() * Math.PI * 2,
    sx: 0.85 + Math.random() * 0.3, sz: 0.85 + Math.random() * 0.3,
    r: 0, target: DROP_R * (0.42 + Math.random() * 0.4), age: 0, life: span(SPOT_LIFE), owner: d.owner,
  });
}

/** Wipe the floor: stains within r of (x, z) start to shrink away now (a clue on the floor must come from the car above it). */
export function wipeLeaks(x, z, r) {
  for (const s of spots) if (Math.hypot(s.x - x, s.z - z) < r) s.life = Math.min(s.life, s.age);
}

export function updateLeaks(dt) {
  updateWater(dt);
  if (!dripMesh || (!spots.length && !drops.length && !dripMesh.count && !puddleMesh.count && !dropMesh.count)) return;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.vy -= GRAVITY * dt;
    d.y += d.vy * dt;
    if (d.y <= FLOOR_Y) { drops.splice(i, 1); land(d); }
  }
  const spread = 1 - Math.exp(-9 * dt);
  let nd = 0, np = 0;
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    s.age += dt;
    if (s.age >= s.life + SHRINK) { spots.splice(i--, 1); continue; }
    s.r += (s.target - s.r) * spread;
    const k = s.age > s.life ? 1 - (s.age - s.life) / SHRINK : 1;
    const r = Math.max(0.001, s.r * k * (2 - k));   // ease-out shrink
    _q.setFromAxisAngle(_up, s.rot);
    _m.compose(_p.set(s.x, s.y, s.z), _q, _s.set(r * s.sx, 1, r * s.sz));
    if (s.target >= PUDDLE_AT && np < MAX_PUDDLES) puddleMesh.setMatrixAt(np++, _m);
    else dripMesh.setMatrixAt(nd++, _m);
  }
  for (let i = 0; i < drops.length; i++) {
    const d = drops[i];
    const st = 1 + Math.min(0.8, -d.vy * 0.12);   // stretch while falling
    _q.identity();
    _m.compose(_p.set(d.x, d.y, d.z), _q, _s.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st)));
    dropMesh.setMatrixAt(i, _m);
  }
  dripMesh.count = nd;
  puddleMesh.count = np;
  dropMesh.count = drops.length;
  dripMesh.instanceMatrix.needsUpdate = true;
  puddleMesh.instanceMatrix.needsUpdate = true;
  dropMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- water (wet car after a wash or in the rain)
// Same idea as the oil, but water: a wet car sheds drops off its sills for a few seconds; each lands as a small damp
// patch on the floor (darker, see-through) that soaks away in a couple of seconds. A moving car leaves a short trail of
// damp spots behind it, a parked one a cluster under its sills. Two InstancedMeshes shared by every car.
const W_MAX_SPOTS = 160;
const W_MAX_DROPS = 64;
const W_FLOOR_Y = FLOOR_Y - 0.002;   // under the oil
const W_SPOT_R = 0.09;
const W_LIFE = 1.6;                  // seconds a damp spot stays before it soaks away
const W_DRY = 1.4;
const damp = new THREE.MeshBasicMaterial({ color: 0x24313b, transparent: true, opacity: 0.4, depthWrite: false });
const waterMat = new THREE.MeshLambertMaterial({ color: 0xbfe6fa, transparent: true, opacity: 0.85, flatShading: true });
const wSpotGeo = new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2).translate(0, 0.003, 0);
const wDropGeo = dropGeo(0.026, 0.09, 0xffffff, 0xffffff).translate(0, 0.045, 0);
let wParent = null, wSpotMesh = null, wDropMesh = null;
const wSpots = [];   // { x, z, r, rot, age }
const wDrops = [];   // { x, y, z, vy }

function wEnsure(p) {
  if (!wSpotMesh) {
    wSpotMesh = new THREE.InstancedMesh(wSpotGeo, damp, W_MAX_SPOTS);
    wDropMesh = new THREE.InstancedMesh(wDropGeo, waterMat, W_MAX_DROPS);
    for (const m of [wSpotMesh, wDropMesh]) {
      m.castShadow = false; m.receiveShadow = false; rowSeen(m); m.count = 0;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.name = 'water-drips';
    }
    wSpotMesh.renderOrder = 1;
  }
  if (wParent !== p) {
    wSpots.length = 0; wDrops.length = 0;
    wParent = p;
    p.add(wSpotMesh, wDropMesh);
  }
}

/** One drop of water running off a wet car, from (x, y, z) in `p`'s space (the car's parent). */
export function waterDrop(p, x, y, z) {
  if (!p) return;
  wEnsure(p);
  if (wDrops.length >= W_MAX_DROPS) return;
  wDrops.push({ x, y, z, vy: -0.6 });
}

function updateWater(dt) {
  if (!wSpotMesh || (!wSpots.length && !wDrops.length && !wSpotMesh.count && !wDropMesh.count)) return;
  for (let i = wDrops.length - 1; i >= 0; i--) {
    const d = wDrops[i];
    d.vy -= GRAVITY * dt;
    d.y += d.vy * dt;
    if (d.y <= W_FLOOR_Y) {
      wDrops.splice(i, 1);
      if (wSpots.length >= W_MAX_SPOTS) wSpots.shift();
      wSpots.push({ x: d.x, z: d.z, r: W_SPOT_R * (0.7 + Math.random() * 0.6), rot: Math.random() * 3, age: 0 });
    }
  }
  let n = 0;
  for (let i = 0; i < wSpots.length; i++) {
    const s = wSpots[i];
    s.age += dt;
    if (s.age >= W_LIFE + W_DRY) { wSpots.splice(i--, 1); continue; }
    const grow = Math.min(1, s.age * 8);
    const k = s.age > W_LIFE ? 1 - (s.age - W_LIFE) / W_DRY : 1;
    const r = Math.max(0.001, s.r * grow * (0.4 + 0.6 * k));
    _q.setFromAxisAngle(_up, s.rot);
    _m.compose(_p.set(s.x, W_FLOOR_Y, s.z), _q, _s.set(r * 1.2, 1, r));
    wSpotMesh.setMatrixAt(n++, _m);
  }
  for (let i = 0; i < wDrops.length; i++) {
    const d = wDrops[i];
    const st = 1 + Math.min(1, -d.vy * 0.15);
    _q.identity();
    _m.compose(_p.set(d.x, d.y, d.z), _q, _s.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st)));
    wDropMesh.setMatrixAt(i, _m);
  }
  wSpotMesh.count = n;
  wDropMesh.count = wDrops.length;
  wSpotMesh.instanceMatrix.needsUpdate = true;
  wDropMesh.instanceMatrix.needsUpdate = true;
}
