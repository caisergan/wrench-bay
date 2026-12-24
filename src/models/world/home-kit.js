// Shared by the home-block buildings (wash, spray bay, lounge, tow shed): caching, glass, sprays, lamps.
import * as THREE from 'three';
import { memo } from '../voxel.js';
import { linear } from './color.js';
import { Sculpt, softMat } from './sculpt.js';
import { undersides } from './shade.js';

const stamps = new Map();
/** Everything that never moves, built once per look; later calls get a cheap copy that shares geometry, textures and materials. */
export function stamp(key, build) {
  return memo(stamps, key, () => { const g = new THREE.Group(); build(g); return g; }).clone();
}
const geos = new Map();
/** Cached geometry of a moving part, drawn by draw(k). */
export const part = (key, draw, shades = [undersides()]) => memo(geos, key, () => { const k = new Sculpt({ shades }); draw(k); return k.geometry(); });
export function piece(geo, mat = softMat, { cast = false, receive = false, order = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
  return m;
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
