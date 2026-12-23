// Fittings every car type picks from: lamps, grille bars, mirrors, handles, plates, wipers, exhausts, trims.
// They are placed on the finished shell with the Sampler, so they follow whatever curve the body has there.
import { rrect, ngon, role, lerp } from './kit-mesh.js';

export const COL = {
  chrome: 0xe2e6ea, dark: 0x1b1f24, trim: 0x2a2e34, plastic: 0x33383f, steel: 0x9aa3ab, head: 0xfff6dc, headRim: 0xc9d2d8,
  tail: 0xc92a2a, tailD: 0x7c1a1e, amber: 0xf39a2c, white: 0xf4f1ea, plate: 0xf6f0df, ink: 0x2a3340,
  glassLo: 0x86aebd, glassMid: 0x4f7788, glassHi: 0x2c4a5a, streak: 0xb9d6df,
};
export const GLASS = { lo: COL.glassLo, mid: COL.glassMid, hi: COL.glassHi };

/** A round lamp unit looking along the surface normal at hit h: bezel, reflector bowl, lens dome. */
export function roundLamp(k, h, r, { bezel = COL.chrome, lens = COL.head, depth = 0.03 } = {}) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: 'chrome' }, () => k.lathe([[r * 1.16, -0.02], [r * 1.16, depth * 0.6], [r, depth]], bezel, 0, 0, 0, 'z', 14));
    k.with({ surf: 'lens' }, () => k.lathe([[r, depth], [r * 0.7, depth + r * 0.14], [0, depth + r * 0.2]], lens, 0, 0, 0, 'z', 14));
  });
}
/** A flat lens with a cut edge lying on the skin: indicators, side markers, reflectors. */
export function chip(k, h, w, ht, col, { surf = 'lens', depth = 0.014, r = 0.3, roll = 0 } = {}) {
  k.onto(h.p, h.n, () => k.with({ surf }, () => k.puck(rrect(w, ht, Math.min(w, ht) * r, 2), depth, col, { ch: depth * 0.4, z: -0.004 })), roll);
}
/** Number plate with three dark blocks for its characters (an invented code, too small to read). */
export function plate(k, h, { w = 0.3, ht = 0.085, code = [0.05, 0.05, 0.075], frame = COL.dark } = {}) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: 'plastic' }, () => { k.puck(rrect(w + 0.02, ht + 0.02, 0.012, 1), 0.008, frame); k.puck(rrect(w, ht, 0.008, 1), 0.013, COL.plate); });
    let x = -w * 0.36;
    for (const c of code) { k.with({ surf: 'matte' }, () => k.puck(rrect(c, ht * 0.46, 0.006, 1).map(([a, b]) => [a + x + c / 2, b]), 0.0175, COL.ink)); x += c + 0.018; }
  });
}
/** Door handle: a bar on two feet over a small dark scoop. */
export function handle(k, h, { col = COL.chrome, w = 0.12, surf = 'chrome' } = {}) {
  k.onto(h.p, h.n, () => {
    k.with({ surf: 'matte' }, () => k.puck(rrect(w * 0.8, 0.034, 0.014, 2), 0.004, role('paint', 0.42)));
    k.with({ surf }, () => k.box(w, 0.02, 0.014, col, 0, 0.004, 0.02, 0.005));
  });
}
/** Door mirror on its foot at point p (car's left side; use inside kit.mirror). */
export function mirror(k, p, { col = 'paint', size = 1, glass = COL.glassLo } = {}) {
  k.at(p[0], p[1], p[2], 0, -0.12, 0, () => {
    k.with({ surf: 'plastic' }, () => k.box(0.07, 0.022, 0.035, COL.trim, 0.005, 0.0, 0, 0.006));
    k.box(0.105, 0.075, 0.075, col, 0.075, 0.035, 0.005, 0.022);
    k.with({ surf: 'glass' }, () => k.quad([0.115, 0.01, -0.0345], [0.035, 0.01, -0.0345], [0.035, 0.06, -0.0345], [0.115, 0.06, -0.0345], glass));
  }, size);
}
/** Two parallel wipers resting at the foot of the windshield. at(u, v) -> { p, n } on the glass, u across, v up. */
export function wipers(k, at, arms) {
  k.with({ surf: 'plastic' }, () => {
    for (const [u0, v0, u1, v1] of arms) {
      const a = at(u0, v0), b = at(u1, v1), up = (h, d) => h.p.map((e, i) => e + h.n[i] * d);
      k.tube([up(a, 0.004), up(b, 0.012)], 0.0085, COL.dark, 4);
    }
  });
}
/** Exhaust tip pointing back at (x, y, z); hollow. */
export function exhaust(k, x, y, z, r = 0.035, len = 0.12, col = COL.chrome) {
  k.with({ surf: 'chrome' }, () => k.lathe([[r, -len / 2], [r, len / 2]].reverse().map(([a, b]) => [a, -b]), col, x, y, z, 'z', 10));
  k.with({ surf: 'chrome' }, () => k.lathe([[r * 0.72, -len / 2], [r, -len / 2]], col, x, y, z, 'z', 10));
  k.with({ surf: 'matte' }, () => k.lathe([[0, -len / 2 + 0.012], [r * 0.74, -len / 2 + 0.012]], 0x0f1114, x, y, z, 'z', 10));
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
export { rrect, ngon };
