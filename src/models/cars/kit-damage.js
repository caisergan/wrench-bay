// The 'paint' problem on a curved body: primer patches with chipped edges, long key scratches, dents and rust at the wheel
// arches. All cut out of the body's own skin (Sampler.decal), so they bend with the panels, stop at the glass, and the
// ones on the hood or on a door move with it.
import { Kit, role } from './kit-mesh.js';
import { blob } from './kit-skin.js';
import { mulberry32 } from '../voxel.js';

const PRIMER = 0xa9aeb3, PRIMER_D = 0x878d94, EDGE = role('paint', 0.45), RUST = 0xa8552e, RUST_D = 0x6e3218, METAL = 0xe9ebec;

/** spots: { hood: [x, z], roof: [x, z], deck: [x, z] | null, doors: y of the scratches }. */
export function paintDamage(on, s, seed = 7) {
  const k = new Kit(), rnd = mulberry32(seed), paint = (t) => t.surf === 'paint' && t.tag !== 'fit';
  const cut = (dir, poly, col, off, o) => on.decal(k, dir, poly, { col, off, filter: paint, ...o });
  // a patch that peeled down to the primer: dark paint edge, primer, sanded darker middle
  const patch = (dir, u, v, ru, rv, o) => {
    const b = blob(u, v, ru, rv, rnd, 9), grow = (g) => b.map(([p, q]) => [u + (p - u) * g, v + (q - v) * g]);
    cut(dir, grow(1.1), EDGE, 0.0035, o); cut(dir, b, PRIMER, 0.008, o); cut(dir, grow(0.52).map(([p, q]) => [p + ru * 0.12, q - rv * 0.1]), PRIMER_D, 0.0125, { surf: 'matte', ...o });
  };
  // a dent: the same paint, but its normals lean inwards, so light and reflections bend as in a hollow
  const dent = (dir, u, v, r, o) => {
    const ax = { top: [0, 2], left: [2, 1], right: [2, 1] }[dir];
    const ring = (q) => Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.6283) * q, v + Math.sin(i * 0.6283) * q]);
    const bend = (p, n, a, b) => {
      const du = (a - u) / r, dv = (b - v) / r, f = Math.sin(Math.min(1, Math.hypot(du, dv)) * Math.PI) * 0.75, l = Math.hypot(du, dv) || 1, m = n.slice();
      m[ax[0]] -= du / l * f; m[ax[1]] -= dv / l * f;
      const q = Math.hypot(...m); return m.map((e) => e / q);
    };
    // rings of wedges give the hollow enough vertices to shade
    for (const [r0, r1] of [[0, 0.5], [0.5, 1]]) for (let i = 0; i < 10; i++) {
      const A = ring(r * r0), B = ring(r * r1), j = (i + 1) % 10;
      cut(dir, r0 ? [A[i], B[i], B[j], A[j]] : [[u, v], B[i], B[j]], role('paint', 0.86), 0.004, { bend, ...o });
    }
  };
  const scratch = (dir, u0, v0, u1, v1, w, o) => {
    const m = [u0 + (u1 - u0) * 0.4, v0 + (v1 - v0) * 0.4 + 0.012];
    on.ribbon(k, dir, [[u0, v0], m, [u1, v1]], [w * 0.35, w, w * 0.3], { col: METAL, off: 0.0165, filter: paint, ...o });
  };
  const D = s.damage, [hx, hz] = D.hood, [rx, rz] = D.roof, y = D.doors, low = { max: s.top - 0.2 }, high = { min: s.top - 0.12 };
  patch('top', hx + 0.17, hz, 0.21, 0.15, low); dent('top', hx - 0.2, hz + 0.1, 0.13, low);
  scratch('top', hx - 0.36, hz - 0.2, hx + 0.02, hz + 0.16, 0.022, low); scratch('top', hx - 0.28, hz - 0.22, hx + 0.08, hz + 0.1, 0.018, low);
  patch('top', rx - 0.14, rz + 0.05, 0.17, 0.2, high); scratch('top', rx + 0.08, rz - 0.22, rx + 0.24, rz + 0.18, 0.02, high);
  if (D.deck) patch('top', D.deck[0], D.deck[1], 0.17, 0.09, low);
  for (const dir of ['left', 'right']) {
    const f = dir === 'left' ? 1 : -1, o = { max: undefined };
    patch(dir, 0.12 * f - 0.05, y - 0.02, 0.19, 0.085, o);
    dent(dir, -0.3 * f, y - 0.015, 0.09, o);
    for (let i = 0; i < 3; i++) scratch(dir, -0.42 + i * 0.05, y + 0.045 - i * 0.04, 0.3 - i * 0.06, y + 0.07 - i * 0.046, 0.02, o);
    for (const [z, r] of [[s.ax, s.rf ?? s.r], [s.axR, s.r]]) {      // rust bubbling out of the arch lips
      for (const a of [0.7, 1.9]) {
        const R = r + 0.085, u = z + Math.cos(a) * R * f, v = r + Math.sin(a) * R, b = blob(u, v, 0.06, 0.045, rnd, 7);
        cut(dir, b, RUST, 0.0045); cut(dir, b.map(([p, q]) => [u + (p - u) * 0.5, v + (q - v) * 0.5]), RUST_D, 0.009, { surf: 'matte' });
      }
    }
  }
  return k.finish();
}
