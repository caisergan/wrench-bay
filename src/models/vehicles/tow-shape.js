// The tow truck's body: a stubby work truck with a painted service body (tool lockers left and right of an open deck),
// a recovery boom with its winch, a rack behind the cab, light bars and lamps. Level 1 is a light truck in yellow, level 2
// a heavy wrecker in red with double rear wheels, level 3 the same wrecker with the dispatcher's radio gear.
// The wheel-lift at the tail moves and is made in tow.js.
import { role, rrect } from '../cars/kit-mesh.js';
import { Shape, SEAM } from '../cars/kit-body.js';
import { inside } from '../cars/kit-inside.js';
import * as F from '../cars/kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;
export const STEEL = 0xaeb6bc, STEEL_D = 0x6b747c, HAZ = 0xf6c12f, CABLE = 0x3a4047;
const AMBER = [0xb9701c, 0xffb52e];

/** Arches with a little more air than a car's: the tail sinks when a car hangs on it. */
class TruckShape extends Shape {
  _columns() { for (const a of this.arches) a.R += 0.02; super._columns(); }
}
/** A straight bar of w x h from A to B. */
export function bar(k, A, B, w, h, col, ch = 0.012) {
  const d = B.map((v, i) => v - A[i]), l = Math.hypot(...d);
  k.onto(A.map((v, i) => (v + B[i]) / 2), d, () => k.box(w, h, l, col, 0, 0, 0, ch));
}
/** Yellow and black blocks side by side along x, centred. */
export function hazard(k, w, h, d, n, x, y, z) { for (let i = 0; i < n; i++) k.box(w / n, h, d, i % 2 ? COL.dark : HAZ, x - w / 2 + w / n * (i + 0.5), y, z); }

const LIGHT = {
  id: 'tow-1', heavy: false, r: 0.33, wr: 0.26, wx: 0.69, ax: 1.15, axR: -0.95, sill: 0.36, top: 1.62, belt: 0.985,
  palette: { paint: 0xf0b429, roof: 0xf6ecd8, paint2: 0xee8c3a, wing: COL.trim }, hub: 0xe8e2d2,
  pivotY: 0.5, pivotZ: -1.76, half: 0.8, door: [0.735, 0.135], gap: -0.06, bed: 0.76, rail: 1.1,
  lid: [[1.0, 0.972], [1.4, 0.95], [1.62, 0.905], [1.78, 0.8]],
  cab: { ws: [1.02, 0.68], pa: [0.6, 0.93, 0.51, 0.62], wf: [0.7, 0.8, 0.605, 0.535], pb: [0.722, 0.165, 0.625, 0.17], pc: [0.715, 0.1, 0.615, 0.115], rw: [0.58, 0.012, 0.49, 0.05], end: [0, 0.038] },
  roof: [[0.03, 1.57], [0.2, 1.607], [0.4, 1.62], [0.68, 1.575]], spine: [0.45, 0.2],
  hood: [0.985, 1.62], well: [0.38, 0.5], seat: [0.3, 0.8, 0.36], floor: 0.5, wheelAt: [0.3, 1.075, 0.55],
  head: 1.2, bar: { y: 1.655, z: 0.34, w: 0.95 }, boom: { foot: -0.36, head: [1.78, -1.4], w: 0.19 },
};
const HEAVY = {
  id: 'tow-2', heavy: true, r: 0.38, wr: 0.22, wx: 0.705, ax: 1.1, axR: -0.9, sill: 0.42, top: 1.8, belt: 1.125,
  palette: { paint: 0xd94848, roof: 0xf4f1ea, paint2: 0xf6ecd8, wing: COL.trim }, hub: 0xd5dade,
  pivotY: 0.56, pivotZ: -1.78, half: 0.812, door: [0.605, -0.005], gap: -0.19, bed: 0.88, rail: 1.25,
  lid: [[0.9, 1.112], [1.35, 1.09], [1.6, 1.05], [1.78, 0.93]],
  cab: { ws: [0.89, 0.6], pa: [0.62, 0.81, 0.53, 0.54], wf: [0.72, 0.67, 0.625, 0.455], pb: [0.738, 0.025, 0.645, 0.03], pc: [0.73, -0.04, 0.635, -0.025], rw: [0.59, -0.122, 0.505, -0.09], end: [-0.135, -0.1] },
  roof: [[-0.1, 1.75], [0.05, 1.787], [0.3, 1.8], [0.6, 1.752]], spine: [0.36, 0.08],
  hood: [0.855, 1.62], well: [0.38, 0.32], seat: [0.31, 0.93, 0.23], floor: 0.6, wheelAt: [0.31, 1.21, 0.42],
  head: 1.35, bar: { y: 1.835, z: 0.24, w: 1.05 }, boom: { foot: -0.5, head: [2.0, -1.42], w: 0.16 },
};

export function truckSpec(level) {
  const top = level >= 3, S = level >= 2 ? HEAVY : LIGHT, hv = S.heavy, H = S.half, C = S.cab, [dF, dR] = S.door;
  const tail = -1.695, z1 = S.gap - 0.04, z0 = -1.625, wb = 0.47;      // the deck's front and rear edge, its half width
  const amber = { left: AMBER, right: AMBER };
  return {
    ...S, id: 'tow-' + (top ? 3 : level), S, L: 3.6, W: 1.6, yb: S.belt, rim: 'steel', sway: 0.7, steerK: 1,
    shape() { return new TruckShape(this); },
    y0: { side: S.sill, front: S.sill - 0.06, rear: S.sill + 0.02 },
    plan: [[0, 1.77], [0.36, 1.762], [0.6, 1.73], [H - 0.06, 1.63], [H - 0.012, 1.46], [H, S.ax + 0.05], [H - 0.004, 0.6], [H - 0.004, 0], [H, -0.5], [H + 0.003, S.axR], [H, -1.4], [H - 0.008, -1.58], [H - 0.04, -1.668], [0.6, -1.69], [0.3, tail], [0, tail]],
    lid: [[-1.72, S.rail], [S.gap - 0.0085, S.rail], [S.gap + 0.0085, S.belt], ...S.lid], crown: 0.018, humps: [{ z: S.ax, w: 0.46, h: 0.014 }],
    shoulder: { side: 0.03, front: 0.05, rear: 0.03 },
    inset: {
      side: [[0, 0.03], [0.14, 0.012], [0.42, 0.004], [0.76, 0], [0.8, 0.004], [1, 0.014]],
      front: [[0, -0.012], [0.3, -0.012], [0.32, 0.012], [0.9, 0.014], [1, 0.035]],
      rear: [[0, 0.006], [0.28, 0.004], [1, 0.01]],
    },
    flare: { w: 0.11, out: 0.014 },
    rows: [[0, 0, 0], [0.14, 0.3, 0.27], [0.42, 0.37, 0.4], [0.76, 0.9, 0.8], [1, 1, 1]],
    front: [0, 0.2, 0.42, 0.62], side: [0.3, -0.3], rear: [0, 0.3, 0.6, 0.7],
    seams: [{ name: 'a', z: dF }, { name: 'b', z: dR }, { name: 'c', z: S.gap }],
    wellF: S.well[0], wellR: S.well[1], archSeg: 7, lip: 0.035, lipIn: 0.02,
    hood: { z0: S.hood[0], z1: S.hood[1], bow0: 0.07, bow1: 0.045, w0: 0.65, w1: 0.58, corner: 0.62 },
    trunk: { z0, z1, bow0: 0, bow1: 0, w0: wb, w1: wb, corner: 0.62, bed: S.bed },
    cabin: {
      cols: [
        { name: 'ws', base: [0, C.ws[0]], top: [0, C.ws[1]], n: 3 },
        ...['pa', 'wf', 'pb', 'pc', 'rw'].map((name, i) => ({ name, base: C[name].slice(0, 2), top: C[name].slice(2), n: [1, 2, 1, 2, 3][i] })),
        { name: 'end', base: [0, C.end[0]], top: [0, C.end[1]] },
      ],
      rows: [0, 0.08, 0.5, 0.89, 1], roof: S.roof, crown: 0.028, spine: S.spine, bulge: 0.018, round: 0.042, roofRows: [0.12, 0.5, 1],
    },
    // ---- colours of the shell, cell by cell
    wall(c) {
      const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
      if (c.lip) return dark;
      if (c.ring >= 0 && c.z < S.gap - 0.01) return { col: c.ring ? STEEL : role(STEEL, 0.8), surf: 'satin' };      // steel lids on the lockers
      if (c.zone === 'side') {
        if (c.seam && !c.arch) return c.seam === 'c' ? { col: COL.dark, surf: 'matte' } : { col: SEAM, surf: 'matte' };
        if (c.wall === 0 && !c.arch) return dark;
        const door = !c.arch && c.z < dF && c.z > dR;
        return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
      }
      if (c.wall === 0) return { col: STEEL, surf: 'satin' };
      if (c.wall === 1) return { col: COL.dark, surf: 'matte' };
      if (c.wall === 2 && c.zone === 'front') return { col: COL.dark, surf: 'matte', depth: ax > 0.42 ? 0.018 : 0.032, step: COL.dark };
      if (c.wall === 3 && c.zone === 'rear' && ax > 0.6) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
      return { col: 'paint' };
    },
    cab(c) {
      if (c.roof >= 0 || c.round) return { col: 'roof' };
      const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
      const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
      if (glass && ['ws', 'wf', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
      return { col: 'paint', part };
    },
    // ---- the cab: its seat is higher than a car's, a step hangs under each door
    door: { hinge: [H - 0.045, dF + 0.008], open: 1.12, stand: [H + 0.42, dR + 0.05] },
    inside: { floor: S.floor, x: H - 0.1, z0: dF + 0.015, z1: dR - 0.02, seat: S.seat, rearSeat: null, col: hv ? 0x4a5a6b : 0x7a5238, wheelAt: S.wheelAt },
    driver: (k, on) => F.driverGlass(k, on, { front: [S.seat[0] - 0.02, S.head, 0.17], left: [S.seat[2] + 0.02, S.head, 0.13], rear: [S.seat[0] - 0.02, S.head, 0.16], foot: S.belt + 0.03 }),
    build(k, shape) {
      shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
      shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
      shape.buildBed(k, { liner: 0x4a525a, floor: 0x545d66, rib: 0x626c76, ribs: [0, 0.2, 0.38] });
      shape.buildDoorInside(k, { card: 0x4f4a45 });
      inside(k, shape);
    },
    shadow(k) {
      const { foot, head } = S.boom;
      bar(k, [0, S.bed, foot], [0, head[0] - 0.06, head[1]], hv ? 0.5 : 0.2, 0.18, 0, 0);
      k.box(S.bar.w, 0.1, 0.12, 0, 0, S.bar.y + 0.04, S.bar.z);
      if (hv) k.mirror((sx) => { if (sx > 0 || top) k.box(0.09, 0.8, 0.09, 0, 0.665, S.belt + 0.42, S.gap - 0.05); });
    },
    // ---- lamps while they shine
    mixes: [[], ['work', 'barA'], ['work', 'barB']],
    lit: {
      brake(k, on) {
        k.mirror(() => {
          on.decal(k, 'rear', [[0.58, S.sill + 0.4], [H, S.sill + 0.4], [H, S.rail], [0.58, S.rail]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL });
          pod(k, 0.105, 0.085, 0.012, 0xff4a3d, -0.062);
        });
      },
      reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.52, S.sill + 0.25), 0.075, 0.06, 0xffffff, { depth: 0.018 })),
      work: (k) => k.mirror(() => pod(k, 0.1, 0.085, 0.012, 0xfffbe6, 0.062)),
      barA: (k) => { F.beaconLit(k, { ...S.bar, ...amber }, 1); if (hv) F.beaconLit(k, second, -1); },
      barB: (k) => { F.beaconLit(k, { ...S.bar, ...amber }, -1); if (hv) F.beaconLit(k, second, 1); },
    },
    details(k, shape, on) {
      const skin = (t) => t.surf === 'paint' && !t.lay, line = (dir, pts, o) => on.ribbon(k, dir, pts, 0.013, { col: SEAM, surf: 'matte', off: 0.004, filter: skin, ...o });
      const R = S.r + 0.0735, y1 = S.sill + 0.4, arch = [S.ax - R - 0.06, S.axR + R + 0.06, S.axR - R - 0.06];
      k.mirror((sx) => {
        const door = sx > 0 ? 'doorL' : 'doorR';
        for (const z of [S.ax, S.axR]) F.archTrim(k, on, z, S.r, R, 0.05, { zMax: 1.6, zMin: -1.6 });
        // livery: a band of the second colour along cab and lockers, broken by the arches
        for (const [a, b] of [[dF - 0.012, dR + 0.012], [dR - 0.012, S.gap + 0.012], [S.gap - 0.012, arch[1] + 0.012]]) on.ribbon(k, 'left', [[a, y1 - 0.13], [b, y1 - 0.13]], 0.085, { col: 'paint2', off: 0.0045, filter: skin });
        // the front: lamps, indicators
        const fy = S.sill + 0.63 * (S.belt - S.sill) - 0.045;
        if (hv) { F.chip(k, on.hit('front', 0.555, fy), 0.17, 0.13, COL.headRim, { surf: 'chrome', depth: 0.022, r: 0.2 }); F.chip(k, on.hit('front', 0.555, fy), 0.135, 0.095, COL.head, { depth: 0.03, r: 0.2 }); }
        else F.roundLamp(k, on.hit('front', 0.54, fy), 0.085, { depth: 0.026 });
        F.chip(k, on.hit('front', hv ? 0.69 : 0.685, fy), 0.05, 0.11, COL.amber, { depth: 0.014 });
        F.chip(k, on.hit('rear', 0.52, S.sill + 0.25), 0.06, 0.045, COL.white, { depth: 0.012 });
        k.with({ part: door }, () => {
          F.handle(k, on.hit('left', S.seat[2] - 0.03, S.belt - 0.13), { col: COL.trim, surf: 'plastic', w: 0.13 });
          mirror(k, [C.wf[0] - 0.045, S.belt + 0.05, dF - 0.035], hv);
        });
        // locker doors: shut seams, handles
        const t = S.rail - 0.075, low = y1 - 0.075, over = S.r + R + 0.085, zs = [z1 - 0.045, hv ? null : arch[1] + 0.03, S.axR, -1.53];
        const cuts = zs.filter((z) => z !== null);
        line('left', [[cuts[0] + 0.0065, t], [-1.5365, t]]);
        cuts.forEach((z, i) => {
          line('left', [[z, !hv && i < 2 ? low : over], [z, t - 0.0065]]);
          if (i) on.decal(k, 'left', rrect(0.1, 0.036, 0.012, 0).map(([u, v]) => [(z + cuts[i - 1]) / 2 + u, t - 0.055 + v]), { col: COL.dark, surf: 'plastic', off: 0.007, filter: skin });
        });
        // the step: a steel tread on two brackets under the door, where people put their foot
        const sy = S.seat[1] * 0.42, m = dR + 0.19;
        k.with({ surf: 'satin' }, () => { k.box(0.17, 0.03, 0.46, STEEL, H + 0.03, sy - 0.015, m); });
        k.with({ surf: 'matte' }, () => k.box(0.11, 0.008, 0.38, COL.dark, H + 0.035, sy + 0.002, m));
        k.with({ surf: 'plastic' }, () => { for (const z of [m - 0.17, m + 0.17]) bar(k, [H - 0.13, S.sill + 0.03, z], [H, sy - 0.02, z], 0.03, 0.03, COL.trim, 0); });
        // grab handle behind the door
        k.with({ surf: 'chrome' }, () => k.tube([[C.pc[0] + 0.004, S.belt + 0.06, dR - 0.045], [C.pc[0] + 0.03, S.belt + 0.09, dR - 0.05], [C.pc[0] - 0.02, S.belt + 0.33, dR - 0.045], [C.pc[0] - 0.05, S.belt + 0.35, dR - 0.04]], 0.013, COL.chrome, 5));
        rack(k); tailPost(k);
        // hazard blocks low on the tail, clear of the wheel-lift
        if (!hv) k.with({ surf: 'plastic' }, () => hazard(k, 0.36, 0.07, 0.016, 4, 0.56, S.sill + 0.1, tail - 0.004));
      });
      // grille, badge, plates
      const g = (x) => on.hit('front', x, S.sill + 0.33).p[2] + 0.02, gy = S.sill + 0.2, gh = (S.belt - S.sill) * 0.46;
      if (hv) {
        k.with({ surf: 'chrome' }, () => { for (let i = -2; i <= 2; i++) k.box(0.045, gh, 0.03, COL.chrome, i * 0.155, gy + gh / 2 + 0.03, 1.757); k.box(0.86, 0.04, 0.035, COL.chrome, 0, gy + gh + 0.03, 1.755); });
        k.with({ surf: 'chrome' }, () => { k.tube([[-0.5, S.sill + 0.08, 1.775], [-0.5, S.sill + 0.34, 1.785], [-0.44, S.sill + 0.4, 1.785], [0.44, S.sill + 0.4, 1.785], [0.5, S.sill + 0.34, 1.785], [0.5, S.sill + 0.08, 1.775]].map(([x, y, z]) => [x, y, z - 0.008]), 0.026, COL.chrome, 6); });
      } else F.slats(k, -0.42, 0.42, [0.62, 0.69, 0.76], (x) => g(x) - 0.004, { n: 4, h: 0.028 });
      F.disc(k, on.hit('top', 0, 1.66), 0.035, COL.chrome, 0.012, 'chrome');
      F.plate(k, on.hit('front', 0, S.sill + 0.05), { ht: 0.08 });
      if (hv) for (const x of [-0.2, 0.2]) on.ribbon(k, 'top', [[x, S.hood[1] - 0.05], [x, S.hood[0] + 0.03]], 0.14, { col: 'paint2', off: 0.005, filter: (t) => t.part === 'hood' && skin(t) });
      else F.exhaust(k, -0.6, 0.31, -1.63, 0.032);
      // the tail: a warning band between the lamps, the number plate under it
      for (let i = 0; i < 8; i++) on.decal(k, 'rear', [[-0.56 + i * 0.14, S.rail - 0.17], [-0.42 + i * 0.14, S.rail - 0.17], [-0.42 + i * 0.14, S.rail - 0.075], [-0.56 + i * 0.14, S.rail - 0.075]], { col: i % 2 ? COL.dark : HAZ, surf: 'plastic', off: 0.005, max: -1.6, filter: skin });
      F.plate(k, on.hit('rear', -0.36, S.rail - 0.27), { w: 0.26, ht: 0.075 });
      deck(k); boom(k);
      F.lightBar(k, { ...S.bar, ...amber });
      if (hv) { bossBar(k); stack(k, 1); if (top) { stack(k, -1); radio(k); } }
      F.skyBands(k, on, C.ws[0] - 0.05, C.ws[1], 0.42);
      F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.42, C.ws[0] - 0.055, -0.03, C.ws[0] - 0.12], [0.09, C.ws[0] - 0.035, 0.47, C.ws[0] - 0.125]]);
    },
  };

  /** Truck mirror: a tall glass on two arms. */
  function mirror(k, [x, y, z], big) {
    const h = big ? 0.24 : 0.19;
    k.at(x, y, z, 0, -0.1, 0, () => {
      k.with({ surf: 'plastic' }, () => { for (const v of [0.03, h - 0.02]) k.box(0.12, 0.018, 0.022, COL.trim, 0.05, v, 0); k.box(0.1, h, 0.06, COL.trim, 0.145, h / 2, 0, 0.018); });
      k.with({ surf: 'glass' }, () => k.quad([0.185, 0.022, -0.0335], [0.105, 0.022, -0.0335], [0.105, h - 0.022, -0.0335], [0.185, h - 0.022, -0.0335], COL.glassLo));
    });
  }
  /** Tube frame behind the cab: it keeps the load off the rear window and carries the turning beacon. */
  function rack(k) {
    const y = S.rackY, z = S.gap - 0.075;
    k.with({ surf: 'satin' }, () => { k.tube([[0.56, S.rail - 0.01, z], [0.56, y - 0.07, z], [0.5, y, z], [0, y, z]], 0.026, STEEL_D, 5); k.tube([[0.555, S.rail + 0.2, z], [0, S.rail + 0.2, z]], 0.017, STEEL_D, 5); });
  }
  /** Post at the tail with a red lamp and a work lamp, high enough to be seen over a car on the hook. */
  function tailPost(k) {
    k.with({ surf: 'satin' }, () => k.box(0.05, 0.2, 0.05, STEEL_D, S.postX, S.rail + 0.1, -1.6));
    pod(k, 0.15, 0.27, 0.075, COL.trim, 0, -0.045, 'plastic', hv ? 0 : 0.018);
    pod(k, 0.09, 0.07, 0.008, COL.tail, -0.062, 0, 'lens', 0); pod(k, 0.085, 0.07, 0.008, COL.head, 0.062, 0, 'lens', 0);
  }
  function pod(k, h, w, d, col, dx, dz = 0, surf = null, ch = 0) { k.with(surf ? { surf } : {}, () => k.box(w, h, d, col, S.postX + dx, S.rail + 0.26, -1.6 - 0.045 + dz * -0.95 - 0.004, ch)); }
  /** What lies on the deck: the winch with its cable drum, chains in a tray. */
  function deck(k) {
    const y = S.bed, z = S.boom.foot + 0.07;
    k.with({ surf: 'plastic' }, () => { for (const x of [-1, 1]) k.box(0.05, 0.26, 0.22, STEEL_D, x * 0.3, y + 0.13, z); });
    k.with({ surf: 'satin' }, () => { k.cyl(0.075, 0.075, 0.55, CABLE, 0, y + 0.16, z, 'x', 10); for (const x of [-1, 1]) k.cyl(0.115, 0.115, 0.025, STEEL, x * 0.255, y + 0.16, z, 'x', 10); });
    k.with({ surf: 'paint' }, () => k.box(0.13, 0.16, 0.18, 'paint2', 0.39, y + 0.1, z));      // its motor
    k.with({ surf: 'plastic' }, () => k.box(0.24, 0.1, 0.4, 0x3d6fb6, -0.31, y + 0.05, -1.05));      // a blue crate with straps in it
    k.with({ surf: 'matte' }, () => { k.box(0.18, 0.02, 0.34, 0x24364f, -0.31, y + 0.096, -1.05); k.cyl(0.07, 0.07, 0.03, 0xf39a2c, -0.31, y + 0.12, -0.96, 'y', 9); k.cyl(0.07, 0.07, 0.03, HAZ, -0.31, y + 0.12, -1.13, 'y', 9); });
  }
  /** The recovery boom: one arm on the light truck, two on the wrecker, up from the deck to a head with a sheave over the tail. */
  function boom(k) {
    const { foot, head: [hy, hz], w } = S.boom, y = S.bed + 0.04, A = [0, y, foot], B = [0, hy, hz], at = (f, dy = 0) => A.map((v, i) => v + (B[i] - v) * f + (i === 1 ? dy : 0));
    const xs = hv ? [-0.19, 0.19] : [0], off = (p, x) => [p[0] + x, p[1], p[2]];
    for (const x of xs) {
      k.with({ surf: 'paint' }, () => { bar(k, off(at(0), x), off(at(0.62), x), w, w + 0.03, 'paint2', 0.02); bar(k, off(at(0.6), x), off(at(0.99), x), w * 0.72, w * 0.76, STEEL, hv ? 0 : 0.014); });
      k.with({ surf: 'satin' }, () => bar(k, off(at(0.585), x), off(at(0.635), x), w + 0.03, w + 0.06, STEEL_D, 0));
      k.with({ surf: 'plastic' }, () => { for (const f of [0.71, 0.8]) bar(k, off(at(f - 0.02), x), off(at(f + 0.02), x), w * 0.72 + 0.012, w * 0.76 + 0.012, COL.dark, 0); });
      // hydraulic ram under the arm
      k.with({ surf: 'satin' }, () => k.tube([[x, S.bed + 0.03, foot - 0.55], off(at(0.42, -0.1), x)], 0.038, STEEL_D, 5));
      k.with({ surf: 'chrome' }, () => k.tube([off(at(0.38, -0.13), x), off(at(0.55, -0.07), x)], 0.024, COL.chrome, 5));
      // cable: along the arm, over the sheave, down to a ring on the deck
      k.with({ surf: 'satin' }, () => k.cyl(0.075, 0.075, 0.07, STEEL, x, hy + 0.03, hz - 0.02, 'x', 10));
      k.with({ surf: 'plastic' }, () => {
        k.tube([[x, S.bed + 0.235, foot + 0.07], [x, at(0.5)[1] + w * 0.75, at(0.5)[2]], [x, hy + 0.108, hz], [x, hy + 0.06, hz - 0.095], [x, S.bed + 0.32, hz - 0.095]], 0.012, CABLE, 4);
        k.box(0.075, 0.1, 0.06, HAZ, x, S.bed + 0.27, hz - 0.095);
      });
      k.with({ surf: 'chrome' }, () => k.tube([[x, S.bed + 0.22, hz - 0.095], [x, S.bed + 0.14, hz - 0.075], [x, S.bed + 0.09, hz - 0.11], [x, S.bed + 0.12, hz - 0.15]], 0.017, COL.chrome, 5));
    }
    k.with({ surf: 'plastic' }, () => { for (const x of hv ? [-0.265, 0.265] : [-0.075, 0.075]) k.box(0.03, 0.17, 0.2, HAZ, x, hy, hz); if (hv) k.box(0.5, 0.07, 0.07, HAZ, 0, hy - 0.05, hz + 0.07); });
  }
  /** The wrecker's second light bar, on the boom head. */
  function bossBar(k) {
    const b = second;
    k.with({ surf: 'plastic' }, () => k.box(b.w, 0.045, 0.13, COL.trim, 0, b.y, b.z));
    k.with({ surf: 'lens' }, () => { for (const x of [1, -1]) k.box(b.w * 0.36, 0.07, 0.115, AMBER[0], x * b.w * 0.3, b.y + 0.052, b.z); });
  }
  /** Chrome exhaust stack behind the cab, on side q. */
  function stack(k, q) {
    const x = q * 0.665, z = S.gap - 0.055, y = S.belt + 0.02;
    k.with({ surf: 'chrome' }, () => { k.cyl(0.042, 0.042, 0.86, COL.chrome, x, y + 0.43, z, 'y', 10); k.lathe([[0.058, 0.1], [0.058, 0.5]], COL.chrome, x, y, z, 'y', 10); });
    k.with({ surf: 'matte' }, () => k.cyl(0.03, 0.03, 0.01, 0x0f1114, x, y + 0.861, z, 'y', 8));
  }
  /** Level 3: the dispatcher's radio, a whip aerial with a pennant and a dish on the roof. */
  function radio(k) {
    const y = 1.79;
    k.with({ surf: 'plastic' }, () => { k.cyl(0.035, 0.045, 0.05, COL.trim, -0.42, y, -0.0, 'y', 8); k.tube([[-0.42, y + 0.02, 0], [-0.43, y + 0.3, -0.05], [-0.45, y + 0.5, -0.12]], 0.0125, COL.trim, 4); });
    k.with({ surf: 'matte' }, () => { const a = [-0.437, y + 0.36, -0.07], b = [-0.45, y + 0.49, -0.115], c = [-0.46, y + 0.38, -0.3]; k.tri(a, b, c, HAZ); k.tri(a, c, b, HAZ); });
    k.with({ surf: 'paint' }, () => k.lathe([[0.1, 0], [0.095, 0.03], [0.05, 0.065], [0, 0.075]], 0xf4f1ea, 0.36, y - 0.012, 0, 'y', 12));
  }
}
const second = { y: 2.115, z: -1.42, w: 0.72, left: AMBER, right: AMBER };      // the wrecker's light bar on the boom head
Object.assign(LIGHT, { rackY: 1.55, postX: 0.62 }); Object.assign(HEAVY, { rackY: 1.74, postX: 0.62 });
