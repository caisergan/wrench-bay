// Baked light: small functions that darken or warm the vertex colours while a shape is built (Sculpt `shades` / `shaded`).
// They cost nothing at run time. Positions are in the sculpt's own space, so build a building around its own origin.
// A shape only shows what its vertices can carry: give large walls and floors a few rows (curtain `ys`, sheet nx / nz).

const mul = (v, k) => { v.r *= k; v.g *= k; v.b *= k; };
const soft = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Darker towards the ground: upright faces lose k at y = y0 and are free of it from h upwards. */
export const ground = ({ y0 = 0, h = 0.9, k = 0.3 } = {}) => (v) => { if (v.ny < 0.7) mul(v, 1 - k * (1 - soft((v.y - y0) / h))); };
/** Undersides are dark. */
export const undersides = (k = 0.4) => (v) => { if (v.ny < 0) mul(v, 1 + k * v.ny); };
/** Shade under an eave, shelf or awning whose lower edge is at y: k at the edge, gone h below it. */
export const under = ({ y, h = 0.5, k = 0.35, minZ = -Infinity, maxZ = Infinity, minX = -Infinity, maxX = Infinity }) => (v) => {
  if (v.y > y + 0.01 || v.ny > 0.7 || v.z < minZ || v.z > maxZ || v.x < minX || v.x > maxX) return;
  mul(v, 1 - k * (1 - soft((y - v.y) / h)));
};
/** Inner corner: everything gets darker towards the plane x = at (axis 'x') or z = at, over r metres. */
export const corner = ({ axis = 'x', at, r = 0.8, k = 0.25, from = -Infinity, to = Infinity }) => (v) => {
  const o = axis === 'x' ? v.z : v.x;
  if (o < from || o > to) return;
  mul(v, 1 - k * (1 - soft(Math.abs(v[axis] - at) / r)));
};
/** Soft dark spot on the floor (or anything) around a point: what stands there blocks the light. */
export const contact = ({ x, z, rx = 0.6, rz = rx, k = 0.3 }) => (v) => { const d = Math.hypot((v.x - x) / rx, (v.z - z) / rz); if (d < 1) mul(v, 1 - k * (1 - soft(d))); };
/** Warm light of a lamp at x, y, z reaching r metres. Faces turned to it get more. */
export const lamp = ({ x, y, z, r = 2, k = 0.8, tint = [1, 0.84, 0.55] }) => (v) => {
  const dx = x - v.x, dy = y - v.y, dz = z - v.z, d = Math.hypot(dx, dy, dz);
  if (d >= r) return;
  const f = 1 - d / r, l = Math.max(0, (dx * v.nx + dy * v.ny + dz * v.nz) / (d || 1)) * 0.75 + 0.25, a = k * f * f * l;
  v.r += (v.r * 1.6 + 0.12) * a * tint[0]; v.g += (v.g * 1.6 + 0.12) * a * tint[1]; v.b += (v.b * 1.6 + 0.12) * a * tint[2];
};
/** Large, soft tone changes so that long walls and roofs are not one flat colour. */
export const drift = ({ k = 0.05, size = 3.1, seed = 0 } = {}) => (v) => {
  mul(v, 1 + k * (Math.sin(v.x / size * 2.1 + seed) * Math.cos(v.z / size * 1.7 + seed * 1.3) * 0.6 + Math.sin((v.x + v.z) / size * 0.9 + seed * 2.1) * 0.4));
};
/** The usual set for a building standing on the ground. */
export const outdoors = (o = {}) => [ground(o), undersides()];
