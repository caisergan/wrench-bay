// The work truck: big wheels, a short upright cab, a square nose behind a steel bumper and bar, dark arch trims, and behind
// the cab a real open bed with a ribbed floor and a tailgate. Amber light bar on the roof.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.485, -0.125], GAP = -0.29;      // front and rear edge of the door, the gap between cab and bed
const STEEL = 0xaeb6bc;

export default {
  id: 'pickup',
  L: 2.76, W: 1.32, r: 0.33, wr: 0.28, ax: 0.9, axR: -0.86, yb: 0.8, sill: 0.32, top: 1.47,
  wx: 0.59, wxf: 0.59, rim: 'five', hub: 0xaab2b8,
  palette: (look) => ({ paint: look.color, wing: COL.trim }),

  // ---- shape
  y0: { side: 0.32, front: 0.3, rear: 0.33 },
  plan: [[0, 1.352], [0.35, 1.343], [0.57, 1.31], [0.68, 1.23], [0.708, 1.1], [0.711, 0.9], [0.703, 0.5], [0.697, 0], [0.703, -0.45], [0.711, -0.86], [0.71, -1.12], [0.7, -1.255], [0.66, -1.325], [0.5, -1.35], [0.25, -1.356], [0, -1.357]],
  lid: [[-1.385, 0.872], [-0.4, 0.872], [0.1, 0.862], [0.5, 0.85], [0.9, 0.832], [1.17, 0.806], [1.35, 0.735]],
  crown: 0.024, humps: [{ z: 0.9, w: 0.48, h: 0.012 }],
  lidExtra: (x, z) => (z > 0.5 ? 0.014 * Math.max(0, 1 - (Math.abs(x) / 0.34) ** 6) * Math.min(1, (z - 0.5) * 5) : 0),      // power dome
  shoulder: { side: 0.036, front: 0.042, rear: 0.03 },
  inset: {
    side: [[0, 0.03], [0.14, 0.012], [0.42, 0.004], [0.76, 0], [0.8, 0.005], [1, 0.022]],
    front: [[0, -0.012], [0.32, -0.012], [0.34, 0.012], [0.9, 0.012], [1, 0.03]],
    rear: [[0, 0.01], [0.28, 0.004], [0.31, 0.012], [1, 0.016]],
  },
  flare: { w: 0.12, out: 0.016 },
  rows: [[0, 0, 0], [0.14, 0.31, 0.27], [0.42, 0.38, 0.34], [0.76, 0.92, 0.94], [1, 1, 1]],
  front: [0, 0.18, 0.35, 0.56], side: [0.2, -0.345], rear: [0, 0.27, 0.53, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: GAP }],
  wellF: 0.274, wellR: 0.42, archSeg: 7, lip: 0.03, lipIn: 0.02,
  hood: { z0: 0.52, z1: 1.17, bow0: 0.07, bow1: 0.05, w0: 0.57, w1: 0.52, corner: 0.55 },
  trunk: { z0: -1.288, z1: -0.33, bow0: 0, bow1: 0, w0: 0.6, w1: 0.6, corner: 0.62, bed: 0.56 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.545], top: [0, 0.25], n: 3 },
      { name: 'pa', base: [0.53, 0.465], top: [0.44, 0.195], n: 1 },
      { name: 'wf', base: [0.607, 0.38], top: [0.507, 0.135], n: 2 },
      { name: 'pb', base: [0.628, -0.1], top: [0.528, -0.095], n: 1 },
      { name: 'pc', base: [0.622, -0.165], top: [0.522, -0.145], n: 2 },
      { name: 'rw', base: [0.5, -0.26], top: [0.415, -0.215], n: 3 },
      { name: 'end', base: [0, -0.272], top: [0, -0.23] },
    ],
    rows: [0, 0.09, 0.5, 0.89, 1], roof: [[-0.24, 1.428], [-0.08, 1.462], [0.06, 1.47], [0.25, 1.43]], crown: 0.028, spine: [0.08, -0.06], bulge: 0.018, round: 0.036, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return dark;
    if (c.ring === 1 && c.z < -0.345) return dark;                                                // caps on the rails of the bed
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return c.seam === 'c' ? { col: COL.dark, surf: 'matte' } : { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return { col: STEEL, surf: 'satin' };                                           // steel bumpers
    if (c.wall === 1) return { col: COL.dark, surf: 'matte' };
    if (c.wall === 2 && c.zone === 'front') return ax > 0.35 ? { col: 0x59656d, surf: 'chrome', depth: 0.018, step: COL.dark } : { col: COL.dark, surf: 'matte', depth: 0.035, step: COL.dark };
    if (c.wall === 2 && ax > 0.53) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'paint', part };
  },
  belt: 0.86,
  door: { hinge: [0.66, 0.493], open: 1.12, stand: [1.12, 0.08] },
  inside: { floor: 0.4, x: 0.6, z0: 0.5, z1: -0.21, seat: [0.28, 0.61, 0.1], rearSeat: null, col: 0x6b5a48, wheelAt: [0.28, 0.9, 0.27] },
  bay: { floor: 0.42, shelf: 0.735, x: 0.264, battery: [0.155, 0.762, 1.03], engine: [-0.05, 0.84] },
  pipe: [-0.42, 0.28, -1.35],
  damage: { hood: [0, 0.86], roof: [0.0, -0.06], deck: null, doors: 0.66, size: 0.95, rustOut: 0.075 },
  glints: [[0.42, 1.45, 0.05], [-0.42, 1.45, -0.05], [0.55, 0.9, 1.0], [-0.55, 0.9, 0.8], [0.64, 0.92, -1.1], [-0.64, 0.92, -0.7], [-0.75, 0.7, 0.2], [0.75, 0.7, 0.1], [0, 0.82, 1.3], [-0.3, 0.8, -1.4]],
  foamOn: [[0.42, 0.03, 0.21, 0.09]],      // the light bar
  smoke: { y: 0.84, z: 0.88 }, sump: 1.0,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    shape.buildBed(k);
    shape.buildDoorInside(k, { card: 0x6b5a48 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.5, 0.5], [0.72, 0.5], [0.72, 0.66], [0.5, 0.66]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.6, 0.555), 0.075, 0.055, 0xffffff, { depth: 0.018 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.595, 0.605), 0.06, 0.12, A, { depth: 0.018 }); F.chip(k, on.hit('rear', 0.6, 0.72), 0.085, 0.07, A, { depth: 0.018 });
      F.chip(k, on.hit('top', 0.69, 0.335), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.27, 1.14, 0.17], left: [0.1, 1.14, 0.13], rear: [0.27, 1.14, 0.16], foot: 0.88 }),
  // ---- fittings
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      for (const [z, r, R] of [[this.ax, this.r, 0.3835], [this.axR, this.r, 0.3835]]) F.archTrim(k, on, z, r, R, 0.052, { zMax: 1.288 });
      F.roundLamp(k, on.hit('front', 0.455, 0.605), 0.078, { depth: 0.026 });
      F.chip(k, on.hit('front', 0.595, 0.605), 0.045, 0.105, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.6, 0.72), 0.07, 0.055, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.6, 0.555), 0.06, 0.04, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.03, 0.735), { col: COL.trim, surf: 'plastic' }); F.mirror(k, [0.578, 0.905, 0.335], { col: 'wing', size: 1 }); });
      // step bar under the door
      k.with({ surf: 'satin' }, () => { k.tube([[0.6, 0.345, 0.43], [0.675, 0.315, 0.38], [0.675, 0.315, -0.34], [0.6, 0.345, -0.39]], 0.024, STEEL, 5); });
      // tailgate seams
      on.ribbon(k, 'rear', [[0.515, 0.5], [0.515, 0.86]], 0.012, { col: SEAM, surf: 'matte', off: 0.004 });
      // bar in front of the grille
      k.with({ surf: 'satin' }, () => k.tube([[0.24, 0.42, 1.385], [0.24, 0.66, 1.388], [0.2, 0.7, 1.386], [0, 0.7, 1.388]].map(([x, y, z]) => [x, y, z - 0.028]), 0.022, STEEL, 5));
    });
    F.slats(k, -0.35, 0.35, [0.54, 0.605, 0.67], (x) => on.hit('front', x, 0.6).p[2] + 0.012, { n: 2, h: 0.026, col: 0x7b848b, surf: 'satin' });
    F.plate(k, on.hit('front', 0, 0.365));
    F.plate(k, on.hit('rear', 0, 0.385));
    on.decal(k, 'rear', [[-0.42, 0.55], [0.42, 0.55], [0.42, 0.7], [-0.42, 0.7]], { col: role('paint', 0.82), off: 0.004, max: -1.28 });        // pressed panel of the tailgate
    F.chip(k, on.hit('rear', 0, 0.775), 0.2, 0.045, COL.trim, { surf: 'plastic', r: 0.3, depth: 0.008 });                                          // and its handle
    F.exhaust(k, -0.42, 0.28, -1.29);
    // light bar
    const y = shape.roof(0, 0.12);
    k.with({ surf: 'plastic' }, () => { k.box(0.78, 0.05, 0.1, COL.trim, 0, y + 0.002, 0.12); });
    k.with({ surf: 'lens' }, () => { for (const x of [-0.27, -0.09, 0.09, 0.27]) k.box(0.15, 0.045, 0.085, COL.amber, x, y + 0.047, 0.12, 0.014); });
    F.skyBands(k, on, 0.52, 0.24);
    const glass = (u, v) => on.hit('top', u, v);
    F.wipers(k, glass, [[-0.36, 0.49, -0.02, 0.435], [0.08, 0.515, 0.4, 0.435]]);
  },
};
