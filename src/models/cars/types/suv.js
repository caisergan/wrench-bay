// The tall 4x4: a square body high over big wheels, dark cladding all round, an upright glasshouse under a long roof with
// rails and a sunroof, skid plates, and the spare wheel on the tailgate.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.5, -0.03, -0.49], STEEL = 0xaeb6bc;      // front edge of the front door, B-pillar, rear edge of the rear door

export default {
  id: 'suv',
  L: 2.74, W: 1.4, r: 0.33, wr: 0.28, ax: 0.9, axR: -0.888, yb: 0.9, sill: 0.335, top: 1.6,
  wx: 0.59, wxf: 0.59, rim: 'five', hub: 0x9aa5ad,
  palette: (look) => ({ paint: look.color, wing: COL.trim }),

  // ---- shape
  y0: { side: 0.335, front: 0.35, rear: 0.35 },
  plan: [[0, 1.36], [0.35, 1.354], [0.575, 1.328], [0.682, 1.245], [0.708, 1.1], [0.711, 0.9], [0.703, 0.5], [0.698, 0], [0.703, -0.5], [0.711, -0.9], [0.709, -1.13], [0.695, -1.245], [0.645, -1.312], [0.48, -1.334], [0.25, -1.344], [0, -1.345]],
  lid: [[-1.345, 0.96], [-0.4, 0.955], [0.1, 0.948], [0.55, 0.94], [0.9, 0.918], [1.16, 0.885], [1.34, 0.81]],
  crown: 0.022, humps: [],
  lidExtra: (x, z) => (z > 0.55 ? 0.016 * Math.max(0, 1 - (Math.abs(x) / 0.36) ** 6) * Math.min(1, (z - 0.55) * 5) : 0),
  shoulder: { side: 0.034, front: 0.04, rear: 0.03 },
  inset: {
    side: [[0, 0.02], [0.14, 0.004], [0.3, 0.006], [0.34, 0.014], [0.8, 0], [1, 0.024]],
    front: [[0, 0.02], [0.16, 0], [0.36, 0], [0.4, 0.014], [0.9, 0.014], [1, 0.03]],
    rear: [[0, 0.02], [0.16, 0], [0.3, 0], [0.34, 0.014], [1, 0.018]],
  },
  flare: { w: 0.12, out: 0.017 },
  rows: [[0, 0, 0], [0.26, 0.2, 0.3], [0.46, 0.44, 0.46], [0.8, 0.9, 0.92], [1, 1, 1]],
  front: [0, 0.19, 0.37, 0.56], side: [0.2, -0.25], rear: [0, 0.27, 0.45, 0.55],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: DOOR[2] }],
  wellF: 0.274, wellR: 0.42, archSeg: 8, lip: 0.03, lipIn: 0.02,
  hood: { z0: 0.6, z1: 1.17, bow0: 0.06, bow1: 0.05, w0: 0.57, w1: 0.52, corner: 0.55 },
  tail: [0.59, 0.525],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.63], top: [0, 0.29], n: 3 },
      { name: 'pa', base: [0.53, 0.555], top: [0.455, 0.24], n: 1 },
      { name: 'wf', base: [0.614, 0.455], top: [0.532, 0.175], n: 2 },
      { name: 'pb', base: [0.632, -0.01], top: [0.552, -0.03], n: 1 },
      { name: 'wr', base: [0.633, -0.055], top: [0.553, -0.075], n: 2 },
      { name: 'pc', base: [0.632, -0.5], top: [0.552, -0.5], n: 1 },
      { name: 'wq', base: [0.63, -0.6], top: [0.55, -0.6], n: 2 },
      { name: 'pd', base: [0.612, -1.1], top: [0.534, -1.05], n: 1 },
      { name: 'rw', base: [0.53, -1.265], top: [0.46, -1.185], n: 3 },
      { name: 'end', base: [0, -1.29], top: [0, -1.21] },
    ],
    rows: [0, 0.1, 0.48, 0.86, 1], roof: [[-1.23, 1.553], [-0.95, 1.585], [-0.4, 1.6], [0.05, 1.588], [0.3, 1.548]], crown: 0.022, spine: [0.05, -0.9], bulge: 0.012, round: 0.04, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1], part = door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
      if ((c.wall === 0 && !c.arch) || (c.wall <= 1 && c.wall >= 0 && Math.abs(c.z) > 1.2 && c.y < 0.6)) return { ...dark, part };                                          // cladding
      return { col: 'paint', part };
    }
    if (c.wall === 0) return ax < 0.37 ? { col: STEEL, surf: 'satin' } : dark;                            // skid plate
    if (c.wall === 1) return dark;
    if (c.wall === 2 && c.zone === 'front') return ax > 0.37 ? { col: 0x59656d, surf: 'chrome', depth: 0.018, step: COL.dark } : { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.dark };
    if (c.wall === 2 && ax > 0.45) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'wq', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    if (glass && (c.name === 'pb' || c.name === 'pc')) return { col: COL.dark, surf: 'plastic' };
    return { col: 'paint', part };
  },
  belt: 0.95,
  door: { hinge: [0.66, 0.508], open: 1.12, stand: [1.14, 0.08] },
  inside: { floor: 0.44, x: 0.6, z0: 0.53, z1: -0.51, seat: [0.28, 0.68, 0.1], rearSeat: -0.4, col: 0x8a6a4c, wheelAt: [0.28, 0.98, 0.3] },
  bay: { floor: 0.46, shelf: 0.8, x: 0.264, battery: [0.16, 0.827, 1.02], engine: [-0.05, 0.87] },
  pipe: [-0.33, 0.35, -1.34],
  damage: { hood: [0, 0.88], roof: [0, -0.72], deck: null, doors: 0.72, size: 0.95, rustOut: 0.075 },
  glints: [[0.45, 1.58, 0.05], [-0.45, 1.58, -0.6], [0.4, 1.6, -0.95], [0.55, 1.0, 1.0], [-0.55, 1.0, 0.8], [0.72, 0.8, -0.3], [-0.72, 0.8, 0.2], [0, 0.92, 1.24], [-0.4, 0.9, -1.27]],
  sway: 0.88, foamSide: [1.12, 1.47],
  smoke: { y: 0.93, z: 0.9 }, sump: 1.0,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
    shape.buildDoorInside(k, { card: 0x8a6a4c });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.42, 0.5], [0.72, 0.5], [0.72, 0.95], [0.42, 0.95]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.55, 0.68), 0.075, 0.05, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.6, 0.71), 0.06, 0.12, A, { depth: 0.018 }); F.chip(k, on.hit('rear', 0.55, 0.84), 0.08, 0.075, A, { depth: 0.018 });
      F.chip(k, on.hit('top', 0.69, 0.415), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.27, 1.24, 0.17], left: [0.13, 1.24, 0.13], rear: null, foot: 0.97 }),
  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      for (const z of [this.ax, this.axR]) F.archTrim(k, on, z, this.r, 0.3802, 0.06, { up: 0.009, seg: 8, skip: z > 0 ? [2, 0] : [0, 2], zMax: 1.288, zMin: -1.288 });
      F.roundLamp(k, on.hit('front', 0.468, 0.71), 0.074, { depth: 0.024 });
      F.chip(k, on.hit('front', 0.6, 0.71), 0.045, 0.105, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.55, 0.84), 0.065, 0.06, COL.amber, { depth: 0.012 }); F.chip(k, on.hit('rear', 0.55, 0.68), 0.06, 0.04, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.07, 0.86), { col: COL.trim, surf: 'plastic' }); F.mirror(k, [0.572, 1.0, 0.415], { col: 'wing', size: 0.98 }); });
      F.handle(k, on.hit('left', -0.4, 0.86), { col: COL.trim, surf: 'plastic' });
      // roof rails on three feet
      const y = shape.roof(0.45, -0.4) + 0.05, foot = (z) => shape.roof(0.45, z) - 0.02;
      k.with({ surf: 'satin' }, () => k.tube([[0.455, foot(0.15), 0.15], [0.455, y, 0.06], [0.455, y, -0.98], [0.455, foot(-1.07), -1.07]], 0.021, 0xc3c9ce, 5));
      k.with({ surf: 'plastic' }, () => k.box(0.052, 0.05, 0.075, COL.trim, 0.455, y - 0.022, -0.43));
    });
    // sunroof: a tinted panel that stands 2-3 cm proud, so nothing painted on the roof runs over it
    k.at(0, shape.roof(0, -0.15), -0.15, 0.012, 0, 0, () => {
      k.with({ surf: 'plastic' }, () => k.box(0.54, 0.05, 0.42, COL.dark, 0, 0, 0, 0.012));
      k.with({ surf: 'glass' }, () => k.box(0.46, 0.012, 0.34, GLASS.mid, 0, 0.027, 0));
    });
    F.slats(k, -0.36, 0.36, [0.65, 0.71, 0.77], (x) => on.hit('front', x, 0.71).p[2] + 0.012, { n: 2, h: 0.028, col: 0x7b848b, surf: 'satin' });
    F.plate(k, on.hit('front', 0, 0.54));
    F.plate(k, on.hit('rear', 0.0, 0.52), { w: 0.28 });
    this.spare(k);
    F.exhaust(k, -0.33, 0.352, -1.27);
    F.skyBands(k, on, 0.6, 0.27);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.36, 0.575, -0.02, 0.52], [0.08, 0.6, 0.4, 0.52]]);
  },
  /** The spare on its carrier: tyre, painted cover, hub. */
  spare(k) {
    const y = 0.83, z = -1.27, R = 0.255;
    k.at(0.0, y, z, 0, Math.PI, 0, () => {
      k.with({ surf: 'rubber' }, () => k.lathe([[R * 0.9, -0.01], [R, 0.02], [R, 0.075], [R * 0.93, 0.098], [R * 0.74, 0.098]], 0x1d2024, 0, 0, 0, 'z', 16));
      k.with({ surf: 'paint' }, () => k.lathe([[R * 0.74, 0.094], [R * 0.66, 0.1], [0.07, 0.102]], 'paint', 0, 0, 0, 'z', 16));
      k.with({ surf: 'satin' }, () => k.lathe([[0.07, 0.1], [0.062, 0.109], [0, 0.11]], STEEL, 0, 0, 0, 'z', 10));
    });
  },
};
