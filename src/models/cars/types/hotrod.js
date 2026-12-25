// Flame Rod: a chopped coupe of the thirties, stripped and lowered. A narrow cab, small wheels standing free in front, fat ones
// under bobbed fenders behind, and between grille and windshield nothing but engine: a V8 in the open (kit-rod.js) that breathes
// fire out of eight short pipes (kit-fire.js).
//   wreck     found in a field: a young tree grows out of the engine, one lamp gone, bars missing, the ghost of old flames
//   patched   grey primer, a door in red, a plain air filter on the engine, short straight pipes
//   painted   one fresh colour, black wheels, the plain filter
//   show      blower and red scoop, fat chrome pipes, flames from the cowl to the roof, whitewalls
// Wash and paint booth: the engine gets a bag over its intake (spec.cover, build.js), as it has no hood over it. The little lid in
// front of the windshield is its "hood": the battery sits under it.
import { role, lerp } from '../kit-mesh.js';
import { SEAM, emitGrid } from '../kit-body.js';
import { inside, hoodInside } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
import * as R from '../kit-rod.js';
const { COL, GLASS } = F, { ENG } = R;

const DOOR = [-0.035, -0.4], ROOT = 0.08, STEEL = 0x8b929a;
/** What the flames are painted in, by the colour of the body: [root, tip, the line round them, wheels]. */
function flameOf(c) {
  const r = c >> 16, g = (c >> 8) & 255, b = c & 255, hi = Math.max(r, g, b), lo = Math.min(r, g, b);
  if (r === hi && r > 0xc0 && b < 0x90 && g < 0x98) return [0xffb400, 0xffe352, 0xfffbe6, 0xf6c453];      // red to orange: yellow and cream
  if (r === hi && lo > 0xb0) return [0xffa010, 0xe03a10, 0x8f1d12, 0xe8641c];                                // cream, white: a dark line
  if ((r === hi || g - r < 0x50) && g > 0x98 && b < 0x90) return [0xf0480e, 0xa51626, 0xfff6cc, 0xd8432c];   // yellow, gold, lime: red to crimson
  if (g === hi && lo > 0x80) return [0xff7a12, 0xcf2814, 0xfffbe0, 0xe8641c];                                // mint and other pale greens: orange to red
  return [0xffb60c, 0xee3f08, 0xfff4cc, 0xe8641c];                                                            // blue, teal, black, purple ...
}

export default {
  id: 'hotrod',
  L: 2.7, W: 0.9, r: 0.36, wr: 0.26, rf: 0.27, wrf: 0.2, ax: 0.98, axR: -0.84, yb: 0.74, sill: 0.31, top: 1.21,
  wx: 0.594, wxf: 0.6, rim: 'rod', hub: 'paint', white: true, openWheels: true, cover: true,
  palette: (look, stage = 3, bare = false) => {
    const raw = bare && stage === 1, [fire, heart, line, hub] = stage === 0 ? [0xb39a72, 0x9c7550, 0xc9bb98, 0] : flameOf(look.color);
    return {
      paint: look.color, 'paint:hood': raw ? K.PRIMER : look.color, 'paint:cab': raw ? K.PRIMER : look.color, 'paint:doorR': bare ? (raw ? K.OXIDE : 0x9fb0a4) : look.color, 'paint:fender': raw ? K.OXIDE : look.color,
      // where the flames start the shell itself is yellow (a wreck: what is left of it)
      ...Object.fromEntries(['hood', 'cab', 'fender', 'fenderL'].map((n) => ['paint:fire-' + n, stage === 3 || stage === 0 ? fire : raw && n !== 'fenderL' ? (n === 'fender' ? K.OXIDE : K.PRIMER) : look.color])),
      fire, heart, line, hub,
    };
  },
  restore: {
    wear: [0.9, 0.2, 0, 0],
    wheels: [{ rim: 'bare', hub: K.RUSTY, white: false, odd: { 0: { rim: 'steel', hub: 0x86492c } } }, { rim: 'bare', hub: 0x4a4f55, white: false }, { rim: 'steel', hub: 0x2f343b, white: false }, null],
  },

  // ---- shape: the body ends at the firewall
  y0: { side: 0.31, front: 0.33, rear: 0.36 },
  plan: [[0, 0.305], [0.2, 0.303], [0.3, 0.29], [0.346, 0.25], [0.37, 0.16], [0.39, 0.06], [0.41, -0.05], [0.436, -0.45], [0.436, -0.85], [0.4, -1.08], [0.31, -1.2], [0.17, -1.26], [0, -1.275]],
  lid: [[-1.28, 0.53], [-1.15, 0.65], [-0.95, 0.735], [-0.4, 0.755], [0, 0.755], [0.31, 0.745]],
  crown: 0.02, humps: [],
  shoulder: { side: 0.034, front: 0.034, rear: 0.06 },
  inset: {
    side: [[0, 0.03], [0.2, 0.004], [0.6, 0], [1, 0.012]],
    front: [[0, 0.02], [0.2, 0.004], [0.6, 0], [1, 0.01]],
    rear: [[0, 0.07], [0.3, 0.02], [0.6, 0], [1, 0.05]],
  },
  rows: [[0, 0, 0], [0.15, 0.15, 0.2], [0.55, 0.5, 0.55], [1, 1, 1]],
  front: [0, 0.15, 0.27], side: [0.21, ROOT, -0.6, -0.85, -1.02], rear: [0, 0.14, 0.27, 0.36],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.3, wellR: 0.4,
  hood: { z0: 0.09, z1: 0.255, bow0: 0.03, bow1: 0.0, w0: 0.33, w1: 0.275, corner: 0.25, gutter: 0.012 },
  trunk: { z0: -1.2, z1: -0.955, bow0: -0.03, bow1: -0.02, w0: 0.235, w1: 0.29, corner: 0.25 },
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
    rows: [0, 0.16, 0.5, 0.8, 1], roof: [[-0.84, 1.13], [-0.62, 1.205], [-0.4, 1.225], [-0.1, 1.165]], crown: 0.045, spine: [-0.3, -0.58], bulge: 0.022, round: 0.075, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    if (c.lip) return { col: role('paint', 0.5) };
    if (c.zone === 'front') return { col: role(STEEL, c.wall === 0 ? 0.6 : 0.85), surf: 'satin' };      // the firewall
    if (c.zone === 'side') {
      if (c.seam) return { col: SEAM, surf: 'matte' };
      if (c.z < DOOR[0] && c.z > DOOR[1]) return { col: c.sx > 0 ? 'paint' : 'paint:doorR', part: c.sx > 0 ? 'doorL' : 'doorR' };
    }
    return { col: c.z > ROOT ? 'paint:fire-hood' : c.z > 0 ? 'paint:hood' : 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: c.round && (c.name === 'ws' || c.name === 'pa') ? 'paint:fire-cab' : 'paint:cab' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const door = c.name === 'wf', part = door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: door ? (c.sx > 0 ? 'paint' : 'paint:doorR') : 'paint:cab', part };
  },
  belt: 0.75,
  door: { hinge: [0.385, -0.03], open: 1.1, stand: [0.98, -0.2] },
  inside: { floor: 0.36, x: 0.36, z0: -0.05, z1: -0.75, seat: [0.18, 0.55, -0.42], rearSeat: null, col: 0xf0e2c4, wheelAt: [0.18, 0.84, -0.2] },
  bay: { floor: 0.55, shelf: 0.68, x: 0.2, battery: [0.17, 0.695, 0.16], rodDown: 0.17 },
  pipe: [0.5, 0.84, 0.5],
  damage: { hood: [0, 0.18], roof: [0, -0.42], deck: null, doors: 0.56, size: 0.35, lift: 0.015 },
  glints: [[0.18, 1.22, 0.7], [-0.18, 1.2, 0.82], [0.28, 1.17, -0.2], [-0.28, 1.17, -0.6], [0, 1.24, -0.4], [0.62, 0.86, -0.84], [-0.62, 0.86, -0.84], [0.28, 0.76, 0.6], [-0.28, 0.76, 0.75], [0.36, 0.82, 1.1], [-0.36, 0.82, 1.1], [0, 0.9, 1.1]],
  fire: { mouths: R.MOUTHS, stubs: R.STUBS, intakes: R.INTAKES, lamp: [0.352, 0.705, 1.095], cut: [[[0.3, 0.42], [0.3, 0.77], [-0.12, 1.16], [-0.5, 1.16], [-0.5, 0.42]], [[0.92, 0.95], [0.92, 1.19], [0.4, 1.19], [0.4, 0.95]]] },      // what the flames light up: z, y on the cab's side and on the scoop
  smoke: { y: 0.95, z: 0.6 }, sump: 0.6, foamMin: 0.22, foamZ: [-1.235, 0.27], foamSeed: 2,
  shadow(k) {
    k.box(0.42, 0.5, 0.52, 0, 0, 0.62, ENG); k.box(0.38, 0.2, 0.44, 0, 0, 1.04, ENG + 0.02); k.box(0.38, 0.44, 0.07, 0, 0, 0.6, 1.095); k.box(0.3, 0.12, 0.9, 0, 0, 0.4, 0.75);
    k.mirror(() => { k.box(0.26, 0.05, 0.5, 0, 0.59, 0.77, this.axR); k.box(0.12, 0.16, 0.42, 0, 0.44, 0.7, 0.56); });
  },
  build(k, shape) {
    const H = this.hood;
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, H, { part: 'hood', nx: 6, nz: 2, tag: () => ({ col: 'paint:fire-hood' }) });
    shape.buildPanel(k, this.trunk, { nx: 4, nz: 2 });
    shape.buildDoorInside(k, { card: 0xd8c39c });
    inside(k, shape);
    // the box under the little lid: the battery, a fuse box
    const y0 = this.bay.floor, za = H.z0 + 0.035, zb = H.z1 - 0.012, w = (z) => lerp(H.w0, H.w1, (z - H.z0) / (H.z1 - H.z0)) - 0.02, top = 0.71, [bx, by, bz] = this.bay.battery;
    k.with({ part: 'bay', surf: 'matte' }, () => {
      k.quad([w(zb), y0, zb], [w(za), y0, za], [-w(za), y0, za], [-w(zb), y0, zb], 0x1b1f24);
      k.mirror(() => k.quad([w(zb), y0, zb], [w(zb), top, zb], [w(za), top, za], [w(za), y0, za], role('paint', 0.35)));
      k.quad([-w(za), y0, za], [-w(za), top, za], [w(za), top, za], [w(za), y0, za], 0x24282e); k.quad([w(zb), y0, zb], [w(zb), top, zb], [-w(zb), top, zb], [-w(zb), y0, zb], 0x24282e);
    });
    k.with({ part: 'bay', surf: 'plastic' }, () => {
      k.box(0.2, 0.13, 0.12, 0x2f6fb0, bx - 0.01, by - 0.075, bz, 0.008); k.box(0.212, 0.022, 0.13, 0x1c2a3c, bx - 0.01, by - 0.014, bz);
      k.with({ surf: 'chrome' }, () => { for (const d of [-1, 1]) k.cyl(0.015, 0.017, 0.022, 0xb9c0c6, bx - 0.01 + d * 0.06, by + 0.006, bz + 0.02, 'y', 7); });
      k.box(0.14, 0.09, 0.09, 0xc8412f, -0.16, 0.6, bz, 0.012);
    });
    hoodInside(k, shape, H.w1 - 0.01, zb);
    this.fender(k);
  },
  /** Bobbed fenders over the rear wheels: a fat rounded band from in front of the wheel over its top, wider at its front end. */
  fender(k) {
    const R0 = this.r + 0.052, n = 10, a0 = 0.06, a1 = 2.62, prof = [[0.71, 0], [0.705, 0.026], [0.678, 0.056], [0.63, 0.076], [0.55, 0.08], [0.47, 0.062], [0.4, 0.02]];      // outer lip first
    const P = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n), f = Math.max(0, 1 - i / 2.2); return prof.map(([x, d]) => { const q = R0 + d * (1 + 0.1 * Math.sin(a)) + 0.012 * f * f; return [x, this.r + Math.sin(a) * q, this.axR + Math.cos(a) * q]; }); });
    k.mirror((sx) => {
      emitGrid(k, P, (i) => ({ col: i < 3 ? (sx < 0 ? 'paint:fire-fender' : 'paint:fire-fenderL') : sx < 0 ? 'paint:fender' : 'paint' }));
      k.with({ surf: 'matte' }, () => {
        for (let i = 0; i < n; i++) k.quad(P[i][6], P[i + 1][6], ...[P[i + 1][0], P[i][0]].map((p) => [p[0] - 0.012, p[1], p[2]]), 0x1b1f24);
        k.fan(P[0].map((p) => [p[0], p[1] + 0.004, p[2]]), role('paint', 0.4)); k.fan(P[n].map((p) => [p[0], p[1] + 0.004, p[2]]).reverse(), role('paint', 0.4));
      });
    });
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.25, 0.555), 0.06, 0xff4a3d, 0.038)),
    reverse: (k, on) => F.chip(k, on.hit('rear', 0.12, 0.42), 0.07, 0.04, 0xffffff, { depth: 0.02 }),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, { p: [0.36, 0.555, 1.095], n: [0, 0, 1] }, 0.036, A, 0.03); F.disc(k, on.hit('rear', 0.25, 0.455), 0.036, A, 0.03);
      F.disc(k, on.hit('top', 0.6, -0.7), 0.034, A, 0.02);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.15, 0.98, 0.12], left: [-0.24, 0.98, 0.1], rear: null, foot: 0.81, squash: 0.85 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, CH = COL.chrome, chrome = (fn) => k.with({ surf: 'chrome' }, fn), plastic = (fn) => k.with({ surf: 'plastic' }, fn);
    this.nose(k);
    stage(k, '3', () => R.engine(k, 'show')); stage(k, '12', () => R.engine(k, 'plain')); stage(k, '0', () => { R.engine(k, 'wreck'); this.tree(k); });
    k.mirror((sx) => { stage(k, '3', () => R.pipes(k, 'show')); stage(k, '12', () => R.pipes(k, 'plain')); stage(k, '0', () => R.pipes(k, 'rusty', sx)); });
    R.bag(Object.assign(k, { part: 'cover@3' }), ENG + 0.005, 0.262, 0.31, 0.8, 1.215); R.bag(Object.assign(k, { part: 'cover@12' }), ENG, 0.19, 0.2, 0.8, 0.98); k.part = 'body';
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      stage(k, '123', () => F.disc(k, on.hit('rear', 0.25, 0.555), 0.054, COL.tail, 0.03)); stage(k, '0', () => K.lens2(k, on.hit('rear', 0.25, 0.555), 0.045, sx > 0 ? 'lost' : 'dull'));
      F.chip(k, on.hit('rear', 0.25, 0.455), 0.052, 0.05, COL.amber, { depth: 0.018, r: 0.4 });
      k.with({ part: door }, () => {
        F.handle(k, on.hit('left', -0.32, 0.655), { w: 0.09 });
        stage(k, sx > 0 ? '0123' : '123', () => chrome(() => { k.tube([[0.39, 0.765, -0.07], [0.455, 0.82, -0.075]], 0.011, CH, 4); k.lathe([[0, -0.03], [0.04, -0.022], [0.052, 0], [0.044, 0.004]].map(([r, z]) => [r, -z]).reverse(), CH, 0.475, 0.85, -0.08, 'z', 9); k.fan(F.ngon(0.044, 9).map(([x, y]) => [0.475 - x, 0.85 + y, -0.084]), COL.glassLo); }));
      });
      // louvres in the trunk lid
      plastic(() => { for (const z of [-1.0, -1.055, -1.11]) { const h = on.hit('top', 0.105, z); k.onto(h.p, h.n, () => { k.with({ surf: 'matte' }, () => k.quad([-0.06, -0.017, 0.004], [0.06, -0.017, 0.004], [0.06, 0.0, 0.004], [-0.06, 0.0, 0.004], 0x1b1f24)); k.with({ surf: 'paint' }, () => k.quad([-0.06, 0.0, 0.016], [0.06, 0.0, 0.016], [0.055, 0.022, 0.003], [-0.055, 0.022, 0.003], role('paint', 1, 0.12))); }, Math.PI); } });
      // side steps on the frame, under the pipes: the pads of a lift press here
      k.with({ surf: 'satin' }, () => k.box(0.17, 0.024, 0.9, 0xa7aeb5, 0.485, 0.293, 0.02));
      k.with({ surf: 'matte' }, () => { for (const x of [0.452, 0.518]) k.quad([x + 0.018, 0.3095, 0.45], [x + 0.018, 0.3095, -0.41], [x - 0.018, 0.3095, -0.41], [x - 0.018, 0.3095, 0.45], 0x3a4048); });
    });
    // tail: plate, and a hoop of chrome under it
    F.plate(k, on.hit('rear', 0, 0.475), { w: 0.21, ht: 0.075, code: [0.03, 0.03, 0.045] });
    stage(k, '123', () => chrome(() => { k.tube([[-0.24, 0.4, -1.2], [-0.25, 0.385, -1.31], [-0.15, 0.375, -1.335], [0.15, 0.375, -1.335], [0.25, 0.385, -1.31], [0.24, 0.4, -1.2]], 0.021, CH, 5); }));
    stage(k, '0', () => k.with({ surf: 'matte' }, () => k.tube([[-0.24, 0.4, -1.2], [-0.25, 0.37, -1.31], [-0.1, 0.33, -1.33], [0.2, 0.25, -1.32]], 0.02, 0x7a4a30, 5)));
    // the bar that parts the windshield
    on.ribbon(k, 'front', [[0, 0.77], [0, 1.16]], 0.036, { col: 'paint:cab', off: 0.024, face: 0.05, filter: (t) => t.surf === 'glass' });
    for (const s of [-1, 1]) F.skyBands(k, { decal: (kk, d, p, o) => on.decal(kk, d, p.map(([x, z]) => [x * 0.5 + s * 0.15 - (s > 0 ? 0 : 0.02), z]), o) }, 0.05, -0.1, 0.16);
    this.paintJob(k, on);
    this.years(k, on);
  },
  /** Frame, front axle, tank, grille, lamps: all that stands in front of the engine. */
  nose(k) {
    const { stage } = K, CH = COL.chrome, chrome = (fn) => k.with({ surf: 'chrome' }, fn), eye = [0.352, 0.705, 1.095];
    k.with({ surf: 'plastic' }, () => { k.mirror(() => k.box(0.055, 0.075, 0.95, COL.trim, 0.165, 0.385, 0.735)); k.box(0.44, 0.045, 0.05, COL.trim, 0, 0.3, this.ax); });
    chrome(() => {
      k.tube([[-0.44, 0.27, this.ax], [-0.3, 0.235, this.ax], [0.3, 0.235, this.ax], [0.44, 0.27, this.ax]], 0.029, CH, 6);
      k.mirror(() => { k.tube([[0.35, 0.25, this.ax - 0.02], [0.24, 0.365, 0.3]], 0.017, CH, 4); });
      k.lathe([[0, -0.225], [0.055, -0.218], [0.088, -0.18], [0.088, 0.18], [0.055, 0.218], [0, 0.225]], CH, 0, 0.375, 1.25, 'x', 11);
      k.tube([[-0.34, 0.6, 1.07], [0.34, 0.6, 1.07]], 0.02, CH, 5); k.mirror(() => k.tube([[0.34, 0.6, 1.07], [0.352, 0.65, 1.075]], 0.026, CH, 5));
    });
    k.with({ surf: 'satin' }, () => { for (const s of [-1, 1]) k.lathe([[0.0935, -0.02], [0.0935, 0.02]], STEEL, s * 0.12, 0.375, 1.25, 'x', 11); k.cyl(0.026, 0.024, 0.03, 0xe3a02f, 0, 0.472, 1.25, 'y', 7); });
    stage(k, '123', () => { R.grille(k); R.wrench(k); }); stage(k, '0', () => R.grille(k, { bars: [0, 3, 5], col: 0x8d7a69, surf: 'satin' }));
    k.mirror((sx) => { stage(k, '123', () => R.lamp(k, eye, 0.112)); stage(k, '0', () => K.lampPod(k, eye, 0.112, { len: 0.19, col: 0x6f5a48, lamp: sx > 0 ? 'lost' : 'dull' })); });
  },
  /** The wreck: a young tree has moved in. */
  tree(k) {
    const z = ENG;
    k.with({ surf: 'matte' }, () => {
      k.tube([[0.02, 0.6, z], [0.0, 0.84, z - 0.02], [0.04, 1.02, z + 0.01]], 0.026, 0x6b5136, 5); k.tube([[0.0, 0.84, z - 0.02], [-0.13, 0.97, z - 0.05]], 0.015, 0x6b5136, 4);
      const puff = (x, y, zz, r, col) => k.lathe([[0, -r * 0.72], [r * 0.8, -r * 0.45], [r, r * 0.05], [r * 0.7, r * 0.6], [0, r * 0.82]], col, x, y, zz, 'y', 6);
      puff(0.06, 1.08, z + 0.03, 0.155, 0x6b9a3f); puff(-0.14, 1.0, z - 0.07, 0.11, 0x4f7f35); puff(0.1, 0.97, z - 0.12, 0.1, 0x7fae4b);
    });
  },
  /** Flames: long licks from the yellow front of cab, roof and fenders. The wreck still shows the ghost of older, plainer ones. */
  paintJob(k, on) {
    const { stage } = K, ghost = () => {
      for (const dir of ['left', 'right']) R.flames(k, on, dir, { from: ROOT, cuts: DOOR, lead: 0.02, filter: (t) => Math.max(...t.p.map((p) => Math.abs(p[0]))) < 0.45, licks: [[0.4, 0.066, 0.56, 0.05, -0.2], [0.53, 0.07, 0.85, 0.04, -0.5], [0.665, 0.068, 0.62, 0.02, -1]] });
      // the roof and the fenders are what the player sees from above
      R.flames(k, on, 'top', { from: -0.17, lead: 0.05, licks: [[-0.25, 0.06, 0.3, 0.05], [-0.135, 0.066, 0.53, 0.04, -0.3], [0, 0.074, 0.42, -0.03, -0.5], [0.135, 0.066, 0.56, -0.04, -0.4], [0.25, 0.06, 0.33, -0.05]] });
      const z = this.axR + Math.cos(lerp(0.06, 2.62, 0.3)) * (this.r + 0.12);
      for (const s of [-1, 1]) R.flames(k, on, 'top', { from: z - 0.045, lead: 0.07, licks: [[s * 0.455, 0.06, 0.32, s * 0.03], [s * 0.558, 0.062, 0.54, s * 0.01, 2], [s * 0.664, 0.058, 0.4, s * -0.01]] });
    }, fresh = () => {
      const skin = (t) => Math.max(...t.p.map((p) => Math.abs(p[0]))) < 0.45;
      for (const dir of ['left', 'right']) R.licks(k, on, dir, { from: ROOT, cuts: DOOR, lead: 0.02, off: 0.0095, filter: skin, list: [[0.392, 0.062, 0.58, 0.02, -0.008], [0.525, 0.072, 1.0, 0.05, -0.02], [0.657, 0.062, 0.74, -0.03, 0.012], [0.53, 0.026, 0.4, 0.08, 0.004, 0.2]] });
      // the roof and the fenders are what the player sees from above
      R.licks(k, on, 'top', { from: -0.17, lead: 0.05, list: [[-0.255, 0.058, 0.36, 0.05, 0.012], [-0.135, 0.064, 0.565, -0.035, 0.024], [0, 0.072, 0.45, 0.03, -0.024], [0.135, 0.064, 0.585, 0.03, -0.026], [0.255, 0.058, 0.42, -0.045, -0.012]] });
      const z = this.axR + Math.cos(lerp(0.06, 2.62, 0.3)) * (this.r + 0.12);
      for (const s of [-1, 1]) R.licks(k, on, 'top', { from: z - 0.045, lead: 0.07, off: 0.0095, list: [[s * 0.474, 0.046, 0.38, s * 0.02, s * -0.006], [s * 0.558, 0.05, 0.6, s * -0.015, s * 0.014], [s * 0.637, 0.041, 0.45, s * -0.02, s * -0.006]] });
    };
    stage(k, '3', fresh); stage(k, '0', ghost);
  },
  /** The years in the field. */
  years(k, on) {
    K.stage(k, '0', () => {
      K.moss(k, on, 'top', -0.2, -0.72, 0.13, { seed: 4, n: 3, puffs: 1 }); K.moss(k, on, 'top', -0.12, -1.05, 0.12, { seed: 7, n: 3, puffs: 1 });
      K.crack(k, on, 'front', -0.17, 0.95, 0.12, { rays: 5 });
      K.tuft(k, on.hit('top', 0.62, -0.6), 0.12); K.tuft(k, on.hit('top', -0.24, 0.17), 0.1, { n: 5 });
      K.tuft(k, { p: [0.16, 0.42, 0.97] }, 0.17);
    });
  },
};
