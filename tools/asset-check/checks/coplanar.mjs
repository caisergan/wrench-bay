// coplanar: two faces of different colours in the same place (under 3 mm apart, facing the same way, more than 1 cm2 of
// overlap) that can be seen from above or from a side. They fight for the same pixels: the flicker the user spots.
import { CAR_STATES, POSES, settleCar, lenient } from '../../../src/models/lab/registry.js';
import { parts, triangles, effectParts, keyOf, hex } from '../lib/mesh.mjs';

const GAP = 0.00295, MIN_AREA = 1e-4, CELL = 0.12, PARALLEL = Math.cos((3 * Math.PI) / 180), COLOUR = 0.012;
/** Where it can be seen from: the game camera, straight up, and slightly raised from the four sides. */
const VIEWS = [[0, 29, 17.3, 'game camera'], [0, 1, 0, 'above'], [1, 0.25, 0, 'left (+x)'], [-1, 0.25, 0, 'right (-x)'], [0, 0.25, 1, 'front'], [0, 0.25, -1, 'rear']]
  .map(([x, y, z, name]) => { const l = Math.hypot(x, y, z); return { d: [x / l, y / l, z / l], name }; });

export default {
  id: 'coplanar',
  kinds: ['car', 'person', 'vehicle', 'model'],
  run(ctx) {
    const all = new Map();
    const add = (a, state) => {
      const fx = ctx.kind === 'car' ? effectParts(a) : new Set();
      a.group.updateMatrixWorld(true);
      for (const f of overlaps(triangles(parts(a.group).filter((p) => !fx.has(keyOf(p)))))) {
        const k = [f.cols.join(), f.at.map((x) => Math.round(x * 20))].join();
        const o = all.get(k);
        if (o) { o.states.push(state); o.area = Math.max(o.area, f.area); } else all.set(k, { ...f, states: [state] });
      }
    };
    // 'sweep' shows two whole bodies in the same place on purpose, each cut where the other begins
    if (ctx.kind === 'car') for (const s of Object.keys(CAR_STATES)) { if (s !== 'sweep' && (CAR_STATES[s].has?.(ctx.make().api) ?? true)) add(settleCar(ctx.make(), s), s); }
    else {
      add(ctx.make(), 'rest');
      if (ctx.kind === 'person') for (const [n, set] of Object.entries(POSES)) { const a = ctx.make(); set(lenient(a.api), true); for (let i = 0; i < 60; i++) a.update(1 / 60, 0); add(a, n); }
    }
    // one line per pair of colours: the worst place, how many others, in which states
    const pairs = new Map();
    for (const f of all.values()) {
      const k = f.cols.join(), o = pairs.get(k);
      if (!o) pairs.set(k, { ...f, places: 1, total: f.area, states: new Set(f.states) });
      else { o.places++; o.total += f.area; for (const s of f.states) o.states.add(s); if (f.area > o.area) Object.assign(o, { area: f.area, at: f.at, gap: f.gap, view: f.view }); }
    }
    for (const f of [...pairs.values()].sort((x, y) => y.total - x.total)) {
      const st = [...f.states];
      ctx.fail(`${f.cols[0]} on ${f.cols[1]}: ${(f.area * 1e4).toFixed(1)} cm2 at ${f.at.map((x) => x.toFixed(2)).join(', ')}, ${(f.gap * 1000).toFixed(1)} mm apart, seen from ${f.view}${f.places > 1 ? `, and ${f.places - 1} more places` : ''} [${st.length > 5 ? `${st.slice(0, 4).join(', ')}, +${st.length - 4}` : st.join(', ')}]`);
    }
  },
};

/** All visible overlaps in a triangle soup: [{ cols, at, area, gap, view }]. */
export function overlaps(t) {
  const grid = new Map(), lo = new Float64Array(t.n * 3), hi = new Float64Array(t.n * 3);
  for (let i = 0; i < t.n; i++) {
    if (!(t.area[i] > 1e-8)) continue;
    for (let c = 0; c < 3; c++) {
      const a = t.p[i * 9 + c], b = t.p[i * 9 + 3 + c], d = t.p[i * 9 + 6 + c];
      lo[i * 3 + c] = Math.min(a, b, d) - GAP; hi[i * 3 + c] = Math.max(a, b, d) + GAP;
    }
    const c0 = [0, 1, 2].map((c) => Math.floor(lo[i * 3 + c] / CELL)), c1 = [0, 1, 2].map((c) => Math.floor(hi[i * 3 + c] / CELL));
    for (let x = c0[0]; x <= c1[0]; x++) for (let y = c0[1]; y <= c1[1]; y++) for (let z = c0[2]; z <= c1[2]; z++) {
      const k = (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
      let l = grid.get(k); if (!l) grid.set(k, l = []);
      l.push(i);
    }
  }
  const found = new Map();
  for (const [k, l] of grid) {
    if (l.length < 2) continue;
    const cx = Math.floor(k / 1048576) - 512, cy = (Math.floor(k / 1024) % 1024) - 512, cz = (k % 1024) - 512;
    for (let m = 0; m < l.length; m++) for (let n = m + 1; n < l.length; n++) {
      const i = l[m], j = l[n];
      const dot = t.nrm[i * 3] * t.nrm[j * 3] + t.nrm[i * 3 + 1] * t.nrm[j * 3 + 1] + t.nrm[i * 3 + 2] * t.nrm[j * 3 + 2];
      if (dot < PARALLEL) continue;
      if (sameColour(t, i, j)) continue;
      let hit = true;
      for (let c = 0; c < 3; c++) if (lo[i * 3 + c] > hi[j * 3 + c] || lo[j * 3 + c] > hi[i * 3 + c]) { hit = false; break; }
      if (!hit) continue;
      // a pair shares several cells: count it only in the first one
      if (Math.floor(Math.max(lo[i * 3], lo[j * 3]) / CELL) !== cx || Math.floor(Math.max(lo[i * 3 + 1], lo[j * 3 + 1]) / CELL) !== cy
        || Math.floor(Math.max(lo[i * 3 + 2], lo[j * 3 + 2]) / CELL) !== cz) continue;
      if (offsetDiffers(t.mat[i], t.mat[j])) continue;
      const o = overlap(t, i, j);
      if (!o) continue;
      const ci = hex(...t.col.subarray(i * 3, i * 3 + 3)), cj = hex(...t.col.subarray(j * 3, j * 3 + 3)), cols = ci < cj ? [ci, cj] : [cj, ci];
      const key = [...cols, ...[0, 1, 2].map((c) => Math.round(t.nrm[i * 3 + c] * 8)), Math.round((o.at[0] * t.nrm[i * 3] + o.at[1] * t.nrm[i * 3 + 1] + o.at[2] * t.nrm[i * 3 + 2]) * 100)].join();
      let f = found.get(key);
      if (!f) found.set(key, f = { cols, area: 0, gap: 0, spots: [] });
      f.area += o.area; f.gap = Math.max(f.gap, o.gap);
      f.spots.push({ area: o.area, at: o.at, n: [t.nrm[i * 3], t.nrm[i * 3 + 1], t.nrm[i * 3 + 2]] });
    }
  }
  const out = [];
  for (const f of found.values()) {
    if (f.area < MIN_AREA) continue;
    f.spots.sort((a, b) => b.area - a.area);
    for (const s of f.spots.slice(0, 4)) {
      const view = seenFrom(t, s);
      if (view) { out.push({ cols: f.cols, area: f.area, gap: f.gap, at: s.at, view }); break; }
    }
  }
  return out;
}
function sameColour(t, i, j) {
  const a = t.mat[i].map, b = t.mat[j].map;
  if (a !== b) return false;
  for (let c = 0; c < 3; c++) if (Math.abs(t.col[i * 3 + c] - t.col[j * 3 + c]) > COLOUR) return false;
  return true;
}
const offsetDiffers = (a, b) => (a.polygonOffset ? a.polygonOffsetFactor * 1000 + a.polygonOffsetUnits : 0) !== (b.polygonOffset ? b.polygonOffsetFactor * 1000 + b.polygonOffsetUnits : 0);

/** Overlap of triangle j with i, seen along i's normal, where they are within GAP of each other. */
function overlap(t, i, j) {
  const p = t.p, a = i * 9, n = t.nrm.subarray(i * 3, i * 3 + 3);
  const ux0 = p[a + 3] - p[a], uy0 = p[a + 4] - p[a + 1], uz0 = p[a + 5] - p[a + 2], l = Math.hypot(ux0, uy0, uz0);
  const u = [ux0 / l, uy0 / l, uz0 / l], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const to2 = (o) => { const x = p[o] - p[a], y = p[o + 1] - p[a + 1], z = p[o + 2] - p[a + 2]; return [x * u[0] + y * u[1] + z * u[2], x * v[0] + y * v[1] + z * v[2], x * n[0] + y * n[1] + z * n[2]]; };
  const A = [to2(a), to2(a + 3), to2(a + 6)];   // counter-clockwise in (u, v)
  let poly = [to2(j * 9), to2(j * 9 + 3), to2(j * 9 + 6)];
  const clip = (d) => {
    const out = [];
    for (let k = 0; k < poly.length; k++) {
      const q = poly[k], r = poly[(k + 1) % poly.length], dq = d(q), dr = d(r);
      if (dq >= 0) out.push(q);
      if ((dq >= 0) !== (dr >= 0)) { const s = dq / (dq - dr); out.push([q[0] + (r[0] - q[0]) * s, q[1] + (r[1] - q[1]) * s, q[2] + (r[2] - q[2]) * s]); }
    }
    poly = out;
  };
  clip((q) => GAP - q[2]); if (poly.length < 3) return null;
  clip((q) => GAP + q[2]); if (poly.length < 3) return null;
  for (let e = 0; e < 3; e++) {
    const s = A[e], r = A[(e + 1) % 3];
    clip((q) => (r[0] - s[0]) * (q[1] - s[1]) - (r[1] - s[1]) * (q[0] - s[0]));
    if (poly.length < 3) return null;
  }
  let area = 0, cx = 0, cy = 0, cz = 0, gap = 0;
  for (let k = 0; k < poly.length; k++) {
    const q = poly[k], r = poly[(k + 1) % poly.length];
    area += (q[0] * r[1] - q[1] * r[0]) / 2;
    cx += q[0] / poly.length; cy += q[1] / poly.length; cz += q[2] / poly.length; gap = Math.max(gap, Math.abs(q[2]));
  }
  if (!(area > 1e-7)) return null;
  return { area, gap, at: [0, 1, 2].map((c) => p[a + c] + u[c] * cx + v[c] * cy + n[c] * cz) };
}
/** Name of the first view direction from which nothing hides this spot, or null. */
function seenFrom(t, s) {
  const o = [0, 1, 2].map((c) => s.at[c] + s.n[c] * (GAP + 0.002));
  for (const { d, name } of VIEWS) {
    if (d[0] * s.n[0] + d[1] * s.n[1] + d[2] * s.n[2] < 0.08) continue;
    if (!blocked(t, o, d)) return name;
  }
  return null;
}
export function blocked(t, o, d) {
  const p = t.p;
  for (let i = 0, a = 0; i < t.n; i++, a += 9) {
    const e1x = p[a + 3] - p[a], e1y = p[a + 4] - p[a + 1], e1z = p[a + 5] - p[a + 2], e2x = p[a + 6] - p[a], e2y = p[a + 7] - p[a + 1], e2z = p[a + 8] - p[a + 2];
    const hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-12) continue;
    const sx = o[0] - p[a], sy = o[1] - p[a + 1], sz = o[2] - p[a + 2], u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
    if (v < 0 || u + v > 1) continue;
    if ((e2x * qx + e2y * qy + e2z * qz) / det > 1e-4 && !(t.mat[i].transparent && t.mat[i].opacity < 0.95)) return true;
  }
  return false;
}
