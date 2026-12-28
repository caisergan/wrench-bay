// The roadster: a small open two-seater, all soft curves. Long hood, low raked windshield, tan bucket seats under chrome
// hoops, the black soft top folded behind them, a short round tail. Round lamps and an oval mouth. In the wash, in the rain
// of the rinse and in the paint booth the soft top is up (kit-open.js).
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { engineBay } from '../kit-inside.js';
import { openCar } from '../kit-open.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F;

const DOOR = [0.255, -0.37], CANVAS = 0x33373e, TAN = 0xb4693a;

export default {
  id: 'roadster',
  L: 2.62, W: 1.34, r: 0.27, wr: 0.25, ax: 0.85, axR: -0.86, yb: 0.54, sill: 0.18, top: 1.06,
  wx: 0.59, wxf: 0.587, rim: 'twin', hub: 0xc3cad0,
  palette: (look) => ({ paint: look.color }),
  open: { card: 0x8a4d2a, leather: TAN, piping: 0xefdfc4, canvas: CANVAS, screen: 0x2a2e34 },

  // ---- shape
  y0: { side: 0.185, front: 0.165, rear: 0.2 },
  plan: [[0, 1.322], [0.28, 1.302], [0.52, 1.248], [0.662, 1.142], [0.706, 0.985], [0.711, 0.85], [0.694, 0.42], [0.686, 0], [0.697, -0.45], [0.712, -0.86], [0.702, -1.02], [0.65, -1.165], [0.52, -1.262], [0.29, -1.31], [0, -1.324]],
  lid: [[-1.325, 0.585], [-1.12, 0.632], [-0.86, 0.65], [-0.5, 0.645], [-0.1, 0.632], [0.3, 0.63], [0.65, 0.618], [0.95, 0.576], [1.28, 0.47]],
  crown: 0.026, humps: [{ z: 0.86, w: 0.5, h: 0.056, from: 0.46, to: 0.9 }, { z: -0.84, w: 0.56, h: 0.05, from: 0.46, to: 0.9 }],
  shoulder: { side: 0.034, front: 0.042, rear: 0.04 },
  inset: {
    side: [[0, 0.04], [0.14, 0.014], [0.4, 0.01], [0.72, 0], [0.8, 0.004], [1, 0.04]],
    front: [[0, 0.03], [0.18, 0.002], [0.5, 0], [0.58, 0.006], [1, 0.05]],
    rear: [[0, 0.04], [0.2, 0.004], [0.45, 0], [0.55, 0.006], [1, 0.04]],
  },
  flare: { w: 0.1, out: 0.012 },
  rows: [[0, 0, 0], [0.16, 0.2, 0.22], [0.42, 0.56, 0.46], [0.75, 0.84, 0.86], [1, 1, 1]],
  front: [0, 0.27, 0.42, 0.54], side: [-0.06], rear: [0, 0.24, 0.5],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.312, wellR: 0.43, archSeg: 7, lip: 0.026,
  hood: { z0: 0.36, z1: 1.03, bow0: 0.09, bow1: 0.1, w0: 0.5, w1: 0.42, corner: 0.48, gutter: 0.02 },
  trunk: { z0: -1.13, z1: -0.8, bow0: -0.07, bow1: -0.04, w0: 0.45, w1: 0.5, corner: 0.48 },
  /** The raised soft top; its first two columns are the windshield. */
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.36], top: [0, 0.02], n: 3 },
      { name: 'pa', base: [0.48, 0.255], top: [0.425, -0.03], n: 1 },
      { name: 'wf', base: [0.545, 0.17], top: [0.446, -0.07], n: 2 },
      { name: 'pb', base: [0.558, -0.33], top: [0.462, -0.35], n: 1 },
      { name: 'pc', base: [0.545, -0.53], top: [0.44, -0.47], n: 1 },
      { name: 'rw', base: [0.42, -0.665], top: [0.335, -0.555], n: 2 },
      { name: 'end', base: [0, -0.725], top: [0, -0.6] },
    ],
    rows: [0, 0.09, 0.5, 0.92, 1], roof: [[-0.62, 1.01], [-0.42, 1.05], [-0.24, 1.06], [-0.08, 1.032], [0.03, 1.02]], crown: 0.03, spine: [-0.18, -0.42], bulge: 0.02, round: 0.034, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return ax < 0.42 ? dark : { col: 'paint' };
    if (c.wall === 1 && c.zone === 'front' && ax < 0.27) return { col: COL.dark, surf: 'matte', depth: 0.035, step: COL.dark };      // the mouth
    return { col: 'paint' };
  },
  cab(c) {
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    if ((c.name === 'ws' || c.name === 'pa') && !c.round && c.roof < 0) {
      if (c.name === 'ws' && glass) return { col: g, surf: 'glass', depth: 0.01, step: COL.dark };
      return { col: this.open.screen, surf: 'plastic' };
    }
    if (glass && ['wf', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.008, part: 'top', step: COL.dark };
    return { col: CANVAS, surf: 'matte', part: 'top' };
  },
  belt: 0.625,
  door: { hinge: [0.64, 0.265], open: 1.05, stand: [1.12, -0.2] },
  inside: { floor: 0.23, x: 0.55, z0: 0.24, z1: -0.6, seat: [0.255, 0.4, -0.19], rearSeat: null, col: TAN, wheelAt: [0.255, 0.7, 0.03] },
  bay: { floor: 0.25, shelf: 0.49, x: 0.3, slope: true, battery: [0.19, 0.512, 0.93], engine: [-0.04, 0.7] },
  pipe: [-0.36, 0.22, -1.34],
  damage: { hood: [0, 0.72], roof: [0, -0.3], deck: [0.1, -0.98], doors: 0.44, size: 0.82 },
  glints: [[0.42, 0.98, -0.02], [-0.42, 0.98, -0.02], [0.56, 0.68, 0.9], [-0.56, 0.68, 0.8], [0.58, 0.72, -0.85], [-0.58, 0.7, -0.95], [-0.72, 0.5, 0.2], [0.72, 0.5, -0.2], [0, 0.56, 1.18], [0.2, 0.66, -1.1]],
  smoke: { y: 0.62, z: 0.78 }, sump: 0.96,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, (c) => this.cab(c)).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
    shape.buildPanel(k, this.trunk, { nx: 4, nz: 1 });
    openCar(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.44, 0.455), 0.066, 0xff4a3d, 0.034)),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.44, 0.33), 0.075, 0.045, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, on.hit('front', 0.47, 0.285), 0.04, A, 0.028); F.disc(k, on.hit('rear', 0.565, 0.445), 0.046, A, 0.032);
      F.chip(k, on.hit('top', 0.635, 0.125), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.roundLamp(k, on.hit('front', 0.445, 0.425), 0.078, { depth: 0.03 });
      F.chip(k, on.hit('front', 0.47, 0.285), 0.07, 0.05, COL.amber, { depth: 0.014, r: 0.4 });
      { const h = on.hit('rear', 0.44, 0.455); k.onto(h.p, h.n, () => k.with({ surf: 'chrome' }, () => k.puck(F.ngon(0.076, 8), 0.014, COL.chrome, { z: -0.006 }))); } F.disc(k, on.hit('rear', 0.44, 0.455), 0.06, COL.tail, 0.026);
      F.chip(k, on.hit('rear', 0.565, 0.445), 0.062, 0.07, COL.amber, { depth: 0.016, r: 0.4 });
      F.chip(k, on.hit('rear', 0.44, 0.33), 0.065, 0.035, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.27, 0.53)); F.mirror(k, [0.548, 0.665, 0.125], { col: 'paint', size: 0.95 }); });
    });
    F.slats(k, -0.265, 0.265, [0.3], (x) => on.hit('front', x, 0.3).p[2] + 0.02, { n: 4, h: 0.022 });
    F.chip(k, on.hit('front', 0, 0.43), 0.08, 0.05, COL.chrome, { surf: 'chrome', r: 0.45 });
    F.plate(k, on.hit('front', 0, 0.215), { w: 0.26, ht: 0.062 });
    F.plate(k, on.hit('rear', 0, 0.38));
    F.chip(k, on.hit('rear', 0, 0.5), 0.13, 0.024, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.exhaust(k, -0.36, 0.22, -1.26, 0.038, 0.1);
    F.skyBands(k, on, 0.34, 0.03, 0.34);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.33, 0.285, 0, 0.235], [0.05, 0.315, 0.33, 0.255]]);
  },
};
