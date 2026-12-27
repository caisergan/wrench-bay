// The 'paint' problem on a curved body: primer patches with chipped edges, long key scratches, dents and rust at the wheel
// arches. All cut out of the body's own skin (Sampler.decal), so they bend with the panels, stop at the glass, and the
// ones on the hood or on a door move with it.
import { Kit, role } from './kit-mesh.js';
import { blob } from './kit-skin.js';
import { mulberry32 } from '../voxel.js';

const PRIMER = 0xa9aeb3, PRIMER_D = 0x878d94, EDGE = role('paint', 0.45), RUST = 0xa8552e, RUST_D = 0x6e3218, METAL = 0xe9ebec;

/** spots: { hood: [x, z], roof: [x, z] | null, deck: [x, z] | null, doors: y of the scratches,
 *  size: of the patch on the hood, rustFace: only where the skin faces the side this squarely (short round corners),
 *  rustOut: how much further from the wheel it starts (outside a trim round the arch),
 *  rustIn: rust only further out than this |x| (not on the side of a scoop),
 *  lift: this much further off the skin (a car with signs on its paint),
 *  roofCol: colour role of a roof that is not 'paint' }. */
/** In steps, for whoever has time (stepwise.js): the last one returns the skin. */
export function* damageJob(on, s, seed = 7) {
  const k = new Kit(), rnd = mulberry32(seed), lift = s.damage.lift ?? 0, paint = (t) => t.surf === 'paint' && t.tag !== 'fit';
  const cut = (dir, poly, col, off, o) => on.decal(k, dir, poly, { col, off: off + lift, filter: paint, ...o });
  // paint that peeled down to the primer: two overlapping patches with a thin dark edge, a worn-through corner, chips
  const patch = (dir, u, v, ru, rv, o) => {
    const grow = (l, c, g) => l.map(([p, q]) => { const d = Math.hypot(p - c[0], q - c[1]) || 1; return [p + (p - c[0]) / d * g, q + (q - c[1]) / d * g]; });
    const c1 = [u - ru * 0.25, v], c2 = [u + ru * 0.42, v + rv * 0.3], b1 = blob(...c1, ru * 0.75, rv, rnd, 9, 0.32), b2 = blob(...c2, ru * 0.55, rv * 0.62, rnd, 8, 0.3);
    const E = o.edge ?? EDGE; cut(dir, grow(b1, c1, 0.012), E, 0.008, o); cut(dir, grow(b2, c2, 0.012), E, 0.008, o);
    cut(dir, b1, PRIMER, 0.0118, o); cut(dir, b2, PRIMER, 0.0118, o);
    cut(dir, blob(u - ru * 0.5, v - rv * 0.38, ru * 0.3, rv * 0.34, rnd, 7), PRIMER_D, 0.0156, { surf: 'matte', ...o });
    for (let i = 0; i < 3; i++) { const an = rnd() * 6.28; cut(dir, blob(u + Math.cos(an) * ru * 1.35, v + Math.sin(an) * rv * 1.4, 0.022 + rnd() * 0.014, 0.018 + rnd() * 0.01, rnd, 6), PRIMER, 0.0118, o); }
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
      cut(dir, r0 ? [A[i], B[i], B[j], A[j]] : [[u, v], B[i], B[j]], role('paint', 0.86), 0.008, { bend, ...o });
    }
  };
  const scratch = (dir, u0, v0, u1, v1, w, o) => {
    const m = [u0 + (u1 - u0) * 0.4, v0 + (v1 - v0) * 0.4 + 0.012];
    on.ribbon(k, dir, [[u0, v0], m, [u1, v1]], [w * 0.35, w, w * 0.3], { col: METAL, off: 0.0196 + lift, filter: paint, ...o });
  };
  const D = s.damage, [hx, hz] = D.hood, [rx, rz] = D.roof ?? [0, 0], y = D.doors, low = { max: s.top - 0.2 }, high = { min: s.top - 0.12 };
  const Z = D.size ?? 1; patch('top', hx + 0.17, hz, 0.21 * Z, 0.15 * Z, low); yield; dent('top', hx - 0.2, hz + 0.1, 0.13, low); yield;
  scratch('top', hx - 0.36, hz - 0.2, hx + 0.02, hz + 0.16, 0.022, low); scratch('top', hx - 0.28, hz - 0.22, hx + 0.08, hz + 0.1, 0.018, low); yield;
  if (D.roof) { patch('top', rx - 0.14, rz + 0.05, 0.17, 0.2, D.roofCol ? { ...high, edge: role(D.roofCol, 0.45) } : high); scratch('top', rx + 0.08, rz - 0.22, rx + 0.24, rz + 0.18, 0.02, high); yield; }
  if (D.deck) patch('top', D.deck[0], D.deck[1], 0.17, 0.09, low); yield;
  for (const dir of ['left', 'right']) {
    const f = dir === 'left' ? 1 : -1, o = { max: undefined };
    patch(dir, 0.12 * f - 0.05, y - 0.02, 0.19, 0.085, o); yield;
    dent(dir, -0.3 * f, y - 0.015, 0.09, o); yield;
    for (let i = 0; i < 3; i++) scratch(dir, -0.42 + i * 0.05, y + 0.045 - i * 0.04, 0.3 - i * 0.06, y + 0.07 - i * 0.046, 0.02, o); yield;
    for (const [z, r] of [[s.ax, s.rf ?? s.r], [s.axR, s.r]]) {      // rust creeping along the arch lip, thinning out upwards
      const a0 = f > 0 ? 0.55 : 1.75, R = r + 0.066 + (D.rustOut ?? 0);
      for (let i = 0; i < 4; i++) {
        const a = a0 + i * 0.15, size = [0.034, 0.046, 0.038, 0.026][i], u = z + Math.cos(a) * (R + size * 0.35), v = r + Math.sin(a) * (R + size * 0.35);
        cut(dir, blob(u, v, size * 1.15, size * 0.8, rnd, 10, 0.24), i === 1 ? RUST_D : RUST, [0.008, 0.0118, 0.0156, 0.008][i], { surf: 'matte', face: D.rustFace, ...(D.rustIn && (f > 0 ? { min: D.rustIn } : { max: -D.rustIn })) });
      }
    }
    yield;
  }
  return k.finish();
}
