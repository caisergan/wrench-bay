// The little city car: as tall as it is wide, wheels pushed out to the corners, big round eyes, a smiling grille, an upright
// tailgate, and a roof in another colour that floats on dark pillars.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F;

const DOOR = [0.385, -0.375], CREAM = 0xf2e8d5;

export default {
  id: 'compact',
  L: 2.3, W: 1.28, r: 0.27, wr: 0.25, ax: 0.74, axR: -0.74, yb: 0.62, sill: 0.2, top: 1.325,
  wx: 0.59, wxf: 0.587, rim: 'steel', hub: 0xf0eadb,
  palette: (look) => ({ paint: look.color, roof: look.color === CREAM ? 0x2a9d8f : CREAM }),      // a cream car gets a teal roof

  // ---- shape
  y0: { side: 0.2, front: 0.18, rear: 0.2 },
  plan: [[0, 1.17], [0.3, 1.157], [0.5, 1.118], [0.632, 1.045], [0.69, 0.93], [0.708, 0.76], [0.7, 0.4], [0.695, 0], [0.7, -0.4], [0.708, -0.76], [0.692, -0.94], [0.64, -1.06], [0.5, -1.132], [0.3, -1.162], [0, -1.17]],
  lid: [[-1.17, 0.715], [-0.9, 0.735], [-0.4, 0.735], [0.1, 0.725], [0.45, 0.718], [0.7, 0.695], [0.92, 0.65], [1.12, 0.575]],
  crown: 0.034, humps: [{ z: 0.76, w: 0.42, h: 0.016 }, { z: -0.76, w: 0.46, h: 0.012 }],
  shoulder: { side: 0.036, front: 0.05, rear: 0.036 },
  inset: {
    side: [[0, 0.045], [0.14, 0.02], [0.42, 0.006], [0.74, 0], [0.78, 0.004], [1, 0.05]],
    front: [[0, 0.03], [0.16, 0.004], [0.42, 0], [0.5, 0.008], [1, 0.06]],
    rear: [[0, 0.035], [0.16, 0.004], [0.36, 0], [0.42, 0.016], [1, 0.04]],
  },
  flare: { w: 0.1, out: 0.016 },
  rows: [[0, 0, 0], [0.16, 0.18, 0.18], [0.42, 0.46, 0.4], [0.75, 0.62, 0.9], [1, 1, 1]],
  front: [0, 0.14, 0.27, 0.4, 0.52], side: [0.2, -0.2], rear: [0, 0.18, 0.32, 0.44, 0.54],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.315, wellR: 0.44, archSeg: 7,
  hood: { z0: 0.405, z1: 0.94, bow0: 0.09, bow1: 0.09, w0: 0.55, w1: 0.46, corner: 0.48 },
  tail: [0.56, 0.5],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.42], top: [0, 0.045], n: 3 },
      { name: 'pa', base: [0.5, 0.335], top: [0.41, -0.01], n: 1 },
      { name: 'wf', base: [0.583, 0.25], top: [0.473, -0.065], n: 2 },
      { name: 'pb', base: [0.615, -0.345], top: [0.505, -0.355], n: 1 },
      { name: 'wr', base: [0.614, -0.41], top: [0.504, -0.415], n: 2 },
      { name: 'pc', base: [0.594, -0.83], top: [0.488, -0.73], n: 2 },
      { name: 'rw', base: [0.505, -1.035], top: [0.415, -0.885], n: 3 },
      { name: 'end', base: [0, -1.095], top: [0, -0.94] },
    ],
    rows: [0, 0.09, 0.5, 0.88, 1], roof: [[-0.95, 1.275], [-0.7, 1.312], [-0.42, 1.325], [-0.12, 1.305], [0.05, 1.27]], crown: 0.034, spine: [-0.15, -0.7], bulge: 0.026, round: 0.045, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch || c.zone !== 'side' ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return ax < 0.45 ? dark : { col: 'paint' };
    if (c.wall === 1 && c.zone === 'front' && ax < 0.27) return { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.dark };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round || c.r === 3) return { col: 'roof', part: c.r === 3 && c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'pb' && c.r < 3) return { col: COL.dark, surf: 'plastic' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'paint', part };
  },
  belt: 0.715,
  door: { hinge: [0.655, 0.393], open: 1.12, stand: [1.12, -0.1] },
  inside: { floor: 0.27, x: 0.6, z0: 0.4, z1: -0.4, seat: [0.27, 0.47, -0.05], rearSeat: null, col: 0x3f7f86, wheelAt: [0.27, 0.765, 0.13] },
  bay: { floor: 0.31, shelf: 0.6, x: 0.303, battery: [0.2, 0.626, 0.805], engine: [-0.04, 0.615] },
  pipe: [-0.4, 0.222, -1.18],
  damage: { hood: [0, 0.68], roof: [0, -0.42], deck: null, doors: 0.52, size: 0.85, rustFace: 0.75, roofCol: 'roof' },
  glints: [[0.42, 1.29, -0.15], [-0.42, 1.29, -0.65], [0.1, 1.35, -0.4], [0.55, 0.74, 0.8], [-0.55, 0.74, 0.6], [0.6, 0.78, -0.95], [-0.74, 0.6, 0.2], [0.74, 0.6, -0.3], [0, 0.68, 1.1], [-0.3, 0.8, -1.1]],
  smoke: { y: 0.7, z: 0.68 }, sump: 0.8,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    shape.buildDoorInside(k, { card: 0x3f7f86 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.5, 0.53), 0.052, 0xff4a3d, 0.034)),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.33, 0.4), 0.085, 0.045, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, on.hit('front', 0.47, 0.325), 0.042, A, 0.028); F.disc(k, on.hit('rear', 0.5, 0.395), 0.043, A, 0.03);
      F.chip(k, on.hit('top', 0.675, 0.2), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.25, 1.0, 0.17], left: [-0.06, 1.0, 0.13], rear: [0.25, 1.0, 0.16], foot: 0.73 }),
  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.roundLamp(k, on.hit('front', 0.43, 0.475), 0.088, { depth: 0.03 });      // big friendly eyes, a small indicator under each
      F.disc(k, on.hit('front', 0.47, 0.325), 0.034, COL.amber, 0.02);
      F.roundLamp(k, on.hit('rear', 0.5, 0.53), 0.056, { lens: COL.tail, depth: 0.022 });
      F.disc(k, on.hit('rear', 0.5, 0.395), 0.035, COL.amber, 0.02);
      F.chip(k, on.hit('rear', 0.33, 0.4), 0.075, 0.035, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.27, 0.6)); F.mirror(k, [0.588, 0.765, 0.2], { col: 'roof' }); });
    });
    // the smile: a chrome bar across the opening and a badge over it
    F.slats(k, -0.27, 0.27, [0.335, 0.39], (x) => on.hit('front', x, 0.36).p[2] + 0.02, { n: 4, h: 0.024 });
    F.disc(k, on.hit('front', 0, 0.52), 0.036, COL.chrome, 0.014, 'chrome');
    F.plate(k, on.hit('front', 0, 0.235), { w: 0.26, ht: 0.07 });
    F.plate(k, on.hit('rear', 0, 0.41));
    F.chip(k, on.hit('rear', 0, 0.565), 0.2, 0.03, COL.chrome, { surf: 'chrome', r: 0.5 });      // tailgate handle
    F.exhaust(k, -0.36, 0.222, -1.13);
    // the lip over the rear window
    k.at(0, 1.258, -0.945, 0.16, 0, 0, () => k.box(0.72, 0.03, 0.12, 'roof', 0, 0, 0, 0.012));
    F.skyBands(k, on, 0.4, 0.03);
    const glass = (u, v) => on.hit('top', u, v);
    F.wipers(k, glass, [[-0.34, 0.35, -0.02, 0.3], [0.08, 0.385, 0.38, 0.3]]);
  },
};
