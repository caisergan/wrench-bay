// The motorhome: a small painted cab, and behind it a tall white living box whose nose reaches out over the windshield (the
// bed is in there). On the box: a hatch, a solar panel and an air conditioner, windows, a rolled-up awning over the entry
// door on the kerb side, a ladder and a rear window. The cab is the kit's cabin, the box is built here (box()).
import { role, lerp } from '../kit-mesh.js';
import { SEAM, emitGrid } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.61, 0.235], WHITE = 0xf7f4ec;
/** The box: half width (foot, roof), front of the lower part and of the nose, rear, heights: foot, underside of the nose, roof edge. */
const B = { w0: 0.674, w1: 0.652, zf: 0.225, nose: 1.0, zr: -1.338, y0: 0.74, yn: 1.3, yt: 1.7 };

export default {
  id: 'camper',
  L: 2.78, W: 1.42, r: 0.27, wr: 0.25, ax: 0.96, axR: -0.82, yb: 0.72, sill: 0.24, top: 1.72,
  wx: 0.595, wxf: 0.59, rim: 'steel', hub: 0xd9dee2,
  palette: (look) => ({ paint: look.color, roof: WHITE, wing: COL.trim }),

  // ---- shape of the lower body and the cab
  y0: { side: 0.24, front: 0.21, rear: 0.24 },
  plan: [[0, 1.372], [0.3, 1.364], [0.54, 1.33], [0.664, 1.25], [0.702, 1.11], [0.711, 0.95], [0.706, 0.5], [0.705, 0], [0.707, -0.4], [0.711, -0.82], [0.708, -1.18], [0.692, -1.295], [0.62, -1.352], [0.45, -1.367], [0.2, -1.37], [0, -1.37]],
  lid: [[-1.37, 0.775], [0, 0.775], [0.65, 0.772], [0.9, 0.762], [1.07, 0.742], [1.2, 0.71], [1.35, 0.615]],
  crown: 0.026, humps: [],
  shoulder: { side: 0.026, front: 0.05, rear: 0.02 },
  inset: {
    side: [[0, 0.035], [0.14, 0.012], [0.42, 0.004], [0.8, 0], [1, 0.014]],
    front: [[0, 0.012], [0.2, 0], [0.24, 0.008], [0.9, 0.01], [1, 0.045]],
    rear: [[0, 0.006], [0.2, 0], [0.24, 0.012], [1, 0.016]],
  },
  flare: { w: 0.09, out: 0.012 },
  rows: [[0, 0, 0], [0.16, 0.26, 0.22], [0.42, 0.45, 0.42], [0.8, 0.88, 0.95], [1, 1, 1]],
  front: [0, 0.2, 0.36, 0.55], side: [], rear: [0, 0.25, 0.53, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.31, wellR: 0.44, archSeg: 7, lip: 0.032,
  hood: { z0: 0.85, z1: 1.2, bow0: 0.07, bow1: 0.06, w0: 0.56, w1: 0.48, corner: 0.5 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.865], top: [0, 0.6], n: 3 },
      { name: 'pa', base: [0.53, 0.785], top: [0.49, 0.55], n: 1 },
      { name: 'wf', base: [0.622, 0.69], top: [0.575, 0.475], n: 2 },
      { name: 'pb', base: [0.655, 0.285], top: [0.607, 0.275], n: 1 },
      { name: 'rw', base: [0.6, 0.19], top: [0.55, 0.19], n: 1 },
      { name: 'end', base: [0, 0.17], top: [0, 0.17] },
    ],
    rows: [0, 0.1, 0.5, 0.93, 1], roof: [[0.17, 1.36], [0.6, 1.355]], crown: 0.01, spine: [0.45, 0.3], bulge: 0.012, round: 0.03, roofRows: [1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.ring >= 0 && c.z < 0.2) return null;                                                         // the box stands there
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return dark;
    if (c.wall === 2 && c.zone === 'front') return { col: COL.dark, surf: ax > 0.36 ? 'plastic' : 'matte', depth: 0.02, step: COL.dark };
    if (c.wall === 2 && ax > 0.53) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round || c.y > B.yn + 0.012 || c.name === 'rw') return null;                      // inside the box
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    if (glass && ['ws', 'wf'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'paint', part };
  },
  belt: 0.77,
  door: { hinge: [0.66, 0.618], open: 1.12, stand: [1.14, 0.2] },
  inside: { floor: 0.32, x: 0.6, z0: 0.625, z1: 0.2, seat: [0.29, 0.56, 0.42], rearSeat: null, col: 0x4a5a6b, wheelAt: [0.29, 0.83, 0.6], top: 1.27 },
  bay: { floor: 0.34, shelf: 0.645, x: 0.3, battery: [0.2, 0.667, 1.07], engine: [-0.06, 0.985], fuse: false },
  pipe: [-0.42, 0.21, -1.34],
  damage: { hood: [0, 1.03], roof: [0, -0.95], deck: null, doors: 0.54, size: 0.62, rustFace: 0.75, roofCol: 'roof' },
  glints: [[0.5, 1.7, 0.7], [-0.5, 1.7, 0.2], [0.5, 1.7, -0.5], [-0.5, 1.7, -1.2], [0.5, 0.78, 1.05], [-0.5, 0.78, 1.1], [-0.7, 0.62, -0.2], [0.7, 0.62, -0.2], [0, 1.5, 1.02], [0.3, 1.2, -1.36]],
  sway: 0.8, foamSide: [1.02, 1.5], foamSeed: 1,
  smoke: { y: 0.78, z: 1.03 }, sump: 1.04,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
    shape.buildDoorInside(k, { card: 0x4a5a6b });
    box(k);
    inside(k, shape); engineBay(k, shape);
  },
  shadow(k) {
    const w = B.w1 - 0.02;
    k.box(w * 2, B.yt - 0.7, B.zf - B.zr - 0.05, 0, 0, (B.yt + 0.68) / 2, (B.zf + B.zr) / 2);
    k.box(w * 2, B.yt - B.yn - 0.03, B.nose - B.zf - 0.02, 0, 0, (B.yt + B.yn) / 2, (B.nose + B.zf) / 2 - 0.03);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.5, 0.45], [0.73, 0.45], [0.73, 0.76], [0.5, 0.76]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.605, 0.515), 0.07, 0.045, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.57, 0.5), 0.06, 0.11, A, { depth: 0.018 }); F.chip(k, on.hit('rear', 0.605, 0.65), 0.08, 0.075, A, { depth: 0.018 });
      F.chip(k, on.hit('top', 0.69, 0.66), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.28, 1.06, 0.17], left: [0.44, 1.06, 0.12], rear: null, foot: 0.8 }),
  // ---- fittings
  details(k, shape, on) {
    const skin = (t) => t.surf === 'paint' && !t.lay;
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.roundLamp(k, on.hit('front', 0.44, 0.5), 0.07, { depth: 0.024 });
      F.chip(k, on.hit('front', 0.57, 0.5), 0.045, 0.1, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.605, 0.65), 0.065, 0.06, COL.amber, { depth: 0.012 }); F.chip(k, on.hit('rear', 0.605, 0.515), 0.055, 0.035, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.33, 0.68), { col: COL.trim, surf: 'plastic' }); F.mirror(k, [0.57, 0.83, 0.655], { col: 'wing', size: 1.05 }); });
      // marker lamps on the nose
      F.chip(k, on.hit('front', 0.5, 1.6), 0.07, 0.03, COL.amber, { depth: 0.012 });
    });
    F.slats(k, -0.34, 0.34, [0.465, 0.53], (x) => on.hit('front', x, 0.5).p[2] + 0.012, { n: 3, h: 0.026 });
    F.disc(k, on.hit('front', 0, 0.645), 0.034, COL.chrome, 0.012, 'chrome');
    F.plate(k, on.hit('front', 0, 0.28), { ht: 0.07 });
    F.plate(k, on.hit('rear', 0, 0.5), { w: 0.28 });
    F.exhaust(k, -0.42, 0.21, -1.25, 0.027);
    this.kerbSide(k, on, skin); this.roofStuff(k); this.ladder(k);
    F.skyBands(k, on, 0.82, 0.6);
    F.wipers(k, (u, v) => on.hit('front', u, v), [[-0.36, 0.835, -0.02, 0.87], [0.08, 0.83, 0.4, 0.865]]);
  },
  /** The car's right: entry door with a step under it, awning rolled up in its case above. */
  kerbSide(k, on, skin) {
    const line = (pts) => on.ribbon(k, 'right', pts, 0.013, { col: role('roof', 0.5), surf: 'matte', off: 0.004, filter: skin });
    line([[0.1, 0.8], [0.1, 1.285]]); line([[-0.27, 0.8], [-0.27, 1.285]]);
    F.chip(k, on.hit('right', -0.22, 1.02), 0.03, 0.09, COL.trim, { surf: 'plastic', r: 0.4 });
    k.with({ surf: 'satin' }, () => { k.box(0.1, 0.022, 0.34, 0x9aa3ab, -0.68, 0.225, -0.085, 0.004); });
    const x = -B.w1 + 0.046, y = B.yt + 0.018;      // it lies on the edge of the roof
    k.with({ surf: 'satin' }, () => k.lathe([[0, -0.72], [0.036, -0.72], [0.036, 0.72], [0, 0.72]].map(([r, h]) => [r, -h]).reverse(), 0xd5dade, x, y, -0.44, 'z', 8));
    k.with({ surf: 'plastic' }, () => { for (const z of [-1.17, 0.29]) k.box(0.08, 0.085, 0.035, COL.trim, x + 0.002, y, z, 0.008); });
  },
  /** Roof hatch, solar panel, air conditioner. */
  roofStuff(k) {
    const y = B.yt + 0.015;
    k.with({ surf: 'plastic' }, () => k.box(0.42, 0.05, 0.36, 0xb9bfc4, 0, y, 0.6, 0.012));                 // hatch, a tinted dome on a frame
    k.with({ surf: 'glass' }, () => k.box(0.34, 0.05, 0.28, GLASS.mid, 0, y + 0.025, 0.6, 0.02));
    k.with({ surf: 'plastic' }, () => k.box(0.84, 0.035, 0.5, 0xaeb6bc, 0, y + 0.004, 0.02, 0.006));          // solar panel: six cells on a frame
    k.with({ surf: 'glass' }, () => { for (const x of [-0.265, 0, 0.265]) for (const z of [-0.1, 0.14]) k.box(0.235, 0.012, 0.21, 0x24467c, x, y + 0.026, z); });
    k.with({ surf: 'plastic' }, () => k.box(0.56, 0.12, 0.44, 0xe3e6e6, 0, y + 0.04, -0.72, 0.035));                                              // air conditioner
    k.with({ surf: 'plastic' }, () => { for (const z of [-0.84, -0.76, -0.68]) k.box(0.4, 0.012, 0.045, 0x5b646c, 0, y + 0.101, z); });
  },
  ladder(k) {
    const z = B.zr - 0.023;
    k.with({ surf: 'satin' }, () => {      // ladder up to the roof
      for (const x of [0.34, 0.54]) k.tube([[x, 0.86, z], [x, 1.6, z], [x, 1.725, z + 0.075], [x, 1.725, z + 0.17]], 0.014, 0xaab2b9, 5);
      for (let i = 0; i < 5; i++) k.box(0.2, 0.022, 0.024, 0xaab2b9, 0.44, 0.92 + i * 0.165, z);
    });
  },
};

/** Half an outline of the box at one height, seen from above: from the front middle round to the rear middle. */
function ring(w, zf, rf, stops, w2 = w) {
  const p = [], arc = (cx, cz, r, a0, a1) => { for (let i = 0; i <= 3; i++) { const a = lerp(a0, a1, i / 3); p.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]); } }, H = Math.PI / 2, R = 0.07;
  p.push([0, zf], [0.42, zf - 0.012]);
  arc(w - rf, zf - 0.03 - rf, rf, 0.25, H);
  for (const z of stops) p.push([lerp(w, w2, 0.5), z]);
  arc(w - R, B.zr + R, R, H, Math.PI);
  p.push([0.3, B.zr], [-1e-9 + 1e-9, B.zr]);
  return p;
}
const WIN = [-0.4, -0.98], NOSEWIN = [0.69, 0.43], ENTRY = [0.02, -0.19];
/** The living box: a lower part behind the cab and an upper part that reaches out over it, each a grid like the body's own. */
function box(k) {
  const glass = (r0) => (r0 ? [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi] : [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid]), between = (z, [a, b]) => z < a && z > b;
  const wide = (y) => lerp(B.w0, B.w1, (y - B.y0) / (B.yt - B.y0));
  const pane = { surf: 'glass', depth: 0.012, step: COL.dark };
  const build = (rows, rf, stops, tag) => {      // rows: [y, z of the front, inset]
    const cols = rows.map(([y, zf, ins = 0]) => ring(wide(y) - ins, zf, rf, stops).map(([x, z], i, l) => [Math.max(0, x), y, i >= l.length - 5 ? z + ins : z]));
    const P = cols[0].map((_, c) => cols.map((row) => row[c]));
    k.mirror((sx) => emitGrid(k, P, (c, r) => tag({ sx, r, x: (P[c][r][0] + P[c + 1][r][0]) / 2, z: (P[c][r][2] + P[c + 1][r][2]) / 2, side: Math.abs(P[c][r][0] - P[c + 1][r][0]) < 0.004, front: P[c][r][2] > rows[0][1] - 0.2 && P[c + 1][r][0] - P[c][r][0] > 0.05 })));
    return P;
  };
  k.with({ part: 'body', surf: 'paint' }, () => {
    build([[B.y0, B.zf], [1.0, B.zf], [1.23, B.zf], [B.yn, B.zf]], 0.03, [ENTRY[0], ENTRY[1], WIN[0], WIN[1]], (c) => {
      const win = c.r === 1 && c.side && (between(c.z, WIN) || (c.sx < 0 && between(c.z, ENTRY))), back = c.r === 1 && c.z < B.zr + 0.01 && c.x < 0.3;
      return win || back ? { col: glass(0), ...pane } : c.front && c.x < 0.4 ? null : { col: 'roof' };
    });
    const e = 0.045, n = B.nose, U = build([[B.yn, n - 0.05], [1.345, n - 0.012], [1.405, n], [1.56, n - 0.03], [B.yt - e, n - 0.085], [B.yt - e * 0.29, n - 0.1, e * 0.29], [B.yt, n - 0.12, e]], 0.17, [NOSEWIN[0], NOSEWIN[1], B.zf, WIN[0], WIN[1]], (c) => {
      if (c.r === 1) return { col: 'paint' };                                                       // the stripe all round
      if (c.r === 3 && (c.side ? between(c.z, NOSEWIN) : c.front && c.x < 0.4)) return { col: glass(1), ...pane };
      return { col: 'roof' };
    });
    // roof, slightly crowned, and the underside of the nose
    const top = U.map((p) => p[p.length - 1]), spine = (p) => [0, B.yt + 0.018, Math.max(B.zr + 0.3, Math.min(0.6, p[2]))];
    k.mirror(() => { for (let i = 0; i + 1 < top.length; i++) { const a = top[i], b = top[i + 1], c = spine(b), d = spine(a); if (Math.abs(c[2] - d[2]) < 1e-6) k.tri(a, b, c, 'roof'); else k.quad(a, b, c, d, 'roof'); } });
    const foot = U.map((p) => p[0]);
    k.mirror(() => { for (let i = 0; i + 1 < foot.length; i++) { const a = foot[i], b = foot[i + 1]; if (b[2] < B.zf - 0.02) break; k.quad([0, B.yn, a[2]], [0, B.yn, b[2]], b, a, role('roof', 0.62)); } });
  });
}
