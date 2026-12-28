// Small shared effects of the new cars: smoke, zaps, sparkles, the battery's warning lamp. Geometry and materials are made
// once; each car only owns transforms.
import * as THREE from 'three';
import { rowSeen } from '../crowd.js';
import { Kit } from './kit-mesh.js';
import { lampMat } from './kit-mat.js';

const solid = (fn, crease = 60) => { const k = new Kit(); k.surf = 'matte'; fn(k); return k.finish({ crease }).geometry({}, ['body']); };
const PUFF = 0.4;     // the geometry's scale (small enough to count as an effect, not as a body part, in asset-check)
// a puff: three merged lumps, smooth
const puffGeo = (() => {
  const k = new Kit(), S = PUFF;
  for (const [x, y, z, r] of [[0, 0, 0, 0.42 * S], [0.26 * S, 0.1 * S, 0.1 * S, 0.28 * S], [-0.2 * S, 0.16 * S, -0.16 * S, 0.3 * S]]) k.lathe([[0, -r], [r * 0.72, -r * 0.7], [r, 0], [r * 0.72, r * 0.7], [0, r]], 0xffffff, x, y, z, 'y', 7);
  return k.finish({ crease: 80 }).geometry({}, ['body']);
})();
const smokeMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
/** Smoke ages from dark to light. */
const AGE = [0x3b4047, 0x6d737b, 0xa9aeb4, 0xc9cdd1].map((c) => new THREE.Color(c));
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** n puffs in one draw call. put(i, age 0..1, x, y, z, size, spin) each frame, size 0 hides one. */
export class Smoke {
  constructor(n) {
    const m = this.mesh = new THREE.InstancedMesh(puffGeo, smokeMat, n);
    m.castShadow = m.receiveShadow = false; rowSeen(m); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) m.setColorAt(i, AGE[0]);
    m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.name = 'car-smoke';
  }
  put(i, age, x, y, z, size, spin) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(spin * 0.7, spin, 0)), _s.setScalar(Math.max(1e-4, size / PUFF)));
    this.mesh.setMatrixAt(i, _m);
    const a = Math.max(0, Math.min(2.999, age * 3)), j = Math.floor(a);
    this.mesh.setColorAt(i, _c.copy(AGE[j]).lerp(AGE[j + 1], a - j));
  }
  done() { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
}

// electric zap, about 0.27 tall, base at the origin: a jagged flat bolt, twice at right angles, with a white core
const zapGeo = solid((k) => {
  const pts = [[0, 0], [0.055, 0.07], [-0.03, 0.115], [0.045, 0.19], [0, 0.275]], wd = [0.03, 0.034, 0.034, 0.028, 0.004];
  const band = (z, m, col, turn) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]], p = (q, x) => (turn ? [z, q[1], q[0] + x] : [q[0] + x, q[1], z]);
      const f = [p(a, -wd[i] * m), p(a, wd[i] * m), p(b, wd[i + 1] * m), p(b, -wd[i + 1] * m)];
      k.quad(...f, col); k.quad(...f.reverse(), col);
    }
  };
  for (const t of [false, true]) { band(0, 1, 0xffdf57, t); for (const z of [-0.004, 0.004]) band(z, 0.4, 0xffffff, t); }
});
// four-point star, thick enough to read from every side
const sparkGeo = solid((k) => {
  const R = 0.17, r = 0.036;
  for (const turn of [0, 1]) k.at(0, 0, 0, 0, turn * Math.PI / 2, 0, () => {
    for (const s of [1, -1]) for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4, ra = i % 2 ? r : R, rb = i % 2 ? R : r;
      const A = [Math.cos(a) * ra, Math.sin(a) * ra, 0], B = [Math.cos(b) * rb, Math.sin(b) * rb, 0], C = [0, 0, 0.03 * s];
      if (s > 0) k.tri(C, A, B, [0xfff2b8, 0xffffff, 0xffffff]); else k.tri(C, B, A, [0xfff2b8, 0xffffff, 0xffffff]);
    }
  });
});
export const zap = () => { const m = new THREE.Mesh(zapGeo, lampMat); m.visible = false; return m; };
export const sparkle = () => { const m = new THREE.Mesh(sparkGeo, lampMat); m.visible = false; return m; };

/** Red warning lamp standing on the battery: a dome on a dark foot; lit(true / false) swaps its geometry. */
const warnGeo = (col, glass) => solid((k) => {
  k.with({ surf: 'plastic' }, () => k.cyl(0.062, 0.056, 0.03, 0x1b1f24, 0, 0.015, 0, 'y', 10));
  k.lathe([[0.05, 0.03], [0.05, 0.075], [0.034, 0.108], [0, 0.118]], col, 0, 0, 0, 'y', 10);
  if (glass) k.lathe([[0.02, 0.112], [0, 0.124]], 0xffd9d2, 0, 0, 0, 'y', 8);
});
export const WARN = { on: warnGeo(0xff3a2c, true), off: warnGeo(0x6b1a1a, false) };
