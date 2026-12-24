// The limousine (Platinum Club): a long, upright saloon. A tall chrome radiator with a winged figure, a straight waist in chrome
// from the windshield to the tail, long rear doors, a wide rear pillar with a coach lamp, and hood, roof and boot lid in a
// second colour.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.6, 0.045, -0.585];
/** The second colour that goes with each club paint. */
const SECOND = { 0x1d2026: 0x9ba3ab, 0xf4f1ea: 0xbfa67c, 0x6e1f2c: 0xe6d8bb, 0x1f3a5f: 0xbcc5cd, 0xd9b26a: 0x33261f, 0x2f4a3c: 0xe2d7b8, 0x8a8f96: 0x1f242b };

export default {
  id: 'limo', deep: 2,
  L: 2.8, W: 1.36, r: 0.27, wr: 0.25, ax: 0.965, axR: -0.945, yb: 0.64, sill: 0.22, top: 1.21,
  wx: 0.592, wxf: 0.588, rim: 'turbine', hub: 0xd3d9de,
  palette: (look) => ({ paint: look.color, roof: SECOND[look.color] ?? 0xe6d8bb }),

  // ---- shape
  y0: { side: 0.21, front: 0.18, rear: 0.215 },
  plan: [[0, 1.348], [0.3, 1.344], [0.53, 1.33], [0.66, 1.288], [0.7, 1.18], [0.708, 0.96], [0.704, 0.4], [0.702, 0], [0.704, -0.5], [0.708, -0.95], [0.7, -1.16], [0.658, -1.275], [0.53, -1.332], [0.3, -1.35], [0, -1.354]],
  lid: [[-1.38, 0.7], [-1.2, 0.735], [-0.9, 0.745], [-0.4, 0.735], [0.2, 0.73], [0.6, 0.728], [0.95, 0.722], [1.2, 0.705], [1.36, 0.672]],
  crown: 0.03, humps: [{ z: 0.96, w: 0.42, h: 0.012 }, { z: -0.94, w: 0.42, h: 0.01 }],
  lidExtra: (x, z) => (z > 0.55 ? 0.02 * Math.max(0, 1 - (Math.abs(x) / 0.2) ** 2) * Math.min(1, (z - 0.55) * 4) : 0),      // the hood's spine runs into the radiator
  shoulder: { side: 0.03, front: 0.03, rear: 0.034 },
  inset: {
    side: [[0, 0.03], [0.14, 0.012], [0.42, 0.004], [0.74, 0], [0.78, 0.003], [1, 0.034]],
    front: [[0, 0.03], [0.18, 0.0], [0.38, 0.0], [0.42, 0.014], [1, 0.03]],
    rear: [[0, 0.035], [0.18, 0.0], [0.38, 0], [0.42, 0.014], [1, 0.04]],
  },
  flare: { w: 0.09, out: 0.012 },
  rows: [[0, 0, 0], [0.15, 0.18, 0.18], [0.44, 0.4, 0.4], [0.76, 0.9, 0.86], [1, 1, 1]],
  front: [0, 0.215, 0.24, 0.5, 0.6], side: [0], rear: [0, 0.25, 0.5, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: DOOR[2] }],
  wellF: 0.31, wellR: 0.44, archSeg: 7,
  hood: { z0: 0.7, z1: 1.245, bow0: 0.05, bow1: 0.03, w0: 0.53, w1: 0.46, corner: 0.5 },
  trunk: { z0: -1.25, z1: -0.998, bow0: -0.045, bow1: -0.03, w0: 0.5, w1: 0.53, corner: 0.5 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.66], top: [0, 0.27], n: 3 },
      { name: 'pa', base: [0.5, 0.59], top: [0.42, 0.225], n: 1 },
      { name: 'wf', base: [0.588, 0.49], top: [0.488, 0.16], n: 2 },
      { name: 'pb', base: [0.61, 0.075], top: [0.51, 0.04], n: 1 },
      { name: 'wr', base: [0.61, 0.02], top: [0.51, -0.005], n: 2 },
      { name: 'pc', base: [0.604, -0.5], top: [0.504, -0.47], n: 1 },
      { name: 'rw', base: [0.5, -0.92], top: [0.41, -0.79], n: 3 },
      { name: 'end', base: [0, -0.978], top: [0, -0.83] },
    ],
    rows: [0, 0.1, 0.5, 0.91, 1], roof: [[-0.84, 1.158], [-0.55, 1.198], [-0.2, 1.21], [0.24, 1.18]], crown: 0.028, spine: [0.02, -0.6], bulge: 0.018, round: 0.036, roofRows: [0.5, 1],
  },

  // ---- colours of the shell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, chrome = { col: COL.chrome, surf: 'chrome' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return chrome;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return dark;
    if (c.wall === 1) return chrome;      // bumpers
    if (c.wall === 2) {
      if (c.zone === 'front') { if (ax < 0.215) return { col: COL.dark, surf: 'matte', depth: 0.02, step: COL.dark }; if (ax > 0.24) return { col: 0x4d5860, surf: 'chrome', depth: 0.014, step: COL.dark }; }
      else if (ax > 0.5) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
    }
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'roof' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.r === 0 && c.name !== 'ws') return { col: COL.chrome, surf: 'chrome', part };      // the waist
    if (c.name === 'pb') return { col: COL.chrome, surf: 'chrome' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.chrome };
    return { col: c.r === 0 ? COL.dark : 'roof', part };
  },
  belt: 0.74,
  door: { hinge: [0.66, 0.608], open: 1.1, stand: [1.13, 0.1] },
  inside: { floor: 0.28, x: 0.61, z0: 0.6, z1: -0.6, seat: [0.275, 0.46, 0.13], rearSeat: -0.46, col: 0xe6d9bd, wheelAt: [0.275, 0.755, 0.37] },
  bay: { floor: 0.31, shelf: 0.608, x: 0.3, battery: [0.2, 0.632, 1.13], engine: [-0.04, 0.95], fuse: false },
  pipe: [-0.36, 0.225, -1.39],
  damage: { hood: [0, 0.98], roof: [0, -0.25], roofCol: 'roof', deck: [0.12, -1.14], doors: 0.55 },
  glints: [[0.44, 1.2, 0.1], [-0.44, 1.2, -0.5], [0.1, 1.24, -0.25], [0.58, 0.76, 1.1], [-0.58, 0.76, 0.9], [0.6, 0.77, -1.15], [-0.74, 0.62, 0.2], [0.74, 0.62, -0.3], [0, 0.72, 1.36], [-0.3, 0.8, -1.2]],
  smoke: { y: 0.74, z: 0.98 }, sump: 1.05,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3, tag: () => ({ col: 'roof' }) });
    shape.buildPanel(k, this.trunk, { nx: 6, nz: 1, tag: () => ({ col: 'roof' }) });
    shape.buildDoorInside(k, { card: 0xe6d9bd });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.49, 0.3], [0.72, 0.3], [0.72, 0.68], [0.49, 0.68]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.42, 0.44), 0.075, 0.05, 0xffffff, { depth: 0.014 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.585, 0.49), 0.055, 0.12, A, { depth: 0.014 }); F.chip(k, on.hit('rear', 0.57, 0.6), 0.075, 0.06, A, { depth: 0.014 });
      F.chip(k, on.hit('top', 0.7, 0.45), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.25, 0.97, 0.16], left: [0.17, 0.98, 0.12], rear: [0.25, 0.97, 0.16], foot: 0.72 }),

  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.roundLamp(k, on.hit('front', 0.475, 0.49), 0.07, { depth: 0.026 });
      F.disc(k, on.hit('front', 0.325, 0.485), 0.05, COL.head, 0.02);
      F.chip(k, on.hit('front', 0.585, 0.49), 0.036, 0.1, COL.amber, { depth: 0.012 });
      // chrome: a long line along the flank, coach lamp on the rear pillar
      for (const [a, b] of [[0.592, 0.055], [0.035, -0.577]]) on.ribbon(k, 'left', [[a, 0.43], [b, 0.43]], 0.026, { col: COL.chrome, surf: 'chrome', off: 0.005 });
      const h = on.hit('left', -0.64, 0.96);
      k.onto(h.p, h.n, () => { k.with({ surf: 'chrome' }, () => k.puck(F.rrect(0.075, 0.15, 0.03, 1), 0.012, COL.chrome)); k.with({ surf: 'lens' }, () => k.puck(F.rrect(0.04, 0.105, 0.016, 1), 0.024, COL.head)); });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.14, 0.6)); F.mirror(k, [0.588, 0.775, 0.445], { col: COL.chrome }); });
      F.handle(k, on.hit('left', -0.05, 0.6));      // the rear door opens the other way: handles side by side
      F.exhaust(k, 0.36, 0.225, -1.3, 0.036, 0.12);
      F.chip(k, on.hit('rear', 0.42, 0.44), 0.06, 0.036, COL.white, { depth: 0.012 });
    });
    // the radiator: a chrome shell with a stepped top like an old skyscraper, three broad bars, a silver drop on the hood
    k.with({ surf: 'chrome' }, () => {
      const z = 1.344, C = COL.chrome;
      k.box(0.47, 0.05, 0.07, C, 0, 0.652, z - 0.012, 0.012); k.box(0.27, 0.036, 0.062, C, 0, 0.692, z - 0.014); k.box(0.47, 0.035, 0.06, C, 0, 0.36, z - 0.006);
      k.box(0.05, 0.27, 0.03, C, 0, 0.5, z);
      k.mirror(() => { k.box(0.045, 0.28, 0.062, C, 0.212, 0.5, z - 0.009); k.box(0.036, 0.27, 0.022, C, 0.098, 0.5, z - 0.004); });
      k.at(0, 0.742, z - 0.045, -0.5, 0, 0, () => k.lathe([[0.012, -0.04], [0.03, 0.0], [0.024, 0.024], [0, 0.085]], C, 0, 0, 0, 'y', 8));
    });
    k.with({ part: 'hood' }, () => on.ribbon(k, 'top', [[0, 0.77], [0, 1.24]], 0.04, { col: 'paint', off: 0.005, filter: (t) => t.part === 'hood' }));
    F.plate(k, on.hit('front', 0, 0.29), { w: 0.26 }); F.plate(k, on.hit('rear', 0, 0.52));
    on.ribbon(k, 'rear', [[-0.48, 0.62], [0.48, 0.62]], 0.028, { col: COL.chrome, surf: 'chrome', off: 0.005, filter: (t) => t.surf === 'paint' });
    F.skyBands(k, on, 0.64, 0.25, 0.36);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.36, 0.59, -0.02, 0.55], [0.08, 0.625, 0.4, 0.55]]);
  },
};
