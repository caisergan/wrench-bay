// Spray booth, ORIGIN = car centre, front +z: a glass room with white rounded frames. Extraction floor, light boxes on the side rails (they
// glow while it works), bi-fold doors at the car's end, sliding doors at the painter's end (booth-doors.js), control column with the timer
// ring outside the north-west corner, curing lamps (upgrade), and a coloured haze while somebody sprays. Open on top: the player looks in.
import * as THREE from 'three';
import { PAINT, PAINT_COLORS } from '../../config.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { memo } from '../voxel.js';
import { TONE, css, darker, lighter, mix } from './color.js';
import { rectPts } from './outline.js';
import { ground, undersides } from './shade.js';
import { floorSheet } from './ground.js';
import { hoseReel } from './stuff.js';
import { FONT } from './signs.js';
import { stamp, part, piece, clearMat, clamp01, LAMP } from './home-kit.js';
import { boothDoors, DOOR_Y1, FOLD, SLIDE } from './booth-doors.js';

const R90 = Math.PI / 2, HW = PAINT.boothHalfW, Z0 = PAINT.boothZ[0] - PAINT.bays[0].z, Z1 = PAINT.boothZ[1] - PAINT.bays[0].z, ZC = (Z0 + Z1) / 2, LEN = Z1 - Z0;
const COL = { x: -(HW + 0.25), z: Z0 + 0.5 }, RAIL = 2.25, TILT = 0.44, FRAME = TONE.paint, GREY = 0xb9c6cc;
const MAT = {
  idle: new THREE.MeshLambertMaterial({ color: 0xdfe9ee }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }), warm: new THREE.MeshBasicMaterial({ color: 0xffc35e }), orange: new THREE.MeshBasicMaterial({ color: 0xff6a2a }),
};
/** Draw in the frame of the light box on side s: x across it (tilted towards the car), y up out of its lens. */
const lightBox = (k, s, fn) => k.at(s * (HW - 0.1), RAIL + 0.15, ZC, 0, fn, 1, 0, s * TILT);

/** The deck: pale steel with extraction slots, plain plates where the wheels run, a breath of overspray along the walls. */
function deck() {
  const x0 = -HW + 0.05, x1 = HW - 0.05, z0 = Z0 + 0.04, z1 = Z1 - 0.04, C = 0xa4b4bd;
  return floorSheet({ x0, x1, z0, z1, y: 0.03, ppm: 130 }, (p) => {
    p.fill(x0, x1, z0, z1, C);
    for (let x = x0 + 0.13; x < x1 - 0.05; x += 0.2) for (let z = z0 + 0.35; z < z1 - 0.3; z += 0.36) p.rr(x - 0.05, x + 0.05, z - 0.14, z + 0.14, 0.05, 0x7f929d, 0.75);
    for (const s of [-1, 1]) { p.rr(s * 0.6 - 0.24, s * 0.6 + 0.24, z0 + 0.3, z1 - 0.24, 0.08, lighter(C, 0.32)); for (let z = z0 + 0.6; z < z1 - 0.4; z += 0.95) p.fill(s * 0.6 - 0.24, s * 0.6 + 0.24, z, z + 0.025, darker(C, 0.2), 0.35); }
    const c = Object.values(PAINT_COLORS).map((q) => q.hex);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.spot(s * (HW - 0.18), z0 + 0.75 + i * 0.88, 0.42, 0.6, c[(i * 3 + (s > 0 ? 1 : 0)) % 6], 0.34);
    for (const [a, b] of [[z0, z0 + 0.2], [z1 - 0.2, z1]]) p.hazard(x0, x1, a, b, { step: 0.5 });
    p.edge('w', x0, x1, z0, z1, 0.6, 0.3); p.edge('e', x0, x1, z0, z1, 0.6, 0.3); p.edge('n', x0, x1, z0, z1, 0.5, 0.2);
  });
}
const numberMat = (n) => memo(mats, 'n' + n, () => canvasMat(256, 96, (g, w, h) => {
  g.fillStyle = css(TONE.mustard); g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = css(TONE.navy);
  g.font = `600 50px ${FONT}`; g.fillText('BOOTH', 98, 52); g.font = `700 86px ${FONT}`; g.fillText(String(n), 212, 54);
}));
const mats = new Map();
function canvasMat(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: t, transparent: true });
}
/** Cure timer: a ring of 12 segments, n lit from 12 o'clock. */
const timerMat = (n) => memo(mats, 't' + n, () => canvasMat(128, 128, (g) => {
  g.fillStyle = '#22384a'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.lineWidth = 20;
  for (let i = 0; i < 12; i++) { const a = -R90 + (i * Math.PI) / 6 + 0.07; g.strokeStyle = i < n ? css(TONE.mustard) : '#4a6172'; g.beginPath(); g.arc(64, 64, 46, a, a + Math.PI / 6 - 0.14); g.stroke(); }
  g.fillStyle = n >= 12 ? '#5fd38d' : '#33505f'; g.beginPath(); g.arc(64, 64, 24, 0, 7); g.fill();
}));

function frame(k) {
  for (const s of [-1, 1]) {
    const x = s * HW;
    // kick wall with extraction grilles, rounded posts and rails
    k.box(0.1, 0.36, LEN - 0.1, [darker(GREY, 0.25), GREY], x, 0, ZC, { r: 0.03, open: 'y', fade: 0.1 });
    for (let i = 0; i < 6; i++) { const z = Z0 + 0.56 + i * 1.0 - (i > 2 ? 0.02 : 0); k.box(0.02, 0.17, 0.6, 0x5a6b76, x - s * 0.055, 0.1, z, { r: 0, open: s > 0 ? 'X' : 'x' }); }
    for (const z of [Z0, ZC, Z1]) { k.box(0.13, RAIL, 0.13, FRAME, x, 0, z, { r: 0.04, open: 'yY' }); k.box(0.2, 0.05, 0.2, TONE.steelDark, x, 0, z, { r: 0, open: 'y' }); }
    k.box(0.12, 0.11, LEN, FRAME, x, RAIL - 0.09, ZC, { r: 0.04 });
    // light box: white housing on three brackets, tilted at the car; its lenses are a mesh of their own
    lightBox(k, s, () => { k.box(0.4, 0.17, LEN - 0.06, [GREY, FRAME], 0, -0.1, 0, { r: 0.05, fade: 0 }); });
    for (const z of [Z0 + 0.3, ZC, Z1 - 0.3]) k.box(0.07, 0.14, 0.09, TONE.steelDark, x - s * 0.02, RAIL - 0.02, z, { r: 0.015, open: 'yY' });
  }
  // beam and track over the car's doors, with their motor; beam over the sliding doors, long enough for the parked leaves, with its sensor
  k.box(2 * HW + 0.2, 0.24, 0.26, FRAME, 0, RAIL, Z1, { r: 0.07, n: 2 }); k.box(2 * HW - 0.1, RAIL - DOOR_Y1 + 0.01, 0.07, TONE.steelDark, 0, DOOR_Y1, Z1 + FOLD.plane, { r: 0, open: 'Y' });
  k.at(0, RAIL + 0.135, Z1 + 0.18, 0, () => k.extrude(rectPts(1.08, 0.46, 0.09), 0.05, TONE.mustard, 0, 0, -0.056, { bevel: 0.015, fade: 0 }), 1, -1.0);            // plate for the number
  k.box(0.22, 0.2, 0.24, TONE.teal, HW + 0.18, RAIL + 0.02, Z1, { r: 0.05 });
  const nz = Z0 + (SLIDE.planes[0] + SLIDE.planes[1]) / 2, nw = SLIDE.edge[0] + SLIDE.travel[0] + 0.05;
  k.box(2 * nw - 0.06, 0.03, 0.12, TONE.steelDark, 0, DOOR_Y1, nz, { r: 0, open: 'Y' }); k.box(2 * nw, 0.21, 0.19, FRAME, 0, DOOR_Y1 + 0.025, nz, { r: 0.06, n: 2 });
  k.box(1.0, 0.09, 0.15, TONE.teal, 0, DOOR_Y1 + 0.215, nz, { r: 0.035, open: 'y' }); k.box(0.2, 0.08, 0.05, TONE.iron, 0, DOOR_Y1 + 0.08, nz + 0.1, { r: 0.02 }); k.box(0.05, 0.03, 0.02, 0x5fd38d, 0.05, DOOR_Y1 + 0.105, nz + 0.125, { r: 0 });
  // control column: rounded pillar with a tilted head for the timer, start and stop, air-hose reel on its side
  k.box(0.42, 0.06, 0.42, TONE.steelDark, COL.x, 0, COL.z, { r: 0.02, open: 'y' }); k.box(0.34, 2.24, 0.34, [0x3d5b6e, 0x54798e], COL.x, 0.05, COL.z, { r: 0.07, n: 2, open: 'y', fade: 0.1 });
  k.cyl(0.13, 0.15, 0.07, TONE.navyDeep, COL.x, 2.28, COL.z, { seg: 12, r: 0.02 });
  k.at(COL.x, 1.62, COL.z + 0.17, 0, () => k.drum(0.2, 0.07, TONE.navyDeep, 0, 0, 0, { axis: 'z', seg: 18, r: 0.02 }), 1, -0.52);
  k.box(0.26, 0.24, 0.05, TONE.cream, COL.x, 0.98, COL.z + 0.17, { r: 0.02, open: 'z' }); for (const [q, c] of [[-0.06, 0x4fae6a], [0.06, 0xd8403a]]) k.drum(0.04, 0.03, c, COL.x + q, 1.1, COL.z + 0.2, { axis: 'z', seg: 9, r: 0.008 });
  k.at(COL.x - 0.17, 0, COL.z, -R90, () => hoseReel(k, { x: 0, y: 1.2, r: 0.16, c: TONE.mustard, hose: 0x3b7dd8, hang: 0.3 }));
}
const glassGeo = () => part('booth|glass', (k) => { for (const s of [-1, 1]) for (const [a, b] of [[Z0, ZC], [ZC, Z1]]) k.box(0.03, RAIL - 0.09 - 0.36, b - a - 0.12, 0xffffff, s * HW, 0.36, (a + b) / 2, { r: 0, open: 'yYzZ' }); });
const lensGeo = () => part('booth|lens', (k) => { for (const s of [-1, 1]) lightBox(k, s, () => { k.box(0.28, 0.016, LEN - 0.26, 0xffffff, 0, 0.072, 0, { r: 0, open: 'y' }); k.box(0.016, 0.1, LEN - 0.26, 0xffffff, -s * 0.206, -0.06, 0, { r: 0, open: s > 0 ? 'X' : 'x' }); }); });
// curing lamps: two reflectors a side on arms from a carrier bar, their glowing side turned to the car
const IR = [[-1, -0.62], [-1, 0.62], [1, -0.62], [1, 0.62]], irFrame = (k, s, z, fn) => k.at(s * 1.55, 1.75, z, 0, fn, 1, 0, -s * 0.6);
const irGeo = () => part('booth|ir', (k) => {
  for (const s of [-1, 1]) k.box(0.06, 0.06, 2.3, TONE.steelDark, s * 1.74, 2.08, 0, { r: 0.02 });
  for (const [s, z] of IR) { for (const d of [-0.3, 0.3]) k.box(0.04, 0.42, 0.04, TONE.steelDark, s * 1.7, 1.7, z + d, { r: 0, open: 'yY' }); irFrame(k, s, z, () => { k.box(0.52, 0.08, 0.94, TONE.coral, 0, -0.03, 0, { r: 0.035 }); k.box(0.44, 0.012, 0.86, 0xffe39a, 0, -0.044, 0, { r: 0, open: 'Y' }); }); }
});
const tubeGeo = () => part('booth|tubes', (k) => { for (const [s, z] of IR) irFrame(k, s, z, () => { for (const u of [-0.13, 0, 0.13]) k.box(0.06, 0.05, 0.8, 0xffffff, u, -0.1, 0, { r: 0 }); }); });
const poolGeo = (() => mergeGeometries([-1, 1].map((s) => new THREE.PlaneGeometry(1.1, 2.8).rotateX(-R90).translate(s * 1.22, 0.04, 0))))();
const softTex = (key, w, h, draw) => memo(mats, key, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); });
const poolTex = () => softTex('pool', 64, 128, (g, w, h) => { const f = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, h / 2); f.addColorStop(0, 'rgba(255,255,255,0.9)'); f.addColorStop(0.5, 'rgba(255,255,255,0.45)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
/** Fog that fades out towards every edge: soft puffs. */
const hazeTex = () => softTex('haze', 64, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = w * (0.3 + 0.4 * ((i * 0.618) % 1)), y = h * (0.17 + 0.66 * ((i * 0.377) % 1)), r = 11 + (i % 4) * 3, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,255,255,0.34)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, w, h); } });

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), easeOut = (t) => 1 - (1 - t) ** 3;
export function createSprayBooth(index = 0) {
  const group = new THREE.Group(), hw = HW, z0 = Z0, z1 = Z1, add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); group.add(m); return m; };
  group.add(stamp('booth', (g) => g.add(deck())));
  add(piece(part('booth|frame', frame, [undersides(), ground({ h: 0.6, k: 0.14 })]), undefined, { cast: true, receive: true }));
  add(piece(glassGeo(), clearMat, { order: 3 }));
  const lens = add(new THREE.Mesh(lensGeo(), MAT.idle));
  const leaves = boothDoors({ hw, z0, z1 });
  add(piece(leaves.frame, undefined, { cast: true, receive: true })); add(piece(leaves.glass, clearMat, { order: 3 }));
  const timer = add(new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.33), timerMat(0)), COL.x, 1.62 + 0.0195, COL.z + 0.17 + 0.0345); timer.rotation.x = -0.52;
  const num = add(new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.37), numberMat(index + 1)), 0, RAIL + 0.135, Z1 + 0.18); num.rotation.x = -1.0;       // on a tilted plate, read from above
  const beacon = add(piece(part('booth|beacon', (k) => k.lathe([[0.095, 0], [0.095, 0.1, 0.05, 2], [0, 0.17]], 0xffffff, 0, 0, 0, { seg: 12, fade: 0 })), LAMP.off), COL.x, 2.34, COL.z);
  // curing lamps (upgrade): housings, tubes in a material of their own (they pulse), a glow on the deck while they bake
  const ir = new THREE.Group(), irMat = new THREE.MeshBasicMaterial({ color: 0x8a4a30 }), poolMat = new THREE.MeshBasicMaterial({ map: poolTex(), color: 0xff7a3a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const pool = new THREE.Mesh(poolGeo, poolMat); pool.visible = false; ir.add(piece(irGeo()), new THREE.Mesh(tubeGeo(), irMat), pool); ir.visible = false; group.add(ir);
  // overspray: three soft layers low in the booth (a fog has no surface, so never a box)
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: hazeTex(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), haze = new THREE.Group();
  for (const y of [0.35, 0.8, 1.25]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * (hw - 0.15), LEN - 0.3), hazeMat); m.rotation.x = -R90; m.position.set(0, y, ZC); m.renderOrder = 2; haze.add(m); }
  haze.visible = false; group.add(haze);

  const box = (a, b, c, d) => ({ minX: a, maxX: b, minZ: c, maxZ: d });
  group.userData.obstacles = [box(-hw - 0.08, -hw + 0.08, z0, z1), box(hw - 0.08, hw + 0.08, z0, z1), box(COL.x - 0.21, COL.x + 0.21, COL.z - 0.21, COL.z + 0.21)];
  // door solids by state (local; gameplay swaps them as the doors move): folded stacks in front of the south corners, the shut south doors,
  // leaves parked beside the north corners (a shut north door has none: it opens for whoever walks up to it)
  const nx0 = SLIDE.edge[0] + SLIDE.travel[0] - SLIDE.width[0] - 0.01, nx1 = SLIDE.edge[0] + SLIDE.travel[0] + 0.01, nzA = z0 + SLIDE.planes[1] - 0.03, nzB = z0 + SLIDE.planes[0] + 0.03;
  group.userData.doorSolids = {
    southOpen: [-1, 1].map((s) => box(s < 0 ? -hw - 0.06 : hw - 0.24, s < 0 ? -hw + 0.24 : hw + 0.06, z1 + 0.04, z1 + 1.02)), southShut: [box(-hw - 0.06, hw + 0.06, z1 + 0.04, z1 + 0.13)],
    northOpen: [-1, 1].map((s) => box(s < 0 ? -nx1 : nx0, s < 0 ? -nx0 : nx1, nzA, nzB)), northShut: [],
  };
  let state = 'idle', irOn = false, hazeTarget = 0, t = 0, doneT = 0, lastTimer = -1, lastUpd = -1e9, doorsDriven = false;    // doorsDriven: gameplay calls setDoors; previews follow the lamp
  // closed fraction c per mouth, eased from `from` to `to` over T s (a reversal starts from where the leaves are, so they never jump)
  const doors = [{ c: 0, from: 0, to: 0, t: 0, T: 0, ease: easeInOut, shut: 1.15, open: 0.9, openEase: easeInOut }, { c: 0, from: 0, to: 0, t: 0, T: 0, ease: easeInOut, shut: 0.75, open: 0.38, openEase: easeOut }];
  function doorTo(d, closed) {
    const to = closed ? 1 : 0;
    if (to === d.to) return;
    d.from = d.c; d.to = to; d.t = 0; d.T = Math.max(0.12, Math.abs(to - d.c) * (closed ? d.shut : d.open)); d.ease = closed ? easeInOut : d.openEase;
  }
  function stepDoors(dt) {
    let moved = false;
    for (const d of doors) { if (d.c === d.to) continue; d.t = Math.min(d.T, d.t + dt); d.c = d.t >= d.T ? d.to : d.from + (d.to - d.from) * d.ease(d.t / d.T); moved = true; }
    if (moved) leaves.pose(doors[0].c, doors[1].c);
  }
  // gameplay only updates a booth while it is on screen: one that was not updated lately jumps straight to its current state
  const stale = () => performance.now() - lastUpd > 300;
  function settle() {
    let moved = false;
    for (const d of doors) if (d.c !== d.to) { d.c = d.to; moved = true; }
    if (moved) leaves.pose(doors[0].c, doors[1].c);
    hazeMat.opacity = hazeTarget; haze.visible = hazeTarget > 0;
  }
  /** south / north: true = shut. Safe to call every frame. */
  function setDoors(south, north) { doorsDriven = true; doorTo(doors[0], !!south); doorTo(doors[1], !!north); if (stale()) settle(); }
  function setLamp(s) {
    state = ['idle', 'spray', 'cure', 'done'].includes(s) ? s : 'idle';
    lens.material = state === 'idle' ? MAT.idle : state === 'cure' ? MAT.warm : MAT.white;
    beacon.material = state === 'spray' ? LAMP.amber : state === 'cure' ? MAT.orange : state === 'done' ? LAMP.green : LAMP.off;
    if (!doorsDriven) { const shut = state === 'spray' || state === 'cure'; doorTo(doors[0], shut); doorTo(doors[1], shut); }
    if (stale()) settle();
    doneT = 0;
    if (state === 'idle') setTimer(0);
    irMat.color.setHex(state === 'cure' ? 0xff7a3a : 0x8a4a30); pool.visible = state === 'cure'; poolMat.opacity = state === 'cure' ? 0.85 : 0;
  }
  function setTimer(k) { const n = Math.round(clamp01(k) * 12); if (n !== lastTimer) { lastTimer = n; timer.material = timerMat(n); } }
  function setHaze(hex) {
    if (hex === null || hex === undefined || hex === false) hazeTarget = 0;
    else { hazeMat.color.setHex(mix(hex, 0xffffff, 0.3)); hazeTarget = 0.12 * 2.4; haze.visible = true; }                  // a light coloured fog, never a solid tint
    if (stale()) settle();
  }
  function setIR(on) { irOn = !!on; ir.visible = irOn; }
  function update(dt = 0.016) {
    if (stale()) settle();
    lastUpd = performance.now(); t += dt;
    stepDoors(dt);
    const o = hazeMat.opacity;
    if (o !== hazeTarget) { hazeMat.opacity = hazeTarget > o ? Math.min(hazeTarget, o + dt * 0.6) : Math.max(hazeTarget, o - dt * 0.6); if (hazeMat.opacity <= 0.002 && hazeTarget === 0) haze.visible = false; }
    if (state === 'done') { doneT += dt; beacon.material = doneT < 0.9 && Math.floor(doneT / 0.15) % 2 ? LAMP.off : LAMP.green; }
    if (irOn && state === 'cure') { const k = 0.9 + 0.1 * Math.sin(t * 2.2); irMat.color.setHex(0xff7a3a).multiplyScalar(k); poolMat.opacity = 0.85 * k; }
  }
  leaves.pose(0, 0); setLamp('idle');
  return { group, setLamp, setTimer, setHaze, setIR, setDoors, doorState: () => ({ south: doors[0].c, north: doors[1].c }), update };
}
