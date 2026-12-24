// The muscle car: a long flat hood with a scoop, a low cabin set far back whose roof runs down to the tail in one line, wide
// hips over fat rear tyres, a grille across the whole nose with four round lamps in it, twin stripes, side pipes, a ducktail.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.29, -0.355];

export default {
  id: 'muscle',
  L: 2.8, W: 1.42, r: 0.3, wr: 0.28, rf: 0.28, wrf: 0.26, ax: 0.94, axR: -0.9, yb: 0.58, sill: 0.2, top: 1.11,
  wx: 0.585, wxf: 0.588, rim: 'five', hub: 0x9aa5ad,
  palette: (look) => ({ paint: look.color, stripe: 0x23272d }),      // black stripes: the sports car's are cream

  // ---- shape
  y0: { side: 0.2, front: 0.19, rear: 0.23 },
  plan: [[0, 1.374], [0.3, 1.373], [0.56, 1.362], [0.664, 1.316], [0.696, 1.21], [0.704, 0.94], [0.69, 0.5], [0.678, 0.1], [0.692, -0.4], [0.716, -0.86], [0.716, -1.05], [0.7, -1.24], [0.65, -1.325], [0.5, -1.35], [0.25, -1.357], [0, -1.358]],
  lid: [[-1.36, 0.735], [-1.24, 0.712], [-1.05, 0.7], [-0.7, 0.695], [-0.3, 0.672], [0.1, 0.662], [0.5, 0.662], [0.9, 0.652], [1.2, 0.632], [1.37, 0.585]],
  crown: 0.022, humps: [{ z: 0.94, w: 0.6, h: 0.03, from: 0.5, to: 0.9 }, { z: -0.84, w: 0.62, h: 0.062, from: 0.55, to: 0.92 }],
  shoulder: { side: 0.03, front: 0.026, rear: 0.022 },
  inset: {
    side: [[0, 0.04], [0.14, 0.016], [0.42, 0.014], [0.74, 0], [0.8, 0.004], [1, 0.04]],
    front: [[0, 0.03], [0.24, 0.0], [0.3, 0.012], [0.9, 0.004], [1, 0.012]],
    rear: [[0, 0.03], [0.24, 0.0], [0.3, 0.01], [0.9, 0.0], [1, 0.006]],
  },
  flare: { w: 0.1, out: 0.012 },
  rows: [[0, 0, 0], [0.16, 0.26, 0.24], [0.42, 0.36, 0.42], [0.76, 0.86, 0.78], [1, 1, 1]],
  front: [0, 0.16, 0.32, 0.6], side: [0.0, -0.4], rear: [0, 0.2, 0.4, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.305, wellR: 0.415, archSeg: 8, lip: 0.026,
  hood: { z0: 0.275, z1: 1.2, bow0: 0.08, bow1: 0.03, w0: 0.53, w1: 0.53, corner: 0.58, gutter: 0.02 },
  trunk: { z0: -1.25, z1: -1.16, bow0: -0.015, bow1: -0.03, w0: 0.56, w1: 0.56, corner: 0.6 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.27], top: [0, -0.12], n: 3 },
      { name: 'pa', base: [0.485, 0.18], top: [0.375, -0.175], n: 1 },
      { name: 'wf', base: [0.555, 0.09], top: [0.432, -0.225], n: 2 },
      { name: 'pb', base: [0.575, -0.335], top: [0.45, -0.375], n: 1 },
      { name: 'wr', base: [0.575, -0.39], top: [0.45, -0.415], n: 2 },
      { name: 'pc', base: [0.555, -0.72], top: [0.432, -0.53], n: 2 },
      { name: 'rw', base: [0.45, -1.08], top: [0.37, -0.6], n: 3 },
      { name: 'end', base: [0, -1.14], top: [0, -0.645] },
    ],
    rows: [0, 0.09, 0.5, 0.92, 1], roof: [[-0.66, 1.062], [-0.5, 1.093], [-0.33, 1.11], [-0.12, 1.08]], crown: 0.026, spine: [-0.26, -0.5], bulge: 0.02, round: 0.03, roofRows: [0.12, 0.5, 1],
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
    if (c.wall === 0) return { col: COL.chrome, surf: 'chrome' };                                        // chrome bumpers
    if (c.wall === 2 && ax < 0.6) return c.zone === 'front' ? { col: COL.dark, surf: 'matte', depth: 0.045, step: COL.dark } : { col: COL.dark, surf: 'plastic', depth: 0.018, step: COL.dark };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'pb' && c.r < 3) return { col: COL.dark, surf: 'plastic' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.01, part, step: COL.dark };
    return { col: 'paint', part };
  },
  belt: 0.665,
  door: { hinge: [0.65, 0.298], open: 1.05, stand: [1.14, -0.22] },
  inside: { floor: 0.25, x: 0.58, z0: 0.29, z1: -0.5, seat: [0.265, 0.4, -0.19], rearSeat: null, col: 0x7d3328, wheelAt: [0.265, 0.68, 0.0] },
  bay: { floor: 0.29, shelf: 0.618, x: 0.292, slope: true, battery: [0.18, 0.632, 1.02], engine: [-0.04, 0.76] },
  pipe: [0.68, 0.17, -0.5],
  damage: { hood: [0, 0.66], roof: [0, -0.36], deck: null, doors: 0.48, size: 0.8, rustIn: 0.4 },
  glints: [[0.38, 1.1, -0.2], [-0.38, 1.1, -0.5], [0.1, 1.14, -0.35], [0.6, 0.72, 0.95], [-0.6, 0.72, 0.8], [0.62, 0.78, -0.9], [-0.7, 0.55, 0.1], [0.7, 0.55, -0.2], [0, 0.66, 1.3], [-0.4, 0.78, -1.25]],
  stripeAt: [0.05, 0.2],      // under the stripes of its own
  smoke: { y: 0.7, z: 0.8 }, sump: 1.04,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    this.scoop(k, shape);      // part of the shell: stripes, foam and scratches run over it
    shape.buildPanel(k, this.trunk, { nx: 4, nz: 1 });
    shape.buildDoorInside(k, { card: 0x7d3328 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => { for (const x of [0.3, 0.39, 0.48]) F.chip(k, on.hit('rear', x, 0.53), 0.078, 0.112, 0xff4a3d, { depth: 0.022 }); }),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.56, 0.53), 0.055, 0.075, 0xffffff, { depth: 0.022 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.46, 0.385), 0.13, 0.05, A, { depth: 0.016 }); F.chip(k, on.hit('rear', 0.46, 0.4), 0.13, 0.05, A, { depth: 0.016 });
      F.chip(k, on.hit('top', 0.655, 0.06), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.24, 0.9, 0.15], left: [-0.16, 0.9, 0.12], rear: null, foot: 0.63, squash: 0.66 }),
  // ---- fittings
  details(k, shape, on) {
    const paint = (t) => t.surf === 'paint', stripe = { col: 'stripe', off: 0.004, filter: paint, face: 0.35 };
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.roundLamp(k, on.hit('front', 0.5, 0.505), 0.062, { depth: 0.045 }); F.disc(k, on.hit('front', 0.355, 0.505), 0.05, COL.head, 0.052);
      F.chip(k, on.hit('front', 0.46, 0.385), 0.11, 0.035, COL.amber, { depth: 0.01 });
      for (const x of [0.3, 0.39, 0.48]) bar(k, on.hit('rear', x, 0.53), 0.066, 0.1, COL.tail);      // three upright lamps a side
      bar(k, on.hit('rear', 0.56, 0.53), 0.045, 0.065, COL.white);
      F.chip(k, on.hit('rear', 0.46, 0.4), 0.11, 0.035, COL.amber, { depth: 0.01 });
      on.decal(k, 'top', [[0.05, -1.4], [0.2, -1.4], [0.2, 1.4], [0.05, 1.4]], stripe);
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.25, 0.56)); F.mirror(k, [0.565, 0.7, 0.06], { size: 0.95 }); });
      // side pipe under the door
      k.with({ surf: 'chrome' }, () => k.lathe([[0.024, -0.4], [0.04, -0.37], [0.04, 0.34]].reverse().map(([a, b]) => [a, -b]), COL.chrome, 0.662, 0.2, -0.02, 'z', 7));
    });
    F.slats(k, -0.28, 0.28, [0.48, 0.535], (x) => on.hit('front', x, 0.5).p[2] + 0.014, { n: 2, h: 0.022 });
    F.plate(k, on.hit('front', 0, 0.3), { w: 0.28, ht: 0.075 });
    F.plate(k, on.hit('rear', 0, 0.535), { w: 0.28 });
    // ducktail
    k.at(0, 0.755, -1.315, 0.3, 0, 0, () => k.box(1.24, 0.035, 0.13, 'paint', 0, 0, 0, 0.012));
    const band = (poly) => on.decal(k, 'top', poly, { col: COL.streak, surf: 'glass', off: 0.004, face: 0.1, filter: (t) => t.surf === 'glass' });
    band([[-0.35, 0.25], [-0.24, 0.25], [-0.11, -0.15], [-0.19, -0.15]]); band([[-0.18, 0.26], [-0.14, 0.26], [-0.03, -0.15], [-0.065, -0.15]]);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.33, 0.21, 0.0, 0.165], [0.06, 0.24, 0.37, 0.16]]);
  },
  /** The scoop on the hood: a low wedge, open to the front, in body colour. */
  scoop(k, shape) {
    const z0 = 0.46, z1 = 0.92, h = 0.085, w = 0.22, y = (x, z) => shape.lid(x, z);
    k.with({ part: 'hood' }, () => {
      const top = (x, t) => [x * lerpW(t), y(x, z0 + (z1 - z0) * t) + 0.004 + h * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2), z0 + (z1 - z0) * t], N = 3;
      const X = [-w, 0, w];
      for (let i = 0; i < N; i++) for (let j = 0; j + 1 < X.length; j++) k.quad(top(X[j], i / N), top(X[j], (i + 1) / N), top(X[j + 1], (i + 1) / N), top(X[j + 1], i / N), 'paint');
      k.mirror(() => {
        for (let i = 0; i < N; i++) {      // side, leaning out to its foot
          const a = top(w, i / N), b = top(w, (i + 1) / N), f = (p) => [p[0] + 0.03, y(p[0] + 0.03, p[2]) - 0.004, p[2]];
          k.quad(f(a), a, b, f(b), 'paint');
        }
      });
      const a = top(-w, 1), b = top(w, 1), low = (p) => [p[0], y(p[0], z1) - 0.004, z1];
      k.with({ surf: 'matte' }, () => k.quad(low(a), low(b), b, a, COL.dark));
      k.with({ surf: 'paint' }, () => { k.mirror(() => k.quad([w, low(b)[1], z1], [w + 0.03, y(w + 0.03, z1) - 0.004, z1], b, b, 'paint')); });
    });
  },
};
/** A square lens with sharp corners. */
function bar(k, h, w, ht, col) { k.onto(h.p, h.n, () => k.with({ surf: 'lens' }, () => k.puck([[-w / 2, -ht / 2], [w / 2, -ht / 2], [w / 2, ht / 2], [-w / 2, ht / 2]], 0.014, col, { z: -0.004 }))); }
const lerpW = (t) => 0.86 + 0.14 * t;
