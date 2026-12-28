// A small roll-on car ferry. Local frame: bow +z, stern -z, centre x = 0; the deck is y = 0.3, the waterline y = -0.4 (the
// water plane of the world when the group stands at y = 0), the top of the quay y = 0.
// The ramp hinges at the stern edge of the deck (0, 0.3, -5.5) and runs out along -z: setRamp(1) lowers its tip to y = 0,
// setRamp(0) stands it up as a barrier. The cars use the deck from the stern to z = 1.6; everything else stands ahead of that.
import * as THREE from 'three';
import { Kit, shadowMesh } from '../cars/kit-mesh.js';
import { Outline } from '../cars/kit-curve.js';
import { carMat } from '../cars/kit-mat.js';
import { COL, GLASS, role, emitGrid, loft, edge } from './big-kit.js';

const LEN = 11, WIDTH = 5.2, DECK_Y = 0.3, RAMP_LEN = 1.4, RAMP_W = 3.5;
const RAMP_DOWN = -Math.asin(DECK_Y / RAMP_LEN), RAMP_UP = (Math.PI / 180) * 72;
const RAMP_TIP_Z = -LEN / 2 - RAMP_LEN * Math.cos(RAMP_DOWN), QUAY = 50.8;
/** Where gameplay puts the ferry so that its lowered ramp lands on the quay at the ferry plaza (x >= 50.5). */
export const FERRY_DOCK = { x: QUAY + RAMP_TIP_Z, z: 20.3, yaw: -Math.PI / 2, quayTipX: QUAY };

const NAVY = 0x2f4d6b, RED = 0x9c3a33, CORAL = 0xf26b5b, CREAM = 0xf6ecd8, WHITE = 0xfaf6ec, STEEL = 0xaeb6bc, STEEL_D = 0x68727a, DECK = 0x7c939a, HAZ = 0xf6c12f, ORANGE = 0xf08a35, WOOD = 0xb98352;
const clamp01 = (v) => Math.max(0, Math.min(1, v)), smooth = (k) => k * k * (3 - 2 * k), lerp = (a, b, t) => a + (b - a) * t;

/** Half of the hull seen from above, bow to stern corner. */
const half = new Outline([[0, 5.48], [0.8, 5.28], [1.6, 4.55], [2.2, 3.45], [2.52, 2.1], [2.59, 0.6], [2.59, -1.5], [2.59, -3.5], [2.59, -5.3], [0, -5.3]]);
const SIDE = [5.48, 5.3, 4.9, 4.3, 3.6, 2.8, 1.9, 0.9, -0.6, -2.1, -3.6, -5.1].map((z, i) => { const p = half.at(half.sAtZ(z)); return i ? { x: p.x, z: p.z, nx: p.nx, nz: p.nz } : { x: 0, z, nx: 0, nz: 1 }; });
/** The waterline seen from above, bow to stern corner (the foam round it: ferry-wake.js). */
export const WATERLINE = [...SIDE.map((p) => [Math.max(0, p.x - p.nx * 0.05), p.z - p.nz * 0.05]), [2.54, -5.5]];
const at = (p, i, y) => [Math.max(0, p.x - p.nx * i), y, p.z - p.nz * i];

const quadUp = (k, x0, x1, z0, z1, y, col) => k.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col);
/** Life ring, orange with white quarters, flat against a wall; axis: the way it faces. */
const lifeRing = (k, x, y, z, axis) => k.with({ surf: 'plastic' }, () => {
  const n = 5, prof = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [0.19 + Math.cos(a) * 0.055, Math.sin(a) * 0.055]; });
  k.lathe(prof, ORANGE, x, y, z, axis, 12, { colAt: (i) => (i % 3 === 0 ? WHITE : ORANGE) });
});

function hull(k) {
  const stern = [{ x: 2.59, z: -5.5, nx: 1, nz: 0 }, { x: 1.8, z: -5.5, nx: 0, nz: -1 }, { x: 0, z: -5.5, nx: 0, nz: -1 }], cols = [...SIDE, ...stern];
  // rows: height, how far in; the bow leans forward as it rises and the bulwark flares
  const rows = [[-0.95, 0.5], [-0.6, 0.18], [-0.42, 0.06], [-0.34, 0.045], [-0.02, 0.012], [0.09, 0], [DECK_Y, -0.005], [0.63, -0.02], [0.63, 0.1], [DECK_Y, 0.12]];
  const C = [RED, RED, WHITE, NAVY, CORAL, NAVY, NAVY, CREAM, 0xdfe5e6], S = ['matte', 'matte', 'plastic', 'paint', 'paint', 'paint', 'paint', 'plastic', 'plastic'];
  const P = cols.map((p, c) => rows.map(([y, i], r) => { const bow = c < 5 && r < 6 ? (5 - c) / 5 * (6 - r) * 0.045 : 0; return c >= SIDE.length ? [Math.max(0, p.x - Math.max(0, i)), y, p.z + (r < 3 ? i * 0.5 : 0)] : at(p, i + bow, y); }));
  k.mirror(() => emitGrid(k, P, (c, r) => (r >= 6 && c >= SIDE.length ? null : { col: C[r], surf: S[r] })));
  k.with({ surf: 'plastic' }, () => k.mirror(() => {      // round ends of the bulwark at the ramp
    k.box(0.2, 0.36, 0.2, NAVY, 2.5, 0.47, -5.38, 0.04); k.cyl(0.075, 0.075, 0.12, HAZ, 2.5, 0.7, -5.38, 'y', 8);
  }));
  // the deck: a grey-blue plate, painted lanes for four cars, a warning edge at the ramp
  const Y = DECK_Y + 0.002, L = Y + 0.006;
  k.with({ surf: 'matte' }, () => {
    k.mirror(() => {
      const rim = [...SIDE.map((p) => at(p, 0.115, Y)), [2.48, Y, -5.5]];
      for (let i = 0; i + 1 < rim.length; i++) k.quad(rim[i], rim[i + 1], [0, Y, rim[i + 1][2]], [0, Y, rim[i][2]], rim[i][2] > 1.5 ? 0x9db0b4 : DECK);
      quadUp(k, 0.16, 1.82, -5.0, 1.1, L, 0x6d848c);
      for (const z of [-4.92, -1.9, 1.02]) quadUp(k, 0.16, 1.82, z, z + 0.08, L + 0.005, WHITE);
      quadUp(k, 1.78, 1.86, -5.0, 1.1, L + 0.005, WHITE); quadUp(k, 0.02, 0.09, -5.0, 1.1, L, HAZ);
      for (const z of [-3.7, -0.7]) { k.tri([0.99, L + 0.005, z + 0.45], [1.24, L + 0.005, z], [0.74, L + 0.005, z], 0xb7c6ca); quadUp(k, 0.92, 1.06, z - 0.4, z, L + 0.005, 0xb7c6ca); }
      for (let i = 0; i < 4; i++) quadUp(k, i * 0.45, i * 0.45 + 0.45, -5.44, -5.24, L, i % 2 ? COL.dark : HAZ);
    });
  });
  // rail on the bulwark
  k.with({ surf: 'chrome' }, () => k.mirror(() => {
    const line = SIDE.map((p) => at(p, 0.04, 0));
    for (const [y, r, n] of [[1.02, 0.026, 5], [0.83, 0.016, 3]]) k.tube(line.map(([x, , z]) => [x, y, z]), r, COL.chrome, n);
    for (let i = 1; i < line.length; i++) { const [x, , z] = line[i]; k.box(0.04, 0.4, 0.04, COL.chrome, x, 0.82, z); if (i > 6) { const [a, , b] = line[i - 1]; k.box(0.04, 0.4, 0.04, COL.chrome, (a + x) / 2, 0.82, (b + z) / 2); } }
  }));
  // old tyres as fenders along the side, bollards at the stern, gear on the foredeck
  k.with({ surf: 'rubber' }, () => k.mirror(() => { for (const z of [-4.5, -3.4, -1.2, 1.0]) k.lathe([[0.1, 0.07], [0.2, 0.07], [0.235, 0], [0.2, -0.07]].map(([r, h]) => [r, -h]), 0x2b2f35, 2.665, -0.06, z, 'x', 10); }));
  k.with({ surf: 'satin' }, () => {
    k.mirror(() => { for (const [x, z] of [[2.2, -4.75], [0.95, 4.35]]) { k.cyl(0.085, 0.085, 0.24, COL.trim, x, DECK_Y + 0.12, z, 'y', 8); k.cyl(0.13, 0.13, 0.05, COL.trim, x, DECK_Y + 0.26, z, 'y', 8); } });
    k.box(0.56, 0.16, 0.34, STEEL_D, 0, DECK_Y + 0.08, 4.55, 0.02); k.cyl(0.13, 0.13, 0.42, STEEL, 0, DECK_Y + 0.24, 4.55, 'x', 10);
    k.tube([[0, DECK_Y + 0.24, 4.67], [0, DECK_Y + 0.1, 5.0], [0, 0.66, 5.4]], 0.028, STEEL_D, 4);
  });
  k.with({ surf: 'matte' }, () => k.lathe([[0.1, 0], [0.24, 0], [0.24, 0.07], [0.1, 0.09]].reverse().map(([r, h]) => [r, h]).reverse(), 0xd9b36a, -0.55, DECK_Y, 4.75, 'y', 10));      // a coil of rope
}

function house(k) {
  const pane = { surf: 'glass', depth: 0.03, step: 0x33424e }, glass = { col: [GLASS.lo, GLASS.lo, GLASS.hi, GLASS.hi], ...pane };
  // lounge: a row of windows on each side and towards the car deck, a coral band under them
  const win = [3.42, 2.98, 2.9, 2.46, 2.38, 1.94], inWin = (z) => [0, 2, 4].some((i) => z < win[i] && z > win[i + 1]);
  loft(k, { w: 2.08, zf: 3.75, zr: 1.65, rf: 0.3, rr: 0.12, stops: win, rows: [[DECK_Y, 0], [0.62, 0], [0.72, 0], [1.24, 0], ...edge(1.44, 0.05)], capCol: DECK }, (c) => (
    c.r === 1 ? { col: CORAL } : c.r === 2 && ((c.side && inWin(c.z)) || c.front) ? glass : { col: CREAM }));
  k.with({ surf: 'glass' }, () => { for (const x of [-1.35, 1.35]) { k.box(0.8, 0.5, 0.02, 0x33424e, x, 0.98, 1.647); k.quad([x + 0.36, 0.77, 1.633], [x - 0.36, 0.77, 1.633], [x - 0.36, 1.19, 1.633], [x + 0.36, 1.19, 1.633], glass.col); } });
  k.with({ surf: 'paint' }, () => { k.box(0.62, 0.98, 0.03, CORAL, 0, 0.8, 1.642, 0.01); });      // the door to the car deck, a round window in it
  k.with({ surf: 'glass' }, () => k.lathe([[0.13, 0], [0, 0.004]].map(([r, h]) => [r, -h]).reverse(), GLASS.mid, 0, 1.02, 1.62, 'z', 10));
  // roof of the lounge: white edge, benches, a skylight
  k.with({ surf: 'plastic' }, () => k.mirror(() => {
    k.box(0.12, 0.05, 1.7, WHITE, 1.97, 1.47, 2.62, 0.012);
    k.box(0.3, 0.06, 1.0, WOOD, 1.72, 1.6, 2.75, 0.012); for (const z of [2.35, 3.15]) k.box(0.24, 0.13, 0.05, STEEL_D, 1.72, 1.52, z);
    k.cyl(0.17, 0.17, 0.62, ORANGE, 1.25, 1.64, 1.95, 'x', 10, 0.04); for (const x of [1.08, 1.42]) k.box(0.04, 0.12, 0.3, STEEL_D, x, 1.5, 1.95);      // life rafts
  }));
  // wheelhouse: glass all round under a deep white roof
  const post = [3.28, 2.84, 2.78];
  loft(k, { w: 1.38, zf: 3.5, zr: 2.36, rf: 0.28, rr: 0.1, stops: post, rows: [[1.44, 0], [1.74, 0], [2.24, 0.03, 0.1], [2.34, 0.03, 0.12]], capCol: CREAM }, (c) => (
    c.r === 1 && !(c.side && c.z < 2.84 && c.z > 2.78) ? glass : { col: c.r === 0 && c.y > 1.6 ? CREAM : CREAM }));
  loft(k, { w: 1.55, zf: 3.82, zr: 2.24, rf: 0.3, rr: 0.12, rows: [[2.33, 0.02], [2.36, 0], ...edge(2.46, 0.05)], cap: 0.03, capCol: WHITE }, () => ({ col: WHITE }));
  k.with({ surf: 'plastic' }, () => { k.box(0.7, 0.03, 0.5, NAVY, 0.55, 2.49, 2.75, 0.01); });
  // funnel with the line's colours
  k.with({ surf: 'paint' }, () => k.lathe([[0.4, 1.43, CORAL], [0.375, 1.85, NAVY], [0.372, 1.9, CREAM], [0.365, 2.02, NAVY], [0.362, 2.07, NAVY], [0.355, 2.2, NAVY], [0.3, 2.22, 0x14171b], [0.29, 2.1, 0x14171b], [0, 2.1]], CORAL, 0, 0, 1.94, 'y', 14));
  // mast, lamps, searchlight, horn
  k.with({ surf: 'satin' }, () => {
    k.tube([[0, 2.47, 2.95], [0, 3.42, 2.86]], 0.035, STEEL, 6); k.box(0.62, 0.04, 0.04, STEEL, 0, 3.05, 2.9);
    k.tube([[0, 3.4, 2.86], [0, 3.72, 2.84]], 0.012, STEEL, 3);
  });
  k.with({ surf: 'chrome' }, () => { k.cyl(0.1, 0.12, 0.16, COL.chrome, -0.85, 2.6, 3.5, 'z', 10); k.box(0.05, 0.12, 0.05, STEEL_D, -0.85, 2.5, 3.46); });
  k.with({ surf: 'glow' }, () => {      // green to starboard (the ship's right, -x), red to port
    k.lathe([[0.085, 0], [0, 0.02]], 0xfff2c4, -0.85, 2.6, 3.582, 'z', 10);
    k.box(0.09, 0.1, 0.12, 0x58e07a, -1.58, 2.4, 3.3, 0.02); k.box(0.09, 0.1, 0.12, 0xff5a4d, 1.58, 2.4, 3.3, 0.02);
    k.box(0.07, 0.09, 0.07, 0xfff2c4, 0, 3.12, 2.94, 0.02);
  });
  for (const x of [-0.72, 0.72]) lifeRing(k, x, 0.98, 1.6, 'z');
}

const cache = {};
function skin() {
  if (cache.hull) return cache.hull;
  const k = new Kit(), s = new Kit();
  hull(k); house(k);
  s.box(4.9, 0.9, 7.2, 0, 0, -0.18, -1.8); s.box(3.4, 0.9, 3, 0, 0, -0.18, 3.1);
  s.mirror(() => { s.box(0.1, 0.32, 7.6, 0, 2.52, 0.46, -1.6); s.at(2.0, 0.46, 3.5, 0, -0.5, 0, () => s.box(0.1, 0.32, 2.7, 0)); });
  s.box(4.1, 1.1, 2.05, 0, 0, 0.88, 2.7); s.box(2.95, 0.98, 1.4, 0, 0, 1.94, 3.0); s.cyl(0.38, 0.35, 0.76, 0, 0, 1.82, 1.94, 'y', 8); s.box(0.07, 0.95, 0.07, 0, 0, 2.95, 2.9);
  return (cache.hull = k.finish().setShadow(s));
}
function rampGeo() {
  if (cache.ramp) return cache.ramp;
  const k = new Kit(), z = -RAMP_LEN / 2;
  k.with({ surf: 'matte' }, () => { k.box(RAMP_W - 0.2, 0.07, RAMP_LEN, DECK, 0, -0.035, z); for (let i = 0; i < 5; i++) k.box(RAMP_W - 0.5, 0.012, 0.06, 0x93a7ad, 0, 0.004, -0.16 - i * 0.2); });
  k.with({ surf: 'paint' }, () => k.mirror(() => k.box(0.1, 0.16, RAMP_LEN, NAVY, RAMP_W / 2 - 0.05, -0.02, z, 0.02)));
  k.with({ surf: 'plastic' }, () => { for (let i = 0; i < 8; i++) k.box(0.41, 0.014, 0.18, i % 2 ? COL.dark : HAZ, -1.435 + i * 0.41, 0.006, -RAMP_LEN + 0.1); });
  k.with({ surf: 'satin' }, () => k.mirror(() => k.cyl(0.06, 0.06, 0.4, STEEL, RAMP_W / 2 - 0.35, -0.045, 0, 'x', 8)));
  return (cache.ramp = k.finish().geometry({}, ['body']));
}
function radarGeo() {
  if (cache.radar) return cache.radar;
  const k = new Kit();
  k.with({ surf: 'plastic' }, () => { k.cyl(0.07, 0.07, 0.08, COL.trim, 0, 0, 0, 'y', 8); k.box(0.9, 0.09, 0.07, WHITE, 0, 0.08, 0, 0.02); });
  return (cache.radar = k.finish().geometry({}, ['body']));
}
/** The name on both sides of the hull: one mesh, one picture. */
function names() {
  if (cache.name !== undefined || typeof document === 'undefined') return cache.name;
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 512; c.height = 80;
  g.font = '900 56px "Fredoka", "Arial Rounded MT Bold", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f6ecd8';
  g.fillText('HARBOR HOPPER', 256, 44);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const geo = new THREE.BufferGeometry(), p = [], uv = [], ix = [], n = [];
  for (const s of [1, -1]) {
    const b = p.length / 3, x = s * (WIDTH / 2 + 0.024);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(x, 0.13 + v * 0.42, -2.3 - s * (u - 0.5) * 2.7); uv.push(u, v); n.push(s, 0, 0); }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setIndex(ix);
  return (cache.name = { geo, mat: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }) });
}

/** Two mooring ropes from the stern to the posts on the quay, for the ship at its berth (they belong to the group that does not rock). */
function ropeGeo() {
  if (cache.rope) return cache.rope;
  const k = new Kit(); k.with({ surf: 'matte' }, () => { for (const [x, tx] of [[2.2, 2.6], [-2.2, -2.4]]) { const a = [x, DECK_Y + 0.22, -4.75], b = [tx, 0.34, FERRY_DOCK.x - 50.85], m = [(a[0] + b[0]) / 2, 0.26, (a[2] + b[2]) / 2]; k.tube([a, m, b], 0.035, 0xd9b36a, 5); k.lathe([[0.1, 0], [0.15, 0.03], [0.1, 0.07]], 0xd9b36a, b[0], 0.28, b[2], 'y', 9); } });
  return (cache.rope = k.finish().geometry({}, ['body']));
}

export function createFerry() {
  const group = new THREE.Group(), ship = new THREE.Group();      // the ship bobs and rolls; the outer group belongs to gameplay
  group.add(ship);
  const add = (geo, mat = carMat, parent = ship) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const body = shadowMesh(add(skin().geometry({}, ['body'])));
  body.castShadow = body.receiveShadow = true;
  const t = names(); if (t) add(t.geo, t.mat);
  const radar = add(radarGeo()); radar.position.set(0, 3.46, 2.86);
  const ramp = new THREE.Group(); ramp.position.set(0, DECK_Y, -LEN / 2); ship.add(ramp);
  const plate = add(rampGeo(), carMat, ramp); plate.castShadow = plate.receiveShadow = true;
  let rampK = -1;
  function setRamp(k = 0) { k = clamp01(k); if (k !== rampK) { rampK = k; ramp.rotation.x = lerp(RAMP_UP, RAMP_DOWN, smooth(k)); } }
  setRamp(0);
  const ropes = add(ropeGeo(), carMat, group); ropes.castShadow = true; ropes.visible = false;
  /** Swell. calm: 1 = open water, less at the quay with the ramp down; heel, trim: radians it leans in a turn, lifts its bow under way. */
  function update(dt, time = 0, calm = 1, heel = 0, trim = 0) {
    ship.position.y = (Math.sin(time * 1.25) * 0.035 + Math.sin(time * 2.1 + 1.3) * 0.012) * calm;
    ship.rotation.z = Math.sin(time * 0.85 + 0.6) * 0.011 * calm + heel;          // roll
    ship.rotation.x = Math.sin(time * 0.7 + 1.9) * 0.006 * calm - trim;           // pitch
    radar.rotation.y = time * 1.8;
  }
  update(0, 0);
  return { group, deck: ship, setRamp, get rampK() { return rampK; }, moor(on) { ropes.visible = !!on; }, update, slope: { hinge: -LEN / 2, tip: RAMP_TIP_Z }, ramp: { tipLocal: new THREE.Vector3(0, 0, RAMP_TIP_Z), width: RAMP_W }, dock: FERRY_DOCK, deckY: DECK_Y };
}
