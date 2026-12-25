// World-space triangles of a model in its current pose: meshes, skinned meshes and instanced meshes alike.
import { drawRanges, eachVisibleMesh } from '../../../src/models/lab/stats.js';

const mul = (a, b, o) => {   // column-major 4x4: o = a * b
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
};
export { mul as mulMat };
const T1 = new Float64Array(16), T2 = new Float64Array(16);

/** World positions of all vertices of one mesh (instance i of an InstancedMesh), or only of those in `list`. */
export function worldVerts(mesh, instance = 0, list = null) {
  const pos = mesh.geometry.attributes.position, n = list ? list.length : pos.count, out = new Float64Array(n * 3);
  if (mesh.isSkinnedMesh) {
    const { bones, boneInverses } = mesh.skeleton, si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight;
    // matrixWorld * bindMatrixInverse * (bone * inverse) * bindMatrix, exactly as the vertex shader does it
    const pre = mul(mesh.matrixWorld.elements, mesh.bindMatrixInverse.elements, new Float64Array(16));
    const mats = bones.map((b, i) => {
      mul(b.matrixWorld.elements, boneInverses[i].elements, T1);
      mul(T1, mesh.bindMatrix.elements, T2);
      return mul(pre, T2, new Float64Array(16));
    });
    for (let i = 0; i < n; i++) {
      const j = list ? list[i] : i, x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
      let X = 0, Y = 0, Z = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(j, k);
        if (!w) continue;
        const m = mats[si.getComponent(j, k)];
        X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]);
        Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]);
        Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]);
      }
      out[i * 3] = X; out[i * 3 + 1] = Y; out[i * 3 + 2] = Z;
    }
    return out;
  }
  const e = partMatrix(mesh, instance);
  for (let i = 0; i < n; i++) {
    const j = list ? list[i] : i, x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
    out[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    out[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    out[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  return out;
}
/** World matrix elements of a mesh or of one instance of it. */
export function partMatrix(mesh, instance = 0) {
  if (!mesh.isInstancedMesh) return mesh.matrixWorld.elements;
  return mul(mesh.matrixWorld.elements, mesh.instanceMatrix.array.subarray(instance * 16, instance * 16 + 16), new Float64Array(16));
}

/** Every drawn part: [{ mesh, instance }] (an InstancedMesh gives one part per instance). userData.gpuShape: a shader works out
 *  where the vertices go (the hot rod's flames, kit-fire.js), so its numbers here say nothing; its triangles and draw call still count. */
export function parts(root) {
  const out = [];
  eachVisibleMesh(root, (m) => {
    if (!m.isMesh || !m.geometry?.attributes?.position || m.userData.gpuShape) return;
    if (!drawRanges(m).some((r) => r.material.visible !== false)) return;
    const n = m.isInstancedMesh ? m.count : 1;
    for (let i = 0; i < n; i++) out.push({ mesh: m, instance: i });
  });
  return out;
}

const luma = (r, g, b) => [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
/**
 * Flat triangle soup of some parts: { n, p: Float64Array(9n), nrm: Float64Array(3n), area, col: Float32Array(3n), part,
 * mat, src }. Colour = mean vertex colour x material colour; a textured material counts as its own colour (`tex`).
 */
export function triangles(partList) {
  const chunks = [];
  let n = 0;
  for (const part of partList) {
    const v = worldVerts(part.mesh, part.instance), rs = drawRanges(part.mesh).filter((r) => r.material.visible !== false);
    for (const r of rs) n += Math.floor(r.count / 3);
    chunks.push({ part, v, rs });
  }
  const t = { n, p: new Float64Array(n * 9), nrm: new Float64Array(n * 3), area: new Float64Array(n), col: new Float32Array(n * 3), part: new Array(n), mat: new Array(n), src: new Uint32Array(n) };
  let k = 0;
  for (const { part, v, rs } of chunks) {
    const g = part.mesh.geometry, idx = g.index, ca = g.attributes.color, ic = part.mesh.isInstancedMesh ? part.mesh.instanceColor : null;
    for (const r of rs) {
      const m = r.material, mc = m.color ?? { r: 1, g: 1, b: 1 };
      for (let i = r.start; i + 2 < r.start + r.count + 0.5 && i + 2 < r.start + Math.floor(r.count / 3) * 3 + 0.5; i += 3, k++) {
        let R = 0, G = 0, B = 0;
        for (let c = 0; c < 3; c++) {
          const vi = idx ? idx.getX(i + c) : i + c;
          t.p.set([v[vi * 3], v[vi * 3 + 1], v[vi * 3 + 2]], k * 9 + c * 3);
          if (m.vertexColors && ca) { R += ca.getX(vi) / 3; G += ca.getY(vi) / 3; B += ca.getZ(vi) / 3; } else { R += 1 / 3; G += 1 / 3; B += 1 / 3; }
        }
        if (ic) { R *= ic.getX(part.instance); G *= ic.getY(part.instance); B *= ic.getZ(part.instance); }
        t.col.set([R * mc.r, G * mc.g, B * mc.b], k * 3);
        const o = k * 9, p = t.p;
        const ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
        const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
        t.area[k] = l / 2;
        if (l > 0) t.nrm.set([nx / l, ny / l, nz / l], k * 3);
        t.part[k] = part; t.mat[k] = m; t.src[k] = i / 3;
      }
    }
  }
  t.n = k;
  return t;
}
/** A colour as people read it: '#rrggbb' (linear in, sRGB out). */
export function hex(r, g, b) {
  const s = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
  return '#' + luma(s(Math.min(1, r)), s(Math.min(1, g)), s(Math.min(1, b))).map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Axis-aligned box of world vertices of some parts: { min: [x,y,z], max: [x,y,z] }. */
export function boxOf(partList) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of partList) {
    const v = worldVerts(part.mesh, part.instance), idx = part.mesh.geometry.index;
    const take = (i) => { for (let c = 0; c < 3; c++) { const x = v[i * 3 + c]; if (x < min[c]) min[c] = x; if (x > max[c]) max[c] = x; } };
    // only vertices that are drawn
    for (const r of drawRanges(part.mesh)) for (let i = r.start; i < r.start + r.count; i++) take(idx ? idx.getX(i) : i);
  }
  return { min, max };
}

/**
 * Parts that are effects, not body: while the model stands still for `secs` they blink, fly, swell or spin (smoke puffs,
 * sparkles, zaps, beacons). Nothing longer than half a metre is an effect: a body that trembles must not hide here.
 * Advances the model. Returns a Set of 'uuid|instance'.
 */
const FX_SIZE = 0.5;
export function effectParts(asset, secs = 1.6) {
  const seen = new Map(), fx = new Set(), N = Math.round(secs * 30);
  for (let f = 0; f <= N; f++) {
    asset.update(1 / 30, 0);
    asset.group.updateMatrixWorld(true);
    const now = new Set();
    for (const p of parts(asset.group)) {
      if (p.mesh.isSkinnedMesh || sizeOf(p.mesh) > FX_SIZE) continue;
      const k = keyOf(p), e = Array.from(partMatrix(p.mesh, p.instance)), a = seen.get(k);
      now.add(k);
      if (!a) { seen.set(k, e); if (f) fx.add(k); continue; }
      let d = 0;
      for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(a[i] - e[i]));
      if (d > 0.03) fx.add(k);
    }
    for (const k of seen.keys()) if (!now.has(k)) fx.add(k);
  }
  return fx;
}
function sizeOf(mesh) {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = g.boundingBox, e = mesh.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]);
  return Math.max(max.x - min.x, max.y - min.y, max.z - min.z) * k;
}
export const keyOf = (p) => p.mesh.uuid + '|' + p.instance;
