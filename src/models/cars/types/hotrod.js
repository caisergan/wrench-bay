// Flame Rod: a chopped coupe of the thirties, stripped and lowered. A narrow body, small wheels standing free in front, fat
// ones under bobbed fenders behind, the engine out in the open with a chrome blower on top, flames from the nose to the roof.
//   wreck     found in a field: no blower, a young tree grows out of the engine, one lamp gone, the ghost of old flames
//   patched   grey primer, a door in red, a plain air filter on the engine
//   painted   one fresh colour, black wheels, the plain filter
//   show      blower, flames, chrome wheels, whitewalls
// Wash and paint booth: the engine gets a bag over its intake (spec.cover, build.js), as it has no hood over it.
import { role, lerp } from '../kit-mesh.js';
import { SEAM, emitGrid } from '../kit-body.js';
import { inside, hoodInside } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
const { COL, GLASS } = F;

const DOOR = [-0.035, -0.4], CREAM = 0xf2e8d5, ENG = 0.53;       // ENG: middle of the engine along the car
const reddish = (c) => (c >> 16) > 0xc0 && ((c >> 8) & 255) < 0xa8;

export default {
  id: 'hotrod',
  L: 2.7, W: 0.9, r: 0.36, wr: 0.26, rf: 0.27, wrf: 0.2, ax: 0.98, axR: -0.84, yb: 0.74, sill: 0.31, top: 1.21,
  wx: 0.594, wxf: 0.6, rim: 'five', hub: 'paint', white: true, openWheels: true, cover: true,
  palette: (look, stage = 3, bare = false) => {
    const raw = bare && stage === 1, hot = reddish(look.color);
    return {
      paint: look.color, 'paint:hood': raw ? K.PRIMER : look.color, 'paint:cab': raw ? K.PRIMER : look.color, 'paint:doorR': bare ? (raw ? K.OXIDE : 0x9fb0a4) : look.color, 'paint:fender': raw ? K.OXIDE : look.color,
      fire: [0xb08a5e, 0, 0, hot ? 0xf6c453 : 0xe8641c][stage], hub: hot ? 0xf6c453 : 0xe8641c, heart: [0xc4b48c, 0, 0, hot ? 0xfff3cf : 0xf9d65c][stage],
    };
  },
  restore: {
    wear: [0.9, 0.2, 0, 0],
    wheels: [{ rim: 'bare', hub: K.RUSTY, white: false, odd: { 0: { rim: 'steel', hub: 0x86492c } } }, { rim: 'bare', hub: 0x4a4f55, white: false }, { rim: 'steel', hub: 0x2f343b, white: false }, null],
  },

  // ---- shape
  y0: { side: 0.31, front: 0.33, rear: 0.36 },
  plan: [[0, 1.165], [0.14, 1.162], [0.22, 1.145], [0.262, 1.09], [0.285, 0.9], [0.32, 0.6], [0.368, 0.25], [0.41, -0.05], [0.436, -0.45], [0.436, -0.85], [0.4, -1.08], [0.31, -1.2], [0.17, -1.26], [0, -1.275]],
  lid: [[-1.28, 0.56], [-1.15, 0.665], [-0.95, 0.735], [-0.4, 0.755], [0, 0.755], [0.6, 0.745], [1.16, 0.715]],
  crown: 0.018, humps: [],
  shoulder: { side: 0.03, front: 0.03, rear: 0.06 },
  inset: {
    side: [[0, 0.03], [0.2, 0.004], [0.6, 0], [1, 0.012]],
    front: [[0, 0.02], [0.2, 0.004], [0.6, 0], [1, 0.01]],
    rear: [[0, 0.07], [0.3, 0.02], [0.6, 0], [1, 0.05]],
  },
  rows: [[0, 0, 0], [0.15, 0.15, 0.2], [0.55, 0.5, 0.55], [1, 1, 1]],
  front: [0, 0.12, 0.2], side: [1.0, 0.35, -0.6, -0.85, -1.02], rear: [0, 0.14, 0.27, 0.36],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.3, wellR: 0.4,
  hood: { z0: 0.09, z1: 1.09, bow0: 0.03, bow1: 0.0, w0: 0.335, w1: 0.215, corner: 0.215, gutter: 0.012 },
  trunk: { z0: -1.17, z1: -0.97, bow0: -0.03, bow1: -0.045, w0: 0.27, w1: 0.32, corner: 0.28 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.065], top: [0, -0.1], n: 2 },
      { name: 'pa', base: [0.32, 0.03], top: [0.28, -0.13], n: 1 },
      { name: 'wf', base: [0.372, -0.045], top: [0.325, -0.18], n: 2 },
      { name: 'pb', base: [0.4, -0.375], top: [0.35, -0.39], n: 1 },
      { name: 'wr', base: [0.402, -0.47], top: [0.35, -0.47], n: 1 },
      { name: 'pc', base: [0.4, -0.65], top: [0.345, -0.62], n: 2 },
      { name: 'rw', base: [0.27, -0.875], top: [0.235, -0.79], n: 2 },
      { name: 'end', base: [0, -0.905], top: [0, -0.82] },
    ],
    rows: [0, 0.16, 0.5, 0.8, 1], roof: [[-0.83, 1.15], [-0.62, 1.2], [-0.4, 1.21], [-0.12, 1.175]], crown: 0.03, spine: [-0.27, -0.62], bulge: 0.016, round: 0.05, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    if (c.lip) return { col: role('paint', 0.5) };
    if (c.zone === 'side') {
      if (c.seam) return { col: SEAM, surf: 'matte' };
      if (c.z < DOOR[0] && c.z > DOOR[1]) return { col: c.sx > 0 ? 'paint' : 'paint:doorR', part: c.sx > 0 ? 'doorL' : 'doorR' };
    }
    return { col: c.z > 0 ? 'paint:hood' : 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint:cab' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const door = c.name === 'wf', part = door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: door ? (c.sx > 0 ? 'paint' : 'paint:doorR') : 'paint:cab', part };
  },
  belt: 0.75,
  door: { hinge: [0.385, -0.03], open: 1.1, stand: [0.98, -0.2] },
  inside: { floor: 0.36, x: 0.36, z0: -0.05, z1: -0.75, seat: [0.18, 0.55, -0.42], rearSeat: null, col: 0xf0e2c4, wheelAt: [0.18, 0.84, -0.2] },
  bay: { floor: 0.4, shelf: 0.68, x: 0.2, battery: [0.17, 0.695, 0.16] },
  pipe: [0.46, 0.33, -0.5],
  damage: { hood: [0, 0.18], roof: [0, -0.42], deck: null, doors: 0.56, size: 0.35, lift: 0.007 },
  glints: [[0.28, 1.17, -0.2], [-0.28, 1.17, -0.6], [0, 1.24, -0.4], [0.62, 0.83, -0.84], [-0.62, 0.83, -0.84], [0.1, 1.2, 0.6], [-0.1, 1.05, 0.7], [0.32, 0.78, 1.12], [-0.32, 0.78, 1.12], [0.4, 0.6, 0.2], [0, 0.7, 1.24]],
  smoke: { y: 0.9, z: 0.55 }, sump: 0.6, foamMin: 0.22, foamZ: [-1.235, 1.1], foamSeed: 2,
  shadow(k) { k.box(0.34, 0.34, 0.4, 0, 0, 0.93, ENG + 0.02); k.mirror(() => k.box(0.26, 0.04, 0.5, 0, 0.6, 0.76, this.axR)); },
  build(k, shape) {
    const H = this.hood, over = (c) => Math.abs(c.u) < 0.68 && c.v > 0.2 && c.v < 0.8;
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, H, { part: 'hood', nx: 6, nz: 5, tag: (c) => (over(c) ? null : { col: 'paint:hood' }) });
    shape.buildPanel(k, this.trunk, { nx: 4, nz: 1 });
    shape.buildDoorInside(k, { card: 0xd8c39c });
    inside(k, shape);
    // the hold the engine stands in: seen through the hole at all times
    const y0 = this.bay.floor, w = (z) => lerp(H.w0, H.w1, (z - H.z0) / (H.z1 - H.z0)) - 0.02, za = H.z0 + 0.05, zb = H.z1 - 0.02, top = 0.7;
    k.with({ part: 'body', surf: 'matte' }, () => {
      k.quad([w(zb), y0, zb], [w(za), y0, za], [-w(za), y0, za], [-w(zb), y0, zb], 0x1b1f24);
      k.mirror(() => k.quad([w(zb), y0, zb], [w(zb), top, zb], [w(za), top, za], [w(za), y0, za], role('paint', 0.35)));
      k.quad([-w(za), y0, za], [-w(za), top, za], [w(za), top, za], [w(za), y0, za], 0x24282e); k.quad([w(zb), y0, zb], [w(zb), top, zb], [-w(zb), top, zb], [-w(zb), y0, zb], 0x24282e);
    });
    const [bx, by, bz] = this.bay.battery;
    k.with({ part: 'bay', surf: 'plastic' }, () => {
      k.box(0.2, 0.13, 0.12, 0x2f6fb0, bx - 0.01, by - 0.09, bz, 0.008); k.box(0.212, 0.022, 0.132, 0x1c2a3c, bx - 0.01, by - 0.018, bz);
      k.with({ surf: 'chrome' }, () => { for (const d of [-1, 1]) k.cyl(0.015, 0.017, 0.022, 0xb9c0c6, bx - 0.01 + d * 0.06, by + 0.002, bz + 0.02, 'y', 7); });
      k.box(0.16, 0.02, 0.1, 0x3a3f47, -0.18, 0.62, bz);
      k.box(0.13, 0.08, 0.09, 0xc8412f, -0.18, 0.665, bz, 0.012);
    });
    hoodInside(k, shape, H.w1 - 0.01, zb);
    this.fender(k);
  },
  /** Bobbed fenders over the rear wheels: a rounded band from in front of the wheel over its top. */
  fender(k) {
    const R = this.r + 0.058, n = 8, a0 = 0.12, a1 = 2.5, prof = [[0.715, 0], [0.707, 0.02], [0.67, 0.034], [0.6, 0.038], [0.5, 0.03], [0.405, 0.008]];      // outer lip first
    const P = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return prof.map(([x, d]) => { const q = R + d; return [x, this.r + Math.sin(a) * q, this.axR + Math.cos(a) * q]; }); });
    k.mirror((sx) => {
      emitGrid(k, P, () => ({ col: sx < 0 ? 'paint:fender' : 'paint' }));
      k.with({ surf: 'matte' }, () => { for (let i = 0; i < n; i++) k.quad(P[i][5], P[i + 1][5], ...[P[i + 1][0], P[i][0]].map((p) => [p[0] - 0.012, p[1], p[2]]), 0x1b1f24); });
    });
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.24, 0.56), 0.05, 0xff4a3d, 0.034)),
    reverse: (k, on) => F.chip(k, on.hit('rear', 0.1, 0.42), 0.07, 0.04, 0xffffff, { depth: 0.02 }),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, { p: [0.33, 0.6, 1.105], n: [0, 0, 1] }, 0.036, A, 0.03); F.disc(k, on.hit('rear', 0.24, 0.455), 0.036, A, 0.03);
      F.disc(k, on.hit('top', 0.62, -0.7), 0.034, A, 0.02);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.15, 0.98, 0.12], left: [-0.24, 0.98, 0.1], rear: null, foot: 0.81, squash: 0.85 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, skin = (t) => t.surf === 'paint' && !t.lay, CH = COL.chrome, chrome = (fn) => k.with({ surf: 'chrome' }, fn);
    // the grille shell: tall, rounded at the top, upright bars
    const zg = Math.max(...[0.4, 0.5, 0.6].map((y) => on.hit('front', 0, y).p[2])), shell = [[-0.19, 0.31], [0.19, 0.31], [0.215, 0.5], [0.2, 0.7], [0.12, 0.775], [-0.12, 0.775], [-0.2, 0.7], [-0.215, 0.5]];
    k.at(0, 0, zg - 0.012, 0, 0, 0, () => {
      chrome(() => k.puck(shell, 0.05, CH, { ch: 0.014 }));
      k.with({ surf: 'matte' }, () => k.fan(shell.map(([x, y]) => [x * 0.8, 0.54 + (y - 0.54) * 0.82, 0.0545]), COL.dark));
      const bars = (list) => chrome(() => { for (const i of list) k.box(0.022, 0.33, 0.014, CH, i * 0.052, 0.535, 0.061); });
      stage(k, '123', () => bars([-2, -1, 0, 1, 2])); stage(k, '0', () => bars([-2, 1]));
    });
    // axle, spring, rods and the spun tank between the frame horns
    chrome(() => {
      k.tube([[-0.44, 0.27, this.ax], [-0.3, 0.235, this.ax], [0.3, 0.235, this.ax], [0.44, 0.27, this.ax]], 0.027, CH, 5);
      k.mirror(() => k.tube([[0.33, 0.25, this.ax - 0.01], [0.3, 0.335, 0.3]], 0.014, CH, 4));
      k.lathe([[0, -0.17], [0.05, -0.165], [0.068, -0.14], [0.068, 0.14], [0.05, 0.165], [0, 0.17]], CH, 0, 0.36, 1.27, 'x', 9);
    });
    k.with({ surf: 'plastic' }, () => { k.box(0.44, 0.05, 0.05, COL.trim, 0, 0.29, this.ax); k.mirror(() => k.box(0.05, 0.05, 0.24, COL.trim, 0.12, 0.33, 1.15)); });
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR', eye = [0.33, 0.7, 1.1];
      stage(k, '123', () => K.lampPod(k, eye, 0.098, { len: 0.15, col: COL.trim })); stage(k, '0', () => K.lampPod(k, eye, 0.098, { len: 0.15, col: COL.trim, lamp: sx > 0 ? 'lost' : 'dull' }));
      k.with({ surf: 'plastic' }, () => k.tube([[0.24, 0.5, 1.03], [0.33, 0.62, 1.05]], 0.018, COL.trim, 4));
      stage(k, '123', () => F.disc(k, on.hit('rear', 0.24, 0.56), 0.044, COL.tail, 0.026)); stage(k, '0', () => K.lens2(k, on.hit('rear', 0.24, 0.56), 0.04, sx > 0 ? 'lost' : 'dull'));
      F.chip(k, on.hit('rear', 0.24, 0.455), 0.052, 0.05, COL.amber, { depth: 0.018, r: 0.4 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.32, 0.655), { w: 0.08 }); stage(k, sx > 0 ? '0123' : '123', () => F.mirror(k, [0.375, 0.79, -0.075], { col: CH, size: 0.75 })); });
      // headers: three pipes out of the side of the hood into one along the sill
      const PC = 'pipe', x = (z) => shape.half(z), P = (col, surf) => k.with({ surf }, () => {
        for (let i = 0; i < 3; i++) { const z = 0.63 - i * 0.13; k.tube([[x(z) - 0.02, 0.64, z], [x(z) + 0.075, 0.6, z - 0.03], [0.465, 0.385, z - 0.13]], 0.027, col, 4); }
        k.tube([[0.455, 0.37, 0.56], [0.468, 0.36, 0.2], [0.468, 0.35, -0.32]], 0.036, col, 6);
      });
      stage(k, '3', () => P(CH, 'chrome')); stage(k, '12', () => P(0x8b929a, 'satin')); stage(k, '0', () => P(0x7a4a30, 'matte'));
      if (sx > 0) k.with({ surf: 'matte' }, () => k.lathe([[0, -0.012], [0.027, -0.012]], 0x0f1114, 0.468, 0.35, -0.318, 'z', 6));
    });
    // side steps on the frame, under the pipes: the pads of a lift press here
    k.mirror(() => k.with({ surf: 'plastic' }, () => { k.box(0.17, 0.024, 0.9, COL.trim, 0.485, 0.293, 0.02); }));
    F.plate(k, on.hit('rear', -0.05, 0.47), { w: 0.2, ht: 0.07, code: [0.03, 0.03, 0.045] }); F.chip(k, on.hit('rear', 0.1, 0.42), 0.055, 0.03, COL.white, { depth: 0.012 });
    this.engine(k, shape, on);
    this.flames(k, on, skin);
    F.skyBands(k, on, 0.05, -0.1, 0.24);
    // ---- the years in the field
    stage(k, '0', () => {
      K.moss(k, on, 'top', -0.2, -0.72, 0.13, { seed: 4 }); K.moss(k, on, 'top', -0.12, -1.05, 0.12, { seed: 7 });
      K.crack(k, on, 'front', -0.13, 0.95, 0.12, { rays: 5 });
      K.tuft(k, on.hit('top', 0.62, -0.6), 0.12); K.tuft(k, on.hit('top', -0.24, 0.17), 0.1, { n: 5 });
      K.tuft(k, { p: [0.16, 0.66, 0.92] }, 0.16); K.tuft(k, { p: [-0.14, 0.66, 0.36] }, 0.15);
    });
  },
  engine(k, shape, on) {
    const { stage } = K, z = ENG, CH = COL.chrome, chrome = (fn) => k.with({ surf: 'chrome' }, fn);
    k.with({ surf: 'satin' }, () => k.box(0.26, 0.27, 0.5, 0x59636c, 0, 0.62, z, 0.02));
    const covers = (col, surf) => k.mirror(() => k.with({ surf }, () => k.at(0.135, 0.765, z, 0, 0, -0.6, () => k.box(0.1, 0.06, 0.46, col, 0, 0, 0, 0.018))));
    stage(k, '3', () => covers(CH, 'chrome')); stage(k, '12', () => covers(0xc8412f, 'plastic')); stage(k, '0', () => covers(0x7a4a30, 'matte'));
    // stage 1 and 2: a round filter
    stage(k, '12', () => { k.with({ surf: 'plastic' }, () => k.cyl(0.13, 0.13, 0.065, 0x22262b, 0, 0.875, z, 'y', 12)); chrome(() => { k.cyl(0.12, 0.11, 0.016, CH, 0, 0.915, z, 'y', 12); k.cyl(0.05, 0.05, 0.09, CH, 0, 0.8, z, 'y', 8); }); });
    // show: the blower with its ribs, belt and scoop
    stage(k, '3', () => {
      chrome(() => { k.box(0.2, 0.07, 0.36, CH, 0, 0.815, z); k.box(0.235, 0.15, 0.36, CH, 0, 0.92, z, 0.035); k.box(0.24, 0.12, 0.25, CH, 0, 1.085, z + 0.01, 0.03); });
      k.with({ surf: 'matte' }, () => { for (const d of [-0.1, 0, 0.1]) k.box(0.243, 0.1, 0.03, 0x3a4048, 0, 0.93, z + d); });
      k.with({ surf: 'plastic' }, () => { k.box(0.2, 0.082, 0.02, 0xd23b32, 0, 1.09, z + 0.134); k.box(0.2, 0.012, 0.016, CH, 0, 1.09, z + 0.146); k.box(0.07, 0.36, 0.035, 0x22262b, 0, 0.79, z + 0.264); });
      chrome(() => { k.cyl(0.062, 0.062, 0.1, CH, 0, 0.95, z + 0.242, 'z', 10); k.cyl(0.055, 0.055, 0.06, CH, 0, 0.64, z + 0.267, 'z', 8); });
    });
    // the wreck: a young tree has moved in
    stage(k, '0', () => k.with({ surf: 'matte' }, () => {
      k.tube([[0.02, 0.7, z], [0.0, 0.9, z - 0.02], [0.04, 1.08, z + 0.01]], 0.022, 0x6b5136, 5); k.tube([[0.0, 0.88, z - 0.02], [-0.1, 1.0, z - 0.05]], 0.013, 0x6b5136, 4);
      const puff = (x, y, zz, r, col) => k.lathe([[0, -r * 0.72], [r * 0.8, -r * 0.45], [r, r * 0.05], [r * 0.7, r * 0.6], [0, r * 0.82]], col, x, y, zz, 'y', 7);
      puff(0.05, 1.12, z + 0.02, 0.13, 0x6b9a3f); puff(-0.12, 1.03, z - 0.06, 0.09, 0x4f7f35); puff(0.1, 1.0, z - 0.09, 0.08, 0x7fae4b);
    }));
    // the bag over the intake: only while there is water or paint about
    const bag = (h, w, part) => k.with({ part, surf: 'matte' }, () => {
      const y = 0.8;
      k.lathe([[w * 0.9, 0], [w * 1.12, 0.03], [w * 1.1, h * 0.62], [w * 0.8, h * 0.93], [0, h]], 0xe0a93a, 0, y, z + 0.01, 'y', 9, { colAt: (i) => (i % 2 ? 0xe0a93a : 0xd09a2f) });
      k.lathe([[w * 1.0, 0.012], [w * 1.17, 0.02], [w * 1.17, 0.045], [w * 1.0, 0.053]], 0x2f6fb0, 0, y, z + 0.01, 'y', 9);
    });
    bag(0.42, 0.245, 'cover@3'); bag(0.2, 0.17, 'cover@12');
  },
  /** Flames: tongues that start as one field at the front and lick backwards. The wreck still shows their ghost. */
  flames(k, on, skin) {
    const { stage } = K;
    // one tongue: root at u0 (forward), tip at u1, height v, half width h; the belly sits a third of the way
    const tongue = (dir, u0, u1, v, h, dv, col, off, o) => { const m = lerp(u0, u1, 0.42); on.decal(k, dir, dir === 'top' ? [[v - h, u0], [v + h, u0], [v + h * 0.9, m], [v + dv, u1], [v - h * 0.9, m]] : [[u0, v - h], [u0, v + h], [m, v + h * 0.95], [u1, v + dv], [m, v - h * 0.75]], { col, off, face: 0.2, filter: skin, ...o }); };
    const all = () => {
      for (const dir of ['left', 'right']) {
        on.decal(k, dir, [[1.14, 0.4], [1.14, 0.69], [0.8, 0.69], [0.8, 0.4]], { col: 'fire', off: 0.005, face: 0.2, filter: skin });
        for (const [u1, v, h, dv] of [[0.12, 0.655, 0.035, 0.0], [0.34, 0.55, 0.055, 0.05], [0.2, 0.445, 0.045, 0.04]]) tongue(dir, 0.8, u1, v, h, dv, 'fire', 0.005);
        for (const [u1, v, h, dv] of [[0.42, 0.65, 0.02, 0.0], [0.56, 0.545, 0.032, 0.03], [0.46, 0.45, 0.024, 0.025]]) tongue(dir, 1.02, u1, v, h, dv, 'heart', 0.0095);
      }
      // over the fenders and the roof: this is what the player sees from above
      const up = { min: 0.72 };
      for (const s of [-1, 1]) for (const [v, h, u1, dv] of [[0.515, 0.045, -0.92, -0.01], [0.595, 0.04, -1.04, 0.0], [0.675, 0.045, -0.88, 0.01]]) { tongue('top', -0.52, u1, s * v, h, s * dv, 'fire', 0.005, up); }
      for (const [v, h, u1, dv] of [[-0.23, 0.05, -0.5, 0.02], [-0.125, 0.06, -0.68, 0.0], [0, 0.07, -0.56, 0.0], [0.125, 0.06, -0.72, 0.0], [0.23, 0.05, -0.5, -0.02]]) { tongue('top', -0.1, u1, v, h, dv, 'fire', 0.005, { min: 1.05 }); tongue('top', -0.12, lerp(-0.1, u1, 0.6), v, h * 0.48, 0, 'heart', 0.0095, { min: 1.05 }); }
    };
    stage(k, '3', all); stage(k, '0', all);
  },
};
