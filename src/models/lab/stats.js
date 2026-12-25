// What a model costs, counted the way the renderer does it: triangles, draw calls and shadow triangles of everything
// visible under a root. Shared by the lab page and tools/asset-check. Works on plain objects: no three.js import, so
// it can count models of another three.js copy.

/** Budgets of docs/asset-remake/DESIGN.md section 3. calls: null = today's count (tools/asset-check/baseline.json). */
export const BUDGETS = {
  car: { tris: 5000, calls: 6, shadow: 2000 },
  person: { tris: 1500, calls: 1, shadow: 800 },
  tow: { tris: 7000, calls: 13, shadow: 3000 },
  traffic: { tris: 5000, calls: null, shadow: 2000 },
  ferry: { tris: null, calls: null, shadow: null },
};
/** Budget of an asset. `entry` = its SETS entry (registry.js), whose own budget wins. */
export function budgetFor(kind, id, entry = null) {
  if (entry?.budget) return typeof entry.budget === 'function' ? entry.budget(id) : entry.budget;
  if (kind === 'car' && id === 'hotrod') return { ...BUDGETS.car, tris: 7000 };      // the one hero car of the game: its engine stands in the open (docs/asset-remake/briefs/hotrod.md)
  if (kind === 'vehicle') return id.startsWith('tow-') ? BUDGETS.tow : id === 'ferry' ? BUDGETS.ferry : BUDGETS.traffic;
  return BUDGETS[kind] ?? {};
}

const DOUBLE = 2;   // THREE.DoubleSide
/** Draw ranges of a mesh: [{ start, count, material }] in index / vertex units, as the renderer splits it. */
export function drawRanges(mesh) {
  const geo = mesh.geometry, pos = geo?.attributes?.position;
  if (!pos) return [];
  const total = geo.index ? geo.index.count : pos.count;
  const from = geo.drawRange.start, to = Math.min(total, from + geo.drawRange.count);
  if (!Array.isArray(mesh.material)) return to > from ? [{ start: from, count: to - from, material: mesh.material }] : [];
  const out = [];
  for (const g of geo.groups) {
    const a = Math.max(from, g.start), b = Math.min(to, g.start + g.count), m = mesh.material[g.materialIndex];
    if (m && b > a) out.push({ start: a, count: b - a, material: m });
  }
  return out;
}
/** Visit every mesh that would be drawn (parents visible too). */
export function eachVisibleMesh(root, fn) {
  if (root.visible === false || root.userData.lab) return;   // userData.lab: props the lab puts there (a carried stack)
  if (root.isMesh || root.isLine || root.isPoints || root.isSprite) fn(root);
  for (const c of root.children) eachVisibleMesh(c, fn);
}
export function modelStats(root) {
  const s = { tris: 0, calls: 0, shadow: 0, shadowCalls: 0, meshes: 0 };
  eachVisibleMesh(root, (m) => {
    const n = m.isInstancedMesh ? m.count : 1;
    if (!n) return;
    let drawn = false;
    for (const r of drawRanges(m)) {
      if (r.material.visible === false) continue;
      drawn = true;
      const t = m.isMesh ? Math.floor(r.count / 3) * n : 0;
      s.tris += t;
      // see-through double-sided surfaces are drawn twice (back faces, then front faces)
      s.calls += r.material.transparent && r.material.side === DOUBLE && r.material.forceSinglePass === false ? 2 : 1;
      if (m.castShadow) {
        // a stand-in index list swapped in for the shadow pass only (cars/kit-mesh.js): count the list that is drawn
        const low = Object.hasOwn(m, 'onBeforeShadow') ? m.geometry.userData.shadowIndex : null;
        s.shadow += low ? low.count / 3 * n : t; s.shadowCalls++;
      }
    }
    if (drawn) s.meshes++;
  });
  return s;
}
