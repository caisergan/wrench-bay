// Follows points of a model from frame to frame, in the model's own space.
import { parts, partMatrix, keyOf, mulMat } from './mesh.mjs';

const inv = (m) => {   // inverse of a rigid (rotation + translation + uniform scale) matrix
  const s = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], o = new Float64Array(16);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[c * 4 + r] = m[r * 4 + c] / s;
  for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]);
  o[15] = 1;
  return o;
};
/** The box corners of every part `keep` accepts, in the group's space: Map(key -> Float64Array(24)). */
export function corners(asset, keep = () => true) {
  asset.group.updateMatrixWorld(true);
  const g = inv(asset.group.matrixWorld.elements), out = new Map(), m = new Float64Array(16);
  for (const p of parts(asset.group)) {
    if (p.mesh.isSkinnedMesh || !keep(p)) continue;
    const geo = p.mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const { min, max } = geo.boundingBox;
    mulMat(g, partMatrix(p.mesh, p.instance), m);
    const c = new Float64Array(24);
    for (let i = 0; i < 8; i++) {
      const x = i & 1 ? max.x : min.x, y = i & 2 ? max.y : min.y, z = i & 4 ? max.z : min.z;
      c[i * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; c[i * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; c[i * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    }
    out.set(keyOf(p), c);
  }
  return out;
}
/** Bone origins in the group's space: Map(name -> Float64Array(3)). Empty for people without a skeleton. */
export function bonePoints(asset) {
  asset.group.updateMatrixWorld(true);
  const g = inv(asset.group.matrixWorld.elements), out = new Map();
  asset.group.traverse((o) => {
    if (!o.isBone) return;
    const e = o.matrixWorld.elements;
    out.set(o.name || o.uuid, Float64Array.from([0, 1, 2].map((r) => g[r] * e[12] + g[4 + r] * e[13] + g[8 + r] * e[14] + g[12 + r])));
  });
  return out;
}
/** Largest move of any point between two snapshots: { d, key }. Parts that only just appeared do not count. */
export function moved(a, b) {
  let d = 0, key = null;
  for (const [k, q] of b) {
    const p = a.get(k);
    if (!p) continue;
    for (let i = 0; i < q.length; i += 3) {
      const s = Math.hypot(q[i] - p[i], q[i + 1] - p[i + 1], q[i + 2] - p[i + 2]);
      if (s > d || Number.isNaN(s)) { d = s; key = k; if (Number.isNaN(s)) return { d: NaN, key }; }
    }
  }
  return { d, key };
}
/** First object under root with a broken matrix, or null. */
export function brokenNode(root) {
  let bad = null;
  root.updateMatrixWorld(true);
  root.traverse((o) => { if (!bad && !o.matrixWorld.elements.every(Number.isFinite)) bad = o; });
  return bad;
}
