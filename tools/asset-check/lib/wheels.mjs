// Find the wheels of any car or vehicle without knowing how it is built: the parts that turn when it rolls.
import { parts, partMatrix, keyOf, boxOf } from './mesh.mjs';

const ang = (a, b) => {   // rotation angle between two matrices (columns normalised)
  let tr = 0;
  for (let c = 0; c < 3; c++) {
    const la = Math.hypot(a[c * 4], a[c * 4 + 1], a[c * 4 + 2]) || 1, lb = Math.hypot(b[c * 4], b[c * 4 + 1], b[c * 4 + 2]) || 1;
    tr += (a[c * 4] * b[c * 4] + a[c * 4 + 1] * b[c * 4 + 1] + a[c * 4 + 2] * b[c * 4 + 2]) / (la * lb);
  }
  return Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)));
};

/**
 * Rolls the asset a little (it must be healthy and stand at the origin facing +z). Returns the wheels, front first:
 * [{ root, centre: [x,y,z], r, front, side: 'L'|'R', spin: [parts] }]. `root` = the highest object that belongs to this
 * wheel alone (it also carries flat tyres, spares, covers). Instanced wheels have root = null.
 */
export function findWheels(asset) {
  const g = asset.group;
  g.updateMatrixWorld(true);
  const before = new Map(parts(g).map((p) => [keyOf(p), Array.from(partMatrix(p.mesh, p.instance))]));
  for (let i = 0; i < 4; i++) asset.update(1 / 60, 3);
  g.updateMatrixWorld(true);
  const spin = parts(g).filter((p) => { const a = before.get(keyOf(p)); return a && !p.mesh.isSkinnedMesh && ang(a, partMatrix(p.mesh, p.instance)) > 0.3; });
  // axle centre of a part: middle of its box; a wheel is as tall as it is long and stands near the floor
  const cand = [];
  for (const p of spin) {
    const b = boxOf([p]), h = b.max[1] - b.min[1], l = b.max[2] - b.min[2];
    if (h < 0.12 || Math.abs(h - l) > 0.25 * h) continue;
    cand.push({ p, c: [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2), r: Math.max(h, l) / 2 });
  }
  const groups = [];
  for (const k of cand) {
    const w = groups.find((q) => Math.hypot(q.centre[0] - k.c[0], q.centre[2] - k.c[2]) < 0.16);
    if (w) { w.spin.push(k.p); if (k.r > w.r) { w.r = k.r; w.centre = k.c; } } else groups.push({ spin: [k.p], centre: k.c, r: k.r });
  }
  const zMid = groups.length ? (Math.max(...groups.map((w) => w.centre[2])) + Math.min(...groups.map((w) => w.centre[2]))) / 2 : 0;
  const ancestors = (o) => { const a = []; for (; o && o !== g; o = o.parent) a.push(o); return a; };
  for (const w of groups) {
    w.front = w.centre[2] > zMid; w.side = w.centre[0] > 0.02 ? 'L' : w.centre[0] < -0.02 ? 'R' : 'C';
    const others = new Set(groups.filter((o) => o !== w).flatMap((o) => o.spin.flatMap((p) => ancestors(p.mesh))));
    const own = ancestors(w.spin[0].mesh).filter((o) => !others.has(o));
    w.root = w.spin[0].mesh.isInstancedMesh ? null : own[own.length - 1] ?? null;
  }
  groups.sort((a, b) => (b.front - a.front) || a.centre[0] - b.centre[0]);
  return groups;
}
/** Is this part one of the wheel's (or of any wheel's when `wheels` is an array)? */
export function ofWheel(part, wheels) {
  for (const w of [].concat(wheels)) {
    if (w.spin.some((s) => s.mesh === part.mesh && s.instance === part.instance)) return w;
    if (w.root) for (let o = part.mesh; o; o = o.parent) if (o === w.root) return w;
  }
  return null;
}
