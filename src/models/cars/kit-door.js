// The hinge of a front door: how it swings, and how far it can swing when something stands beside the car.
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Aim a door (state { open, goal, from, k }) at true | false or a share 0..1 of its full angle. */
export function turnTo(d, open) {
  const goal = open === true ? 1 : clamp01(Number(open) || 0);
  if (goal === d.goal) return;
  d.goal = goal; d.from = d.open; d.k = 0;
}
/** One step of the way (dk = share of the swing's time); false = it stands still. */
export function turning(d, dk) {
  if (d.k >= 1) return false;
  d.k = Math.min(1, d.k + dk);
  d.open = d.k === 1 ? d.goal : d.from + (d.goal - d.from) * d.k * d.k * (3 - 2 * d.k);
  return true;
}

/** Convex hull of points [x, z] in the plane. */
export function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-9) break; h.pop(); }
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return p.length < 3 ? p : [...half(p), ...half(p.reverse())];
}
/** The left front door from above while shut: hinge { x, z }, open = its full angle, outline = its hull as [out, ahead] from the hinge. */
export function doorPlan(s, tris) {
  const [x, z] = s.door.hinge, pts = [];
  for (const t of tris) if (/^doorL/.test(t.part)) for (const p of t.p) pts.push([p[0] - x, p[2] - z]);
  return { x, z, open: s.door.open, outline: hull(pts) };
}

/** Widest gap between two convex outlines along one of a's edges; negative = no such gap. */
function apart(a, b) {
  let best = -Infinity;
  for (let i = 0; i < a.length; i++) {
    const p = a[i], q = a[(i + 1) % a.length], nx = q[1] - p[1], nz = p[0] - q[0], l = Math.hypot(nx, nz);
    if (l < 1e-6) continue;
    let d = Infinity;
    for (const r of b) d = Math.min(d, ((r[0] - p[0]) * nx + (r[1] - p[1]) * nz) / l);
    best = Math.max(best, d);
  }
  return best;
}
export const between = (a, b) => Math.max(apart(a, b), apart(b, a));
/** The outline of an open door in the car's frame, left side. */
export function doorAt(D, angle, out = []) {
  const c = Math.cos(angle), s = Math.sin(angle);
  D.outline.forEach(([x, z], i) => { const o = out[i] ??= [0, 0]; o[0] = D.x + c * x - s * z; o[1] = D.z + s * x + c * z; });
  return out;
}
/**
 * How far a front door opens before it comes within `gap` metres of something beside the car: a share 0..1 for setDoor.
 * D: car.dims.door; block: convex outline of the thing in the car's frame, points [x, z], mirrored to the left side for the right door.
 */
export function doorShare(D, block, gap = 0.025) {
  const STEP = 0.01, now = [];
  for (let a = STEP; a < D.open; a += STEP) if (between(doorAt(D, a, now), block) < gap) return (a - STEP) / D.open;
  return 1;
}
