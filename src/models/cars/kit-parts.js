// Fittings every car type picks from: lamps, grille bars, mirrors, handles, plates, wipers, exhausts, trims.
// They are placed on the finished shell with the Sampler, so they follow whatever curve the body has there.
import { rrect, ngon, role, lerp } from './kit-mesh.js';

export const COL = {
  chrome: 0xe2e6ea, dark: 0x1b1f24, trim: 0x2a2e34, plastic: 0x33383f, steel: 0x9aa3ab, head: 0xfff6dc, headRim: 0xc9d2d8,
  tail: 0xc92a2a, tailD: 0x7c1a1e, amber: 0xf39a2c, white: 0xf4f1ea, plate: 0xf6f0df, ink: 0x2a3340,
  glassLo: 0x6f9fb0, glassMid: 0x3a6070, glassHi: 0x22404e, streak: 0xb9d6df,
};
export const GLASS = { lo: COL.glassLo, mid: COL.glassMid, hi: COL.glassHi };

/** A round lamp unit looking along the surface normal at hit h: bezel, reflector bowl, lens dome. */
export function roundLamp(k, h, r, { bezel = COL.chrome, lens = COL.head, depth = 0.03 } = {}) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: 'chrome' }, () => k.lathe([[r * 1.16, -0.02], [r * 1.16, depth * 0.6], [r, depth]], bezel, 0, 0, 0, 'z', 12));
    k.with({ surf: 'lens' }, () => k.lathe([[r, depth], [r * 0.7, depth + r * 0.14], [0, depth + r * 0.2]], lens, 0, 0, 0, 'z', 12));
  });
}
/** A flat lens with a cut edge lying on the skin: indicators, side markers, reflectors. */
export function chip(k, h, w, ht, col, { surf = 'lens', depth = 0.014, r = 0.3, roll = 0 } = {}) {
  k.onto(h.p, h.n, () => k.with({ surf }, () => k.puck(rrect(w, ht, Math.min(w, ht) * r, 1), depth, col, { z: -0.004 })), roll);
}
/** A small round button on the skin: indicators, badges, round tail lamps. */
export function disc(k, h, r, col, depth = 0.016, surf = 'lens') {
  k.onto(h.p, h.n, () => k.with({ surf }, () => k.lathe([[r, -0.01], [r, depth * 0.6], [r * 0.7, depth], [0, depth * 1.1]], col, 0, 0, 0, 'z', 10)));
}
const flat = (k, x, w, h, z, col) => k.quad([x - w / 2, -h / 2, z], [x + w / 2, -h / 2, z], [x + w / 2, h / 2, z], [x - w / 2, h / 2, z], col);
/** Number plate with three dark blocks for its characters (an invented code, too small to read). */
export function plate(k, h, { w = 0.3, ht = 0.085, code = [0.05, 0.05, 0.075], frame = COL.dark } = {}) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: 'plastic' }, () => { k.puck(rrect(w + 0.022, ht + 0.022, 0.014, 1), 0.01, frame); flat(k, 0, w, ht, 0.0145, COL.plate); });
    let x = -w * 0.36;
    for (const c of code) { k.with({ surf: 'matte' }, () => flat(k, x + c / 2, c, ht * 0.46, 0.019, COL.ink)); x += c + 0.018; }
  });
}
/** Door handle: a bar on two feet over a small dark scoop. */
export function handle(k, h, { col = COL.chrome, w = 0.12, surf = 'chrome' } = {}) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: 'matte' }, () => flat(k, 0, w * 0.8, 0.036, 0.005, role('paint', 0.42)));
    k.with({ surf }, () => k.box(w, 0.022, 0.026, col, 0, 0.004, 0.014));
  });
}
/** Door mirror on its foot at point p (car's left side; use inside kit.mirror). */
export function mirror(k, p, { col = 'paint', size = 1, glass = COL.glassLo } = {}) {
  k.at(p[0], p[1], p[2], 0, -0.12, 0, () => {
    k.with({ surf: 'plastic' }, () => k.box(0.07, 0.022, 0.035, COL.trim, 0.005, 0.0, 0));
    k.box(0.105, 0.075, 0.075, col, 0.075, 0.035, 0.005, 0.022);
    k.with({ surf: 'glass' }, () => k.quad([0.115, 0.01, -0.0375], [0.035, 0.01, -0.0375], [0.035, 0.06, -0.0375], [0.115, 0.06, -0.0375], glass));
  }, size);
}
/** Two parallel wipers resting at the foot of the windshield. at(u, v) -> { p, n } on the glass, u across, v up. */
export function wipers(k, at, arms) {
  k.with({ surf: 'plastic' }, () => {
    for (const [u0, v0, u1, v1] of arms) {
      const a = at(u0, v0), b = at(u1, v1), up = (h, d) => h.p.map((e, i) => e + h.n[i] * d);
      k.tube([up(a, 0.004), up(b, 0.012)], 0.0095, COL.dark, 3);
    }
  });
}
/** Exhaust tip pointing back at (x, y, z); hollow. */
export function exhaust(k, x, y, z, r = 0.035, len = 0.12, col = COL.chrome) {
  k.with({ surf: 'chrome' }, () => k.lathe([[r, -len / 2], [r, len / 2]].reverse().map(([a, b]) => [a, -b]), col, x, y, z, 'z', 8));
  k.with({ surf: 'chrome' }, () => k.lathe([[r * 0.72, -len / 2], [r, -len / 2]], col, x, y, z, 'z', 8));
  k.with({ surf: 'matte' }, () => k.lathe([[0, -len / 2 + 0.012], [r * 0.74, -len / 2 + 0.012]], 0x0f1114, x, y, z, 'z', 8));
}
/** Slats across an opening between x0 and x1, at the heights ys, standing in front of z(x). */
export function slats(k, x0, x1, ys, zAt, { h = 0.02, col = COL.chrome, surf = 'chrome', n = 3, depth = 0.016 } = {}) {
  k.with({ surf }, () => {
    for (const y of ys) for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), za = zAt(a), zb = zAt(b);
      k.quad([a, y - h / 2, za], [b, y - h / 2, zb], [b, y + h / 2, zb], [a, y + h / 2, za], col);
      k.quad([a, y + h / 2, za], [b, y + h / 2, zb], [b, y + h / 2, zb - depth], [a, y + h / 2, za - depth], col);
    }
  });
}
/** A band of trim round a wheel arch (radius R about (z, cy)): stands `up` proud of the skin; zMax / zMin: where
 *  a round corner of the body cuts it off; skip: pieces left out at the front and the rear end. Use inside kit.mirror. */
export function archTrim(k, on, z, cy, R, w = 0.05, { col = COL.trim, surf = 'plastic', up = 0.01, seg = 7, zMax = 9, zMin = -9, skip = [0, 0] } = {}) {
  const n = seg + 2, angle = (i) => (i === 0 ? 0.03 : i === n ? Math.PI - 0.03 : 0.26 + (Math.PI - 0.52) * (i - 1) / seg);      // the arch's own columns (kit-body.js)
  const at = (i, r, d) => {
    const a = angle(i), q = i === 0 || i === n ? Math.max(r, R + 0.014) : r, h = on.hit('left', Math.max(zMin, Math.min(zMax, z + Math.cos(a) * q)), cy + Math.sin(a) * q, (t) => !t.lay);
    return h && h.p.map((v, e) => v + h.n[e] * d);
  };
  k.with({ surf }, () => {
    for (let i = skip[0]; i < n - skip[1]; i++) {
      if ([i, i + 1].every((j) => { const u = z + Math.cos(angle(j)) * (R + w); return u > zMax || u < zMin; })) continue;
      const p = [at(i, R + 0.004, up), at(i, R + w, up), at(i + 1, R + w, up), at(i + 1, R + 0.004, up), at(i, R + w, -0.004), at(i + 1, R + w, -0.004), at(i, R + 0.004, -0.004), at(i + 1, R + 0.004, -0.004)];
      if (p.some((v) => !v)) continue;
      k.quad(p[3], p[2], p[1], p[0], col); k.quad(p[2], p[5], p[4], p[1], col); k.quad(p[0], p[6], p[7], p[3], col);
    }
  });
}
/** A light bar across the roof at (y, z): two coloured halves and a white middle. b: spec.beacon = { y, z, w,
 *  left, right: [colour dark, colour lit] }. */
export function lightBar(k, b) {
  k.with({ surf: 'plastic' }, () => k.box(b.w, 0.045, 0.13, COL.trim, 0, b.y, b.z));
  k.with({ surf: 'lens' }, () => {
    for (const [s, c] of [[1, b.left], [-1, b.right]]) k.box(b.w * 0.36, 0.07, 0.115, c[0], s * b.w * 0.3, b.y + 0.052, b.z, 0.016);
    k.box(b.w * 0.18, 0.05, 0.1, COL.white, 0, b.y + 0.046, b.z);
  });
}
/** The lit half (side 1 = the car's left): drawn over the dark lens. */
export function beaconLit(k, b, side) {
  const c = side > 0 ? b.left : b.right;
  k.box(b.w * 0.36 + 0.016, 0.082, 0.131, c[1], side * b.w * 0.3, b.y + 0.054, b.z, 0.018);
  k.box(b.w * 0.18 + 0.004, 0.056, 0.108, 0xffffff, 0, b.y + 0.049, b.z);
}
/** The driver as seen through the (opaque) windows: hair, face, shoulders cut into the glass. For spec.driver.
 *  o: { front | left | right | rear: [u, y of the head, half width of the shoulders] or null, foot: y of the glass's lower edge }. */
export function driverGlass(k, on, o) {
  const glass = { surf: 'glass', filter: (t) => t.surf === 'glass', face: 0.05 }, egg = (u, v, a, b) => Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.6283) * a, v + Math.sin(i * 0.6283) * b]);
  const cut = (dir, poly, col, off) => on.decal(k, dir, poly, { ...glass, col: role(col, 0.8, 0.25, GLASS.mid), off });
  for (const dir of ['front', 'left', 'rear']) {
    if (!o[dir]) continue;
    const [u, y, w] = o[dir], f = dir === 'left' ? 1 : o.squash ?? 0.8;      // a raked pane is seen foreshortened
    cut(dir, [[u - w, o.foot], [u + w, o.foot], [u + w * 0.8, y - 0.09], [u - w * 0.8, y - 0.09]], 'shirt', 0.0085);
    cut(dir, egg(u, y + 0.012, 0.09, 0.1 * f), 'hair', 0.0125);
    cut(dir, egg(dir === 'left' ? u + 0.02 : u, y - 0.014 * f, 0.077, 0.078 * f), dir === 'rear' ? 'hair' : 'skin', 0.0165);
  }
}
/** The sky mirrored in a windshield: two slanted bands from z0 (foot) to z1 (roof), w = half width at the foot. */
export function skyBands(k, on, z0, z1, w = 0.36) {
  const band = (poly) => on.decal(k, 'top', poly, { col: COL.streak, surf: 'glass', off: 0.004, face: 0.1, filter: (t) => t.surf === 'glass' });
  band([[-w, z0], [-w + 0.12, z0], [-w + 0.28, z1], [-w + 0.19, z1]]); band([[-w + 0.18, z0], [-w + 0.22, z0], [-w + 0.36, z1], [-w + 0.325, z1]]);
}
export { rrect, ngon };
