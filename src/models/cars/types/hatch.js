// The modern hatchback: a wedge on dark arch trims. The windows, the pillars and the roof are one black shape that the
// painted C-pillar cuts off at an angle, the tailgate is raked, a roof spoiler carries on over it. Thin lamps in a black band.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.42, -0.075, -0.44], BLACK = 0x23272d;      // front edge of the front door, B-pillar, rear edge of the rear door

export default {
  id: 'hatch',
  L: 2.46, W: 1.32, r: 0.27, wr: 0.25, ax: 0.8, axR: -0.8, yb: 0.62, sill: 0.2, top: 1.29,
  wx: 0.59, wxf: 0.587, rim: 'twin', hub: 0xb4bcc3,
  palette: (look) => ({ paint: look.color, roof: BLACK, wing: BLACK }),

  // ---- shape
  y0: { side: 0.2, front: 0.16, rear: 0.2 },
  plan: [[0, 1.25], [0.3, 1.237], [0.52, 1.207], [0.64, 1.152], [0.694, 1.06], [0.709, 0.94], [0.712, 0.8], [0.7, 0.4], [0.695, 0], [0.702, -0.42], [0.712, -0.8], [0.709, -0.95], [0.692, -1.075], [0.63, -1.17], [0.5, -1.216], [0.28, -1.242], [0, -1.25]],
  lid: [[-1.25, 0.76], [-0.9, 0.768], [-0.4, 0.752], [0.1, 0.728], [0.47, 0.712], [0.75, 0.688], [1.0, 0.64], [1.2, 0.56]],
  crown: 0.03, humps: [{ z: 0.8, w: 0.42, h: 0.018 }, { z: -0.8, w: 0.46, h: 0.014 }],
  lidExtra: (x, z) => (z > 0.45 ? 0.012 * Math.max(0, 1 - (Math.abs(x) / 0.27) ** 4) * Math.min(1, (z - 0.45) * 4) : 0),
  shoulder: { side: 0.032, front: 0.038, rear: 0.034 },
  inset: {
    side: [[0, 0.04], [0.14, 0.018], [0.4, 0.012], [0.74, 0], [0.79, 0.006], [1, 0.05]],
    front: [[0, 0.012], [0.14, 0], [0.5, 0.004], [0.56, 0.012], [1, 0.055]],
    rear: [[0, 0.03], [0.2, 0.002], [0.4, 0], [0.45, 0.014], [1, 0.045]],
  },
  flare: { w: 0.1, out: 0.006 },
  rows: [[0, 0, 0], [0.16, 0.16, 0.24], [0.42, 0.54, 0.5], [0.75, 0.87, 0.9], [1, 1, 1]],
  front: [0, 0.17, 0.33, 0.43, 0.5, 0.575], side: [0.2, -0.25], rear: [0, 0.18, 0.36, 0.46, 0.55],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: DOOR[2] }],
  wellF: 0.315, wellR: 0.44, archSeg: 7,
  hood: { z0: 0.455, z1: 1.035, bow0: 0.09, bow1: 0.085, w0: 0.55, w1: 0.47, corner: 0.49 },
  tail: [0.55, 0.49],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.47], top: [0, -0.01], n: 3 },
      { name: 'pa', base: [0.5, 0.38], top: [0.405, -0.065], n: 1 },
      { name: 'wf', base: [0.582, 0.29], top: [0.468, -0.12], n: 2 },
      { name: 'pb', base: [0.612, -0.05], top: [0.498, -0.225], n: 1 },
      { name: 'wr', base: [0.614, -0.1], top: [0.5, -0.27], n: 2 },
      { name: 'pc', base: [0.602, -0.58], top: [0.486, -0.52], n: 2 },
      { name: 'rw', base: [0.505, -1.07], top: [0.405, -0.69], n: 3 },
      { name: 'end', base: [0, -1.155], top: [0, -0.755] },
    ],
    rows: [0, 0.09, 0.5, 0.9, 1], roof: [[-0.77, 1.232], [-0.52, 1.272], [-0.28, 1.29], [0, 1.25]], crown: 0.032, spine: [-0.2, -0.55], bulge: 0.024, round: 0.038, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return dark;
    if (c.zone === 'front') {
      if (c.wall === 1 && ax < 0.43) return { col: COL.dark, surf: 'matte', depth: 0.028, step: COL.dark };
      if (c.wall === 2 && ax < 0.575) return { col: ax > 0.33 ? 0x2b3238 : COL.dark, surf: ax > 0.33 ? 'lens' : 'plastic', depth: 0.014, step: COL.dark };
    } else if (c.wall === 2 && ax > 0.36) return { col: COL.tail, surf: 'lens', depth: 0.01, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'roof' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    if (c.r === 0 || c.name === 'pc') return { col: 'paint', part };
    return { col: BLACK, surf: 'plastic', part };
  },
  belt: 0.72,
  door: { hinge: [0.655, 0.428], open: 1.12, stand: [1.12, -0.08] },
  inside: { floor: 0.27, x: 0.6, z0: 0.43, z1: -0.46, seat: [0.275, 0.47, -0.03], rearSeat: -0.37, col: 0x4b545e, wheelAt: [0.275, 0.76, 0.16] },
  bay: { floor: 0.31, shelf: 0.6, x: 0.303, battery: [0.2, 0.626, 0.9], engine: [-0.04, 0.71] },
  pipe: [-0.34, 0.225, -1.27],
  damage: { hood: [0, 0.76], roof: [0, -0.36], deck: null, doors: 0.52, size: 0.92, roofCol: 'roof', rustOut: 0.05 },
  glints: [[0.42, 1.27, -0.15], [-0.42, 1.27, -0.55], [0.1, 1.31, -0.3], [0.55, 0.74, 0.9], [-0.55, 0.74, 0.7], [0.6, 0.8, -0.95], [-0.74, 0.6, 0.2], [0.74, 0.6, -0.35], [0, 0.66, 1.18], [-0.3, 0.84, -1.18]],
  smoke: { y: 0.7, z: 0.78 }, sump: 0.9,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    shape.buildDoorInside(k, { card: 0x4b545e });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.33, 0.36], [0.72, 0.36], [0.72, 0.72], [0.33, 0.72]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.42, 0.5), 0.075, 0.06, 0xffffff, { depth: 0.014 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      on.decal(k, 'front', [[0.52, 0.36], [0.68, 0.36], [0.68, 0.53], [0.52, 0.53]], { col: A, surf: 'glow', off: 0.01, filter: (t) => t.surf === 'lens' }); F.chip(k, on.hit('rear', 0.575, 0.52), 0.085, 0.085, A, { depth: 0.014 });
      F.chip(k, on.hit('top', 0.675, 0.225), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.255, 0.99, 0.17], left: [-0.0, 1.0, 0.13], rear: [0.25, 0.98, 0.16], foot: 0.73 }),
  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      for (const z of [this.ax, this.axR]) F.archTrim(k, on, z, this.r, 0.3202, 0.034, { up: 0.017, skip: z > 0 ? [2, 0] : [0, 1], zMax: 1.142, zMin: -1.142 });
      // two thin light blades in the black band, the outer one turns into the indicator
      const slit = (poly, col) => on.decal(k, 'front', poly, { col, surf: 'lens', off: 0.006, filter: (t) => t.surf === 'lens' });
      slit([[0.345, 0.425], [0.506, 0.435], [0.506, 0.485], [0.36, 0.475]], COL.head); slit([[0.522, 0.436], [0.568, 0.438], [0.568, 0.488], [0.522, 0.486]], COL.amber);
      F.chip(k, on.hit('rear', 0.42, 0.5), 0.06, 0.05, COL.white, { depth: 0.012 }); F.chip(k, on.hit('rear', 0.575, 0.52), 0.065, 0.07, COL.amber, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.02, 0.6)); F.mirror(k, [0.59, 0.76, 0.225], { col: 'wing' }); });
      F.handle(k, on.hit('left', -0.36, 0.61));
      F.exhaust(k, 0.34, 0.225, -1.18, 0.034, 0.1);
    });
    F.slats(k, -0.4, 0.4, [0.27, 0.335], (x) => on.hit('front', x, 0.3).p[2] + 0.014, { n: 4, h: 0.022, col: 0x4a525b, surf: 'plastic' });
    F.slats(k, -0.33, 0.33, [0.465], (x) => on.hit('front', x, 0.465).p[2] + 0.012, { n: 4, h: 0.022 });
    F.chip(k, on.hit('front', 0, 0.55), 0.09, 0.035, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.plate(k, on.hit('front', 0, 0.3), { w: 0.28, ht: 0.078 });
    F.plate(k, on.hit('rear', 0, 0.53));
    F.chip(k, on.hit('rear', 0, 0.665), 0.2, 0.026, COL.chrome, { surf: 'chrome', r: 0.5 });
    // spoiler over the tailgate
    k.at(0, 1.213, -0.795, -0.14, 0, 0, () => {
      k.box(0.8, 0.034, 0.2, 'roof', 0, 0, 0, 0.013);
      k.with({ surf: 'plastic' }, () => k.mirror(() => k.box(0.028, 0.07, 0.17, BLACK, 0.396, -0.03, 0, 0.01)));
    });
    F.skyBands(k, on, 0.45, -0.03);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.35, 0.4, -0.02, 0.35], [0.08, 0.43, 0.39, 0.35]]);
  },
};
