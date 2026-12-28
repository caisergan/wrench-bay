// Drawings for the special jobs, on a canvas (floor discs, the board on the garage wall). One big shape each, no words. The
// job bubble has its own set with the same names (ui/icons-job.js). Every sign is drawn in a square of 100 x 100 units.
import { TONE, css } from '../world/color.js';

export const INK = '#1c2a36';
const CREAM = css(TONE.cream), CORAL = css(TONE.coral), MUST = css(TONE.mustard), TEAL = css(TONE.teal), STEEL = '#aeb9c1', RUB = '#39414c';

const path = (g, pts, close = false) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
function fillLine(g, fill, w = 5) { g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
function arcs(g, x, y, list, a0, a1, w = 6) { g.lineWidth = w; g.strokeStyle = INK; g.lineCap = 'round'; for (const r of list) { g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); } }
function cloud(g, fill, x = 50, y = 50, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const blobs = [[-20, 6, 17], [2, -10, 21], [23, 5, 16], [2, 12, 17]];
  g.fillStyle = INK; for (const [a, b, r] of blobs) { disc(g, a, b, r + 5); g.fill(); }
  g.fillStyle = fill; for (const [a, b, r] of blobs) { disc(g, a, b, r); g.fill(); }
  g.restore();
}
/** The tail of a car with its pipe, small, for the two kinds of smoke. */
function pipe(g) { rr(g, 4, 66, 30, 14, 5); fillLine(g, STEEL); rr(g, 28, 63, 9, 20, 4); fillLine(g, '#7f8b95'); }
function wheel(g, x, y, r) { disc(g, x, y, r); fillLine(g, RUB); disc(g, x, y, r * 0.52); fillLine(g, STEEL, 4); disc(g, x, y, r * 0.14); g.fillStyle = INK; g.fill(); }

export const SIGNS = {
  fine(g) { g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [[INK, 25], [TEAL, 15]]) { g.strokeStyle = c; g.lineWidth = w; path(g, [[22, 53], [42, 73], [79, 29]]); g.stroke(); } },
  tick(g) { disc(g, 30, 50, 15); fillLine(g, MUST); arcs(g, 30, 50, [30, 47], -0.65, 0.65, 8); },
  knock(g) {
    const pts = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 25 : 44; pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]); }
    g.lineJoin = 'round'; path(g, pts, true); fillLine(g, CORAL, 6); disc(g, 50, 50, 12); g.fillStyle = CREAM; g.fill();
  },
  click(g) {                                                    // a lamp that stays dark
    disc(g, 50, 42, 27); fillLine(g, '#d8cfb6', 6); rr(g, 37, 66, 26, 19, 5); fillLine(g, STEEL, 5);
    g.lineCap = 'round'; for (const [c, w] of [[INK, 16], [CORAL, 9]]) { g.strokeStyle = c; g.lineWidth = w; path(g, [[16, 14], [84, 84]]); g.stroke(); }
  },
  wobble(g) { wheel(g, 50, 50, 29); g.lineWidth = 8; g.strokeStyle = INK; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(50 + s * 41, 26); g.quadraticCurveTo(50 + s * 51, 50, 50 + s * 41, 74); g.stroke(); } },
  sag(g) {                                                      // from behind, one corner down
    g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'round'; path(g, [[6, 86], [94, 86]]); g.stroke();
    g.save(); g.translate(50, 54); g.rotate(0.2); rr(g, -26, -36, 52, 24, 8); fillLine(g, '#7fb6dd'); rr(g, -38, -15, 76, 26, 8); fillLine(g, CORAL);
    for (const s of [-1, 1]) { rr(g, s * 28 - 6, -8, 12, 8, 3); g.fillStyle = CREAM; g.fill(); } g.restore();
    rr(g, 17, 56, 15, 28, 5); fillLine(g, RUB, 4); rr(g, 66, 72, 23, 13, 5); fillLine(g, RUB, 4);
  },
  blueSmoke(g) { pipe(g); cloud(g, '#9ac8ec', 62, 42, 0.92); },
  blackSmoke(g) { pipe(g); cloud(g, '#4a525e', 62, 42, 0.92); },
  flicker(g) {
    rr(g, 10, 30, 80, 40, 11); fillLine(g, '#ee5340', 6); g.save(); rr(g, 13, 33, 74, 34, 9); g.clip();
    g.fillStyle = '#73413c'; path(g, [[58, 28], [46, 50], [57, 50], [44, 74], [96, 74], [96, 28]], true); g.fill(); g.strokeStyle = CREAM; g.lineWidth = 5; g.lineJoin = 'round'; path(g, [[58, 28], [46, 50], [57, 50], [44, 74]]); g.stroke(); g.restore();
  },
  drips(g) {
    g.beginPath(); g.ellipse(50, 82, 36, 9, 0, 0, Math.PI * 2); g.fillStyle = '#2a201c'; g.fill();
    g.beginPath(); g.moveTo(50, 8); g.bezierCurveTo(63, 26, 71, 35, 71, 48); g.arc(50, 48, 21, 0, Math.PI); g.bezierCurveTo(29, 35, 37, 26, 50, 8); fillLine(g, '#4d3a31', 5);
    g.fillStyle = '#a08a7c'; g.beginPath(); g.ellipse(42, 47, 4, 9, 0.3, 0, Math.PI * 2); g.fill();
  },
  // ---- not symptoms
  look(g) {                                                     // magnifying glass: "look here"
    g.lineCap = 'round'; for (const [c, w] of [[INK, 24], [MUST, 14]]) { g.strokeStyle = c; g.lineWidth = w; path(g, [[62, 62], [82, 82]]); g.stroke(); }
    disc(g, 43, 43, 26); g.fillStyle = '#d7eef7'; g.fill(); g.lineWidth = 17; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = CREAM; g.stroke();
  },
  unknown(g) { g.setLineDash([9, 9]); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = 'rgba(28,42,54,.28)'; disc(g, 50, 50, 32); g.stroke(); g.setLineDash([]); },
  star(g) {
    const pts = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 19 : 42; pts.push([50 + Math.cos(a) * r, 52 + Math.sin(a) * r]); }
    g.lineJoin = 'round'; path(g, pts, true); fillLine(g, MUST, 7);
  },
};

/** The four parts, for the left column of the board. */
export const PARTS = {
  tire(g) { wheel(g, 50, 50, 36); },
  oil(g) { rr(g, 28, 34, 44, 50, 8); fillLine(g, MUST); path(g, [[60, 34], [80, 14], [88, 22], [72, 42]], true); fillLine(g, MUST); rr(g, 34, 22, 20, 12, 4); fillLine(g, STEEL); disc(g, 50, 60, 10); g.fillStyle = INK; g.fill(); },
  battery(g) { rr(g, 15, 34, 70, 48, 8); fillLine(g, '#5aa9e6'); rr(g, 24, 22, 15, 12, 3); fillLine(g, STEEL); rr(g, 61, 22, 15, 12, 3); fillLine(g, STEEL); g.strokeStyle = CREAM; g.lineWidth = 7; g.lineCap = 'round'; path(g, [[24, 58], [40, 58]]); g.stroke(); path(g, [[60, 58], [76, 58]]); g.stroke(); path(g, [[68, 50], [68, 66]]); g.stroke(); },
  engine(g) { rr(g, 20, 36, 56, 42, 7); fillLine(g, CORAL); rr(g, 30, 20, 36, 16, 5); fillLine(g, STEEL); rr(g, 6, 48, 14, 20, 4); fillLine(g, STEEL); rr(g, 76, 44, 16, 28, 4); fillLine(g, STEEL); g.strokeStyle = CREAM; g.lineWidth = 6; for (const x of [34, 48, 62]) { path(g, [[x, 47], [x, 68]]); g.stroke(); } },
};

/** Draw a sign or part centred at x, y, `size` pixels wide. */
export function drawSign(g, name, x, y, size) {
  const f = SIGNS[name] || PARTS[name];
  if (!f) return;
  g.save(); g.translate(x - size / 2, y - size / 2); g.scale(size / 100, size / 100); f(g); g.restore();
}
