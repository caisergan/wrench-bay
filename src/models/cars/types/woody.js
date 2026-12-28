// Woody Wagon: a country estate of the forties. Painted fenders, hood and roof, everything between them is timber: light ash
// frames round dark panels. An upright chrome grille, big lamps, a slatted rack full of luggage.
//   wreck     found in the forest: grey timber with a plank gone, moss, toadstools on the roof, a forgotten suitcase, one lamp out
//   patched   the timber sanded down to pale raw wood, primer on hood and one fender, an empty rack
//   painted   new paint, varnished wood, cream wheels, still no chrome spear and no luggage
//   show      luggage, blanket and basket on the rack, whitewalls, chrome, a mirror finish
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
const { COL, GLASS } = F;

const DOOR = [0.36, -0.15], CREAM = 0xf2e8d5;
const FRAME = ['wf', 'pb', 'wr', 'pc', 'w3', 'pd', 'rw'];      // cabin columns in a timber frame

export default {
  id: 'woody',
  L: 2.78, W: 1.36, r: 0.28, wr: 0.25, ax: 0.885, axR: -0.88, yb: 0.64, sill: 0.22, top: 1.35,
  wx: 0.59, wxf: 0.587, rim: 'disc', hub: 'paint', white: true,
  palette: (look, stage = 3, bare = false) => ({
    paint: look.color, 'paint:hood': bare && stage === 1 ? K.PRIMER : look.color, 'paint:fender': bare ? (stage === 1 ? K.OXIDE : 0x9aa08c) : look.color, 'paint:roof': bare && stage === 1 ? 0xaab0b4 : look.color,
    hub: look.color === CREAM ? 0x8c4a2f : look.color,
    wood: [0x7d7566, 0xc4a87c, 0x9a5c33, 0x8c4a26][stage], frame: [0xa39b88, 0xdcc9a4, 0xd9a561, 0xe2ab5c][stage],
  }),
  restore: {
    wear: [0.9, 0.2, 0, 0],
    wheels: [{ rim: 'disc', hub: 0x8c8272, white: false, odd: { 1: { rim: 'bare', hub: K.RUSTY }, 2: { rim: 'bare', hub: 0x86492c } } }, { rim: 'bare', hub: 0x4a4f55, white: false }, { rim: 'disc', hub: CREAM, white: false }, null],
  },

  // ---- shape
  y0: { side: 0.22, front: 0.21, rear: 0.23 },
  plan: [[0, 1.35], [0.26, 1.34], [0.48, 1.308], [0.645, 1.236], [0.696, 1.12], [0.71, 0.9], [0.694, 0.5], [0.69, 0], [0.694, -0.5], [0.71, -0.88], [0.704, -1.18], [0.68, -1.285], [0.6, -1.34], [0.42, -1.362], [0.2, -1.366], [0, -1.367]],
  lid: [[-1.37, 0.665], [-0.5, 0.67], [0.35, 0.675], [0.75, 0.668], [1.05, 0.64], [1.34, 0.56]],
  crown: 0.03, humps: [{ z: 0.92, w: 0.46, h: 0.026, from: 0.62, to: 0.92 }],
  lidExtra: (x, z) => (z > 0.42 ? 0.055 * Math.max(0, 1 - (Math.abs(x) / 0.44) ** 3) * Math.min(1, (z - 0.42) * 5, Math.max(0.35, (1.36 - z) * 5)) : 0),       // the hood stands higher than the fenders
  shoulder: { side: 0.03, front: 0.05, rear: 0.024 },
  inset: {
    side: [[0, 0.045], [0.14, 0.018], [0.42, 0.004], [0.78, 0], [1, 0.022]],
    front: [[0, 0.014], [0.18, 0.002], [0.5, 0], [0.8, 0.008], [1, 0.03]],
    rear: [[0, 0.03], [0.18, 0.004], [0.5, 0], [1, 0.014]],
  },
  flare: { w: 0.11, out: 0.016 },
  rows: [[0, 0, 0], [0.13, 0.15, 0.15], [0.45, 0.5, 0.5], [1, 1, 1]],
  front: [0, 0.2, 0.4, 0.56], side: [], rear: [0, 0.3, 0.55, 0.64],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.31, wellR: 0.44, archSeg: 7, lip: 0.034,
  hood: { z0: 0.44, z1: 1.18, bow0: 0.085, bow1: 0.07, w0: 0.52, w1: 0.37, corner: 0.42 },
  tail: [0.6, 0.53],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.455], top: [0, 0.17], n: 3 },
      { name: 'pa', base: [0.5, 0.385], top: [0.45, 0.125], n: 1 },
      { name: 'wf', base: [0.602, 0.29], top: [0.538, 0.06], n: 2 },
      { name: 'pb', base: [0.632, -0.11], top: [0.566, -0.11], n: 1 },
      { name: 'wr', base: [0.632, -0.19], top: [0.566, -0.19], n: 1 },
      { name: 'pc', base: [0.632, -0.53], top: [0.566, -0.53], n: 1 },
      { name: 'w3', base: [0.632, -0.61], top: [0.566, -0.61], n: 1 },
      { name: 'pd', base: [0.624, -1.14], top: [0.558, -1.11], n: 2 },
      { name: 'rw', base: [0.45, -1.332], top: [0.4, -1.27], n: 2 },
      { name: 'end', base: [0, -1.342], top: [0, -1.28] },
    ],
    rows: [0, 0.12, 0.5, 0.84, 1], roof: [[-1.28, 1.3], [-1.0, 1.338], [-0.45, 1.35], [0, 1.335], [0.17, 1.292]], crown: 0.036, spine: [-0.05, -1.0], bulge: 0.012, round: 0.045, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' };
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    const door = c.zone === 'side' && !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      if (!c.arch && c.z < DOOR[0]) return { col: c.wall >= 0 ? 'wood' : 'frame', surf: 'plastic', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.ring >= 0 && c.z < DOOR[0]) return { col: 'frame', surf: 'plastic' };
    if (c.zone === 'rear') return c.wall > 0 && Math.abs(c.x) < 0.58 ? { col: 'wood', surf: 'plastic' } : { col: 'paint' };
    return { col: c.z > DOOR[0] ? (c.zone === 'front' && Math.abs(c.x) < 0.4 ? 'paint:hood' : c.sx < 0 ? 'paint:fender' : 'paint') : 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint:roof' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'w3', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return FRAME.includes(c.name) ? { col: 'frame', surf: 'plastic', part } : { col: 'paint', part };
  },
  belt: 0.67,
  door: { hinge: [0.655, 0.368], open: 1.12, stand: [1.13, -0.1] },
  inside: { floor: 0.29, x: 0.6, z0: 0.38, z1: -0.53, seat: [0.275, 0.46, -0.03], rearSeat: -0.43, col: 0x8a4a34, wheelAt: [0.275, 0.76, 0.16] },
  bay: { floor: 0.32, shelf: 0.595, x: 0.3, battery: [0.19, 0.625, 0.99], engine: [-0.04, 0.8], fuse: false, slope: true },
  pipe: [-0.4, 0.225, -1.37],
  damage: { hood: [0, 0.8], roof: null, deck: null, doors: 0.5, size: 0.75, rustFace: 0.75 },
  glints: [[0.5, 1.3, 0.0], [-0.5, 1.3, -0.5], [0.5, 1.3, -1.1], [0.3, 0.78, 0.9], [-0.55, 0.72, 0.85], [0.62, 0.72, 0.8], [-0.72, 0.5, 0.2], [0.72, 0.5, -0.3], [0, 0.66, 1.3], [-0.3, 0.9, -1.36]],
  sway: 0.88, foamSide: [0.9, 1.22], foamOn: [[0.46, -1.15, -0.02, 0.1, 1.43]],
  smoke: { y: 0.74, z: 0.86 }, sump: 1.0,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4, tag: () => ({ col: 'paint:hood' }) });
    shape.buildDoorInside(k, { card: 0x8a4a34 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.62, 0.5), 0.046, 0xff4a3d, 0.036)),
    reverse: (k, on) => F.chip(k, on.hit('rear', 0.33, 0.33), 0.09, 0.05, 0xffffff, { depth: 0.02 }),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, on.hit('front', 0.52, 0.34), 0.042, A, 0.03); F.disc(k, on.hit('rear', 0.62, 0.38), 0.04, A, 0.03);
      F.disc(k, on.hit('top', 0.63, 0.95), 0.034, A, 0.024);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.25, 0.99, 0.16], left: [-0.0, 0.99, 0.12], rear: null, foot: 0.74 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, eye = [0.475, 0.575, 1.275], timber = (t) => t.surf === 'plastic' && !t.lay;
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      stage(k, '123', () => K.lampPod(k, eye, 0.105, { len: 0.13, col: sx > 0 ? 'paint' : 'paint:fender' }));
      stage(k, '0', () => K.lampPod(k, eye, 0.105, { len: 0.13, lamp: sx > 0 ? 'lost' : 'dull', col: sx > 0 ? 'paint' : 'paint:fender' }));
      F.chip(k, on.hit('front', 0.52, 0.34), 0.064, 0.06, COL.amber, { depth: 0.02, r: 0.4 });
      F.disc(k, on.hit('rear', 0.62, 0.5), 0.046, COL.tail, 0.026); F.chip(k, on.hit('rear', 0.62, 0.38), 0.06, 0.055, COL.amber, { depth: 0.02, r: 0.4 });
      k.with({ part: door }, () => { F.handle(k, K.lift(on.hit('left', -0.06, 0.575), 0.008), { w: 0.1 }); stage(k, sx > 0 ? '0123' : '123', () => F.mirror(k, [0.585, 0.755, 0.235], { col: COL.chrome, size: 0.9 })); });
      F.handle(k, K.lift(on.hit('left', -0.45, 0.575), 0.008), { w: 0.1 });
      // the timber frame round the panels of both doors
      const W = 0.055, rail = (pts) => on.ribbon(k, 'left', pts, W, { col: 'frame', surf: 'plastic', off: 0.007, filter: timber });
      for (const [a, b] of [[0.35, -0.14], [-0.16, -0.535]]) {
        rail([[a, 0.285], [b, 0.285]]); rail([[a - W / 2, 0.31], [a - W / 2, 0.64]]); rail([[b + W / 2, 0.31], [b + W / 2, 0.64]]);
        rail([[a - W, 0.455], [b + W, 0.455]]);
      }
    });
    // tailgate: frame, planks, handle
    for (const p of [[[-0.55, 0.315], [0.55, 0.315]], [[-0.52, 0.34], [-0.52, 0.64]], [[0.52, 0.34], [0.52, 0.64]], [[-0.19, 0.34], [-0.19, 0.64]], [[0.19, 0.34], [0.19, 0.64]]]) on.ribbon(k, 'rear', p, 0.055, { col: 'frame', surf: 'plastic', off: 0.007, filter: timber });
    F.chip(k, on.hit('rear', 0, 0.575), 0.15, 0.03, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.plate(k, on.hit('rear', 0, 0.45), { w: 0.26 });
    F.chip(k, on.hit('rear', 0.33, 0.33), 0.08, 0.04, COL.white, { depth: 0.014 });
    F.exhaust(k, -0.4, 0.225, -1.31, 0.03, 0.09);
    // the grille: a tall chrome shell with upright bars, the plate under it
    const zg = Math.max(...[0.32, 0.38, 0.44, 0.5].map((y) => on.hit('front', 0, y).p[2])), shell = [[-0.24, 0.3], [0.24, 0.3], [0.255, 0.52], [0.2, 0.63], [0, 0.665], [-0.2, 0.63], [-0.255, 0.52]];
    const lost = (i) => i === -2 || i === 1;
    k.at(0, 0, zg - 0.008, 0, 0, 0, () => {
      k.with({ surf: 'chrome' }, () => k.puck(shell, 0.028, COL.chrome, { ch: 0.01 }));
      k.with({ surf: 'matte' }, () => k.fan(shell.map(([x, y]) => [x * 0.82, 0.485 + (y - 0.485) * 0.82, 0.0325]), COL.dark));
      const bars = (skip) => k.with({ surf: 'chrome' }, () => { for (let i = -3; i <= 3; i++) if (!skip(i)) k.box(0.026, 0.26, 0.012, COL.chrome, i * 0.058, 0.47, 0.039); });
      stage(k, '123', () => bars(() => false)); stage(k, '0', () => { bars(lost); k.at(0.11, 0.33, 0.05, 0, 0, 1.1, () => k.with({ surf: 'chrome' }, () => k.box(0.026, 0.24, 0.016, 0xb09a86))); });
    });
    stage(k, '3', () => k.with({ part: 'hood' }, () => {      // the spear along the hood
      const P = [1.13, 0.95, 0.75, 0.55].map((z) => { const h = on.hit('top', 0, z); return [0, h.p[1] + 0.008, z]; });
      k.with({ surf: 'chrome' }, () => k.tube(P, 0.016, COL.chrome, 5));
    }));
    for (const dir of ['front', 'rear']) stage(k, dir === 'front' ? '23' : '0123', () => K.blade(k, K.around(on, dir, { y: 0.25, at: 0.3, X: 0.56, out: dir === 'front' ? 0.0 : 0.005, wrap: 0.09, n: 4 }), 0.08, 0.026));
    stage(k, '0', () => K.blade(k, K.around(on, 'front', { y: 0.265, at: 0.3, X: 0.56, out: 0.0, wrap: 0.09, n: 4, drop: 0.12, side: 1 }), 0.08, 0.026, 0x9a7f68, 'satin'));
    F.plate(k, { p: [0.0, 0.25, on.hit('front', 0, 0.3).p[2] + 0.028], n: [0, 0, 1] }, { w: 0.24, ht: 0.065 });

    this.load(k, shape, on);
    F.skyBands(k, on, 0.43, 0.16, 0.33);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.33, 0.4, -0.02, 0.35], [0.06, 0.435, 0.36, 0.35]]);

    // ---- the years in the forest
    stage(k, '0', () => {
      K.crack(k, on, 'front', 0.2, 1.0, 0.16);
      on.decal(k, 'left', [[-0.22, 0.32], [-0.48, 0.32], [-0.48, 0.43], [-0.22, 0.43]], { col: 0x1b1713, surf: 'matte', off: 0.0035, filter: timber });      // a plank is gone
      on.decal(k, 'right', [[0.29, 0.48], [0.02, 0.5], [0.02, 0.6], [0.29, 0.6]], { col: 0x1b1713, surf: 'matte', off: 0.0035, filter: timber });
      K.moss(k, on, 'top', -0.42, 0.68, 0.14, { seed: 3, max: 0.95 }); K.moss(k, on, 'top', 0.16, 0.72, 0.16, { seed: 11, max: 0.95 });
      K.moss(k, on, 'top', 0.34, -0.12, 0.17, { seed: 6 }); K.moss(k, on, 'top', -0.36, -1.02, 0.18, { seed: 9 });
      for (const [x, z, r, t] of [[0.44, -0.2, 0.085, 0.1], [0.3, 0.02, 0.06, -0.15], [-0.42, -0.98, 0.09, -0.1], [-0.46, 0.62, 0.06, 0.1]]) K.toadstool(k, on.hit('top', x, z), r, { tilt: t });
      K.tuft(k, on.hit('top', 0.05, 0.44), 0.11); 
      for (const [x, z, a] of [[-0.1, 0.95, 1], [0.35, 0.95, 2.2], [0.1, 0.05, 0.4]]) K.leaf(k, on.hit('top', x, z), 0.05, a > 2 ? 0xb5762e : 0xc99a3c, a);
    });
  },
  /** The slatted rack and what is on it. */
  load(k, shape, on) {
    const { stage } = K, y = 1.395, z0 = 0.0, z1 = -1.16, zm = (z0 + z1) / 2, l = z0 - z1;
    k.with({ surf: 'plastic' }, () => { for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) k.box(0.075, 0.018, l, x === 0.18 ? role('frame', 0.92) : 'frame', x, y, zm); });
    k.with({ surf: 'chrome' }, () => k.mirror(() => { k.tube([[0.45, y + 0.05, z0], [0.45, y + 0.05, z1]], 0.014, COL.chrome, 4); for (const z of [z0 - 0.04, z1 + 0.04]) k.box(0.03, 0.1, 0.03, COL.chrome, 0.45, y, z); }));
    for (const z of [z0 - 0.12, z1 + 0.12]) k.with({ surf: 'plastic' }, () => k.box(0.9, 0.022, 0.05, role('frame', 0.7), 0, y - 0.02, z));
    const Y = y + 0.01;
    stage(k, '3', () => {
      K.suitcase(k, -0.17, Y, -0.86, 0.5, 0.17, 0.38, 0xa8502f); K.suitcase(k, 0.19, Y, -0.36, 0.44, 0.15, 0.34, 0x3d6fb6, { strap: 0xe9d9bd, corner: null });
      K.suitcase(k, -0.13, Y + 0.182, -0.84, 0.34, 0.1, 0.26, 0xf6c453, { turn: 0.12, corner: null });
      // a rolled blanket and a picnic basket
      k.with({ surf: 'matte' }, () => {
        k.lathe([[0, -0.2], [0.07, -0.19], [0.075, -0.07], [0.075, 0.07], [0.07, 0.19], [0, 0.2]], 0xc8402f, -0.24, Y + 0.075, -0.2, 'x', 9, { colAt: (i, j) => (j === 2 ? 0xf2e8d5 : 0xc8402f) });
        k.box(0.24, 0.13, 0.2, 0xc99a5a, 0.24, Y + 0.065, -0.86, 0.02); k.box(0.25, 0.03, 0.21, 0x9b6a35, 0.24, Y + 0.14, -0.86);
      });
    });
    stage(k, '0', () => {
      K.suitcase(k, 0.02, Y, -0.6, 0.46, 0.15, 0.34, 0x7c6a58, { strap: 0x4a3a2c, corner: 0x9a8f7a, turn: 0.3 });
      const top = { p: [0.02, Y + 0.152, -0.56], n: [0, 1, 0] };
      k.onto(top.p, top.n, () => k.with({ surf: 'matte' }, () => { k.lathe([[0.13, -0.005], [0.1, 0.03], [0, 0.04]], 0x5f7d34, 0, 0, 0, 'z', 9); }));
      K.toadstool(k, { p: [0.05, Y + 0.17, -0.58] }, 0.075);
    });
  },
};
