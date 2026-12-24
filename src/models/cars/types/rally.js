// The rally car: a short square hatch on box flares, set high on white wheels. Black hood with four spot lamps on it, white
// roof with an air scoop and the start number, a wing on posts over the tail, slashes along the flanks, yellow mud flaps.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.43, -0.3], CREAM = 0xf2e8d5, WHITE = 0xf5f3ee, NAVY = 0x27477f, YELLOW = 0xf6c02c, INK = 0x20252b;

export default {
  id: 'rally',
  L: 2.52, W: 1.38, r: 0.29, wr: 0.27, ax: 0.82, axR: -0.82, yb: 0.68, sill: 0.28, top: 1.35,
  wx: 0.585, wxf: 0.585, rim: 'five', hub: 0xf0eee8,
  palette: (look) => ({ paint: look.color, roof: look.color === CREAM ? NAVY : WHITE, paint2: 0x24282e, sign: look.color === CREAM ? WHITE : INK, wing: 0x23272d }),      // a cream car wears navy

  // ---- shape
  y0: { side: 0.28, front: 0.25, rear: 0.28 },
  plan: [[0, 1.276], [0.3, 1.27], [0.52, 1.246], [0.63, 1.185], [0.672, 1.07], [0.674, 0.82], [0.666, 0.45], [0.662, 0], [0.666, -0.45], [0.674, -0.82], [0.671, -1.05], [0.642, -1.18], [0.55, -1.242], [0.3, -1.264], [0, -1.268]],
  lid: [[-1.27, 0.8], [-0.9, 0.805], [-0.4, 0.795], [0.1, 0.785], [0.47, 0.775], [0.8, 0.755], [1.05, 0.722], [1.24, 0.65]],
  crown: 0.024, humps: [],
  shoulder: { side: 0.028, front: 0.034, rear: 0.028 },
  inset: {
    side: [[0, 0.03], [0.14, 0.008], [0.42, 0.004], [0.76, 0], [0.8, 0.006], [1, 0.03]],
    front: [[0, 0.03], [0.24, 0], [0.5, 0.0], [0.54, 0.012], [1, 0.045]],
    rear: [[0, 0.03], [0.2, 0.0], [0.4, 0], [0.45, 0.012], [1, 0.03]],
  },
  flare: { w: 0.075, out: 0.046 },
  rows: [[0, 0, 0], [0.16, 0.24, 0.22], [0.42, 0.5, 0.46], [0.76, 0.86, 0.9], [1, 1, 1]],
  front: [0, 0.17, 0.34, 0.54], side: [0.05], rear: [0, 0.2, 0.4, 0.55],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.294, wellR: 0.42, archSeg: 8, lip: 0.045,
  hood: { z0: 0.47, z1: 1.09, bow0: 0.075, bow1: 0.065, w0: 0.53, w1: 0.48, corner: 0.5 },
  tail: [0.56, 0.5],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.49], top: [0, 0.05], n: 3 },
      { name: 'pa', base: [0.5, 0.41], top: [0.42, 0.0], n: 1 },
      { name: 'wf', base: [0.57, 0.32], top: [0.482, -0.055], n: 2 },
      { name: 'pb', base: [0.598, -0.275], top: [0.512, -0.29], n: 1 },
      { name: 'wr', base: [0.598, -0.33], top: [0.512, -0.34], n: 2 },
      { name: 'pc', base: [0.592, -0.68], top: [0.505, -0.66], n: 2 },
      { name: 'rw', base: [0.505, -1.11], top: [0.425, -0.92], n: 3 },
      { name: 'end', base: [0, -1.18], top: [0, -0.975] },
    ],
    rows: [0, 0.09, 0.5, 0.88, 1], roof: [[-1.0, 1.298], [-0.75, 1.332], [-0.4, 1.35], [-0.12, 1.34], [0.06, 1.305]], crown: 0.026, spine: [-0.12, -0.75], bulge: 0.018, round: 0.036, roofRows: [0.12, 0.5, 1],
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
    if (c.wall === 0) return c.zone === 'front' && ax < 0.34 ? { col: 0xaeb6bc, surf: 'satin' } : dark;      // sump guard
    if (c.zone === 'front') {
      if (c.wall === 1 && ax < 0.34) return { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.dark };
      if (c.wall === 2) return { col: COL.dark, surf: 'plastic', depth: 0.018, step: COL.dark };
    } else if (c.wall === 2 && ax > 0.4) return { col: COL.tail, surf: 'lens', depth: 0.01, step: COL.tailD };
    return { col: 'paint' };
  },
  cab(c) {
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.roof >= 0 || c.round || c.r === 3) return { col: 'roof', part: c.r === 3 ? part : 'body' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    if (glass && c.name === 'pb') return { col: COL.dark, surf: 'plastic' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'paint', part };
  },
  belt: 0.785,
  door: { hinge: [0.63, 0.438], open: 1.12, stand: [1.12, -0.05] },
  inside: { floor: 0.35, x: 0.575, z0: 0.45, z1: -0.42, seat: [0.265, 0.54, 0.0], rearSeat: null, col: 0xc23b2e, wheelAt: [0.265, 0.83, 0.19] },
  bay: { floor: 0.38, shelf: 0.645, x: 0.282, battery: [0.18, 0.672, 0.94], engine: [-0.04, 0.75] },
  pipe: [-0.36, 0.3, -1.29],
  damage: { hood: [0, 0.77], roof: [0, -0.42], deck: null, doors: 0.6, size: 0.85, roofCol: 'roof', lift: 0.009, rustFace: 0.6 },
  glints: [[0.42, 1.33, -0.1], [-0.42, 1.33, -0.7], [0.1, 1.38, -0.5], [0.52, 0.8, 0.9], [-0.52, 0.8, 0.7], [0.4, 1.5, -1.0], [-0.7, 0.65, 0.2], [0.7, 0.65, -0.1], [0, 0.76, 1.2], [-0.4, 0.84, -1.2]],
  sway: 0.95, foamOn: [[0.56, -1.12, -0.9, 0.012]],      // the wing
  smoke: { y: 0.76, z: 0.8 }, sump: 0.92,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3, tag: () => ({ col: 'paint2' }) });
    shape.buildDoorInside(k, { card: 0x30353c });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[0.38, 0.45], [0.72, 0.45], [0.72, 0.78], [0.38, 0.78]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.44, 0.59), 0.06, 0.08, 0xffffff, { depth: 0.014 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.56, 0.565), 0.06, 0.1, A, { depth: 0.016 }); F.chip(k, on.hit('rear', 0.565, 0.61), 0.075, 0.095, A, { depth: 0.014 });
      F.chip(k, on.hit('top', 0.655, 0.285), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.25, 1.05, 0.16], left: [0.02, 1.05, 0.13], rear: null, foot: 0.8 }),
  // ---- fittings
  details(k, shape, on) {
    const skin = (t) => t.surf === 'paint' && !t.lay;
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      F.chip(k, on.hit('front', 0.435, 0.565), 0.17, 0.1, COL.head, { depth: 0.012, r: 0.2 });      // square lamps in the black band
      F.chip(k, on.hit('front', 0.56, 0.565), 0.05, 0.085, COL.amber, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.44, 0.59), 0.05, 0.07, COL.white, { depth: 0.012 }); F.chip(k, on.hit('rear', 0.565, 0.61), 0.055, 0.08, COL.amber, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.2, 0.7), { col: COL.trim, surf: 'plastic' }); F.mirror(k, [0.552, 0.825, 0.285], { col: 'wing', size: 1 }); });
      // mud flaps behind the wheels
      k.with({ surf: 'satin' }, () => { for (const [z, h] of [[this.ax - 0.372, 0.21], [this.axR - 0.372, 0.165]]) k.box(0.2, h, 0.018, YELLOW, 0.585, 0.325 - h / 2, z, 0.004); });
      // spot lamps on the hood, wing posts
      k.with({ part: 'hood' }, () => { for (const x of [0.115, 0.335]) this.spot(k, x, shape.lid(x, 1.03) + 0.068, 1.045); });
      k.with({ surf: 'plastic' }, () => { k.box(0.035, 0.17, 0.09, 'wing', 0.36, 1.37, -0.95); k.box(0.022, 0.12, 0.27, YELLOW, 0.59, 1.445, -1.0); });
    });
    k.with({ part: 'hood', surf: 'plastic' }, () => k.box(0.8, 0.026, 0.05, COL.trim, 0, shape.lid(0.2, 1.01) + 0.014, 1.0));
    k.at(0, 1.46, -1.0, 0.09, 0, 0, () => k.box(1.16, 0.034, 0.24, 'wing', 0, 0, 0, 0.012));
    // livery: a white and a yellow slash on each flank, the number on doors and roof
    for (const [dir, f] of [['left', -1], ['right', 1]]) {
      const slash = (z, w, col) => on.decal(k, dir, [[z, 0.33], [z - w, 0.33], [z - w - 0.2, 0.745], [z - 0.2, 0.745]], { col, off: 0.005, filter: skin, face: 0.4 });
      slash(-0.17, 0.1, YELLOW); slash(-0.285, 0.17, 'roof');
      on.decal(k, dir, Array.from({ length: 11 }, (_, i) => [0.2 + Math.cos(i * 0.5712) * 0.125, 0.555 + Math.sin(i * 0.5712) * 0.125]), { col: WHITE, off: 0.0085, filter: skin });
      four(k, on, dir, 0.2, 0.555, 0.19, [f, 0], [0, 1], { col: INK, filter: skin });
    }
    four(k, on, 'top', 0, -0.56, 0.42, [1, 0], [0, -1], { col: 'sign', off: 0.005, filter: skin, min: 1.2 });
    // scoop on the roof, open to the front
    const y = shape.roof(0, -0.12);
    k.at(0, y, -0.14, 0.03, 0, 0, () => {
      k.with({ surf: 'plastic' }, () => k.box(0.3, 0.075, 0.2, 'wing', 0, 0.02, 0, 0.018));
      k.with({ surf: 'matte' }, () => k.quad([-0.115, 0.004, 0.1045], [0.115, 0.004, 0.1045], [0.115, 0.044, 0.1045], [-0.115, 0.044, 0.1045], 0x0f1114));
    });
    F.slats(k, -0.31, 0.31, [0.456], (x) => on.hit('front', x, 0.45).p[2] + 0.014, { n: 2, h: 0.022, col: 0x4a525b, surf: 'plastic' });
    F.chip(k, on.hit('front', 0, 0.565), 0.1, 0.04, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.plate(k, on.hit('front', 0, 0.383), { w: 0.26, ht: 0.066 });
    F.plate(k, on.hit('rear', 0, 0.6), { w: 0.28 });
    F.exhaust(k, -0.36, 0.3, -1.22, 0.04, 0.11);
    F.skyBands(k, on, 0.47, 0.03, 0.35);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.35, 0.43, -0.02, 0.385], [0.08, 0.455, 0.39, 0.385]]);
  },
  /** One spot lamp on its foot, looking forward. */
  spot(k, x, y, z) {
    k.at(x, y, z, 0.0, 0, 0, () => {
      k.with({ surf: 'plastic' }, () => { k.lathe([[0.03, -0.075], [0.066, -0.03], [0.07, 0.012]], COL.trim, 0, 0, 0, 'z', 10); k.box(0.03, 0.05, 0.03, COL.trim, 0, -0.06, -0.03); });
      k.with({ surf: 'lens' }, () => k.lathe([[0.07, 0.012], [0.05, 0.022], [0, 0.028]], COL.head, 0, 0, 0, 'z', 10));
    });
  },
};

/** The start number, a 4. u, v: centre; right and up: where the figure's own directions point in the plane of `dir`. */
function four(k, on, dir, u, v, s, [ax, ay], [bx, by], o) {
  const at = ([a, b]) => [u + (a * ax + b * bx) * s, v + (a * ay + b * by) * s];
  for (const q of [[[0.06, -0.45], [0.24, -0.45], [0.24, 0.45], [0.06, 0.45]], [[-0.32, -0.2], [0.06, -0.2], [0.06, -0.04], [-0.32, -0.04]], [[0.24, -0.2], [0.36, -0.2], [0.36, -0.04], [0.24, -0.04]], [[-0.32, -0.04], [-0.13, -0.04], [0.06, 0.24], [0.06, 0.45]]]) on.decal(k, dir, q.map(at), { off: 0.0125, ...o });
}
