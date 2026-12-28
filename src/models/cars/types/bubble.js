// Bubble 58, the seaside microcar: an egg on small wheels, frog-eye lamps in pods on the fenders, a dome of a roof with a
// striped deck-chair canvas, the engine in the tail under a luggage rack.
//   wreck     it stood under trees: a bird's nest on the rack, moss, the canvas torn, one eye out, the bumper hanging
//   patched   primer on the nose and one door, both eyes back (one of them old), plain canvas
//   painted   new paint, a plain new canvas, cream wheels, no trims yet
//   show      whitewalls, chrome waistline, bright stripes, the suitcase on the rack
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, frontHold } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
const { COL, GLASS } = F;

const DOOR = [0.36, -0.39], CREAM = 0xf2e8d5, RED = 0xd9483b, TEAL = 0x2a9d8f;
const CANVAS = { x: 0.3, z0: 0.02, z1: -0.5 };       // the canvas in the roof: half width, front, rear
const reddish = (c) => { const r = c >> 16, g = (c >> 8) & 255, b = c & 255; return r > g * 1.5 && r > b * 1.25; };

export default {
  id: 'bubble',
  L: 2.24, W: 1.28, r: 0.22, wr: 0.18, ax: 0.67, axR: -0.69, yb: 0.6, sill: 0.2, top: 1.42,
  wx: 0.615, wxf: 0.61, rim: 'disc', hub: 'paint', white: true,
  palette: (look, stage = 3, bare = false) => ({
    paint: look.color, 'paint:nose': bare && stage === 1 ? K.PRIMER : look.color, 'paint:doorR': bare ? (stage === 1 ? K.OXIDE : 0x8fa9a0) : look.color, 'paint:doorL': look.color,
    'paint:tail': bare && stage === 1 ? K.PRIMER : look.color,
    hub: look.color === CREAM ? RED : look.color,
    awn: [0x8d7a72, 0xaea38e, 0xf2e8d5, reddish(look.color) ? TEAL : RED][stage], cloth: [0xa39a88, 0xaea38e, 0xf2e8d5, 0xfaf3e4][stage],
  }),
  restore: {
    wear: [0.95, 0.25, 0, 0],
    wheels: [{ rim: 'disc', hub: 0x9c8f7c, white: false, odd: { 2: { rim: 'bare', hub: K.RUSTY }, 1: { rim: 'bare', hub: 0x86492c } } }, { rim: 'bare', hub: 0x4a4f55, white: false }, { rim: 'disc', hub: CREAM, white: false }, null],
  },

  // ---- shape
  y0: { side: 0.2, front: 0.2, rear: 0.22 },
  plan: [[0, 1.075], [0.26, 1.062], [0.45, 1.03], [0.6, 0.965], [0.672, 0.85], [0.7, 0.67], [0.682, 0.4], [0.668, 0], [0.682, -0.4], [0.7, -0.69], [0.675, -0.86], [0.6, -0.985], [0.44, -1.055], [0.25, -1.08], [0, -1.092]],
  lid: [[-1.09, 0.53], [-0.95, 0.61], [-0.75, 0.672], [-0.4, 0.7], [0, 0.7], [0.36, 0.69], [0.62, 0.652], [0.85, 0.592], [1.06, 0.5]],
  crown: 0.05, humps: [{ z: 0.7, w: 0.4, h: 0.052, from: 0.42, to: 0.9 }, { z: -0.72, w: 0.44, h: 0.036, from: 0.46, to: 0.92 }],
  shoulder: { side: 0.05, front: 0.075, rear: 0.07 },
  inset: {
    side: [[0, 0.05], [0.14, 0.02], [0.42, 0], [0.7, 0.002], [1, 0.05]],
    front: [[0, 0.028], [0.2, 0.006], [0.45, 0], [0.7, 0.014], [1, 0.075]],
    rear: [[0, 0.028], [0.2, 0.006], [0.45, 0], [0.7, 0.014], [1, 0.07]],
  },
  flare: { w: 0.11, out: 0.018 },
  rows: [[0, 0, 0], [0.15, 0.17, 0.17], [0.42, 0.46, 0.44], [0.74, 0.76, 0.74], [1, 1, 1]],
  front: [0, 0.16, 0.32, 0.46], side: [0.2, -0.2], rear: [0, 0.18, 0.34, 0.48],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.36, wellR: 0.44, archSeg: 7,
  hood: { z0: 0.42, z1: 0.86, bow0: 0.1, bow1: 0.11, w0: 0.42, w1: 0.32, corner: 0.4, gutter: 0.02 },
  tail: [0.5, 0.42],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.47], top: [0, 0.1], n: 3 },
      { name: 'pa', base: [0.42, 0.38], top: [0.34, 0.035], n: 1 },
      { name: 'wf', base: [0.535, 0.24], top: [0.41, -0.035], n: 2 },
      { name: 'pb', base: [0.575, -0.34], top: [0.435, -0.31], n: 1 },
      { name: 'wr', base: [0.565, -0.41], top: [0.428, -0.36], n: 2 },
      { name: 'pc', base: [0.485, -0.68], top: [0.37, -0.52], n: 1 },
      { name: 'rw', base: [0.37, -0.8], top: [0.28, -0.6], n: 2 },
      { name: 'end', base: [0, -0.87], top: [0, -0.645] },
    ],
    rows: [0, 0.1, 0.5, 0.88, 1], roof: [[-0.66, 1.295], [-0.45, 1.385], [-0.22, 1.42], [0, 1.39], [0.11, 1.345]], crown: 0.08, spine: [-0.08, -0.42], bulge: 0.036, round: 0.055, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, front = c.z > DOOR[0] ? 'paint:nose' : c.z < DOOR[1] ? 'paint:tail' : 'paint';
    if (c.lip) return c.arch || c.zone !== 'side' ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      if (!c.arch && c.z < DOOR[0] && c.z > DOOR[1]) return { col: c.sx > 0 ? 'paint:doorL' : 'paint:doorR', part: c.sx > 0 ? 'doorL' : 'doorR' };
    }
    return { col: c.z > 0 ? front : 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const door = c.name === 'wf', part = door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: door ? (c.sx > 0 ? 'paint:doorL' : 'paint:doorR') : 'paint', part };
  },
  belt: 0.69,
  door: { hinge: [0.635, 0.367], open: 1.12, stand: [1.08, -0.1] },
  inside: { floor: 0.25, x: 0.57, z0: 0.38, z1: -0.42, seat: [0.24, 0.45, -0.1], rearSeat: null, col: 0xb5503c, wheelAt: [0.24, 0.735, 0.1] },
  bay: { floor: 0.34, shelf: 0.5, x: 0.3, battery: [0.17, 0.545, 0.76], spare: [-0.09, 0.42, 0.6, 0.16] },
  pipe: [-0.3, 0.215, -1.1],
  damage: { hood: [0, 0.62], roof: null, deck: null, doors: 0.5, size: 0.7, rustFace: 0.75 },
  glints: [[0.36, 1.34, -0.05], [-0.36, 1.34, -0.45], [0.1, 1.46, -0.2], [0.5, 0.74, 0.75], [-0.5, 0.74, 0.65], [0.55, 0.74, -0.75], [-0.72, 0.55, 0.1], [0.72, 0.55, -0.3], [0, 0.62, 1.0], [-0.44, 0.68, 0.98]],
  smoke: { y: 0.46, z: -1.08 }, sump: -0.84,
  foamOn: [[0.12, 1.02, 0.78, 0.05, 0.66]],
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4, tag: () => ({ col: 'paint:nose' }) });
    shape.buildDoorInside(k, { card: 0xb5503c });
    inside(k, shape); frontHold(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.45, 0.5), 0.05, 0xff4a3d, 0.036)),
    reverse: (k, on) => F.chip(k, on.hit('rear', 0.27, 0.29), 0.09, 0.05, 0xffffff, { depth: 0.02 }),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, on.hit('front', 0.43, 0.37), 0.042, A, 0.03); F.disc(k, on.hit('rear', 0.45, 0.385), 0.038, A, 0.03);
      F.disc(k, on.hit('top', 0.46, 0.69), 0.034, A, 0.03);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.22, 1.0, 0.15], left: [-0.12, 1.0, 0.12], rear: [0.2, 1.0, 0.13], foot: 0.72 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, eye = [0.43, 0.6, 0.925];
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      stage(k, '23', () => K.lampPod(k, eye, 0.105, { len: 0.27 }));
      stage(k, '1', () => K.lampPod(k, eye, 0.105, { len: 0.27, lamp: sx > 0 ? 'good' : 'dull', col: 'paint:nose' }));
      stage(k, '0', () => K.lampPod(k, eye, 0.105, { len: 0.27, lamp: sx > 0 ? 'dull' : 'lost' }));
      F.disc(k, on.hit('front', 0.43, 0.37), 0.032, COL.amber, 0.02);
      stage(k, '123', () => F.roundLamp(k, on.hit('rear', 0.45, 0.5), 0.052, { lens: COL.tail, depth: 0.024 }));
      stage(k, '0', () => F.roundLamp(k, on.hit('rear', 0.45, 0.5), 0.052, { lens: sx > 0 ? 0x5a1d1c : 0x17191c, depth: 0.012, bezel: 0x7d6f62 }));
      F.disc(k, on.hit('rear', 0.45, 0.385), 0.03, COL.amber, 0.02);
      k.with({ part: door }, () => {
        F.handle(k, on.hit('left', -0.3, 0.575), { w: 0.1 });
        stage(k, sx > 0 ? '0123' : '123', () => F.mirror(k, [0.55, 0.735, 0.2], { size: 0.85, col: COL.chrome }));
      });
    });
    // chrome waistline, badge, hood handle: they come last
    stage(k, '3', () => k.mirror(() => {
      for (const [a, b] of [[0.9, 0.62], [0.62, 0.375], [0.345, -0.375], [-0.405, -0.7], [-0.7, -0.92]]) on.ribbon(k, 'left', [[a, 0.605], [b, 0.605]], 0.03, { col: COL.chrome, surf: 'chrome', off: 0.006, face: 0.15 });
    }));
    stage(k, '3', () => { F.disc(k, on.hit('front', 0, 0.47), 0.055, COL.chrome, 0.018, 'chrome'); k.with({ part: 'hood' }, () => { const h = on.hit('top', 0, 0.87); if (h) k.onto(h.p, h.n, () => k.with({ surf: 'chrome' }, () => k.box(0.03, 0.2, 0.026, COL.chrome, 0, 0.03, 0.01, 0.008))); }); });
    F.plate(k, on.hit('front', 0, 0.375), { w: 0.24, ht: 0.07 });
    // tail: louvres of the engine, plate, exhaust, reversing lamp
    F.slats(k, -0.24, 0.24, [0.47, 0.51, 0.55], (x) => on.hit('rear', x, 0.52).p[2] - 0.004, { n: 2, h: 0.022, col: COL.trim, surf: 'matte', depth: -0.01 });
    F.plate(k, on.hit('rear', 0, 0.36), { w: 0.24, ht: 0.07 });
    F.chip(k, on.hit('rear', 0.27, 0.29), 0.08, 0.04, COL.white, { depth: 0.014 });
    F.exhaust(k, -0.3, 0.222, -1.06, 0.03, 0.09);
    // bumpers: a slim blade with two horns
    const horns = (dir, y) => { const s = dir === 'front' ? 1 : -1; k.mirror(() => { const h = on.hit(dir, 0.21, 0.32); k.with({ surf: 'chrome' }, () => k.box(0.045, 0.12, 0.04, COL.chrome, 0.21, y, h.p[2] + s * 0.045)); }); };
    for (const dir of ['front', 'rear']) stage(k, dir === 'front' ? '23' : '0123', () => { K.blade(k, K.around(on, dir, { y: 0.275, at: 0.32, X: 0.42, out: 0.012, wrap: 0.075, n: 4 }), 0.055, 0.024); horns(dir, 0.285); });
    stage(k, '0', () => K.blade(k, K.around(on, 'front', { y: 0.275, at: 0.32, X: 0.42, out: 0.014, wrap: 0.075, n: 4, drop: 0.13, side: -1 }), 0.055, 0.024, 0x9a7f68, 'satin'));

    // ---- the canvas: a frame, stripes across the whole opening, three bows under it, rolled at the rear
    const C = CANVAS, at = (x, z, d) => { const h = on.hit('top', x, z); return [x, h.p[1] + d, z]; }, nx = 6, nz = 4;
    const cloth = (x, z) => at(x, z, 0.016 + 0.012 * Math.sin(((C.z0 - z) / (C.z0 - C.z1)) * Math.PI * 3) ** 2);
    const sheet = (skip) => k.with({ surf: 'matte' }, () => {
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        if (skip?.(i, j)) continue;
        const X = (n) => -C.x + 2 * C.x * n / nx, Z = (n) => C.z0 + (C.z1 - C.z0) * n / nz;
        k.quad(cloth(X(i), Z(j)), cloth(X(i + 1), Z(j)), cloth(X(i + 1), Z(j + 1)), cloth(X(i), Z(j + 1)), i % 2 ? 'cloth' : 'awn');
      }
    });
    stage(k, '123', () => sheet());
    stage(k, '0', () => {
      const hole = (i, j) => (j === 1 && (i === 1 || i === 2)) || (j === 2 && (i === 2 || i === 3));
      on.decal(k, 'top', [[-C.x, C.z0], [C.x, C.z0], [C.x, C.z1], [-C.x, C.z1]], { col: 0x23262a, surf: 'matte', off: 0.005, min: 1.0 });
      sheet(hole);
      k.with({ surf: 'matte' }, () => { const f = (a, b, c, col) => { k.tri(a, b, c, col); k.tri(a, c, b, col); }; f(cloth(-0.2, -0.11), cloth(-0.1, -0.11), at(-0.15, -0.185, 0.05), 'cloth'); f(cloth(0.1, -0.24), cloth(0.1, -0.37), at(0.02, -0.31, 0.06), 'awn'); });
    });
    k.with({ surf: 'chrome' }, () => k.mirror(() => k.tube([at(C.x + 0.014, C.z0 + 0.012, 0.006), at(C.x + 0.018, -0.24, 0.006), at(C.x + 0.014, C.z1, 0.004)], 0.014, COL.chrome, 4)));
    k.with({ surf: 'matte' }, () => { k.tube([at(-C.x, C.z1 - 0.005, 0.018), at(0, C.z1 - 0.02, 0.022), at(C.x, C.z1 - 0.005, 0.018)], 0.03, role('awn', 0.75), 6); k.tube([at(-C.x, C.z0 + 0.012, 0.006), at(0, C.z0 + 0.012, 0.01), at(C.x, C.z0 + 0.012, 0.006)], 0.018, role('awn', 0.75), 5); });

    // ---- the rack on the tail and what lies on it
    const y = 0.7, zr = -0.975;
    k.with({ surf: 'chrome' }, () => {
      k.mirror(() => k.tube([[0.25, 0.655, -0.885], [0.25, y, -0.89], [0.25, y, -1.07], [0.25, 0.56, -1.075]], 0.013, COL.chrome, 4));
      for (const z of [-0.895, -0.98, -1.065]) k.tube([[-0.29, y, z], [0.29, y, z]], 0.013, COL.chrome, 4);
    });
    stage(k, '3', () => K.suitcase(k, 0, y + 0.012, zr, 0.44, 0.15, 0.2, 0xb0603a));
    stage(k, '0', () => K.nest(k, 0.05, y + 0.01, zr + 0.01, 0.145, 3));

    F.skyBands(k, on, 0.45, 0.1, 0.27);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.27, 0.4, 0, 0.36], [0.05, 0.435, 0.3, 0.37]]);
    // ---- the years outside
    stage(k, '0', () => {
      K.moss(k, on, 'top', 0.2, 0.55, 0.15, { seed: 3, max: 0.9 }); K.moss(k, on, 'top', -0.2, 0.72, 0.11, { seed: 8, max: 0.9 }); K.moss(k, on, 'top', 0.4, -0.8, 0.13, { seed: 5, max: 0.9 });
      K.crack(k, on, 'front', -0.16, 1.02, 0.16);
      for (const [x, z, a] of [[0.1, 0.62, 1], [-0.24, 0.74, 2.2], [0.2, -0.1, 0.4], [0.5, -0.5, 2.8]]) K.leaf(k, on.hit('top', x, z), 0.045, a > 2 ? 0xb5762e : 0xc99a3c, a);
    });
    stage(k, '1', () => { K.tape(k, on, 'left', [[[0.9, 0.6], [0.4, 0.6]]], { w: 0.04, col: 0x3f86cf, face: 0.15 }); });
  },
};
