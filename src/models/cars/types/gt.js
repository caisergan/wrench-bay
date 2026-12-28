// Gran Corsa: the grand tourer of the sixties. A nose that is half the car, lamps under glass on the fenders, an oval mouth,
// a small teardrop cabin far back between round haunches, a tail cut off short, wire wheels.
//   wreck     a barn find: straw, a cat's paw prints over the hood, the ghost of a start number, a lamp cover taped, a yellow hood from another car
//   patched   nose in grey primer, haunches in red
//   painted   one fresh colour on plain steel wheels
//   show      cream nose, start number 11 on hood and doors, wire wheels, chrome gills
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
const { COL, GLASS } = F;

const DOOR = [0.13, -0.45], CREAM = 0xf2e8d5, NAVY = 0x2b3a55;
const round = (u, v, a, b = a, n = 14) => F.ngon(1, n).map(([x, y]) => [u + x * a, v + y * b]);

export default {
  id: 'gt',
  L: 2.74, W: 1.36, r: 0.27, wr: 0.25, ax: 0.87, axR: -0.86, yb: 0.5, sill: 0.18, top: 1.07,
  wx: 0.594, wxf: 0.592, rim: 'wire', hub: 0xd9dee2,
  palette: (look, stage = 3, bare = false) => {
    const pale = look.color === CREAM, second = pale ? NAVY : CREAM;
    return {
      paint: look.color, 'paint:hood': bare ? (stage === 1 ? K.PRIMER : 0xc7a04a) : look.color, 'paint:tail': bare && stage === 1 ? K.OXIDE : look.color, 'paint:doorR': bare && stage === 1 ? K.PRIMER : look.color,
      paint2: stage === 3 ? second : stage === 0 ? 0xc4baa4 : bare ? K.PRIMER : look.color, sign: pale ? NAVY : 0xfaf4e6, ink: pale ? 0xfaf4e6 : 0x20262e,
    };
  },
  restore: {
    wear: [0.9, 0.2, 0, 0],
    wheels: [{ rim: 'wire', hub: 0x8a6a4c, odd: { 1: { rim: 'bare', hub: 0xb98f38 }, 2: { rim: 'bare', hub: K.RUSTY } } }, { rim: 'bare', hub: 0x4a4f55 }, { rim: 'steel', hub: 0x9aa3ab }, null],
  },

  // ---- shape
  y0: { side: 0.18, front: 0.18, rear: 0.21 },
  plan: [[0, 1.352], [0.2, 1.338], [0.4, 1.297], [0.57, 1.237], [0.668, 1.17], [0.704, 1.02], [0.711, 0.87], [0.69, 0.48], [0.664, 0.05], [0.69, -0.42], [0.714, -0.86], [0.708, -1.03], [0.675, -1.19], [0.58, -1.275], [0.34, -1.315], [0, -1.325]],
  lid: [[-1.33, 0.615], [-1.15, 0.63], [-0.86, 0.615], [-0.45, 0.58], [0.0, 0.57], [0.4, 0.57], [0.8, 0.545], [1.08, 0.49], [1.33, 0.4]],
  crown: 0.016, humps: [{ z: 0.86, w: 0.58, h: 0.138, from: 0.43, to: 0.88 }, { z: -0.84, w: 0.64, h: 0.12, from: 0.42, to: 0.88 }],
  lidExtra: (x, z) => (z > 0.1 ? 0.045 * Math.max(0, 1 - (Math.abs(x) / 0.2) ** 4) * Math.min(1, (z - 0.1) * 4, Math.max(0, (1.12 - z) * 3)) : 0),       // the long bulge over the engine
  shoulder: { side: 0.034, front: 0.036, rear: 0.03 },
  inset: {
    side: [[0, 0.045], [0.14, 0.016], [0.42, 0.004], [0.7, 0], [0.8, 0.006], [1, 0.045]],
    front: [[0, 0.01], [0.16, 0], [0.45, 0.002], [0.7, 0.016], [1, 0.05]],
    rear: [[0, 0.04], [0.2, 0.01], [0.6, 0], [1, 0.02]],
  },
  flare: { w: 0.1, out: 0.012 },
  rows: [[0, 0, 0], [0.16, 0.18, 0.2], [0.42, 0.66, 0.46], [0.75, 0.88, 0.85], [1, 1, 1]],
  front: [0, 0.18, 0.32, 0.46, 0.57], side: [], rear: [0, 0.22, 0.42, 0.56],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.312, wellR: 0.43, archSeg: 7, lip: 0.03,
  hood: { z0: 0.17, z1: 1.06, bow0: 0.085, bow1: 0.09, w0: 0.42, w1: 0.34, corner: 0.42, gutter: 0.02 },
  trunk: { z0: -1.2, z1: -1.06, bow0: -0.05, bow1: -0.035, w0: 0.4, w1: 0.42, corner: 0.46 },
  /** The cabin seen from above is a drop: widest at the doors, pointed at the tail. */
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.18], top: [0, -0.2], n: 3 },
      { name: 'pa', base: [0.45, 0.07], top: [0.345, -0.255], n: 1 },
      { name: 'wf', base: [0.515, -0.02], top: [0.39, -0.305], n: 2 },
      { name: 'pb', base: [0.52, -0.38], top: [0.396, -0.43], n: 1 },
      { name: 'wr', base: [0.51, -0.44], top: [0.39, -0.455], n: 1 },
      { name: 'pc', base: [0.45, -0.68], top: [0.355, -0.55], n: 1 },
      { name: 'rw', base: [0.36, -0.86], top: [0.275, -0.62], n: 3 },
      { name: 'end', base: [0, -1.015], top: [0, -0.68] },
    ],
    rows: [0, 0.1, 0.5, 0.9, 1], roof: [[-0.69, 1.005], [-0.52, 1.055], [-0.38, 1.07], [-0.19, 1.035]], crown: 0.04, spine: [-0.33, -0.53], bulge: 0.026, round: 0.036, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      if (door) return { col: c.sx > 0 ? 'paint' : 'paint:doorR', part: c.sx > 0 ? 'doorL' : 'doorR' };
    }
    if (c.zone === 'front' && c.wall === 1 && ax < 0.32) return { col: COL.dark, surf: 'matte', depth: 0.035, step: COL.dark };      // the mouth
    if (c.z > 1.09 && !c.arch) return { col: 'paint2' };
    return { col: c.z < DOOR[1] ? 'paint:tail' : 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const door = c.name === 'wf', part = door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.01, part, step: COL.dark };
    return { col: door && c.sx < 0 ? 'paint:doorR' : 'paint', part };
  },
  belt: 0.57,
  door: { hinge: [0.625, 0.138], open: 1.0, stand: [1.1, -0.3] },
  inside: { floor: 0.22, x: 0.56, z0: 0.12, z1: -0.52, seat: [0.25, 0.34, -0.29], rearSeat: null, col: 0xa85a34, wheelAt: [0.25, 0.62, -0.09] },
  bay: { floor: 0.24, shelf: 0.44, x: 0.3, slope: true, battery: [0.19, 0.465, 0.95], engine: [-0.04, 0.62], rodDown: 0.02 },
  pipe: [-0.38, 0.215, -1.35],
  damage: { hood: [0.02, 0.6], size: 0.75, roof: null, deck: null, doors: 0.4, lift: 0.006, rustFace: 0.75 },
  glints: [[0.36, 1.0, -0.3], [-0.36, 1.0, -0.45], [0, 1.1, -0.4], [0.58, 0.7, 0.85], [-0.58, 0.7, 0.8], [0.58, 0.74, -0.85], [-0.58, 0.74, -0.9], [-0.7, 0.45, -0.1], [0.7, 0.45, -0.2], [0, 0.45, 1.3], [0, 0.64, 0.5]],
  smoke: { y: 0.62, z: 0.8 }, sump: 0.98,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 5, tag: () => ({ col: 'paint:hood' }) });
    shape.buildPanel(k, this.trunk, { nx: 4, nz: 1, tag: () => ({ col: 'paint:tail' }) });
    shape.buildDoorInside(k, { card: 0xa85a34 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.47, 0.5), 0.058, 0xff4a3d, 0.034)),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.33, 0.36), 0.075, 0.045, 0xffffff, { depth: 0.02 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.5, 0.31), 0.075, 0.055, A, { depth: 0.022 }); F.chip(k, on.hit('rear', 0.585, 0.48), 0.06, 0.065, A, { depth: 0.022 });
      F.disc(k, on.hit('top', 0.64, 1.0), 0.032, A, 0.022);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.22, 0.82, 0.13], left: [-0.26, 0.82, 0.1], rear: null, foot: 0.61, squash: 0.62 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, skin = (t) => t.surf === 'paint' && !t.lay;
    // the start number 11 in a roundel; f: which way is right on the picture
    const number = (kk, dir, u, v, r, sign, ink, o = {}) => {
      on.decal(kk, dir, round(u, v, r), { col: sign, off: 0.0048, face: 0.2, filter: skin, ...o });
      for (const d of [-1, 1]) on.decal(kk, dir, [[u + d * r * 0.3 - r * 0.13, v - r * 0.55], [u + d * r * 0.3 + r * 0.13, v - r * 0.55], [u + d * r * 0.3 + r * 0.13, v + r * 0.55], [u + d * r * 0.3 - r * 0.13, v + r * 0.55]], { col: ink, off: 0.0092, face: 0.2, filter: skin, ...o });
    };
    stage(k, '3', () => { number(k, 'top', 0, 0.72, 0.185, 'sign', 'ink', { max: 0.7 }); number(k, 'left', -0.16, 0.41, 0.125, 'sign', 'ink'); number(k, 'right', -0.16, 0.41, 0.125, 'sign', 'ink'); });
    stage(k, '0', () => { number(k, 'left', -0.16, 0.41, 0.125, 0xb9ae98, 0x857b6a); number(k, 'right', -0.16, 0.41, 0.125, 0xb9ae98, 0x857b6a); });
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      // lamps under glass, let into the front of the fenders
      const cover = (rim, glass, bulb) => {
        const o = { face: 0.05, filter: skin };
        on.decal(k, 'top', round(0.505, 1.115, 0.1, 0.125, 12), { ...o, col: rim, surf: rim === COL.chrome ? 'chrome' : 'matte', off: 0.005 });
        on.decal(k, 'top', round(0.505, 1.115, 0.08, 0.104, 12), { ...o, col: glass, surf: 'glass', off: 0.009 });
        on.decal(k, 'top', round(0.505, 1.135, 0.056, 0.06, 10), { ...o, col: bulb, surf: 'lens', off: 0.013 });
      };
      stage(k, '23', () => cover(COL.chrome, 0x9fc3cf, COL.head)); stage(k, '1', () => cover(0x5b636a, 0x9fb4ba, sx > 0 ? COL.head : 0xa39a7a)); stage(k, '0', () => cover(0x7d6f62, sx > 0 ? 0x23282c : 0x8a8f86, sx > 0 ? 0x15181b : 0x9c9270));
      F.chip(k, on.hit('front', 0.5, 0.31), 0.06, 0.04, COL.amber, { depth: 0.012, r: 0.4 });
      stage(k, '123', () => F.roundLamp(k, on.hit('rear', 0.47, 0.5), 0.056, { lens: COL.tail, depth: 0.024 }));
      stage(k, '0', () => K.lens2(k, on.hit('rear', 0.47, 0.5), 0.056, sx < 0 ? 'lost' : 'dull'));
      F.chip(k, on.hit('rear', 0.585, 0.48), 0.045, 0.05, COL.amber, { depth: 0.012, r: 0.4 }); F.chip(k, on.hit('rear', 0.33, 0.36), 0.06, 0.032, COL.white, { depth: 0.012 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.37, 0.52), { w: 0.09 }); stage(k, sx > 0 ? '0123' : '123', () => F.mirror(k, [0.52, 0.605, -0.04], { col: COL.chrome, size: 0.85 })); });
      // three gills behind the front wheel
      for (let i = 0; i < 3; i++) {
        const l = [[0.44 - i * 0.085, 0.34], [0.41 - i * 0.085, 0.49]];
        on.ribbon(k, 'left', l, 0.04, { col: COL.dark, surf: 'matte', off: 0.005, filter: skin });
        stage(k, '3', () => on.ribbon(k, 'left', l.map(([z, y]) => [z + 0.026, y]), 0.022, { col: COL.chrome, surf: 'chrome', off: 0.0095, filter: skin }));
      }
      // quarter bumpers
      const quarter = (dir, x0, x1, y, col, surf, drop = 0) => { const s = dir === 'front' ? 1 : -1, P = [0, 0.5, 1].map((t) => { const x = x0 + (x1 - x0) * t; return [x, y - drop * t, on.hit(dir, x, y).p[2] + s * 0.004]; }); if (s > 0) P.reverse(); K.blade(k, P, 0.055, 0.03, col, surf); };
      stage(k, '23', () => quarter('front', 0.36, 0.585, 0.255, COL.chrome, 'chrome')); quarter('rear', 0.3, 0.58, 0.29, COL.chrome, 'chrome');
      if (sx > 0) stage(k, '0', () => quarter('front', 0.36, 0.585, 0.25, 0x9a7f68, 'satin', 0.1));
      F.exhaust(k, 0.38, 0.215, -1.27, 0.034, 0.1);
    });
    // the mouth: a chrome ring, one bar with the badge
    F.slats(k, -0.3, 0.3, [0.305], (x) => on.hit('front', x, 0.305).p[2] + 0.018, { n: 4, h: 0.022 });
    stage(k, '3', () => F.disc(k, K.lift(on.hit('front', 0, 0.305), 0.026), 0.05, COL.chrome, 0.012, 'chrome'));
    F.plate(k, on.hit('rear', 0, 0.42), { w: 0.26, ht: 0.075 });
    stage(k, '0123', () => { const h = on.hit('top', -0.5, -0.62); F.disc(k, h, 0.045, COL.chrome, 0.014, 'chrome'); });      // fuel filler on the haunch
    F.skyBands(k, on, 0.16, -0.2, 0.32);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.3, 0.11, 0.0, 0.05], [0.05, 0.14, 0.31, 0.055]]);

    // ---- the years in the barn
    stage(k, '0', () => {
      K.tape(k, on, 'top', [[[0.42, 1.02], [0.59, 1.2]], [[0.6, 1.03], [0.42, 1.2]]], { w: 0.05, col: 0xe3d9bd, off: 0.0175, face: 0.05, filter: skin });
      K.paws(k, on, [[0.27, 0.98], [0.2, 0.84], [0.1, 0.71], [0.02, 0.58], [-0.04, 0.45], [-0.12, 0.32]]);
      K.straw(k, on, 0.12, 0.22, 0.2, { n: 14, seed: 5 }); K.straw(k, on, -0.38, 0.72, 0.17, { n: 14, seed: 8 }); K.straw(k, on, -0.08, -0.42, 0.2, { n: 13, seed: 11 }); K.straw(k, on, 0.36, -1.02, 0.18, { n: 14, seed: 14 });
      K.crack(k, on, 'top', -0.22, 0.0, 0.13);
    });
  },
};
