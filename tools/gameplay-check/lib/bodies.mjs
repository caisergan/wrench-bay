// Who is drawn inside whom: the outline of every vehicle as it is drawn (seen from above, what lies between 0.25 and 1.2 m over the road), not the capsule the game reckons with.
//   const b = bodies(G); b.near(x, z, 9) -> [{ key, name, hull: [[x, z] ...], x, z, v }];  sink(a.hull, b.hull) -> metres they are inside each other (0 = not)
import * as THREE from 'three';

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), cache = new WeakMap(), LO = 0.25, HI = 1.2;
function hullOf(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 1e-4) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/** Outlines in the group's own space: one hull; the tow truck: one for every stretch that is wide or narrow (body, arm, bar). An open door or lid, a hose, somebody who stands at the car are no part of it. */
export function outline(group, model = null, half = 4) {
  const key = Math.round((model?.rescueBoom || 0) * 5), was = cache.get(group); if (was?.key === key) return was.cut; group.updateMatrixWorld(true); _i.copy(group.matrixWorld).invert(); const pts = [], long = !!model?.hitch, a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  const add = (v) => { if (v.y >= LO && v.y <= HI && Math.abs(v.x) < 0.97 && Math.abs(v.z) < half) pts.push([v.x, v.z]); };
  group.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes.position || (m.material?.transparent && (m.material.opacity ?? 1) < 0.35)) return; for (let q = m; q && q !== group; q = q.parent) if (!q.visible || q.userData.person || q.userData.character) return;
    const a = m.geometry.attributes.position, ix = m.geometry.index; _m.multiplyMatrices(_i, m.matrixWorld); if (!long) { for (let k = 0; k < a.count; k++) add(_v.fromBufferAttribute(a, k).applyMatrix4(_m)); return; }
    const at = (k) => (ix ? ix.getX(k) : k), n = ix ? ix.count : a.count; for (let k = 0; k < n; k++) { a3.fromBufferAttribute(a, at(k)).applyMatrix4(_m); b3.fromBufferAttribute(a, at(k % 3 === 2 ? k - 2 : k + 1)).applyMatrix4(_m); const s = Math.ceil(a3.distanceTo(b3) / 0.08); for (let i = 0; i < s; i++) add(_v.lerpVectors(a3, b3, i / s)); }
  });
  let cut; if (!long) cut = [hullOf(pts)]; else {
    const S = 0.1, wide = {}, of = (p) => Math.floor(p[1] / S); for (const p of pts) wide[of(p)] = Math.max(wide[of(p)] || 0, Math.abs(p[0])); const runs = [], ks = Object.keys(wide).map(Number).sort((x, y) => x - y); let last = null;
    for (const k of ks) { const w = wide[k] > 0.5; if (last && last.w === w && k - last.to <= 2) last.to = k; else runs.push(last = { w, from: k, to: k }); } cut = runs.map((r) => hullOf(pts.filter((p) => of(p) >= r.from && of(p) <= r.to))).filter((h) => h.length > 2);
  }
  cache.set(group, { key, cut }); return cut;
}
export function sink(A, B) {
  let best = 1e9;
  for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], nz = a[0] - b[0], l = Math.hypot(nx, nz); if (l < 1e-6) continue; let m = 1e9, w = 1e9; for (const q of Q) m = Math.min(m, ((q[0] - a[0]) * nx + (q[1] - a[1]) * nz) / l); for (const q of P) w = Math.min(w, ((q[0] - a[0]) * nx + (q[1] - a[1]) * nz) / l); void w;
    best = Math.min(best, -m); if (best <= 0) return 0;
  }
  return best;
}
export const deepest = (a, b) => { let m = 0; for (const p of a.hulls) for (const q of b.hulls) m = Math.max(m, sink(p, q)); return m; };
export function bodies(G) {
  const at = (key, name, group, x, z, yaw, v, rim = 0, model = null) => { const half = key.fac ? 1.42 : 4; const s = Math.sin(yaw), c = Math.cos(yaw); return { key, name, x, z, yaw, v, local: outline(group, model, half), hulls: outline(group, model, half).map((h) => h.map(([a, b]) => [a + rim * Math.sign(a), b + rim * Math.sign(b)]).map(([a, b]) => [x + a * c + b * s, z - a * s + b * c])) }; };
  const tow = (t) => at(t, 'wreck', t.model.group, t.pos.x, t.pos.z, t.h, Math.abs(t.speed));
  const one = (o, rim = 0) => { const g = o.group || o.model?.group; return g ? at(o, o.kind || `${o.fac?.id || o.id || 'car'} ${o.mode || ''}`, g, o.pos.x, o.pos.z, o.yaw, Math.abs(o.speed || 0), rim, o.model) : null; };
  return {
    one, tow,
    near(x, z, d, not = null) {
      const out = [], add = (o) => { if (o !== not && Math.hypot(o.pos.x - x, o.pos.z - z) < d) { const b = one(o); if (b) out.push(b); } };
      for (const c of G.ctx.allCars) if (c.mode !== 'gone' && c.group.visible !== false) add(c); for (const c of G.ctx.traffic?.cars || []) if (!c.gone) add(c); for (const v of G.ctx.vehicles.list) add(v);
      for (const c of G.ctx.rescue?.calls || []) if (c.tow) { if (Math.hypot(c.tow.pos.x - x, c.tow.pos.z - z) < d) out.push(tow(c.tow)); } else if (c.model.group.parent) { const g = c.model.group; if (Math.hypot(g.position.x - x, g.position.z - z) < d) out.push(at(c, 'call ' + c.state, g, g.position.x, g.position.z, g.rotation.y, 0)); }
      return out;
    },
  };
}
