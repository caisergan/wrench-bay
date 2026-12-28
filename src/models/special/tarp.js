// The tarp over a wreck in the salvage yard. Nothing here knows what a classic looks like: it is draped over whatever model it gets.
// Under it the car's outline shows; pulled off it is a real cloth: somebody has an edge in both hands, the rest slides over the car,
// follows through the air and ends as a heap on the ground. Small steps, positions only (Verlet), 375 points: 0.6 ms a step on a Mac (measured), only for the 3 s it falls; made in 13 ms, off the screen.
import * as THREE from 'three';
import { TONE, darker, lighter, mix } from '../world/color.js';

const NX = 14, NZ = 24, W1 = NX + 1, N = W1 * (NZ + 1), MID = NZ / 2;
const STEP = 1 / 60, ROUNDS = 5, G = 11;

/** Highest point of `obj` over a grid (local space, obj at the origin, yaw 0): the shape a cloth falls over. */
function heights(obj, hw, hl, nx, nz) {
  const H = new Float32Array((nx + 1) * (nz + 1)), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], m = new THREE.Matrix4(), inv = new THREE.Matrix4();
  obj.updateWorldMatrix(true, true); inv.copy(obj.matrixWorld).invert();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    for (let p = o; p && p !== obj; p = p.parent) if (!p.visible) return;
    const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count;
    m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i + 2 < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(m);
      const y = Math.max(v[0].y, v[1].y, v[2].y);
      if (!(y < 3)) continue;
      const a = Math.min(v[0].x, v[1].x, v[2].x), b = Math.max(v[0].x, v[1].x, v[2].x), c = Math.min(v[0].z, v[1].z, v[2].z), d = Math.max(v[0].z, v[1].z, v[2].z);
      const i0 = Math.max(0, Math.floor((a + hw) / (2 * hw) * nx)), i1 = Math.min(nx, Math.ceil((b + hw) / (2 * hw) * nx));
      const j0 = Math.max(0, Math.floor((c + hl) / (2 * hl) * nz)), j1 = Math.min(nz, Math.ceil((d + hl) / (2 * hl) * nz));
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const e = j * (nx + 1) + q; if (y > H[e]) H[e] = y; }
    }
  });
  return H;
}

/** Threads of the cloth: [a, b, how strongly it holds]: along, across, and a loose diagonal and second neighbour against crumpling to a line. */
const THREADS = (() => {
  const l = [], e = (i, j) => j * W1 + i, add = (i, j, a, b, k) => { if (i + a <= NX && i + a >= 0 && j + b <= NZ) l.push(e(i, j), e(i + a, j + b), k); };
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { add(i, j, 1, 0, 1); add(i, j, 0, 1, 1); add(i, j, 1, 1, 0.35); add(i, j, -1, 1, 0.35); add(i, j, 2, 0, 0.12); add(i, j, 0, 2, 0.12); }
  return l;
})();

/**
 * model.group may stand anywhere; the tarp's group is put where the car stands. Returns
 *   { group, top, width, grab(side), pull(dt, L, R, tug), drop(), moving, dispose() }
 * grab(1 | -1): the edge on local +x / -x is in somebody's hands. pull: one frame, L and R = the hands in the world (null after drop()),
 * tug 0..1 = how hard they pull. moving = false once the heap has come to rest.
 */
export function createTarp(model, color = TONE.teal) {
  const D = model.dims, hw = D.width / 2 + 0.3, hl = D.length / 2 + 0.34;
  const src = model.group, keep = [src.position.clone(), src.rotation.y];
  src.position.set(0, 0, 0); src.rotation.y = 0;
  const car = heights(src, hw, hl, NX, NZ);
  src.position.copy(keep[0]); src.rotation.y = keep[1];
  let H = car.slice();
  const at = (A, i, j) => A[Math.min(NZ, Math.max(0, j)) * W1 + Math.min(NX, Math.max(0, i))];
  // cloth hangs: it only falls so steeply, then it is smoothed twice
  for (let pass = 0; pass < 6; pass++) for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const e = j * W1 + i;
    H[e] = Math.max(H[e], at(H, i - 1, j) - 0.3, at(H, i + 1, j) - 0.3, at(H, i, j - 1) - 0.26, at(H, i, j + 1) - 0.26);
  }
  for (let pass = 0; pass < 2; pass++) { const Q = H.slice(); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) Q[j * W1 + i] = Math.max(H[j * W1 + i] * 0.96, (at(H, i, j) * 4 + at(H, i - 1, j) + at(H, i + 1, j) + at(H, i, j - 1) + at(H, i, j + 1)) / 8); H = Q; }
  const geo = new THREE.PlaneGeometry(2 * hw, 2 * hl, NX, NZ); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, A = P.array, col = new Float32Array(N * 3), c = new THREE.Color(), lo = darker(color, 0.34), hi = lighter(color, 0.3), top = Math.max(...H);
  for (let k = 0; k < N; k++) {
    const i = k % W1, j = Math.floor(k / W1), edge = i === 0 || i === NX || j === 0 || j === NZ, fold = Math.sin(i * 2.1 + j * 1.7) * 0.5 + Math.sin(j * 2.9) * 0.5;
    const h = at(H, i, j), k0 = Math.min(1, Math.max(0, h / Math.max(0.5, top)));        // lighter the higher: hood, cabin and boot read from above
    P.setY(k, edge ? 0.03 : Math.max(0.05, h + 0.05 + fold * 0.012));
    if (!edge && h < 0.6) { P.setX(k, P.getX(k) * (1 + fold * 0.03)); P.setZ(k, P.getZ(k) * (1 + fold * 0.02)); }
    c.set(edge ? lo : mix(lo, hi, k0 * k0 * 0.95 + (fold > 0.6 ? 0.12 : 0))); c.toArray(col, k * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true;
  mesh.intersectsFrustum = (f) => api.moving || THREE.Mesh.prototype.intersectsFrustum.call(mesh, f);      // in the hands the cloth is anywhere
  const group = new THREE.Group(); group.position.copy(keep[0]); group.rotation.y = keep[1]; group.add(mesh);

  // ---- the cloth
  let was = null, len = null, side = 1, rest = 0, left = 0, held = false;
  const l = new THREE.Vector3(), r = new THREE.Vector3(), l0 = new THREE.Vector3(), r0 = new THREE.Vector3();
  /** Height of the car under a point, 0 beside it. */
  const under = (x, z) => {
    const u = (x + hw) / (2 * hw) * NX, v = (z + hl) / (2 * hl) * NZ;
    if (u <= 0 || v <= 0 || u >= NX || v >= NZ) return 0;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, e = j * W1 + i;
    return (car[e] * (1 - a) + car[e + 1] * a) * (1 - b) + (car[e + W1] * (1 - a) + car[e + W1 + 1] * a) * b;
  };
  const lump = (k) => 0.03 + 0.075 * (0.5 + 0.5 * Math.sin(k * 2.7)) * (0.5 + 0.5 * Math.sin(k * 0.61));                 // a heap is not flat
  const HOLD = 7;                                          // this many points to each side of the middle are gathered into the hands
  function step(k, tug) {
    for (let e = 0; e < N; e++) {
      const q = e * 3, x = A[q], y = A[q + 1], z = A[q + 2], low = y < 0.14, drag = low ? 0.72 : 0.985;
      A[q] += (x - was[q]) * drag + (y > 0.25 ? side * tug * 17 * STEP * STEP : 0); A[q + 1] += (y - was[q + 1]) * 0.985 - G * STEP * STEP; A[q + 2] += (z - was[q + 2]) * drag;
      was[q] = x; was[q + 1] = y; was[q + 2] = z;
    }
    for (let n = 0; n < ROUNDS; n++) {
      if (held) for (let j = MID - HOLD; j <= MID + HOLD; j++) {                     // the edge is bunched between the hands
        const q = (j * W1 + (side > 0 ? NX : 0)) * 3, u = (j - MID) / HOLD * side * 0.5 + 0.5;
        A[q] = r.x + (l.x - r.x) * u; A[q + 1] = r.y + (l.y - r.y) * u + 0.03 * Math.sin(j * 2); A[q + 2] = r.z + (l.z - r.z) * u;
      }
      for (let t = 0, m = 0; t < THREADS.length; t += 3, m++) {
        const a = THREADS[t] * 3, b = THREADS[t + 1] * 3, w = THREADS[t + 2], dx = A[b] - A[a], dy = A[b + 1] - A[a + 1], dz = A[b + 2] - A[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        if (w < 1 && d < len[m] && w > 0.2) continue;
        const f = (d - len[m]) / d * 0.5 * (d < len[m] ? w * 0.4 : w);
        A[a] += dx * f; A[a + 1] += dy * f; A[a + 2] += dz * f; A[b] -= dx * f; A[b + 1] -= dy * f; A[b + 2] -= dz * f;
      }
    }
    for (let e = 0; e < N; e++) {
      const q = e * 3, h = under(A[q], A[q + 2]), min = h > 0.06 ? h + 0.05 : lump(e);
      if (A[q + 1] < min) { A[q + 1] = Math.min(min, A[q + 1] + 0.16); was[q + 1] = Math.max(was[q + 1], A[q + 1] - 0.02); }
    }
  }
  const api = {
    group, top, width: 2 * hw, moving: false,
    grab(s) {
      side = s < 0 ? -1 : 1; held = true; rest = 0; api.moving = true;
      was = A.slice(); len = new Float32Array(THREADS.length / 3);
      for (let t = 0, m = 0; t < THREADS.length; t += 3, m++) { const a = THREADS[t] * 3, b = THREADS[t + 1] * 3; len[m] = Math.hypot(A[b] - A[a], A[b + 1] - A[a + 1], A[b + 2] - A[a + 2]) * 1.01; }
      const e = (MID * W1 + (side > 0 ? NX : 0)) * 3; l.set(A[e], A[e + 1], A[e + 2]); r.copy(l);
    },
    pull(dt, L, R, tug = 0) {
      if (!was || !api.moving) return;
      if (held && L && R) { l0.copy(l); r0.copy(r); group.updateWorldMatrix(true, false); }
      left = Math.min(0.1, left + dt);
      const n = Math.floor(left / STEP);
      for (let i = 1; i <= n; i++) { if (held && L && R) { group.worldToLocal(l.copy(L)); group.worldToLocal(r.copy(R)); l.lerpVectors(l0, l, i / n); r.lerpVectors(r0, r, i / n); } step(i, tug); }
      left -= n * STEP;
      if (!held && (rest += dt) > 1.6) api.moving = false;
      if (n) { P.needsUpdate = true; if (!api.moving) geo.computeBoundingSphere(); }
    },
    drop() { held = false; rest = 0; },
    dispose() { group.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
  return api;
}
