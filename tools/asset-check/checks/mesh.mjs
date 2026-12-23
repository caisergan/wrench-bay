// mesh: broken numbers, zero-area triangles, missing colours or normals (fail); faces that look inside out (warn).
import { CAR_STATES, POSES, settleCar, lenient } from '../../../src/models/lab/registry.js';
import { parts, triangles } from '../lib/mesh.mjs';
import { drawRanges } from '../../../src/models/lab/stats.js';

const FRONT = 0;

export default {
  id: 'mesh',
  kinds: ['car', 'person', 'vehicle', 'model'],
  run(ctx) {
    const done = new Set();   // geometries are shared: test each once
    const look = (a, state) => {
      a.group.updateMatrixWorld(true);
      for (const part of parts(a.group)) {
        const { mesh } = part, g = mesh.geometry;
        if (done.has(g)) continue;
        done.add(g);
        one(ctx, part, `${mesh.name || mesh.parent?.name || 'mesh'} (${g.attributes.position.count} vertices, ${state})`);
      }
    };
    if (ctx.kind === 'car') for (const s of Object.keys(CAR_STATES)) { if (CAR_STATES[s].has?.(ctx.make().api) ?? true) look(settleCar(ctx.make(), s), s); }
    else if (ctx.kind === 'person') { const a = ctx.make(); look(a, 'idle'); for (const [n, set] of Object.entries(POSES)) { set(lenient(a.api), true); for (let i = 0; i < 40; i++) a.update(1 / 60, 0); look(a, n); set(lenient(a.api), false); } }
    else look(ctx.make(), 'at rest');
  },
};

function one(ctx, part, name) {
  const { mesh } = part, g = mesh.geometry;
  for (const [k, at] of Object.entries(g.attributes)) {
    let bad = 0;
    for (let i = 0; i < at.array.length; i++) if (!Number.isFinite(at.array[i])) bad++;
    if (bad) ctx.fail(`${name}: ${bad} broken numbers (NaN / infinite) in ${k}`);
  }
  const mats = new Set(drawRanges(mesh).map((r) => r.material));
  for (const m of mats) {
    if (m.vertexColors && !g.attributes.color) ctx.fail(`${name}: material wants vertex colours, the geometry has none`);
    if (!m.isMeshBasicMaterial && !m.isMeshDepthMaterial && !m.flatShading && !g.attributes.normal) ctx.fail(`${name}: smooth lit material, but the geometry has no normals`);
  }
  const t = triangles([part]);
  let zero = 0;
  for (let i = 0; i < t.n; i++) if (!(t.area[i] > 1e-9)) zero++;
  if (zero) ctx.fail(`${name}: ${zero} of ${t.n} triangles have no area`);

  // inside out: weld the corners, then compare the two faces on every edge of each connected shell
  const key = new Map(), id = (o) => { const k = `${Math.round(t.p[o] * 2e4)},${Math.round(t.p[o + 1] * 2e4)},${Math.round(t.p[o + 2] * 2e4)}`; let v = key.get(k); if (v === undefined) key.set(k, v = key.size); return v; };
  const vid = new Int32Array(t.n * 3);
  for (let i = 0; i < t.n; i++) for (let c = 0; c < 3; c++) vid[i * 3 + c] = id(i * 9 + c * 3);
  const edges = new Map();
  for (let i = 0; i < t.n; i++) {
    if (!(t.area[i] > 1e-9)) continue;
    for (let c = 0; c < 3; c++) {
      const a = vid[i * 3 + c], b = vid[i * 3 + (c + 1) % 3], k = a < b ? a * 1e6 + b : b * 1e6 + a;
      if (!edges.has(k)) edges.set(k, []);
      edges.get(k).push({ i, fwd: a < b });
    }
  }
  const parent = Int32Array.from({ length: t.n }, (_, i) => i), find = (x) => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
  let clash = 0;
  const open = new Set();
  for (const f of edges.values()) {
    if (f.length === 2) { parent[find(f[0].i)] = find(f[1].i); if (f[0].fwd === f[1].fwd) clash++; }
  }
  for (const f of edges.values()) if (f.length === 1) open.add(find(f[0].i));
  const vol = new Map();
  for (let i = 0; i < t.n; i++) {
    const r = find(i);
    if (open.has(r)) continue;
    const p = t.p, o = i * 9;
    const v = (p[o] * (p[o + 4] * p[o + 8] - p[o + 5] * p[o + 7]) - p[o + 1] * (p[o + 3] * p[o + 8] - p[o + 5] * p[o + 6]) + p[o + 2] * (p[o + 3] * p[o + 7] - p[o + 4] * p[o + 6])) / 6;
    vol.set(r, (vol.get(r) ?? 0) + v);
  }
  const single = [...mats].every((m) => m.side === FRONT);
  const inv = [...vol.values()].filter((v) => v < -1e-9).length;
  const mirror = part.mesh.matrixWorld.determinant() < 0;   // the renderer flips the winding for mirrored meshes
  if (single && (mirror ? vol.size - inv : inv)) ctx.warn(`${name}: ${mirror ? vol.size - inv : inv} of ${vol.size} closed shells are inside out`);
  if (single && clash) ctx.warn(`${name}: ${clash} edges join a face with an inside-out neighbour`);
  const na = g.attributes.normal, idx = g.index;
  if (na && ![...mats].every((m) => m.flatShading || m.isMeshBasicMaterial)) {
    // vertex normals against the face, in the geometry's own space
    const P = g.attributes.position;
    let against = 0;
    for (const r of drawRanges(mesh)) for (let i = r.start; i + 2 < r.start + r.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k));
      const u = [P.getX(b) - P.getX(a), P.getY(b) - P.getY(a), P.getZ(b) - P.getZ(a)], w = [P.getX(c) - P.getX(a), P.getY(c) - P.getY(a), P.getZ(c) - P.getZ(a)];
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const n = [0, 1, 2].map((k) => { const v = [a, b, c]; return (k === 0 ? na.getX(v[0]) + na.getX(v[1]) + na.getX(v[2]) : k === 1 ? na.getY(v[0]) + na.getY(v[1]) + na.getY(v[2]) : na.getZ(v[0]) + na.getZ(v[1]) + na.getZ(v[2])); });
      if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) against++;
    }
    if (against) ctx.warn(`${name}: ${against} faces have normals that point the other way (they shade dark)`);
  }
}
