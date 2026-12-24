// The open tourer (Platinum Club): a car of the thirties, kept like a yacht. A narrow body behind an upright chrome radiator,
// big lamps on a bar, fenders in a second colour that flow in one line from the front wheel down to the running board and up
// over the rear wheel, wire wheels with white walls, and a boat tail decked in varnished mahogany.
import { role, lerp } from '../kit-mesh.js';
import { SEAM, emitGrid } from '../kit-body.js';
import { curve } from '../kit-curve.js';
import { engineBay } from '../kit-inside.js';
import { openCar } from '../kit-open.js';
import * as F from '../kit-parts.js';
import { lampPod, blade } from '../kit-classic.js';
const { COL, GLASS } = F, PAINT = role('paint').id;

const DOOR = [0.2, -0.32], CANVAS = 0xb59b74, LEATHER = 0x8f2f2a, WOOD = [0x9a5426, 0xb0652f], LINE = 0xe8d3a4;
/** Fenders that go with each club paint. */
const SECOND = { 0x1d2026: 0xdccfae, 0xf4f1ea: 0x6e1f2c, 0x6e1f2c: 0x1b1719, 0x1f3a5f: 0xddd5c2, 0xd9b26a: 0x4a2a20, 0x2f4a3c: 0xe0d4b4, 0x8a8f96: 0x1f3350 };

export default {
  id: 'classic', deep: 2,
  L: 2.8, W: 1.28, r: 0.3, wr: 0.2, ax: 0.98, axR: -0.86, yb: 0.66, sill: 0.33, top: 1.21,
  wx: 0.6, wxf: 0.61, rim: 'wire', hub: 0xe2e6ea, white: true, openWheels: true,
  palette: (look) => ({ paint: look.color, paint2: SECOND[look.color] ?? 0xe0d4b4 }),
  open: { card: 0x7a2824, leather: LEATHER, piping: 0xf0e2c6, canvas: CANVAS, screen: 0xd9dee2, hoops: false, seatW: 0.33, elbow: 0.145, foldReach: 0.17 },

  // ---- shape: the narrow body
  y0: { side: 0.31, front: 0.36, rear: 0.4 },
  plan: [[0, 1.185], [0.12, 1.184], [0.19, 1.168], [0.224, 1.11], [0.25, 0.95], [0.31, 0.68], [0.385, 0.4], [0.448, 0.12], [0.47, -0.15], [0.462, -0.42], [0.42, -0.7], [0.335, -0.97], [0.21, -1.19], [0.09, -1.315], [0, -1.345]],
  lid: [[-1.35, 0.57], [-1.2, 0.652], [-1.0, 0.722], [-0.7, 0.768], [-0.4, 0.775], [0, 0.772], [0.35, 0.785], [0.8, 0.778], [1.18, 0.76]],
  crown: 0.03, humps: [],
  shoulder: { side: 0.03, front: 0.024, rear: 0.045 },
  inset: { side: [[0, 0.05], [0.2, 0.012], [0.6, 0], [1, 0.02]], front: [[0, 0.01], [0.2, 0], [1, 0.006]], rear: [[0, 0.12], [0.35, 0.045], [0.7, 0], [1, 0.03]] },
  rows: [[0, 0, 0], [0.18, 0.12, 0.22], [0.6, 0.5, 0.6], [1, 1, 1]],
  front: [0, 0.13, 0.19], side: [0.98, 0.62, 0.36, -0.55, -0.752, -0.97], rear: [0, 0.09, 0.2],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.3, wellR: 0.4,
  hood: { z0: 0.36, z1: 1.13, bow0: 0.03, bow1: 0.0, w0: 0.31, w1: 0.17, corner: 0.17, gutter: 0.014 },
  trunk: { z0: -1.24, z1: -0.75, bow0: -0.03, bow1: -0.04, w0: 0.11, w1: 0.345, corner: 0.12 },
  /** The raised soft top; its first two columns are the windshield. */
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.315], top: [0, 0.2], n: 2 },
      { name: 'pa', base: [0.33, 0.285], top: [0.315, 0.175], n: 1 },
      { name: 'wf', base: [0.395, 0.215], top: [0.355, 0.14], n: 2 },
      { name: 'pb', base: [0.418, -0.3], top: [0.37, -0.3], n: 1 },
      { name: 'pc', base: [0.41, -0.47], top: [0.355, -0.45], n: 1 },
      { name: 'rw', base: [0.33, -0.655], top: [0.27, -0.6], n: 2 },
      { name: 'end', base: [0, -0.685], top: [0, -0.64] },
    ],
    rows: [0, 0.09, 0.5, 0.92, 1], roof: [[-0.65, 1.1], [-0.45, 1.185], [-0.2, 1.21], [0.03, 1.14], [0.135, 1.052], [0.2, 1.045]], crown: 0.03, spine: [-0.05, -0.4], bulge: 0.012, round: 0.034, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    if (c.lip) return { col: COL.trim, surf: 'plastic' };
    if (c.zone === 'front') return { col: COL.chrome, surf: 'chrome' };      // the radiator's shell
    if (c.zone === 'side') {
      if (c.seam) return { col: SEAM, surf: 'matte' };
      if (c.z < DOOR[0] && c.z > DOOR[1]) return { col: 'paint', part: c.sx > 0 ? 'doorL' : 'doorR' };
      if (c.z > 1.1 && c.wall >= 0) return { col: COL.chrome, surf: 'chrome' };
    }
    return { col: 'paint' };
  },
  cab(c) {
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    if ((c.name === 'ws' || c.name === 'pa') && !c.round && c.roof < 0) {
      if (c.name === 'ws' && glass) return { col: g, surf: 'glass', depth: 0.008, step: COL.dark };
      return { col: COL.chrome, surf: 'chrome' };
    }
    if (glass && ['wf', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.008, part: 'top', step: c.name === 'wf' ? 0xd9dee2 : COL.dark };
    return { col: CANVAS, surf: 'matte', part: 'top' };
  },
  belt: 0.755,
  door: { hinge: [0.44, 0.208], open: 1.1, stand: [1.1, -0.12] },
  inside: { floor: 0.36, x: 0.42, z0: 0.24, z1: -0.55, seat: [0.2, 0.52, -0.2], rearSeat: null, col: LEATHER, wheelAt: [0.2, 0.86, 0.04] },
  bay: { floor: 0.42, shelf: 0.62, x: 0.165, slope: true, battery: [0.09, 0.66, 0.99], engine: [-0.03, 0.66] },
  pipe: [-0.3, 0.34, -1.33],
  damage: { hood: [0.02, 0.68], roof: null, deck: null, doors: 0.56, size: 0.4, lift: 0.006 },
  glints: [[0.3, 1.02, 0.2], [-0.3, 1.02, 0.2], [0.6, 0.71, 0.98], [-0.6, 0.71, 0.98], [0.6, 0.71, -0.86], [-0.6, 0.71, -0.86], [0.48, 0.66, 0], [-0.48, 0.66, -0.2], [0, 0.84, 1.18], [0, 0.76, -0.95]],
  smoke: { y: 0.82, z: 0.7 }, sump: 0.72, foamMin: 0.12, foamSeed: 0, foamZ: [-1.27, 1.1],
  shadow(k) { k.mirror(() => { k.box(0.24, 0.03, 0.5, 0, 0.58, 0.62, this.ax); k.box(0.22, 0.03, 0.5, 0, 0.58, 0.62, this.axR); k.box(0.2, 0.03, 0.9, 0, 0.58, 0.3, 0.05); }); },
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, (c) => this.cab(c)).buildCowl(k, { col: 'paint', rearCol: 'paint' });
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 4, nz: 3 });
    // the deck: mahogany planks between two lines of pale wood
    shape.buildPanel(k, this.trunk, { nx: 6, nz: 2, tag: (c) => ({ col: WOOD[Math.floor((c.u + 1) * 3) % 2], surf: 'paint' }) });
    openCar(k, shape); engineBay(k, shape);
    this.fenders(k, shape);
  },
  /** The line of a fender [z, y]: from ahead of the front wheel to behind the rear one. */
  path() {
    const R = 0.362, r = this.r, L = [], arc = (z, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); L.push([z + Math.cos(a) * R, r + Math.sin(a) * R]); } };
    arc(this.ax, 0.38, 2.1, 5);
    L.push([0.66, 0.548], [0.52, 0.428], [0.4, 0.352], [0.29, 0.322], [-0.36, 0.322], [-0.44, 0.35]);
    arc(this.axR, 0.42, 2.5, 6);
    L.push([-1.23, 0.45], [-1.32, 0.4]);
    return L;
  },
  /** One domed band on each side along that line, its inner edge in the body, dark underneath. */
  fenders(k, shape) {
    const L = this.path(), n = L.length, prof = [[0.724, -0.012], [0.716, 0.002], [0.688, 0.016], [0.6, 0.028], [0.5, 0.018]], width = curve([[-1.34, 0.6], [-1.15, 0.94], [-0.86, 1], [1.05, 1], [1.33, 0.86]]);
    const P = L.map(([z, y], i) => {
      const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, s = ny < 0 ? -1 : 1;      // across the line, upwards
      const flat = z < 0.33 && z > -0.4, w = width(z), at = ([x, d]) => { const q = flat ? d * 0.35 : d; return [0.5 + (x - 0.5) * w, y + ny * s * q, z + nz * s * q]; };
      const xi = z > 1.17 ? 0.4 : Math.max(0.24, shape.half(z) - 0.02);
      return [...prof.map(at), at([xi, 0]).map((v, e) => (e ? v : xi))];
    });
    k.mirror(() => {
      emitGrid(k, P, (c, r) => { const z = (L[c][0] + L[c + 1][0]) / 2; return z < 0.33 && z > -0.4 && r >= 2 && r <= 3 ? { col: 0x24272c, surf: 'rubber' } : { col: r === 1 && z < 0.33 && z > -0.4 ? COL.chrome : 'paint2', surf: r === 1 && z < 0.33 && z > -0.4 ? 'chrome' : 'paint' }; });
      k.with({ surf: 'matte' }, () => { for (let i = 0; i + 1 < n; i++) k.quad(P[i][5], P[i + 1][5], ...[P[i + 1][0], P[i][0]].map((p) => [p[0] - 0.01, p[1] - 0.004, p[2]]), 0x1b1f24); });
    });
  },
  lamps: {
    brake: (k) => k.mirror(() => k.lathe([[0.046, 0], [0.04, 0.03], [0, 0.044]].map(([r, z]) => [r, -z]).reverse(), 0xff4a3d, 0.58, 0.5, -1.312, 'z', 7)),
    reverse: (k, on) => F.chip(k, on.hit('rear', 0, 0.66), 0.075, 0.04, 0xffffff, { depth: 0.02 }),
    hazard: (k, on) => k.mirror(() => { const A = 0xffb02e; F.disc(k, on.hit('top', 0.6, 1.12), 0.036, A, 0.034); F.disc(k, on.hit('top', 0.6, -1.05), 0.036, A, 0.034); }),
  },

  // ---- fittings
  details(k, shape, on) {
    const paint = (t) => t.surf === 'paint' && !t.lay && t.r[0] === PAINT, C = COL.chrome;
    // radiator: dark core, three bars, cap with a drop of glass
    k.onto([0, 0.565, 1.183], [0, 0, 1], () => { k.with({ surf: 'matte' }, () => k.puck(F.rrect(0.27, 0.3, 0.06, 2), 0.008, COL.dark)); k.with({ surf: 'chrome' }, () => { for (const x of [-0.07, 0, 0.07]) k.box(0.03, 0.29, 0.02, C, x, 0, 0.012); }); });
    k.with({ surf: 'chrome' }, () => { k.lathe([[0.034, 0], [0.034, 0.024], [0.016, 0.034], [0.012, 0.05]], C, 0, 0.768, 1.13, 'y', 6); k.lathe([[0.012, 0.05], [0.026, 0.075], [0, 0.125]], 0xf2c46a, 0, 0.768, 1.13, 'y', 6); });
    k.with({ surf: 'chrome' }, () => k.tube([[-0.36, 0.64, 1.15], [0, 0.625, 1.215], [0.36, 0.64, 1.15]], 0.016, C, 5));
    blade(k, [[-0.55, 0.36, 1.332], [-0.3, 0.36, 1.362], [0, 0.36, 1.37], [0.3, 0.36, 1.362], [0.55, 0.36, 1.332]], 0.055, 0.02);
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      lampPod(k, [0.31, 0.715, 1.17], 0.098, { len: 0.2, col: C, rim: C, seg: 9 });
      k.with({ surf: 'chrome' }, () => k.box(0.03, 0.03, 0.2, C, 0.17, 0.36, 1.26));
      F.chip(k, on.hit('top', 0.6, 1.12), 0.05, 0.05, COL.amber, { depth: 0.022 }); F.chip(k, on.hit('top', 0.6, -1.05), 0.05, 0.05, COL.amber, { depth: 0.022 });
      // tail lamp in a chrome cup on the end of the fender
      k.with({ surf: 'chrome' }, () => k.lathe([[0.03, 0.07], [0.048, 0.02], [0.05, -0.012]].reverse(), C, 0.58, 0.5, -1.29, 'z', 7));
      k.with({ surf: 'lens' }, () => k.lathe([[0.043, 0], [0.036, 0.024], [0, 0.036]].map(([r, z]) => [r, -z]).reverse(), COL.tail, 0.58, 0.5, -1.304, 'z', 7));
      // louvres in the hood's side, a chrome line from the radiator to the door and on to the tail
      for (let i = 0; i < 4; i++) { const z = 0.86 - i * 0.085; on.decal(k, 'left', [[z, 0.5], [z - 0.036, 0.5], [z - 0.036, 0.64], [z, 0.64]], { col: COL.dark, surf: 'matte', off: 0.004, filter: paint }); }
      for (const [a, b] of [[1.09, 0.209], [0.19, -0.31], [-0.33, -1.1]]) on.ribbon(k, 'left', [[a, 0.695], [b, b < -1 ? 0.625 : 0.695]], 0.026, { col: C, surf: 'chrome', off: 0.005, face: 0.1, filter: paint });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.24, 0.62)); F.mirror(k, [0.405, 0.8, 0.165], { col: C, size: 0.9 }); });
      on.ribbon(k, 'top', [[0.325, -0.79], [0.115, -1.2]], 0.02, { col: LINE, off: 0.005, filter: paint });
    });
    F.plate(k, on.hit('rear', 0, 0.52), { w: 0.2, ht: 0.07, code: [0.035, 0.035, 0.05] });
    F.exhaust(k, -0.3, 0.34, -1.27, 0.034, 0.12);
    k.with({ part: 'hood', surf: 'chrome' }, () => k.box(0.026, 0.024, 0.6, C, 0, shape.lid(0, 0.75) + 0.008, 0.75));
  },
};
