// The delivery van: one tall box with a stubby nose, painted below the waist and cream above, a black face with round lamps,
// a sliding door, double doors at the back, and a rack with a ladder on the roof.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.56, -0.09], SLIDE = -0.5, CREAM = 0xf2e8d5;      // front door from .. to, rear edge of the sliding door
const SEAM2 = role('roof', 0.4);

export default {
  id: 'van',
  L: 2.74, W: 1.34, r: 0.28, wr: 0.25, ax: 0.92, axR: -0.88, yb: 0.7, sill: 0.22, top: 1.51,
  wx: 0.595, wxf: 0.59, rim: 'steel', hub: 0xc9ced2,
  palette: (look) => ({ paint: look.color, roof: look.color === CREAM ? 0x8fd1b0 : CREAM, wing: COL.trim }),

  // ---- shape
  y0: { side: 0.22, front: 0.2, rear: 0.22 },
  plan: [[0, 1.352], [0.3, 1.34], [0.53, 1.298], [0.655, 1.215], [0.7, 1.08], [0.711, 0.92], [0.708, 0.5], [0.708, 0], [0.71, -0.5], [0.712, -0.88], [0.708, -1.18], [0.69, -1.29], [0.62, -1.345], [0.45, -1.362], [0.2, -1.365], [0, -1.365]],
  lid: [[-1.365, 0.755], [0, 0.755], [0.6, 0.752], [0.85, 0.745], [1.03, 0.728], [1.17, 0.697], [1.33, 0.6]],
  crown: 0.026, humps: [],
  shoulder: { side: 0.026, front: 0.05, rear: 0.02 },
  inset: {
    side: [[0, 0.04], [0.14, 0.014], [0.42, 0.004], [0.8, 0], [1, 0.014]],
    front: [[0, 0.012], [0.2, 0], [0.24, 0.006], [0.9, 0.012], [1, 0.045]],
    rear: [[0, 0.006], [0.18, 0.004], [0.22, 0.014], [1, 0.016]],
  },
  flare: { w: 0.09, out: 0.012 },
  rows: [[0, 0, 0], [0.16, 0.24, 0.2], [0.42, 0.42, 0.42], [0.8, 0.93, 0.95], [1, 1, 1]],
  front: [0, 0.2, 0.4, 0.56], side: [0.25, -0.3], rear: [0, 0.25, 0.53, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: SLIDE }],
  wellF: 0.31, wellR: 0.44, archSeg: 7, lip: 0.032,
  hood: { z0: 0.785, z1: 1.17, bow0: 0.075, bow1: 0.06, w0: 0.56, w1: 0.48, corner: 0.5 },
  tail: [0.6, 0.53],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.8], top: [0, 0.4], n: 3 },
      { name: 'pa', base: [0.53, 0.715], top: [0.47, 0.35], n: 1 },
      { name: 'wf', base: [0.625, 0.61], top: [0.562, 0.285], n: 2 },
      { name: 'pd', base: [0.659, -0.02], top: [0.6, -0.02], n: 1 },
      { name: 'sb', base: [0.66, -0.0825], top: [0.6, -0.0825], n: 1 },
      { name: 'pn', base: [0.66, -0.0975], top: [0.6, -0.0975], n: 1 },
      { name: 'sc', base: [0.661, -0.4925], top: [0.601, -0.4925], n: 1 },
      { name: 'pr', base: [0.661, -0.5075], top: [0.601, -0.5075], n: 1 },
      { name: 'pc', base: [0.658, -1.17], top: [0.598, -1.16], n: 3 },
      { name: 'rw', base: [0.51, -1.349], top: [0.45, -1.312], n: 2 },
      { name: 'md', base: [0.07, -1.352], top: [0.065, -1.315], n: 1 },
      { name: 'end', base: [0, -1.352], top: [0, -1.315] },
    ],
    rows: [0, 0.09, 0.47, 0.84, 1], roof: [[-1.33, 1.455], [-1.1, 1.495], [-0.4, 1.51], [0.1, 1.5], [0.4, 1.455]], crown: 0.03, spine: [0.15, -1.05], bulge: 0.012, round: 0.05, roofRows: [0.12, 0.5, 1],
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
    if (c.wall === 0) return dark;                                                                     // bumpers
    if (c.wall === 2 && c.zone === 'front') return { col: COL.dark, surf: 'plastic', depth: 0.02, step: COL.dark };      // the black face
    if (c.wall === 2 && ax > 0.53) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'roof' };
    const part = c.name === 'wf' || c.name === 'pd' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'sb' || c.name === 'sc') return { col: SEAM2, surf: 'matte' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    if (glass && ['ws', 'wf', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'roof', part };
  },
  belt: 0.75,
  door: { hinge: [0.665, 0.568], open: 1.12, stand: [1.14, 0.12] },
  inside: { floor: 0.3, x: 0.6, z0: 0.575, z1: -0.14, seat: [0.29, 0.54, 0.2], rearSeat: null, col: 0x4a5a6b, wheelAt: [0.29, 0.81, 0.4] },
  bay: { floor: 0.32, shelf: 0.63, x: 0.3, battery: [0.2, 0.652, 1.03], engine: [-0.06, 0.93], fuse: false },
  pipe: [-0.42, 0.185, -1.31],
  damage: { hood: [0, 0.98], roof: [0, -0.55], deck: null, doors: 0.52, size: 0.7, rustFace: 0.75, roofCol: 'roof' },
  glints: [[0.45, 1.5, 0.1], [-0.45, 1.5, -0.6], [0.45, 1.5, -1.0], [0.5, 0.78, 1.0], [-0.5, 0.76, 1.1], [-0.72, 0.6, 0.2], [0.72, 0.6, -0.3], [0.7, 1.0, -0.8], [0, 0.72, 1.2], [-0.3, 0.9, -1.38]],
  sway: 0.9, foamSide: [0.98, 1.37], foamOn: [[0.6, -1.37, 0.27, 0.1, 1.625]],      // foam: up the flanks, and level over the rack
  smoke: { y: 0.76, z: 1.0 }, sump: 1.0,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
    shape.buildDoorInside(k, { card: 0x4a5a6b });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.5, 0.44], [0.72, 0.44], [0.72, 0.56], [0.5, 0.56]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.605, 0.485), 0.07, 0.045, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.565, 0.485), 0.06, 0.11, A, { depth: 0.018 }); F.chip(k, on.hit('rear', 0.605, 0.625), 0.08, 0.075, A, { depth: 0.018 });
      F.chip(k, on.hit('top', 0.685, 0.57), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.28, 1.08, 0.17], left: [0.19, 1.08, 0.13], rear: null, foot: 0.78 }),
  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.roundLamp(k, on.hit('front', 0.42, 0.485), 0.076, { depth: 0.024 });
      F.chip(k, on.hit('front', 0.565, 0.485), 0.045, 0.1, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.605, 0.625), 0.065, 0.06, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.605, 0.485), 0.055, 0.035, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.03, 0.665), { col: COL.trim, surf: 'plastic' }); F.mirror(k, [0.572, 0.81, 0.57], { col: 'wing', size: 1.05 }); });
      F.handle(k, on.hit('left', -0.19, 0.665), { col: COL.trim, surf: 'plastic' });
      on.ribbon(k, 'left', [[-0.53, 0.7], [-1.2, 0.7]], 0.026, { col: COL.trim, surf: 'plastic', off: 0.005 });      // rail of the sliding door
    });
    F.slats(k, -0.3, 0.3, [0.45, 0.52], (x) => on.hit('front', x, 0.485).p[2] + 0.012, { n: 3, h: 0.026 });
    F.disc(k, on.hit('front', 0, 0.635), 0.036, COL.chrome, 0.012, 'chrome');
    F.plate(k, on.hit('front', 0, 0.25), { ht: 0.07 });
    F.plate(k, on.hit('rear', 0, 0.44), { w: 0.26 });
    // the two rear doors: a seam down the middle, a handle
    on.ribbon(k, 'rear', [[0, 0.33], [0, 1.4]], 0.014, { col: SEAM, surf: 'matte', off: 0.004, filter: (t) => t.surf === 'paint' && !t.lay });
    F.chip(k, on.hit('rear', 0.1, 0.66), 0.13, 0.03, COL.trim, { surf: 'plastic', r: 0.4 });
    F.exhaust(k, -0.42, 0.185, -1.25, 0.027);
    this.roofLoad(k, shape);
    F.skyBands(k, on, 0.76, 0.4);
    const glass = (u, v) => on.hit('top', u, v);
    F.wipers(k, glass, [[-0.36, 0.735, -0.02, 0.68], [0.08, 0.765, 0.4, 0.68]]);
  },
  /** Rack on the roof with a ladder strapped to its left side. */
  roofLoad(k, shape) {
    const y = shape.roof(0.5, -0.45) + 0.05, bars = [0.08, -0.37, -0.82, -1.2];
    k.with({ surf: 'plastic' }, () => {
      k.mirror(() => {
        k.box(0.035, 0.035, 1.42, COL.trim, 0.5, y, -0.56);
        for (const z of [0.08, -0.56, -1.2]) k.box(0.05, 0.07, 0.07, COL.trim, 0.5, y - 0.04, z);
      });
      for (const z of bars) k.box(0.965, 0.022, 0.05, 0x474e56, 0, y + 0.004, z);
    });
    k.with({ surf: 'satin' }, () => {
      const Y = y + 0.034, S = 0xc3c9ce;
      for (const x of [0.12, 0.38]) k.box(0.035, 0.034, 1.44, S, x, Y, -0.55);
      for (let i = 0; i < 7; i++) k.box(0.225, 0.02, 0.035, S, 0.25, Y, 0.04 - i * 0.197);
    });
  },
};
