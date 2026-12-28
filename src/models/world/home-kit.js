// Shared by the home-block buildings (wash, spray bay, lounge, tow shed): caching, glass, sprays, lamps.
import * as THREE from 'three';
import { crowd } from '../crowd.js';
import { memo } from '../voxel.js';
import { linear, darker, TONE } from './color.js';
import { rectPts } from './outline.js';
import { Sculpt, softMat } from './sculpt.js';
import { undersides } from './shade.js';

const stamps = new Map();
/** Everything that never moves, built once per look; later calls get a cheap copy that shares geometry, textures and materials. */
export function stamp(key, build) {
  return memo(stamps, key, () => { const g = new THREE.Group(); build(g); return g; }).clone();
}
const geos = new Map();
/** Cached geometry of a moving part, drawn by draw(k). A key ending in `cast`: a hidden shape that only throws the shadow (core/cull.js). */
export const part = (key, draw, shades = [undersides()]) => memo(geos, key, () => { const k = new Sculpt({ shades }); draw(k); const g = k.geometry(); if (key.endsWith('cast')) g.userData.shade = true; return g; });
export function piece(geo, mat = softMat, { cast = false, receive = false, order = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
  return mat.transparent ? m : crowd(m);
}

/** Clear roof and wall glass. Built with a Sculpt too: its vertex colours are ignored. */
export const clearMat = new THREE.MeshLambertMaterial({ color: 0xd6f1f8, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });   // one pass: glass is flat, and two would cost a second draw call
/** Water and foam in the air: colour and opacity per vertex, so a jet fades out instead of ending in an edge. */
export const jetMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });

/** Lamps that switch: one shared material per state. */
export const LAMP = {
  off: new THREE.MeshLambertMaterial({ color: 0x55636e }),
  warm: new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), blue: new THREE.MeshBasicMaterial({ color: 0x9fe6ff }), gold: new THREE.MeshBasicMaterial({ color: 0xffd76a }),
  red: new THREE.MeshBasicMaterial({ color: 0xff5a4a }), green: new THREE.MeshBasicMaterial({ color: 0x6dff8a }), amber: new THREE.MeshBasicMaterial({ color: 0xffb21e }),
  redDim: new THREE.MeshLambertMaterial({ color: 0x7a3a38 }), greenDim: new THREE.MeshLambertMaterial({ color: 0x35604a }), amberDim: new THREE.MeshLambertMaterial({ color: 0x9a6a1a }),
};

/** Collects soft jets: flat fans from a nozzle, opaque at the nozzle and gone at the far edge. */
export class Jets {
  constructor() { this.p = []; this.c = []; this.i = []; }
  v(p, c, a) { const l = linear(c); this.p.push(...p); this.c.push(l[0], l[1], l[2], a); return this.p.length / 3 - 1; }
  /** From point a to the edge b..c, colour, opacity at the nozzle and at the edge; w = width at the nozzle along b..c. */
  fan(a, b, c, col, a0 = 0.75, a1 = 0, w = 0.05) {
    const d = [0, 1, 2].map((i) => c[i] - b[i]), l = Math.hypot(...d) || 1, s = d.map((v) => (v / l) * w * 0.5), m = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), am = a0 * 0.55 + a1 * 0.45;
    const A = a.map((v, i) => v - s[i]), B = a.map((v, i) => v + s[i]);
    const r = [[A, B, a0], [m(A, b, 0.5), m(B, c, 0.5), am], [b, c, a1]].map(([p, q, o]) => [this.v(p, col, o), this.v(q, col, o)]);
    for (let j = 0; j < 2; j++) this.i.push(r[j][0], r[j + 1][0], r[j + 1][1], r[j][0], r[j + 1][1], r[j][1]);
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4)); g.setIndex(this.i);
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}
export const jets = (key, draw) => memo(geos, key, () => { const j = new Jets(); draw(j); return j.geometry(); });
export const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));
export const centreOf = (p) => ({ x: (p.minX + p.maxX) / 2, z: (p.minZ + p.maxZ) / 2 });

/**
 * Flat glass roof in a round-cornered frame of colour c, its underside at y: tinted panes (into `jets`, build with jetMat) with a glare across each, so it is seen
 * as glass and everything under it stays visible. Posts are up to the caller.
 */
export function glassRoof(k, n, jets, { x0, x1, z0, z1, y, c, cols = 3, rows = 3, r = 0.9 }) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, q = (w - 0.4) / cols, u = (d - 0.4) / rows, e = 0.05;
  k.extrude(rectPts(w, d, r), 0.24, [darker(c, 0.15), c], cx, y, cz, { flat: true, bevel: 0, n: 3, fade: 0, holes: [rectPts(w - 0.44, d - 0.44, r - 0.2).reverse()] });
  const quad = (pts, h, col, o) => { const v = pts.map(([px, pz], t) => jets.v([px, y + h, pz], col, t < 2 ? o[0] : o[1])); jets.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); };
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = x0 + 0.2 + i * q, b = z0 + 0.2 + j * u;
    quad([[a + e, b + u - e], [a + q - e, b + u - e], [a + q - e, b + e], [a + e, b + e]], 0.15, 0x9fd8dc, [0.2, 0.34]);
    quad([[a + q * 0.16, b + u * 0.88], [a + q * 0.4, b + u * 0.88], [a + q * 0.84, b + u * 0.12], [a + q * 0.6, b + u * 0.12]], 0.156, 0xffffff, [0.24, 0.24]);
  }
  for (let i = 1; i < cols; i++) n.box(0.07, 0.05, d - 0.4, TONE.cream, x0 + 0.2 + i * q, y + 0.12, cz, { r: 0, open: 'yzZ' });
  for (let j = 1; j < rows; j++) n.box(w - 0.4, 0.05, 0.07, TONE.cream, cx, y + 0.12, z0 + 0.2 + j * u, { r: 0, open: 'yxX' });
}
