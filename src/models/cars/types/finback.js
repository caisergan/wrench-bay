// Finback Eight: the big saloon of the fifties, long and low, with fins that grow out of the rear fenders and end in rocket
// lamps. A hardtop cabin with a wrap-round windshield, four lamps under brows, a wide mouth full of chrome, two colours.
//   wreck     left behind a drive-in: ivy over the hood and one fin, a rocket lamp smashed, teeth gone, the deck lid from another car
//   patched   fins in grey primer, hood in red, no bumper
//   painted   one fresh colour all over, cream wheels, no chrome yet
//   show      cream roof and flank, chrome spears, the jet on the hood, whitewalls
import { role, lerp } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
const { COL, GLASS } = F;

const DOOR = [0.4, -0.18, -0.5], CREAM = 0xf2e8d5, CORAL = 0xd9573f;
const FIN = (z) => 0.3 * Math.max(0, Math.min(1, (-0.25 - z) / 1.08)) ** 1.35;      // height of the fins along the car
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export default {
  id: 'finback',
  L: 2.8, W: 1.42, r: 0.27, wr: 0.25, ax: 0.9, axR: -0.89, yb: 0.62, sill: 0.22, top: 1.17,
  wx: 0.6, wxf: 0.59, rim: 'disc', hub: 'paint', white: true,
  palette: (look, stage = 3, bare = false) => {
    const second = look.color === CREAM ? CORAL : CREAM;
    return {
      paint: look.color, 'paint:hood': bare && stage === 1 ? K.OXIDE : look.color, 'paint:fin': bare && stage === 1 ? K.PRIMER : look.color, 'paint:deck': bare ? (stage === 1 ? K.PRIMER : 0xb98a80) : look.color,
      roof: stage === 3 ? second : stage === 0 ? 0xcfc7b4 : look.color, flash: stage === 3 ? second : stage === 0 ? 0xc3bba8 : look.color, hub: look.color === CREAM ? CORAL : look.color,
    };
  },
  restore: {
    wear: [0.9, 0.2, 0, 0],
    wheels: [{ rim: 'disc', hub: 0x8c8272, white: false, odd: { 0: { rim: 'bare', hub: K.RUSTY }, 2: { rim: 'bare', hub: 0x86492c } } }, { rim: 'bare', hub: 0x4a4f55, white: false }, { rim: 'disc', hub: CREAM, white: false }, null],
  },

  // ---- shape
  y0: { side: 0.225, front: 0.2, rear: 0.225 },
  plan: [[0, 1.354], [0.3, 1.347], [0.55, 1.322], [0.678, 1.25], [0.71, 1.14], [0.716, 0.92], [0.704, 0.5], [0.7, 0], [0.704, -0.5], [0.716, -0.9], [0.712, -1.18], [0.7, -1.28], [0.655, -1.32], [0.5, -1.333], [0.25, -1.335], [0, -1.335]],
  lid: [[-1.38, 0.6], [-1.15, 0.64], [-0.8, 0.655], [-0.3, 0.655], [0.3, 0.655], [0.7, 0.65], [1.05, 0.625], [1.35, 0.56]],
  crown: 0.026, humps: [{ z: 0.95, w: 0.6, h: 0.03, from: 0.55, to: 0.92 }],
  lidExtra: (x, z, u) => FIN(z) * smooth(0.79, 0.93, u),
  shoulder: { side: 0.022, front: 0.04, rear: 0.022 },
  inset: {
    side: [[0, 0.04], [0.14, 0.014], [0.45, 0.004], [0.72, 0], [1, 0.022]],
    front: [[0, 0.002], [0.18, 0], [0.5, 0], [0.55, 0.012], [1, 0.03]],
    rear: [[0, 0.02], [0.18, 0.002], [0.4, 0.002], [0.7, 0.014], [1, 0.028]],
  },
  flare: { w: 0.09, out: 0.008 },
  rows: [[0, 0, 0], [0.15, 0.24, 0.2], [0.45, 0.56, 0.48], [0.72, 0.9, 0.8], [1, 1, 1]],
  front: [0, 0.2, 0.36, 0.52, 0.6], side: [], rear: [0, 0.28, 0.52, 0.62, 0.68],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.32, wellR: 0.44, archSeg: 7, lip: 0.032, ring: [0.45, 1],
  hood: { z0: 0.44, z1: 1.2, bow0: 0.085, bow1: 0.075, w0: 0.54, w1: 0.45, corner: 0.48 },
  trunk: { z0: -1.25, z1: -0.92, bow0: -0.035, bow1: -0.05, w0: 0.47, w1: 0.49, corner: 0.5 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.455], top: [0, 0.13], n: 3 },
      { name: 'pa', base: [0.545, 0.33], top: [0.47, 0.045], n: 1 },
      { name: 'wf', base: [0.588, 0.255], top: [0.505, 0.0], n: 2 },
      { name: 'pb', base: [0.612, -0.17], top: [0.53, -0.17], n: 1 },
      { name: 'wr', base: [0.612, -0.195], top: [0.53, -0.195], n: 1 },
      { name: 'pc', base: [0.595, -0.53], top: [0.51, -0.45], n: 2 },
      { name: 'rw', base: [0.5, -0.78], top: [0.42, -0.62], n: 3 },
      { name: 'end', base: [0, -0.865], top: [0, -0.7] },
    ],
    rows: [0, 0.1, 0.5, 0.9, 1], roof: [[-0.71, 1.115], [-0.45, 1.158], [-0.2, 1.17], [0.13, 1.135]], crown: 0.026, spine: [-0.05, -0.52], bulge: 0.018, round: 0.032, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, fin = c.z < -1.0 ? 'paint:fin' : 'paint', ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: c.wall === 2 && c.z < 0.42 ? 'flash' : fin, part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.zone === 'front') {
      if (c.wall === 1 && ax < 0.56) return { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.dark };      // the mouth
      return { col: c.wall < 0 && ax < 0.45 ? 'paint:hood' : 'paint' };
    }
    return { col: c.zone === 'rear' && ax < 0.5 ? 'paint:deck' : fin };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'roof' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'pb' && c.r < 3) return { col: COL.chrome, surf: 'chrome' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: c.name === 'pc' ? 'roof' : c.r === 3 ? 'roof' : 'paint', part };
  },
  belt: 0.65,
  door: { hinge: [0.66, 0.408], open: 1.12, stand: [1.13, -0.1] },
  inside: { floor: 0.28, x: 0.6, z0: 0.42, z1: -0.53, seat: [0.275, 0.42, -0.02], rearSeat: -0.43, col: 0x4aa3a0, wheelAt: [0.275, 0.7, 0.2] },
  bay: { floor: 0.31, shelf: 0.575, x: 0.303, battery: [0.2, 0.6, 1.03], engine: [-0.04, 0.82], fuse: false },
  pipe: [-0.4, 0.23, -1.39],
  damage: { hood: [0, 0.82], roof: [0, -0.26], deck: null, lift: 0.0035, doors: 0.5, size: 0.9, rustFace: 0.75, roofCol: 'roof' },
  glints: [[0.45, 1.16, 0.0], [-0.45, 1.16, -0.45], [0.1, 1.2, -0.25], [0.6, 0.7, 1.05], [-0.6, 0.7, 0.8], [0.66, 0.9, -1.25], [-0.66, 0.9, -1.25], [-0.74, 0.5, 0.2], [0.74, 0.5, -0.4], [0, 0.6, 1.33], [-0.3, 0.7, -1.2]],
  smoke: { y: 0.7, z: 0.9 }, sump: 1.0,
  /** Points [z, y] of the line between two rows of the side wall, z from .. to. */
  line(shape, row, from, to) {
    const f = this.rows[row][0], L = shape.cols.filter((c) => c.z <= from && c.z >= to && c.x > 0.6 && !c.arch).map((c) => [c.z, lerp(c.base, c.top, f)]);
    for (const c of shape.cols) if (c.arch && c.z <= from && c.z >= to && c.pts[row + 1]) L.push([c.z, c.pts[row + 1][1]]);
    return L.sort((a, b) => b[0] - a[0]);
  },
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3, tag: () => ({ col: 'paint:hood' }) });
    shape.buildPanel(k, this.trunk, { nx: 6, nz: 1, tag: () => ({ col: 'paint:deck' }) });
    shape.buildDoorInside(k, { card: 0x4aa3a0 });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k) => k.mirror(() => k.lathe([[0.056, 0], [0.05, 0.05], [0, 0.092]].map(([r, z]) => [r, -z]).reverse(), 0xff4a3d, 0.642, 0.765, -1.28, 'z', 9)),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.52, 0.42), 0.085, 0.05, 0xffffff, { depth: 0.02 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.62, 0.36), 0.075, 0.06, A, { depth: 0.024 }); F.chip(k, on.hit('rear', 0.625, 0.42), 0.075, 0.06, A, { depth: 0.024 });
      F.disc(k, on.hit('top', 0.655, 1.0), 0.032, A, 0.024);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.25, 0.9, 0.16], left: [0.0, 0.9, 0.12], rear: [0.25, 0.9, 0.15], foot: 0.68, squash: 0.7 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, paint = (t) => t.surf === 'paint' && !t.lay;
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR', L = (st, l1, l2) => stage(k, st, () => { K.lens2(k, on.hit('front', 0.6, 0.5), 0.058, l1); K.lens2(k, on.hit('front', 0.47, 0.5), 0.058, l2); });
      L('23', 'good', 'good'); L('1', 'good', 'dull'); L('0', sx > 0 ? 'dull' : 'lost', sx > 0 ? 'lost' : 'dull');
      F.chip(k, on.hit('front', 0.62, 0.36), 0.06, 0.045, COL.amber, { depth: 0.014, r: 0.4 });
      F.chip(k, on.hit('rear', 0.625, 0.42), 0.06, 0.045, COL.amber, { depth: 0.014, r: 0.4 }); F.chip(k, on.hit('rear', 0.52, 0.42), 0.07, 0.038, COL.white, { depth: 0.012 });
      // rocket lamps in the ends of the fins
      const rocket = (lens, hot) => { k.with({ surf: 'chrome' }, () => k.lathe([[0.05, -0.0], [0.072, -0.03], [0.066, 0.03]].reverse().map(([r, z]) => [r, z]).sort((a, b) => a[1] - b[1]), COL.chrome, 0.642, 0.765, -1.285, 'z', 9)); k.with({ surf: 'lens' }, () => k.lathe(hot ? [[0, -0.075], [0.044, -0.042], [0.05, 0]] : [[0, 0.004], [0.05, 0.0]], lens, 0.642, 0.765, -1.29, 'z', 9)); };
      stage(k, '123', () => rocket(COL.tail, true)); stage(k, '0', () => rocket(sx > 0 ? 0x17191c : 0x6e2422, sx < 0));
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.08, 0.6)); stage(k, sx > 0 ? '0123' : '123', () => F.mirror(k, [0.585, 0.71, 0.235], { col: COL.chrome, size: 0.77 })); });
      F.handle(k, on.hit('left', -0.44, 0.6));
      // chrome along both edges of the flash, and along the edge of the fin
      stage(k, '3', () => {
        for (const [a, b] of [[0.393, -0.173], [-0.187, -1.33]]) for (const row of [2, 3]) { const l = this.line(shape, row, a, b); on.ribbon(k, 'left', a > 0 ? [l[0], l[l.length - 1]] : l.filter((p, i) => i === l.length - 1 || i % 2 === 0), 0.028, { col: COL.chrome, surf: 'chrome', off: 0.0055, face: 0.15, min: 0.6 }); }
        on.ribbon(k, 'left', [[1.2, 0.545], [0.415, 0.525]], 0.028, { col: COL.chrome, surf: 'chrome', off: 0.0055, face: 0.15, min: 0.6 });
      });
    });
    // the mouth: two bars with teeth
    const zAt = (x) => on.hit('front', x, 0.36).p[2] + 0.024, teeth = (skip) => { for (let i = -3; i <= 3; i++) if (!skip.includes(i)) k.with({ surf: 'chrome' }, () => k.box(0.05, 0.13, 0.024, COL.chrome, i * 0.15, 0.36, zAt(i * 0.15) - 0.006)); };
    F.slats(k, -0.54, 0.54, [0.36], (x) => zAt(x) - 0.012, { n: 4, h: 0.03 });
    stage(k, '23', () => teeth([])); stage(k, '1', () => teeth([-3, 0, 1])); stage(k, '0', () => teeth([-2, 1, 2]));
    // big bumpers with bullets
    for (const dir of ['front', 'rear']) stage(k, dir === 'front' ? '23' : '0123', () => {
      const s = dir === 'front' ? 1 : -1;
      K.blade(k, K.around(on, dir, { y: 0.255, at: 0.31, X: 0.59, out: -0.012, wrap: 0.05, n: 4 }), 0.1, 0.03);
      if (s > 0) k.mirror(() => k.with({ surf: 'chrome' }, () => k.lathe([[0.05, 0], [0.04, 0.03], [0, 0.046]], COL.chrome, 0.27, 0.275, on.hit('front', 0.27, 0.31).p[2] + 0.004, 'z', 8)));
    });
    stage(k, '0', () => K.blade(k, K.around(on, 'front', { y: 0.262, at: 0.31, X: 0.59, out: -0.012, wrap: 0.045, n: 4, drop: 0.12, side: -1 }), 0.1, 0.03, 0x9a7f68, 'satin'));
    F.plate(k, on.hit('rear', 0, 0.375)); F.exhaust(k, -0.4, 0.232, -1.32);
    // the jet on the hood, the badge on the deck
    stage(k, '3', () => {
      k.with({ part: 'hood' }, () => { const h = on.hit('top', 0, 1.1), [, y, z] = h.p; k.with({ surf: 'chrome' }, () => { k.lathe([[0, -0.13], [0.02, -0.1], [0.024, 0.02], [0, 0.11]], COL.chrome, 0, y + 0.03, z, 'z', 6); k.box(0.17, 0.01, 0.05, COL.chrome, 0, y + 0.03, z - 0.03); k.box(0.02, 0.03, 0.05, COL.chrome, 0, y + 0.01, z); }); });
      F.chip(k, on.hit('top', 0, -1.18), 0.24, 0.035, COL.chrome, { surf: 'chrome', r: 0.5 });
    });
    F.skyBands(k, on, 0.43, 0.12, 0.38);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.36, 0.39, -0.03, 0.34], [0.08, 0.42, 0.4, 0.33]]);
    // ---- the years behind the drive-in
    stage(k, '0', () => {
      K.crack(k, on, 'front', -0.2, 0.88, 0.15);
      const o = { step: 0.1, r: 0.062 };
      K.vine(k, on, 'top', [[0.63, 1.12], [0.5, 0.86], [0.2, 0.72], [0.05, 0.5]], { seed: 4, ...o, col: [0x4f7f35] }); K.vine(k, on, 'top', [[0.5, 0.86], [0.62, 0.62], [0.58, 0.48]], { seed: 6, ...o, col: [0x4f7f35] });
      K.vine(k, on, 'top', [[-0.66, -1.28], [-0.64, -1.0], [-0.42, -0.92], [-0.3, -1.12]], { seed: 9, ...o, col: [0x5f8f3a] }); K.vine(k, on, 'left', [[1.2, 0.3], [1.14, 0.5], [1.12, 0.62]], { seed: 3, ...o, col: [0x4f7f35] });
      K.moss(k, on, 'top', -0.24, -0.45, 0.15, { seed: 6 });
      const h = on.hit('top', 0.24, 0.3); if (h) K.patchOf(k, h, 0.2, 0.13, 0xe7d27a, { depth: 0.008, roll: 0.2 });      // a faded card behind the glass: it is for sale
    });
  },
};
