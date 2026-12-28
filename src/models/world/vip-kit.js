// The Platinum Club's own hand: few materials (navy, cream stone, walnut, brushed gold), one accent (velvet red), and its mark, a platinum
// wrench laid across a gold star. Everything of the club takes its colours from CLUB.
import { css, darker, lighter } from './color.js';
import { ringPts } from './outline.js';
import { wrenchPts } from './fittings.js';

export const CLUB = {
  navy: 0x24394d, ink: 0x15222e, floor: 0x2a3e51, cream: 0xf1e8d7, stone: 0xddd3c0, walnut: 0x664939, walnutDark: 0x402d20, sign: 0x1b2f41, gold: 0xcaa45e, goldDark: 0xa37f42,
  red: 0x9b2b37, redLight: 0xb43d49, redDark: 0x721f29, platinum: 0xe4e9ec, leaf: 0x2f7350, leafLight: 0x6fae74, warm: 0xffe9bd,
};
const UP = Math.PI / 2;
/** The mark as a solid, `s` tall, centre at x, y, z, facing +z. k = a Sculpt. */
export function emblem(k, s, x, y, z, depth = 0.1) {
  k.extrude(ringPts(5, s * 0.5, { inner: s * 0.245, turn: UP, round: s * 0.035 }), depth, CLUB.gold, x, y, z, { bevel: depth * 0.3, back: true, fade: 0 });
  k.at(x, y, z + depth + 0.03, 0, () => k.extrude(wrenchPts(s * 1.16, s * 0.12), depth * 0.7, CLUB.platinum, 0, 0, 0, { bevel: depth * 0.25, back: true, fade: 0 }), 1, 0, -0.72);
}
/** The mark drawn flat on a canvas, `s` tall, in two colours; `gap` = colour of the thin space between star and wrench (the ground). */
export function drawEmblem(g, x, y, s, star, wrench, gap) {
  const path = (pts, a) => { const c = Math.cos(a), q = Math.sin(a); g.beginPath(); pts.forEach(([u, v], i) => { const X = x + u * c - v * q, Y = y - (u * q + v * c); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); };
  g.save(); g.lineJoin = 'round';
  path(ringPts(5, s * 0.47, { inner: s * 0.23, turn: UP }), 0); g.fillStyle = g.strokeStyle = css(star); g.lineWidth = s * 0.05; g.fill(); g.stroke();
  path(wrenchPts(s * 1.14, s * 0.125), -0.72); g.strokeStyle = css(gap); g.lineWidth = s * 0.075; g.stroke(); g.fillStyle = css(wrench); g.fill();
  g.restore();
}
/** Tub sofa for one or two, seat point at the origin, looking to +z: one curved shell round a plump seat. The cushion's top is at 0.44, its front 0.38
 *  before the seat point, the back rest starts 0.07 behind it (the same as in the lounge). k casts (hidden boxes), n does not. */
export function tubSofa(k, n) {
  const a = 0.72, b = 0.5, f = -0.3, o = 0.31, i = 0.085, R = [CLUB.redDark, CLUB.red];
  // plan outlines: x to the right, y to the back
  n.extrude([[a, f, 0.09, 2], [a, o, 0.4, 4], [-a, o, 0.4, 4], [-a, f, 0.09, 2], [-b, f, 0.09, 2], [-b, i, 0.2, 3], [b, i, 0.2, 3], [b, f, 0.09, 2]], 0.6, R, 0, 0.08, 0, { flat: true, bevel: 0.055, fade: 0.12 });
  n.extrude([[b - 0.012, -0.38, 0.16, 3], [b - 0.012, 0.07, 0.17, 2], [-b + 0.012, 0.07, 0.17, 2], [-b + 0.012, -0.38, 0.16, 3]], 0.3, [CLUB.red, CLUB.redLight], 0, 0.14, 0, { flat: true, bevel: 0.05, fade: 0.16 });
  n.box(0.84, 0.34, 0.13, [CLUB.red, CLUB.redLight], 0, 0.42, -0.135, { r: 0.06, n: 2, open: 'y', fade: 0.1, rx: -0.06 });
  n.box(1.26, 0.09, 0.5, CLUB.walnutDark, 0, 0.014, 0.0, { r: 0, open: 'yY', fade: 0 });
  const p = { r: 0, fade: 0, open: 'y' }; k.box(1.3, 0.28, 0.5, CLUB.redDark, 0, 0.12, 0, p); k.box(1.05, 0.5, 0.12, CLUB.redDark, 0, 0.12, -0.215, p);
}
/** Slender post for a rope: a disc, a rod, a knob. */
export const ropePost = (n, x, z, y = 0.014) => n.lathe([[0.16, 0], [0.16, 0.03, 0.012], [0.028, 0.055], [0.028, 0.8], [0.06, 0.82, 0.012], [0.06, 0.92, 0.03], [0, 0.95]], [CLUB.goldDark, CLUB.gold], x, y, z, { seg: 13, fade: 0 });
/** Velvet rope hanging between two points. */
export function rope(n, a, b, { y = 0.86, sag = 0.26, r = 0.032 } = {}) {
  const p = []; for (let i = 0; i <= 6; i++) { const t = i / 6; p.push([a.x + (b.x - a.x) * t, y - sag * (1 - (2 * t - 1) ** 2), a.z + (b.z - a.z) * t]); }
  n.tube(p, r, CLUB.red, 0, 0, 0, { sides: 6, bend: 0, bendN: 1 });
}
export { darker, lighter };
