// The supercar (Platinum Club): engine behind the seats. A pointed wedge of a nose, the cabin far forward as one drop of black
// glass and roof that runs out over the louvred engine lid, wide hips with a big intake behind each door, a high wing on
// swan necks, two pipes in the middle of the tail, forged bronze wheels.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, frontHold } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id, DARK_CAR = 0x1d2026;

const DOOR = [0.5, -0.275], INTAKE = [-0.315, -0.5];

export default {
  id: 'supercar', deep: 2,
  L: 2.8, W: 1.46, r: 0.29, wr: 0.3, wrf: 0.28, ax: 0.905, axR: -0.9, yb: 0.44, sill: 0.14, top: 0.95,
  wx: 0.581, wxf: 0.592, rim: 'forged', hub: 0xc99a58,
  // two tones: the paint below, a gloss black canopy above (champagne on the black car)
  palette: (look) => ({ paint: look.color, roof: look.color === DARK_CAR ? 0xc9a56b : 0x14171c, line: look.color === 0xd9b26a ? 0x14171c : 0xc99a58 }),

  // ---- shape
  y0: { side: 0.15, front: 0.125, rear: 0.2 },
  plan: [[0, 1.363], [0.25, 1.352], [0.48, 1.305], [0.652, 1.215], [0.712, 1.08], [0.723, 0.92], [0.7, 0.55], [0.665, 0.12], [0.692, -0.3], [0.72, -0.75], [0.722, -0.98], [0.7, -1.16], [0.615, -1.29], [0.34, -1.352], [0, -1.366]],
  lid: [[-1.4, 0.655], [-1.2, 0.668], [-0.9, 0.655], [-0.4, 0.6], [0.1, 0.555], [0.5, 0.53], [0.85, 0.5], [1.15, 0.41], [1.36, 0.32]],
  crown: 0.014, humps: [{ z: 0.93, w: 0.62, h: 0.2, from: 0.38, to: 0.68 }, { z: -0.84, w: 0.62, h: 0.095, from: 0.5, to: 0.92 }],
  shoulder: { side: 0.026, front: 0.024, rear: 0.026 },
  inset: {
    side: [[0, 0.03], [0.14, 0.004], [0.3, 0.024], [0.52, 0.03], [0.78, 0], [0.84, 0.004], [1, 0.045]],
    front: [[0, -0.008], [0.14, -0.002], [0.24, 0.008], [0.6, 0.02], [1, 0.06]],
    rear: [[0, 0.035], [0.3, 0.015], [0.5, 0.004], [0.88, 0], [1, 0.012]],
  },
  flare: { w: 0.09, out: 0.01 },
  rows: [[0, 0, 0], [0.15, 0.17, 0.34], [0.46, 0.62, 0.62], [0.78, 0.97, 0.86], [1, 1, 1]],
  front: [0, 0.18, 0.27, 0.4, 0.54], side: [1.2, INTAKE[0], INTAKE[1], -1.25], rear: [0, 0.22, 0.42, 0.58],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.298, wellR: 0.405, archSeg: 7, lip: 0.03,
  hood: { z0: 0.665, z1: 1.16, bow0: 0.085, bow1: 0.1, w0: 0.37, w1: 0.3, corner: 0.42, gutter: 0.02 },
  trunk: { z0: -1.25, z1: -1.09, bow0: -0.04, bow1: -0.02, w0: 0.5, w1: 0.46, corner: 0.56 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.665], top: [0, 0.03], n: 3 },
      { name: 'pa', base: [0.42, 0.56], top: [0.335, -0.02], n: 1 },
      { name: 'wf', base: [0.525, 0.43], top: [0.39, -0.075], n: 3 },
      { name: 'pb', base: [0.572, -0.255], top: [0.41, -0.255], n: 1 },
      { name: 'wr', base: [0.57, -0.305], top: [0.409, -0.285], n: 2 },
      { name: 'pc', base: [0.5, -0.66], top: [0.375, -0.43], n: 1 },
      { name: 'rw', base: [0.4, -0.955], top: [0.31, -0.49], n: 3 },
      { name: 'end', base: [0, -1.03], top: [0, -0.53] },
    ],
    rows: [0, 0.1, 0.5, 0.92, 1], roof: [[-0.55, 0.9], [-0.4, 0.932], [-0.18, 0.95], [0.03, 0.918]], crown: 0.026, spine: [-0.1, -0.4], bulge: 0.02, round: 0.03, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      if (c.wall >= 1 && c.wall <= 2 && !c.arch && c.z < INTAKE[0] && c.z > INTAKE[1]) return { col: COL.dark, surf: 'matte', depth: 0.045, step: 'roof' };
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return dark;
    if (c.zone === 'front') {
      if (c.wall === 1 && ax > 0.18 && ax < 0.54) return { col: COL.dark, surf: 'matte', depth: 0.035, step: COL.dark };
      if (c.wall === 2 && ax > 0.27) return { col: 0x20262c, surf: 'lens', depth: 0.01, step: COL.dark };
    } else {
      if (c.wall === 2) return { col: COL.tail, surf: 'lens', depth: 0.012, step: COL.dark };
      if (c.wall === 1) return { col: COL.dark, surf: 'matte', depth: 0.02, step: COL.dark };
    }
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'roof' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'pb' && c.r < 3) return { col: COL.dark, surf: 'plastic' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: c.name === 'rw' ? GLASS.hi : g, surf: 'glass', depth: 0.01, part, step: COL.dark };
    return { col: c.r === 0 && c.name !== 'ws' ? 'paint' : 'roof', part };
  },

  // ---- behind the panels
  belt: 0.55,
  door: { hinge: [0.64, 0.508], open: 1.0, stand: [1.12, -0.08] },
  inside: { floor: 0.2, x: 0.55, z0: 0.42, z1: -0.42, seat: [0.25, 0.3, -0.09], rearSeat: null, col: 0xb06a3a, wheelAt: [0.25, 0.575, 0.15] },
  bay: { floor: 0.24, shelf: 0.36, x: 0.28, battery: [0.13, 0.4, 0.84], spare: null },
  pipe: [0, 0.3, -1.4],
  damage: { hood: [-0.03, 0.9], size: 0.75, roof: [0, -0.2], roofCol: 'roof', deck: null, doors: 0.42 },
  glints: [[0.34, 0.96, -0.1], [-0.34, 0.96, -0.35], [0.1, 0.99, -0.2], [0.62, 0.7, 0.92], [-0.62, 0.7, 0.85], [0.64, 0.76, -0.9], [-0.71, 0.5, 0.1], [0.71, 0.5, -0.1], [0, 0.42, 1.28], [-0.3, 1.0, -1.25]],
  smoke: { y: 0.7, z: -0.85 }, sump: -0.8,
  foamOn: [[0.65, -1.345, -1.11, 0.012]],
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k, { rearCol: 'paint' });
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    shape.buildPanel(k, this.trunk, { nx: 6, nz: 1 });
    shape.buildDoorInside(k, { card: 0xb06a3a });
    inside(k, shape); frontHold(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[-0.001, 0.4], [0.72, 0.4], [0.72, 0.66], [-0.001, 0.66]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.4, 0.42), 0.1, 0.045, 0xffffff, { depth: 0.014 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.5, 0.33), 0.1, 0.05, A, { depth: 0.014 }); F.chip(k, on.hit('rear', 0.6, 0.53), 0.1, 0.06, A, { depth: 0.014 });
      F.chip(k, on.hit('top', 0.625, 0.28), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.21, 0.76, 0.14], left: [-0.07, 0.76, 0.12], foot: 0.5, squash: 0.55 }),

  // ---- fittings
  details(k, shape, on) {
    const paint = (t) => t.surf === 'paint';
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      // lamps: a bright blade in a dark slit, its hook turned up
      const slit = (poly, col) => on.decal(k, 'front', poly, { col, surf: 'lens', off: 0.006, face: 0.1, filter: (t) => t.surf === 'lens' });
      slit([[0.29, 0.29], [0.56, 0.31], [0.56, 0.34], [0.29, 0.312]], COL.head); slit([[0.5, 0.335], [0.56, 0.34], [0.6, 0.42], [0.55, 0.42]], COL.head);
      k.with({ part: door }, () => F.mirror(k, [0.515, 0.6, 0.275], { col: 'roof', size: 0.95 }));
      // the blade in front of the intake carries the club's metal
      on.ribbon(k, 'left', [[0.45, 0.225], [-0.27, 0.225]], 0.03, { col: 'line', surf: 'satin', off: 0.005, filter: paint });
      // wing: neck, end plate
      k.with({ surf: 'plastic' }, () => { k.at(0.36, 0.8, -1.2, 0.35, 0, 0, () => k.box(0.03, 0.3, 0.09, 'roof', 0, 0, 0)); k.box(0.022, 0.13, 0.3, 'roof', 0.672, 0.925, -1.228); });
      F.exhaust(k, 0.085, 0.31, -1.31, 0.062, 0.12);
      for (const x of [0.2, 0.37]) k.with({ surf: 'plastic' }, () => k.box(0.022, 0.09, 0.2, COL.trim, x, 0.215, -1.25));
    });
    k.at(0, 0.95, -1.228, 0.12, 0, 0, () => k.box(1.325, 0.034, 0.26, 'roof', 0, 0, 0, 0.012));
    F.chip(k, on.hit('front', 0, 0.335), 0.08, 0.05, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.plate(k, on.hit('rear', 0, 0.44), { w: 0.26 });
    // louvres over the engine glass
    for (let i = 0; i < 4; i++) { const z = -0.62 - i * 0.092, w = 0.31 + i * 0.012, h = on.hit('top', 0, z); if (h) k.at(0, h.p[1] + 0.022, z, 0.3, 0, 0, () => k.box(w * 2, 0.018, 0.058, 'roof', 0, 0, 0, 0)); }
    F.skyBands(k, on, 0.64, 0.0, 0.3);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.26, 0.6, 0.06, 0.53], [0.02, 0.625, 0.3, 0.53]]);
  },
};
