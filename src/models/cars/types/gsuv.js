// The luxury 4x4 (Platinum Club): bolt upright and square, the flanks in two colours with a chrome line between
// them, chrome running boards and window frames, tall lantern lamps beside a chrome mouth, a glass roof in a chrome frame.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.475, -0.02, -0.485], LOW = 'paint2';
/** The colour of the lower flanks that goes with each club paint. */
const SECOND = { 0x1d2026: 0xb08a5a, 0xf4f1ea: 0x8f979e, 0x6e1f2c: 0xcdbb98, 0x1f3a5f: 0xaeb7bf, 0xd9b26a: 0x3a2c24, 0x2f4a3c: 0xc9b98f, 0x8a8f96: 0x23282f };      // front edge of the front door, B-pillar, rear edge of the rear door

export default {
  id: 'gsuv', deep: 2,
  L: 2.78, W: 1.44, r: 0.34, wr: 0.3, wrf: 0.28, ax: 0.892, axR: -0.902, yb: 0.92, sill: 0.33, top: 1.665,
  wx: 0.584, wxf: 0.594, rim: 'grand', hub: 0xdfe4e8,
  palette: (look) => ({ paint: look.color, paint2: SECOND[look.color] ?? 0xaeb7bf }),

  // ---- shape
  y0: { side: 0.33, front: 0.33, rear: 0.34 },
  plan: [[0, 1.352], [0.35, 1.35], [0.58, 1.336], [0.685, 1.282], [0.709, 1.15], [0.709, 0.9], [0.704, 0.5], [0.702, 0], [0.704, -0.5], [0.709, -0.9], [0.708, -1.17], [0.692, -1.275], [0.62, -1.332], [0.45, -1.344], [0.25, -1.348], [0, -1.35]],
  lid: [[-1.35, 1.0], [-0.4, 1.0], [0.1, 0.998], [0.55, 0.992], [0.9, 0.978], [1.2, 0.955], [1.345, 0.925]],
  crown: 0.012, humps: [],
  lidExtra: (x, z) => (z > 0.52 ? 0.02 * Math.max(0, 1 - (Math.abs(x) / 0.4) ** 6) * Math.min(1, (z - 0.52) * 5) : 0),      // the hood is a raised slab
  shoulder: { side: 0.026, front: 0.03, rear: 0.026 },
  inset: {
    side: [[0, 0.02], [0.13, 0.002], [0.5, 0.004], [0.62, 0], [0.8, 0.002], [1, 0.02]],
    front: [[0, 0.02], [0.2, 0], [0.4, 0], [0.44, 0.014], [0.9, 0.014], [1, 0.022]],
    rear: [[0, 0.02], [0.2, 0], [0.4, 0], [0.44, 0.012], [1, 0.016]],
  },
  flare: { w: 0.1, out: 0.015 },
  rows: [[0, 0, 0], [0.13, 0.24, 0.24], [0.5, 0.42, 0.42], [0.62, 0.86, 0.88], [1, 1, 1]],
  front: [0, 0.32, 0.36, 0.55], side: [0], rear: [0, 0.27, 0.52, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: DOOR[2] }],
  wellF: 0.262, wellR: 0.405, archSeg: 8, lip: 0.03, lipIn: 0.02,
  hood: { z0: 0.59, z1: 1.235, bow0: 0.035, bow1: 0.03, w0: 0.575, w1: 0.55, corner: 0.55 },
  tail: [0.6, 0.555],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.605], top: [0, 0.44], n: 2 },
      { name: 'pa', base: [0.555, 0.555], top: [0.505, 0.4], n: 1 },
      { name: 'wf', base: [0.642, 0.44], top: [0.592, 0.345], n: 2 },
      { name: 'pb', base: [0.658, 0.005], top: [0.608, 0.005], n: 1 },
      { name: 'wr', base: [0.658, -0.045], top: [0.608, -0.045], n: 2 },
      { name: 'pc', base: [0.657, -0.49], top: [0.607, -0.49], n: 1 },
      { name: 'wq', base: [0.656, -0.56], top: [0.606, -0.56], n: 2 },
      { name: 'pd', base: [0.643, -1.13], top: [0.593, -1.11], n: 1 },
      { name: 'rw', base: [0.565, -1.285], top: [0.515, -1.255], n: 2 },
      { name: 'end', base: [0, -1.305], top: [0, -1.275] },
    ],
    rows: [0, 0.09, 0.48, 0.86, 1], roof: [[-1.29, 1.645], [-1.0, 1.66], [-0.4, 1.665], [0.2, 1.66], [0.45, 1.64]], crown: 0.014, spine: [0.15, -0.95], bulge: 0.008, round: 0.036, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, chrome = { col: COL.chrome, surf: 'chrome' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.3) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1], part = door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
      if (c.wall === 0 && !c.arch) return { ...dark, part };
      return { col: c.wall === 0 || c.wall === 1 ? LOW : 'paint', part };
    }
    if (c.wall === 0) return dark;
    if (c.wall === 1) return chrome;                                          // bumpers
    if (c.wall === 2 && c.zone === 'front') return ax < 0.32 ? { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.chrome } : ax > 0.36 ? { col: COL.dark, surf: 'plastic', depth: 0.012, step: COL.dark } : { col: 'paint' };
    if (c.wall === 2 && ax > 0.52) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.r === 0 && !['ws', 'rw'].includes(c.name)) return { col: COL.chrome, surf: 'chrome', part };       // the waist
    if (glass && ['ws', 'wf', 'wr', 'wq', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    if (glass && (c.name === 'pb' || c.name === 'pc')) return { col: COL.dark, surf: 'plastic' };
    return { col: 'paint', part };
  },
  belt: 1.0,
  door: { hinge: [0.67, 0.483], open: 1.12, stand: [1.15, 0.06] },
  inside: { floor: 0.44, x: 0.62, z0: 0.5, z1: -0.51, seat: [0.29, 0.72, 0.08], rearSeat: -0.4, col: 0xe3d3b4, wheelAt: [0.29, 1.03, 0.28] },
  bay: { floor: 0.46, shelf: 0.82, x: 0.252, battery: [0.155, 0.845, 1.05], engine: [-0.05, 0.87] },
  pipe: [-0.34, 0.33, -1.36],
  damage: { hood: [0, 0.9], roof: [0.0, -1.18], deck: null, doors: 0.82, size: 0.9 },
  glints: [[0.5, 1.67, 0.2], [-0.5, 1.67, -0.6], [0.5, 1.67, -1.05], [0.6, 1.02, 1.0], [-0.6, 1.02, 0.8], [0.74, 0.86, -0.3], [-0.74, 0.86, 0.2], [0, 0.98, 1.28], [-0.4, 0.95, -1.35]],
  sway: 0.84, floorTail: true, foamSeed: 2, foamSide: [1.15, 1.53],
  smoke: { y: 0.98, z: 0.9 }, sump: 1.0,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
    shape.buildDoorInside(k, { card: 0xe3d3b4 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.5, 0.5], [0.74, 0.5], [0.74, 0.98], [0.5, 0.98]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.59, 0.66), 0.075, 0.05, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.465, 0.655), 0.17, 0.05, A, { depth: 0.024 }); F.chip(k, on.hit('rear', 0.59, 0.86), 0.08, 0.075, A, { depth: 0.018 });
      F.chip(k, on.hit('top', 0.7, 0.37), 0.075, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.28, 1.29, 0.17], left: [0.13, 1.29, 0.13], rear: null, foot: 1.03 }),
  // ---- fittings
  details(k, shape, on) {
    const paint = (t) => t.surf === 'paint';
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      // lantern lamps: a tall glass in a chrome frame, the indicator a bar under it
      const h = on.hit('front', 0.465, 0.79);
      k.onto(h.p, h.n, () => { k.with({ surf: 'chrome' }, () => k.puck(F.rrect(0.18, 0.19, 0.045, 2), 0.018, COL.chrome)); k.with({ surf: 'lens' }, () => k.puck(F.rrect(0.13, 0.14, 0.03, 2), 0.03, COL.head)); });
      F.chip(k, on.hit('front', 0.465, 0.655), 0.15, 0.036, COL.amber, { depth: 0.018 });
      F.chip(k, on.hit('rear', 0.59, 0.86), 0.06, 0.06, COL.amber, { depth: 0.012 }); F.chip(k, on.hit('rear', 0.59, 0.66), 0.06, 0.04, COL.white, { depth: 0.012 });
      // the chrome line where the two colours meet, over the doors; a vent behind the front wheel; running board
      for (const [a, b] of [[0.466, -0.011], [-0.029, -0.476]]) on.ribbon(k, 'left', [[a, 0.7], [b, 0.7]], 0.034, { col: COL.chrome, surf: 'chrome', off: 0.005 });
      k.with({ surf: 'chrome' }, () => k.box(0.13, 0.032, 0.92, COL.chrome, 0.668, 0.345, -0.005, 0.008));
      k.with({ surf: 'rubber' }, () => k.quad([0.727, 0.3665, -0.43], [0.632, 0.3665, -0.43], [0.632, 0.3665, 0.42], [0.727, 0.3665, 0.42], 0x24272c));
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.08, 0.8)); F.mirror(k, [0.556, 1.06, 0.385], { col: COL.chrome, size: 0.95 }); });
      F.handle(k, on.hit('left', -0.38, 0.8));
      F.exhaust(k, 0.34, 0.335, -1.3, 0.036, 0.1);
    });
    // the glass roof: two panes in a chrome frame
    k.at(0, shape.roof(0, -0.32) + 0.002, -0.32, 0.004, 0, 0, () => {
      k.with({ surf: 'chrome' }, () => k.box(0.8, 0.034, 1.16, COL.chrome, 0, 0, 0, 0.01));
      k.with({ surf: 'glass' }, () => { k.box(0.73, 0.012, 0.42, 0x1d3440, 0, 0.0185, 0.33); k.box(0.73, 0.012, 0.6, 0x1d3440, 0, 0.0185, -0.24); });
    });
    k.with({ surf: 'chrome' }, () => { const z = on.hit('front', 0, 0.95).p[2] - 0.006; for (const y of [0.925, 0.622]) k.box(0.7, 0.034, 0.05, COL.chrome, 0, y, z); k.mirror(() => k.box(0.034, 0.3, 0.05, COL.chrome, 0.333, 0.773, z - 0.004)); });
    F.slats(k, -0.3, 0.3, [0.695, 0.773, 0.851], (x) => on.hit('front', x, 0.76).p[2] + 0.014, { n: 2, h: 0.036, col: COL.chrome });
    k.with({ surf: 'chrome' }, () => k.at(0, 1.0, 1.262, -0.1, 0, 0, () => k.box(0.05, 0.03, 0.08, COL.chrome, 0, 0, 0, 0.008)));
    F.plate(k, on.hit('front', 0, 0.55)); F.plate(k, on.hit('rear', 0, 0.72), { w: 0.28 });
    on.ribbon(k, 'rear', [[-0.36, 0.83], [0.36, 0.83]], 0.04, { col: COL.chrome, surf: 'chrome', off: 0.006, filter: paint });
    F.skyBands(k, on, 0.58, 0.42, 0.4);
    F.wipers(k, (u, v) => on.hit('front', u, v), [[-0.4, 1.035, -0.04, 1.08], [0.06, 1.035, 0.42, 1.08]]);
  },
};
