// Shapes for what drips off cars (leak.js): flat blobs with a baked sheen, falling drops. One surface each, so nothing can
// flicker, and few triangles, because a busy garage shows forty of them.
import * as THREE from 'three';
import { linear } from './color.js';

/**
 * Flat blob facing up, radius about 1, at height y. wobble(a) = radius factor at angle a (x right, up the screen = PI / 2).
 * glint = [first segment, count, inner, outer]: a crisp light sliver between two radii, cut into the surface, not laid on it.
 */
export function blobGeo({ seg = 12, y = 0.005, wobble = () => 1, c = 0x3a4350, light = 0xa9b9ca, glint = null } = {}) {
  const p = [], n = [], col = [], idx = [], C = linear(c), L = linear(light);
  const put = (i, r, k) => { const t = ((i % seg) / seg) * Math.PI * 2, w = wobble(t) * r; p.push(Math.cos(t) * w, y, -Math.sin(t) * w); n.push(0, 1, 0); col.push(...k); return p.length / 3 - 1; };
  const [g0, gn, ra, rb] = glint ?? [0, 0, 0, 0], q = (i) => glint && (i - g0 + seg) % seg <= gn;          // does spoke i carry the sliver's corners?
  const mid = put(0, 0, C);
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg, on = q(i) && q(j) && (i - g0 + seg) % seg < gn;
    if (on) {
      const e = (i - g0 + seg) % seg, tip = (k) => (k === 0 || k === gn ? (ra + rb) / 2 : null), a0 = tip(e) ?? ra, a1 = tip(e) ?? rb, b0 = tip(e + 1) ?? ra, b1 = tip(e + 1) ?? rb;
      idx.push(mid, put(i, a0, C), put(j, b0, C));
      const s = [put(i, a0, L), put(i, a1, L), put(j, b1, L), put(j, b0, L)]; if (a0 !== a1) idx.push(s[0], s[1], s[2]); if (b0 !== b1) idx.push(s[0], s[2], s[3]);
      const o = [put(i, a1, C), put(i, 1, C), put(j, 1, C), put(j, b1, C)]; idx.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    } else idx.push(mid, put(i, 1, C), put(j, 1, C));
  }
  return make(p, n, col, idx);
}
/** Falling drop: round below, pointed above, hanging from its origin. */
export function dropGeo(r, h, colour, light) {
  const seg = 6, p = [], n = [], c = [], idx = [], A = linear(colour), B = linear(light), rows = [[0, 0], [r * 0.55, -h * 0.4], [r, -h * 0.68], [r * 0.62, -h * 0.92], [0, -h]];
  rows.forEach(([q, y], k) => { for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), ny = [0.9, 0.5, -0.1, -0.7, -1][k], l = Math.sqrt(1 - ny * ny), t = k === 1 || k === 2 ? Math.max(0, z * 0.6 - x * 0.5) : 0; p.push(x * q, y, z * q); n.push(x * l, ny, z * l); for (let j = 0; j < 3; j++) c.push(A[j] + (B[j] - A[j]) * t); } });
  for (let k = 0; k < 4; k++) for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, a = k * seg; if (k) idx.push(a + i, a + j, a + seg + i); if (k < 3) idx.push(a + j, a + seg + j, a + seg + i); }
  return make(p, n, c, idx);
}
function make(p, n, c, idx) {
  const g = new THREE.BufferGeometry();
  for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}
