// Rooms and furniture of the paint hall: the glass colour lab ("the office", the upgrade board's pad lies on its floor), the painters' corner
// along the west wall, and the waiting shelter with the prep desk on the forecourt. World coordinates.
import { PAINT } from '../../config.js';
import { TONE, css, darker, lighter } from './color.js';
import { oilDrum, extinguisher, castBox, castRound } from './stuff.js';
import { planter, castPlant } from './plants.js';
import { lettering } from './signs.js';
import { part } from './home-kit.js';

const W = PAINT.walls, PD = PAINT.decor, LB = PD.colourLab, Sh = PD.shelter, R90 = Math.PI / 2, WHITE = TONE.paint, BASE = 0x7f9aa8, PALE = 0xe3eaec;
export const LAB_DOOR_X = 0.075;                                  // leaf plane, inside the west wall
export const LAB_STOOL_DZ = 0.52;                                 // stool centre south of the counter's centre line
const TOP = 2.3, KICK = 0.62;

export function drawLabFaces(sheet, paints) {
  sheet.cell('lab', 940, 150, (g, w, h) => {                       // on the kick wall under the shop window: name and swatches
    g.fillStyle = css(TONE.navy); g.fillRect(0, 0, w, h);
    lettering(g, 'COLOUR LAB', 292, h / 2 + 4, { size: 104, maxW: 540, fill: 0xffffff, block: null, shine: false });
    paints.forEach((p, i) => { g.fillStyle = css(p.id === 'white' ? 0xffffff : p.id === 'black' ? 0x0f1a22 : p.hex); g.beginPath(); g.roundRect ? g.roundRect(592 + (i % 4) * 82, 14 + (i > 3) * 64, 70, 56, 14) : g.rect(592 + (i % 4) * 82, 14 + (i > 3) * 64, 70, 56); g.fill(); });
  });
  const plate = (name, bg, fg, text, w = 250, h = 60) => sheet.cell(name, w, h, (g) => { g.fillStyle = css(bg); g.fillRect(0, 0, w, h); g.strokeStyle = css(fg); g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); lettering(g, text, w / 2, h / 2 + 2, { size: 34, maxW: w - 30, fill: fg, block: null, shine: false }); });
  plate('smoke', 0xfbf6ea, 0xd8403a, 'NO SMOKING'); plate('resp', 0x2f6fc4, 0xffffff, 'RESPIRATOR ZONE'); plate('waste', TONE.mustard, TONE.navy, 'WASTE PAINT ONLY');
  sheet.cell('fascia', 760, 34, (g, w, h) => { g.fillStyle = css(TONE.teal); g.fillRect(0, 0, w, h); lettering(g, 'WAITING  ·  PICK-UP', w / 2, h / 2 + 2, { size: 28, fill: 0xffffff, block: null, shine: false }); });
}

// ------------------------------------------------------------------ colour lab
export function buildLab({ k, n, g, glass, sheet, PAINTS }) {
  const x0 = LB.minX, x1 = W.maxX, z0 = LB.minZ, z1 = LB.maxZ - 0.07, d0 = LB.doorZ - LB.doorW / 2, d1 = LB.doorZ + LB.doorW / 2, px = W.maxX + W.thickness / 2 - 0.43;
  /** One glazed wall from a to b (x runs when z is given): kick wall, posts, top rail, one pane. */
  const run = (along, a, b, at, posts) => {
    const m = (a + b) / 2, l = b - a, put = (q, y, h, len, t, c, r = 0.02, s = n) => (along === 'x' ? s.box(len, h, t, c, q, y, at, { r, open: 'y' }) : s.box(t, h, len, c, at, y, q, { r, open: 'y' }));
    put(m, 0, KICK, l, 0.14, [darker(BASE, 0.12), BASE], 0.02, k); put(m, KICK, 0.06, l + 0.02, 0.18, WHITE); put(m, TOP - 0.09, 0.09, l, 0.12, WHITE, 0.025);
    for (const q of posts) put(q, KICK, TOP - KICK - 0.02, 0.08, 0.09, WHITE);
    if (along === 'x') glass.box(l, TOP - KICK - 0.12, 0.02, 0xffffff, m, KICK + 0.05, at, { r: 0, open: 'yYxX' }); else glass.box(0.02, TOP - KICK - 0.12, l, 0xffffff, at, KICK + 0.05, m, { r: 0, open: 'yYzZ' });
  };
  run('x', x0, x1, z0, [x0, x0 + 1.2, x0 + 2.4, x1 - 0.05]); run('x', x0, px, z1, [x0, px - 0.04]); run('z', z0, d0, x0, [d0 - 0.04]); run('z', d1, z1, x0, [d1 + 0.04]);
  sheet.face('lab', px - x0 - 0.16, 0.5, n, (x0 + px) / 2, 0.33, z1 + 0.077, { bright: 1.2 });
  n.box(0.16, 0.13, LB.doorW * 2 + 0.1, WHITE, x0 + 0.05, 2.14, LB.doorZ + LB.doorW / 2, { r: 0.03 }); n.box(0.06, 0.07, 0.16, TONE.iron, x0 + 0.15, 2.09, d0 + 0.14, { r: 0.015 });   // door track and sensor
  // ---- counter along the north side: a light box that glows like daylight, screen, scale with a tin, fan deck
  const cz = z0 + 0.36, cx = (x0 + x1 - 0.62) / 2 + 0.06, cw = x1 - 0.62 - x0 - 0.3, y = 0.86;
  k.box(cw, y - 0.05, 0.5, [PALE, WHITE], cx, 0, cz, { r: 0.03, open: 'y' }); n.box(cw + 0.06, 0.06, 0.6, 0x5f7f8e, cx, y - 0.05, cz, { r: 0.025 });
  n.box(0.62, 0.44, 0.42, 0x54707e, cx - cw / 2 + 0.38, y, cz - 0.03, { r: 0.03 }); g.box(0.52, 0.32, 0.02, 0xffffff, cx - cw / 2 + 0.38, y + 0.06, cz + 0.18, { r: 0, open: 'z', fade: 0 });
  PAINTS.slice(0, 3).forEach((p, i) => n.box(0.11, 0.15, 0.02, p.id === 'white' ? 0xffffff : p.hex, cx - cw / 2 + 0.22 + i * 0.16, y + 0.1, cz + 0.2, { r: 0, open: 'z' }));
  n.box(0.5, 0.33, 0.04, TONE.iron, cx + 0.15, y + 0.12, cz - 0.1, { r: 0.02, rx: -0.12 }); g.box(0.43, 0.26, 0.01, [0x5fb5cf, 0xbfe8f2], cx + 0.15, y + 0.155, cz - 0.075, { r: 0, rx: -0.12, open: 'z', fade: 0 }); n.box(0.06, 0.14, 0.05, TONE.iron, cx + 0.15, y, cz - 0.12, { r: 0 }); n.box(0.42, 0.025, 0.13, WHITE, cx + 0.15, y, cz + 0.16, { r: 0.01 });
  n.box(0.26, 0.05, 0.26, TONE.steel, cx + cw / 2 - 0.24, y, cz, { r: 0.015 }); n.cyl(0.09, 0.09, 0.16, 0xe9eef0, cx + cw / 2 - 0.24, y + 0.05, cz, { seg: 10 }); n.cyl(0.075, 0.075, 0.01, TONE.coral, cx + cw / 2 - 0.24, y + 0.205, cz, { seg: 10, r: 0 });
  // stool at the counter
  const sx = x0 + 1.5, sz = cz + LAB_STOOL_DZ; n.cyl(0.17, 0.19, 0.04, TONE.iron, sx, 0.014, sz, { seg: 10 }); n.cyl(0.03, 0.03, 0.42, TONE.steel, sx, 0.05, sz, { seg: 6, r: 0 }); n.lathe([[0.16, 0], [0.19, 0.03, 0.03], [0.19, 0.08, 0.03], [0, 0.1]], TONE.coral, sx, 0.45, sz, { seg: 12 });
  // ---- mixing bank on the east wall: three stepped shelves, a tin of every colour on each, lids to the camera
  const bz0 = z0 + 0.72, bz1 = -0.24, bm = (bz0 + bz1) / 2, bl = bz1 - bz0;
  k.box(0.56, 0.62, bl, [PALE, WHITE], x1 - 0.31, 0, bm, { r: 0.03, open: 'y' });
  for (let r = 0; r < 3; r++) {
    const x = x1 - 0.47 + r * 0.17, yy = 0.62 + r * 0.3;
    if (r) n.box(0.6 - r * 0.17, 0.3, bl, r % 2 ? 0xd4dfe3 : PALE, x1 - 0.31 + r * 0.085, yy - 0.3, bm, { r: 0.015, open: 'y' });
    for (let i = 0; i < 7; i++) { const p = PAINTS[(i + r * 3) % 8]; n.cyl(0.072, 0.072, 0.15, 0xdfe6ea, x, yy, bz0 + 0.14 + i * ((bl - 0.28) / 6), { seg: 8, r: 0 }); n.cyl(0.06, 0.06, 0.014, p.id === 'white' ? 0xffffff : p.hex, x, yy + 0.15, bz0 + 0.14 + i * ((bl - 0.28) / 6), { seg: 8, r: 0 }); }
  }
}
export const labDoorGeo = () => part('paint|labDoor', (k) => {
  const w = LB.doorW + 0.02, h = 2.08;
  for (const s of [-1, 1]) k.box(0.05, h, 0.07, WHITE, 0, 0.02, s * (w / 2 - 0.035), { r: 0.015 });
  k.box(0.05, 0.07, w - 0.14, WHITE, 0, h - 0.05, 0, { r: 0, open: 'zZ' }); k.box(0.05, 0.34, w - 0.14, BASE, 0, 0.02, 0, { r: 0, open: 'zZ' }); k.box(0.07, 0.42, 0.04, TONE.steelDark, 0, 0.85, -w / 2 + 0.12, { r: 0.012 });
});
export const labDoorGlassGeo = () => part('paint|labDoorGlass', (k) => k.box(0.014, 1.68, LB.doorW - 0.1, 0xffffff, 0, 0.35, 0, { r: 0 }));

// ------------------------------------------------------------------ painters' corner along the west wall
export function buildCorner({ k, n, sheet, PAINTS }) {
  const wx = W.minX;
  // three lockers, each with a colour of its own
  const L = PD.lockers, lw = (L.z1 - L.z0) / 3;
  for (let i = 0; i < 3; i++) {
    const z = L.z0 + (i + 0.5) * lw, c = [TONE.teal, TONE.coral, TONE.mustard][i];
    k.box(0.44, 1.8, lw - 0.03, [darker(c, 0.15), c], wx + 0.23, 0.04, z, { r: 0.035, open: 'y' }); n.box(0.03, 0.08, lw - 0.22, darker(c, 0.35), wx + 0.45, 1.5, z, { r: 0 }); n.box(0.04, 0.16, 0.05, WHITE, wx + 0.455, 0.95, z + lw / 2 - 0.13, { r: 0.012 });
  }
  n.at(wx, 0, 0, R90, () => { sheet.face('resp', 0.84, 0.21, n, 2.1, 2.12, 0.05, { bright: 1.1 }); sheet.face('smoke', 0.6, 0.15, n, 3.0, 2.12, 0.05, { bright: 1.1 }); sheet.face('waste', 0.86, 0.21, n, -PAINT.scrapBin.z, 1.42, 0.05, { bright: 1.1 }); });
  // white paint suits on a rail: hood, body with sleeves, legs
  const S = PD.suitRack; n.tube([[wx + 0.02, 1.98, S.z0 - 0.05], [wx + 0.16, 1.98, S.z0 - 0.05, 0.05], [wx + 0.16, 1.98, S.z1 + 0.05, 0.05], [wx + 0.02, 1.98, S.z1 + 0.05]], 0.02, TONE.steelDark, 0, 0, 0, { sides: 5, bendN: 1 });
  for (let i = 0; i < 3; i++) { const z = S.z0 + 0.16 + i * 0.34; n.ball(0.1, 0.13, 0.11, 0xf6f5ef, wx + 0.16, 1.82, z, { detail: 1, cut: -0.7 }); n.box(0.17, 0.72, 0.27, [0xe3e2da, 0xf6f5ef], wx + 0.16, 1.02, z, { r: 0.05, taper: 0.8 }); n.box(0.14, 0.44, 0.24, 0xe3e2da, wx + 0.16, 0.6, z, { r: 0.04, open: 'Y' }); n.box(0.02, 0.6, 0.03, 0x9fb6c1, wx + 0.25, 1.08, z, { r: 0 }); }
  // spray-gun washer: cabinet with its lid propped open, a gun on the grid
  const G = PD.gunWash; k.box(0.88, 0.76, 0.56, [0x6f8896, 0x8fa8b5], G.x, 0.04, G.z, { r: 0.05, open: 'y' }); n.box(0.72, 0.03, 0.4, 0x33454f, G.x, 0.79, G.z + 0.02, { r: 0.01, open: 'y' }); n.box(0.3, 0.07, 0.08, WHITE, G.x - 0.08, 0.82, G.z + 0.04, { r: 0.02 }); n.box(0.08, 0.05, 0.16, WHITE, G.x + 0.04, 0.82, G.z + 0.1, { r: 0.02 }); n.cyl(0.06, 0.06, 0.1, TONE.coral, G.x - 0.1, 0.86, G.z + 0.03, { seg: 8 });
  n.at(G.x, 0.8, G.z - 0.26, 0, () => n.box(0.88, 0.05, 0.54, 0x8fa8b5, 0, 0, 0.27, { r: 0.02 }), 1, -1.15); n.tube([[G.x + 0.38, 0.8, G.z + 0.1], [G.x + 0.38, 1.12, G.z - 0.14]], 0.014, TONE.steelDark, 0, 0, 0, { sides: 4 });
  // masking-paper trolley: three rolls on a white frame
  const M = PD.maskTrolley; for (const s of [-1, 1]) { n.tube([[M.x - 0.18, 0.08, M.z + s * 0.47], [M.x - 0.06, 1.32, M.z + s * 0.47], [M.x + 0.2, 0.08, M.z + s * 0.47]], 0.026, WHITE, 0, 0, 0, { sides: 5, bend: 0.05, bendN: 1 }); for (const q of [-0.18, 0.2]) n.drum(0.06, 0.05, TONE.iron, M.x + q, 0.06, M.z + s * 0.47, { axis: 'z', seg: 8, r: 0 }); }
  [[0.38, 0.15, 0.05], [0.78, 0.13, 0.0], [1.14, 0.1, -0.04]].forEach(([y, r, q]) => { k.drum(r, 0.84, 0xd9b98a, M.x + q, y, M.z, { axis: 'z', seg: 12, r: 0.02 }); n.drum(0.035, 0.96, TONE.steelDark, M.x + q, y, M.z, { axis: 'z', seg: 6, r: 0 }); });
  // waste-paint drum with a funnel, on its tray; extinguishers
  const Q = PAINT.scrapBin; n.box(0.88, 0.07, 0.88, TONE.mustard, Q.x, 0, Q.z, { r: 0.03, open: 'y' }); n.box(0.76, 0.012, 0.76, 0x46565f, Q.x, 0.07, Q.z, { r: 0, open: 'y' }); oilDrum(n, Q.x, Q.z, { c: 0xd8453c, r: 0.31, h: 0.84, y: 0.08, band: TONE.mustard }); castRound(k, Q.x, Q.z, 0.3, 0.8, 0.08);
  n.lathe([[0.1, 0], [0.24, 0.12, 0.02], [0.21, 0.12], [0.08, 0.02]], TONE.mustard, Q.x, 0.93, Q.z, { seg: 12, fade: 0 }); PAINTS.slice(0, 3).forEach((p, i) => n.box(0.05, 0.12 + i * 0.05, 0.02, p.id === 'white' ? 0xffffff : p.hex, Q.x - 0.1 + i * 0.1, 0.72 - i * 0.05, Q.z + 0.305, { r: 0 }));
  n.at(LB.minX, 0, 0, -R90, () => extinguisher(n, { x: 0.24, y: 0.5 }));
}

// ------------------------------------------------------------------ forecourt: waiting shelter, prep desk, planters
export function buildForecourt({ k, n, glass, sheet }) {
  const cx = (Sh.minX + Sh.maxX) / 2, cz = (Sh.minZ + Sh.maxZ) / 2, w = Sh.maxX - Sh.minX + 0.2, d = Sh.maxZ - Sh.minZ + 0.4, y = Sh.roofY;
  for (const x of [Sh.minX - 0.05, Sh.maxX + 0.05]) { k.box(0.13, y, 0.13, WHITE, x, 0, Sh.postZ, { r: 0.04, open: 'yY' }); n.box(0.24, 0.05, 0.24, TONE.steelDark, x, 0, Sh.postZ, { r: 0.015, open: 'y' }); k.box(0.1, 0.09, d - 0.17, WHITE, x, y - 0.06, cz, { r: 0.03, open: 'zZ' }); }
  for (const z of [cz - d / 2 + 0.04, cz + d / 2 - 0.04]) k.box(w, 0.08, 0.08, z < cz ? WHITE : TONE.teal, cx, y - 0.05, z, { r: 0.02 });
  glass.box(w - 0.1, 0.02, d - 0.1, 0xffffff, cx, y + 0.045, cz, { r: 0 });
  n.at(cx, y - 0.02, cz + d / 2, 0, () => { n.box(w, 0.2, 0.05, TONE.teal, 0, -0.1, 0, { r: 0.02 }); sheet.face('fascia', w - 0.1, 0.17, n, 0, 0, 0.03, { bright: 1.15 }); }, 1, -0.6);
  // bench at the east end, facing west
  const bx = Sh.maxX - 0.28; k.box(0.4, 0.1, 1.24, TONE.woodLight, bx, 0.36, 5.4, { r: 0.035 }); n.box(0.1, 0.36, 1.24, TONE.teal, bx + 0.17, 0.52, 5.4, { r: 0.035 }); for (const s of [-1, 1]) n.box(0.32, 0.36, 0.08, TONE.steelDark, bx, 0, 5.4 + s * 0.45, { r: 0.02, open: 'y' });
  // prep desk: slim cabinet, sloping top with a clipboard, key hooks
  const P = PD.prepDesk; k.box(0.58, 0.88, 0.42, [darker(TONE.teal, 0.15), TONE.teal], P.x, 0, P.z, { r: 0.05, open: 'y' }); n.box(0.6, 0.08, 0.46, TONE.woodLight, P.x, 0.9, P.z, { r: 0.025, rx: 0.14 }); n.at(P.x - 0.08, 0.985, P.z + 0.01, 0, () => { n.box(0.26, 0.015, 0.33, TONE.woodDark, 0, 0, 0, { r: 0 }); n.box(0.21, 0.012, 0.27, 0xffffff, 0, 0.016, 0.015, { r: 0 }); n.box(0.1, 0.03, 0.04, TONE.steel, 0, 0.012, -0.14, { r: 0 }); }, 1, 0.14);
  for (let i = 0; i < 3; i++) n.box(0.05, 0.1, 0.02, [TONE.coral, TONE.mustard, 0xffffff][i], P.x - 0.15 + i * 0.15, 0.62, P.z + 0.215, { r: 0 });
  PD.planters.forEach((p, i) => { planter(n, p.x, PD.planterZ, { w: 1.44, d: 0.54, h: 0.4, c: WHITE, plant: i % 2 ? 'flowers' : 'bush' }); castBox(k, p.x, PD.planterZ, 1.36, 0.38, 0.5); if (!(i % 2)) for (const s of [-1, 1]) castPlant(k, p.x + s * 0.35, PD.planterZ, { s: 0.55, y: 0.3 }); });
}
