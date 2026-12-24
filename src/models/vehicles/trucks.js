// Delivery van, ice-cream van and garbage truck.
import { F, COL, GLASS, SEAM, role, base, plan, cabTag, wallTag, fittings, litTail, loft, edge, skin } from './big-kit.js';

// ---------------------------------------------------------------- delivery van: teal cab, cream box, an orange parcel on it
const CREAM = 0xf4ead6, ORANGE = 0xee8c3a, B = { w: 0.782, zf: 0.17, zr: -1.7, top: 1.98 };
const parcel = (k, on, dir, u, v, s, o) => {      // a taped parcel, seen on both sides and on the roof
  const r = (a, b, c, d, col, off) => on.decal(k, dir, [[u + a * s, v + b * s], [u + c * s, v + b * s], [u + c * s, v + d * s], [u + a * s, v + d * s]], { col, off, filter: (t) => skin(t), ...o });
r(-0.5, -0.5, 0.5, 0.5, ORANGE, 0.005); r(-0.09, -0.5, 0.09, 0.5, 0xb9621f, 0.0095); r(0.16, -0.4, 0.42, -0.16, 0xfdf6e6, 0.0095);
};
const dLamps = { fy: 0.54, fx: 0.47, ax: 0.625, ry: 0.5, rx: 0.655, plateY: 0.3, plateR: 0.5, mirror: [0.645, 0.93, 0.87] };
const D = {
  id: 'delivery', L: 3.4, W: 1.56, r: 0.3, wr: 0.24, ax: 1.15, axR: -1.05, wx: 0.638, sill: 0.25, top: 1.6, belt: 0.86, hub: 0xe8e2d2, lampX: 0.58,
  palette: { paint: 0x2a9d8f, box: CREAM },
  y0: { side: 0.25, front: 0.22, rear: 0.25 }, plan: plan(0.772, 1.7, -1.69, 1, 0.4),
  lid: [[-1.7, 0.84], [0.6, 0.86], [1.15, 0.85], [1.4, 0.825], [1.55, 0.78], [1.69, 0.67]],
  front: [0, 0.22, 0.45, 0.6], side: [0.4, -0.4], rear: [0, 0.3, 0.58, 0.68], seams: [{ name: 'a', z: 0.778 }, { name: 'b', z: 0.215 }],
  wellF: 0.36, wellR: 0.47,
  hood: { z0: 1.13, z1: 1.52, bow0: 0.07, bow1: 0.05, w0: 0.62, w1: 0.55, corner: 0.57 }, tail: [0.7, 0.6],
  cabin: {
    cols: [{ name: 'ws', base: [0, 1.145], top: [0, 0.76], n: 3 }, { name: 'pa', base: [0.59, 1.055], top: [0.52, 0.71], n: 1 }, { name: 'wf', base: [0.7, 0.93], top: [0.625, 0.63], n: 2 },
      { name: 'pb', base: [0.722, 0.27], top: [0.655, 0.27], n: 1 }, { name: 'in', base: [0.722, 0.12], top: [0.655, 0.12], n: 1 }, { name: 'in', base: [0.6, 0.05], top: [0.5, 0.06], n: 1 }, { name: 'end', base: [0, 0.05], top: [0, 0.06] }],
    rows: [0, 0.09, 0.5, 0.86, 1], roof: [[0.05, 1.6], [0.5, 1.595], [0.76, 1.545]], crown: 0.03, spine: [0.45, 0.2], bulge: 0.016, round: 0.05, roofRows: [0.12, 0.5, 1],
  },
  glass: ['ws', 'wf'],
  wall(c) { return c.ring >= 0 && c.z < B.zf - 0.05 ? null : wallTag(this, c); },
  cab(c) { return c.name === 'in' ? null : cabTag(this, c); },
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
    loft(k, { ...B, stops: [-0.4, -1.0], rows: [[0.79, 0], [0.86, 0], ...edge(B.top, 0.05)], capCol: 'box' }, (c) => (c.r === 0 ? { col: COL.trim, surf: 'plastic' } : { col: 'box' }));
  },
  shadow(k) { k.box(B.w * 2 - 0.05, B.top - 0.75, B.zf - B.zr - 0.05, 0, 0, (B.top + 0.72) / 2, (B.zf + B.zr) / 2); },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.29, 1.17, 0.17], left: [0.57, 1.17, 0.13], rear: null, foot: 0.89 }),
  details(k, shape, on) {
    fittings(k, on, this, dLamps);
    for (const dir of ['left', 'right']) { on.ribbon(k, dir, [[-1.6, 0.97], [0.08, 0.97]], 0.1, { col: 'paint', off: 0.005, filter: skin }); parcel(k, on, dir, -0.78, 1.42, 0.5); }
    parcel(k, on, 'top', 0, -0.78, 0.74, { min: 1.9 });
    k.mirror(() => F.handle(k, on.hit('left', 0.33, 0.75), { col: COL.trim, surf: 'plastic' }));
    F.slats(k, -0.34, 0.34, [0.5, 0.58], (x) => on.hit('front', x, 0.54).p[2] + 0.012, { n: 3, h: 0.028 });
    F.disc(k, on.hit('front', 0, 0.73), 0.036, COL.chrome, 0.012, 'chrome');
    // roller door at the back, wide slats with a handle
    on.decal(k, 'rear', [[-0.62, 0.9], [0.62, 0.9], [0.62, 1.86], [-0.62, 1.86]], { col: 0xd3c8b2, off: 0.004, max: -1.6, filter: skin });
    for (let i = 1; i < 6; i++) on.ribbon(k, 'rear', [[-0.62, 0.9 + i * 0.16], [0.62, 0.9 + i * 0.16]], 0.03, { col: 0xb3a78f, off: 0.0085, max: -1.6, filter: skin });
    k.with({ surf: 'plastic' }, () => { k.box(0.3, 0.04, 0.03, COL.trim, 0, 0.965, B.zr - 0.02); k.box(1.4, 0.05, 0.1, COL.trim, 0, 0.26, -1.67); });
    // marker lamps on the edge of the box, an air deflector on the cab roof
    k.with({ surf: 'lens' }, () => { for (const x of [-0.55, 0, 0.55]) k.box(0.1, 0.035, 0.02, COL.amber, x, 1.88, B.zf + 0.008); });
    const y = 1.575, a = [0.5, y, 0.6], b = [0.55, y, 0.2], t = [0.52, 1.86, 0.2];
    k.mirror(() => { k.quad([0, y, 0.63], a, t, [0, 1.88, 0.2], 'paint'); k.tri(a, b, t, role('paint', 0.85)); });
    F.skyBands(k, on, 1.09, 0.76, 0.42);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.4, 1.085, -0.03, 1.03], [0.09, 1.1, 0.45, 1.02]]);
    F.exhaust(k, -0.5, 0.2, -1.6, 0.03);
  },
};
export const delivery = base({ ...D, lit: litTail(D, dLamps) });

// ---------------------------------------------------------------- ice-cream van: cream and pink, a hatch with an awning on the kerb side, a giant cone
const PINK = 0xf39dbd, WAFFLE = 0xdba65a, iLamps = { fy: 0.52, fx: 0.48, ax: 0.64, ry: 0.55, rx: 0.65, plateY: 0.29, plateR: 0.5, mirror: [0.655, 0.93, 0.66], fr: 0.088 };
const I = {
  id: 'icecream', L: 3.2, W: 1.6, r: 0.3, wr: 0.24, ax: 1.0, axR: -1.0, wx: 0.638, sill: 0.24, top: 1.66, belt: 0.86, hub: PINK, white: true, lampX: 0.6,
  palette: { paint: PINK, roof: 0xfaf1de }, roofRole: 'roof', pillarRole: 'roof', glass: ['ws', 'wf', 'rw'],
  y0: { side: 0.24, front: 0.22, rear: 0.24 }, plan: plan(0.785, 1.6, -1.59, 1.15, 0.8),
  lid: [[-1.6, 0.85], [0.6, 0.86], [1.0, 0.85], [1.25, 0.82], [1.42, 0.765], [1.59, 0.65]],
  front: [0, 0.22, 0.45, 0.6], side: [0.4, -0.4], rear: [0, 0.3, 0.6, 0.7], seams: [{ name: 'a', z: 0.628 }, { name: 'b', z: 0.1 }],
  wellF: 0.36, wellR: 0.47,
  hood: { z0: 0.95, z1: 1.4, bow0: 0.075, bow1: 0.06, w0: 0.62, w1: 0.53, corner: 0.56 }, tail: [0.69, 0.62],
  cabin: {
    cols: [{ name: 'ws', base: [0, 0.965], top: [0, 0.55], n: 3 }, { name: 'pa', base: [0.59, 0.87], top: [0.51, 0.5], n: 1 }, { name: 'wf', base: [0.705, 0.74], top: [0.63, 0.42], n: 2 },
      { name: 'pb', base: [0.735, 0.1], top: [0.672, 0.1], n: 1 }, { name: 'h0', base: [0.735, -0.04], top: [0.675, -0.04], n: 2 }, { name: 'h1', base: [0.735, -0.98], top: [0.675, -0.98], n: 2 },
      { name: 'pc', base: [0.728, -1.38], top: [0.668, -1.36], n: 2 }, { name: 'rw', base: [0.58, -1.57], top: [0.5, -1.53], n: 2 }, { name: 'end', base: [0, -1.575], top: [0, -1.535] }],
    rows: [0, 0.09, 0.47, 0.84, 1], roof: [[-1.54, 1.6], [-1.2, 1.645], [-0.4, 1.66], [0.2, 1.65], [0.55, 1.595]], crown: 0.035, spine: [0.2, -1.2], bulge: 0.014, round: 0.06, roofRows: [0.12, 0.5, 1],
  },
  cab(c) { const t = cabTag(this, c); return c.name === 'h0' && c.sx < 0 && c.r >= 1 && c.r <= 2 ? { col: 0x4a332c, surf: 'matte', depth: 0.05, step: 0xfaf1de } : t; },
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 });
  },
  shadow(k) { k.cyl(0.07, 0.27, 0.62, 0, 0, 2.0, -0.55, 'y', 7); k.cyl(0.27, 0.1, 0.42, 0, 0, 2.5, -0.55, 'y', 7); k.box(0.3, 0.03, 1.05, 0, -0.86, 1.46, -0.51); },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.29, 1.17, 0.17], left: [0.42, 1.17, 0.13], rear: null, foot: 0.89 }),
  details(k, shape, on) {
    fittings(k, on, this, iLamps);
    k.mirror(() => F.handle(k, on.hit('left', 0.2, 0.75)));
    F.slats(k, -0.33, 0.33, [0.48, 0.555], (x) => on.hit('front', x, 0.52).p[2] + 0.012, { n: 3, h: 0.028 });
    F.disc(k, on.hit('front', 0, 0.7), 0.05, 0xf26b5b, 0.014);
    for (const dir of ['left', 'right']) on.ribbon(k, dir, [[0.61, 0.6], [-0.63, 0.6]], 0.05, { col: 0xfaf1de, off: 0.005, filter: skin });
    // sprinkles on the blind side, big enough to read
    const S = [0xf26b5b, 0x8fd1b0, 0xf6c453, 0x7fb4e6];
    for (let i = 0; i < 9; i++) { const z = -1.15 + i * 0.13, y = 1.12 + ((i * 7) % 5) * 0.075, a = i * 1.9, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [z + u * c - v * s, y + u * s + v * c]; on.decal(k, 'left', [at(-0.055, -0.019), at(0.055, -0.019), at(0.055, 0.019), at(-0.055, 0.019)], { col: S[i % 4], off: 0.005, filter: skin }); }
    // the hatch: tubs of ice cream behind a white counter, a striped awning over it
    const X = -0.775;
    k.with({ surf: 'paint' }, () => { k.box(0.2, 0.035, 1.02, 0xfdf8ee, X - 0.06, 0.95, -0.51, 0.01); });
    k.with({ surf: 'matte' }, () => { for (let i = 0; i < 4; i++) k.cyl(0.085, 0.085, 0.05, [PINK, 0x8fd1b0, 0xfdf3dc, 0x8a5a3c][i], X + 0.045, 1.01, -0.18 - i * 0.22, 'y', 8); });
    k.with({ surf: 'satin' }, () => { for (const z of [-0.02, -1.0]) k.box(0.32, 0.018, 0.018, 0xb9c0c6, X - 0.13, 1.4, z); });
    for (let i = 0; i < 6; i++) {
      const z = 0.03 - i * 0.18, z2 = z - 0.18, col = i % 2 ? 0xfdf8ee : 0xf26b8f, a = [X + 0.07, 1.545], b = [X - 0.29, 1.4], c = [X - 0.295, 1.335];
      k.with({ surf: 'matte' }, () => {
        k.quad([b[0], b[1], z2], [b[0], b[1], z], [a[0], a[1], z], [a[0], a[1], z2], col); k.quad([c[0], c[1], z2], [c[0], c[1], z], [b[0], b[1], z], [b[0], b[1], z2], role(col, 0.9));
        k.quad([a[0], a[1] - 0.01, z2], [a[0], a[1] - 0.01, z], [b[0], b[1] - 0.01, z], [b[0], b[1] - 0.01, z2], role(col, 0.6));
      });
    }
    // the cone on the roof
    const y = shape.roof(0, -0.55), z = -0.55;
    k.with({ surf: 'plastic' }, () => k.lathe([[0.27, -0.02], [0.25, 0.05], [0.12, 0.075], [0, 0.075]], 0xf26b8f, 0, y, z, 'y', 12));
    k.with({ surf: 'matte' }, () => k.lathe([[0.07, 0.05], [0.135, 0.22], [0.2, 0.39], [0.265, 0.56], [0.285, 0.6], [0.28, 0.66], [0.2, 0.67]], WAFFLE, 0, y, z, 'y', 12, { colAt: (i, j) => ((i + j) % 2 ? WAFFLE : 0xc58c40) }));
    k.with({ surf: 'paint' }, () => {
      k.lathe([[0.24, 0.62], [0.305, 0.68], [0.31, 0.76], [0.25, 0.85], [0.2, 0.87]], PINK, 0, y, z, 'y', 12);
      k.lathe([[0.2, 0.84], [0.245, 0.89], [0.235, 0.96], [0.17, 1.03], [0.14, 1.04]], 0xfdf3dc, 0, y, z, 'y', 12);
      k.lathe([[0.14, 1.02], [0.165, 1.06], [0.13, 1.12], [0.05, 1.17], [0, 1.18]], PINK, 0, y, z, 'y', 10);
      k.at(0.12, y + 1.12, z + 0.1, 0.5, 0, -0.4, () => k.box(0.05, 0.34, 0.09, 0x8a5a3c, 0, 0, 0, 0.012));      // a chocolate flake
      k.lathe([[0, 0], [0.055, 0.03], [0.06, 0.06], [0.03, 0.1], [0, 0.105]], 0xd8392f, 0, y + 1.16, z, 'y', 8);
    });
    F.skyBands(k, on, 0.91, 0.55, 0.42);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.4, 0.905, -0.03, 0.85], [0.09, 0.92, 0.45, 0.84]]);
  },
};
export const icecream = base({ ...I, lit: litTail(I, iLamps) });

// ---------------------------------------------------------------- garbage truck: a cab over the front wheels, the compactor on its chassis, a bin on the lift
const GREEN = 0x3c9a5a, gLamps = { fy: 0.78, fx: 0.56, ax: 0.72, plateY: 0.48 }, P = { w: 0.87, zf: 0.84, zr: -1.72, top: 2.06 };
const G = {
  id: 'garbage', L: 4.2, W: 1.78, r: 0.38, wr: 0.26, ax: 1.5, axR: -1.125, wx: 0.742, sill: 0.4, top: 1.92, belt: 1.12, hub: 0xaeb6bc, oneAxle: true, lampX: 9,
  palette: { paint: GREEN, roof: 0xf4f1ea, drum: 0x58b277 }, roofRole: 'roof', glass: ['ws', 'wf'], steerK: 0.9, sway: 0.45,
  wheels: [1, -1].flatMap((sx) => [{ x: sx * 0.742, z: 1.5, front: true }, { x: sx * 0.742, z: -0.75 }, { x: sx * 0.742, z: -1.5 }]),
  y0: { side: 0.42, front: 0.38, rear: 0.42 }, plan: plan(0.872, 2.09, 0.93, 0.8, 0.2),
  lid: [[0.9, 1.12], [2.1, 1.12]], front: [0, 0.25, 0.5, 0.72], side: [], rear: [0, 0.6], seams: [],
  wellF: 0.42, nose: [0.72, 0.68], tail: [0.8, 0.76],
  cabin: {
    cols: [{ name: 'ws', base: [0, 2.045], top: [0, 1.86], n: 3 }, { name: 'pa', base: [0.7, 1.985], top: [0.62, 1.81], n: 1 }, { name: 'wf', base: [0.822, 1.84], top: [0.745, 1.7], n: 2 },
      { name: 'pb', base: [0.835, 1.2], top: [0.765, 1.2], n: 1 }, { name: 'pc', base: [0.832, 1.03], top: [0.762, 1.04], n: 1 }, { name: 'rw', base: [0.76, 0.965], top: [0.68, 0.99], n: 1 }, { name: 'end', base: [0, 0.96], top: [0, 0.985] }],
    rows: [0, 0.07, 0.45, 0.84, 1], roof: [[0.98, 1.9], [1.4, 1.92], [1.86, 1.865]], crown: 0.03, spine: [1.6, 1.25], bulge: 0.014, round: 0.055, roofRows: [0.12, 0.5, 1],
  },
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab);
    // compactor: a barrel-sided body with pressed ribs
    const ribs = [0.42, 0.34, -0.06, -0.14, -0.54, -0.62, -1.02, -1.1];
    loft(k, { ...P, rf: 0.1, rr: 0.1, stops: ribs, rows: [[0.88, 0.05], [1.0, 0], [1.62, 0], [1.86, 0.05], [2.0, 0.14], [P.top, 0.27]], cap: 0.02, capCol: 'drum' }, (c) => {
      const rib = c.side && c.c >= 4 && c.c % 2 === 0;
      return { col: c.r === 0 ? role('paint', 0.8) : rib ? role('drum', 0.72) : 'drum', depth: 0 };
    });
  },
  shadow(k) {
    k.box(P.w * 2 - 0.05, 1.0, P.zf - P.zr - 0.05, 0, 0, 1.4, (P.zf + P.zr) / 2); k.box(1.3, 0.16, 0.44, 0, 0, 1.95, -0.4); k.box(1.3, 0.8, 0.4, 0, 0, 1.25, -1.9);
    k.mirror(() => k.cyl(0.365, 0.365, 0.22, 0, 0.742, 0.38, -0.75, 'x', 8)); k.box(0.5, 0.5, 0.34, 0, 0, 0.95, -2.32);
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.36, 1.4, 0.17], left: [1.5, 1.42, 0.13], rear: null, foot: 1.15, squash: 0.95 }),
  lit: {
    brake: (k) => k.mirror(() => k.box(0.15, 0.1, 0.02, 0xff4a3d, 0.7, 0.72, -2.125)),
    reverse: (k) => k.mirror(() => k.box(0.1, 0.07, 0.02, 0xffffff, 0.56, 0.72, -2.125)),
    lamp: (k) => k.lathe([[0.078, 0.04], [0.076, 0.12], [0.045, 0.165], [0, 0.175]], 0xffc247, 0, 1.925, 1.45, 'y', 8),
  },
  mixes: [[], ['lamp']],
  extra(rig) { let t = 0; return { update(dt) { t += dt; rig.lamps({ lamp: t % 0.7 < 0.35 }); } }; },
  details(k, shape, on) {
    const S = 0x59636c, D2 = COL.trim;
    k.mirror(() => {
      F.roundLamp(k, on.hit('front', gLamps.fx, gLamps.fy), 0.082, { depth: 0.024 });
      F.chip(k, on.hit('front', gLamps.ax, gLamps.fy), 0.05, 0.11, COL.amber, { depth: 0.014 });
      F.mirror(k, [0.75, 1.26, 1.86], { col: D2, size: 1.7 });
      F.handle(k, on.hit('left', 1.24, 1.03), { col: D2, surf: 'plastic' });
      on.ribbon(k, 'left', [[1.07, 0.98], [1.07, 1.12]], 0.014, { col: SEAM, surf: 'matte', off: 0.004, filter: skin });
      on.ribbon(k, 'left', [[0.75, 1.32], [-1.6, 1.32]], 0.11, { col: 0xf4f1ea, off: 0.0055, filter: skin });
      // chassis: rail, mudguard over the two rear axles, a tank between the wheels, steps
      k.with({ surf: 'plastic' }, () => {
        k.box(0.16, 0.18, 2.9, D2, 0.36, 0.72, -0.55); k.box(0.3, 0.035, 1.66, D2, 0.72, 0.855, -1.125);
        for (const z of [-0.29, -1.96]) k.box(0.3, 0.22, 0.035, D2, 0.72, 0.755, z);
        k.box(0.2, 0.03, 0.34, S, 0.74, 0.44, 0.67); k.box(0.24, 0.1, 0.05, D2, 0.72, 0.72, -2.09);
      });
      k.with({ surf: 'satin' }, () => { k.cyl(0.17, 0.17, 0.62, 0xaeb6bc, 0.62, 0.62, 0.2, 'z', 10); });
      k.with({ surf: 'lens' }, () => { k.box(0.13, 0.08, 0.02, COL.tail, 0.7, 0.72, -2.118); k.box(0.08, 0.05, 0.02, COL.white, 0.56, 0.72, -2.118); });
      // arm of the bin lift
      k.with({ surf: 'paint' }, () => { k.box(0.09, 0.6, 0.09, 0xf0b429, 0.5, 1.2, -2.17, 0.015); k.box(0.09, 0.09, 0.2, 0xf0b429, 0.5, 1.46, -2.24, 0.015); });
      k.with({ surf: 'chrome' }, () => k.tube([[0.5, 0.88, -2.05], [0.5, 1.1, -2.15]], 0.03, COL.chrome, 5));
    });
    for (const z of [1.5, ]) k.mirror(() => F.archTrim(k, on, z, this.r, 0.4335, 0.05, { seg: 6, zMax: 1.99, zMin: 1.0 }));
    // the hopper at the tail: slanted lid, dark mouth
    k.with({ surf: 'paint' }, () => {
      k.mirror(() => { const o = [[0.8, -1.7], [1.75, -1.7], [1.75, -1.86], [1.42, -2.1], [0.8, -2.1]]; k.fan(o.map(([y, z]) => [0.78, y, z]), 'paint'); });
      const L = (a, b, col) => k.quad([-0.78, a[0], a[1]], [-0.78, b[0], b[1]], [0.78, b[0], b[1]], [0.78, a[0], a[1]], col);
      L([1.75, -1.86], [1.75, -1.7], role('paint', 1)); L([1.42, -2.1], [1.75, -1.86], 'paint'); L([0.8, -2.1], [1.42, -2.1], role('paint', 0.9));
    });
    k.with({ surf: 'matte' }, () => { k.quad([0.62, 1.47, -2.073], [-0.62, 1.47, -2.073], [-0.62, 1.7, -1.905], [0.62, 1.7, -1.905], COL.dark); });
    for (let i = 0; i < 8; i++) k.with({ surf: 'plastic' }, () => k.quad([0.72 - i * 0.18, 0.84, -2.106], [0.54 - i * 0.18, 0.84, -2.106], [0.54 - i * 0.18, 0.93, -2.106], [0.72 - i * 0.18, 0.93, -2.106], i % 2 ? COL.dark : 0xf6c12f));
    // the wheelie bin hanging on the comb
    k.with({ surf: 'plastic' }, () => {
      k.box(1.1, 0.07, 0.08, S, 0, 1.46, -2.36, 0.012);
      k.lathe([[0.23, 0], [0.31, 0.62]], 0x3d6fb6, 0, 0.82, -2.58, 'y', 4, { from: Math.PI / 4, to: Math.PI * 2.25 }); k.box(0.36, 0.02, 0.36, 0x2f5a98, 0, 0.83, -2.58);
      k.box(0.5, 0.05, 0.5, 0x2f5a98, 0, 1.46, -2.6, 0.02);
      for (const x of [-0.16, 0.16]) k.cyl(0.06, 0.06, 0.05, COL.dark, x, 0.84, -2.42, 'x', 8);
    });
    // hatch and rails on the roof, the beacon on the cab
    k.with({ surf: 'plastic' }, () => { k.box(0.62, 0.05, 0.7, 0x3f8f58, 0, P.top + 0.02, -0.1, 0.016); k.box(0.44, 0.03, 0.05, S, 0, P.top + 0.06, 0.1); k.cyl(0.1, 0.09, 0.05, D2, 0, 1.935, 1.45, 'y', 10); });
    k.with({ surf: 'lens' }, () => k.lathe([[0.07, 0.03], [0.068, 0.11], [0.04, 0.152], [0, 0.162]], 0xc87a1e, 0, 1.925, 1.45, 'y', 8));
    F.slats(k, -0.42, 0.42, [0.73, 0.83], (x) => on.hit('front', x, 0.78).p[2] + 0.012, { n: 3, h: 0.032 });
    F.plate(k, on.hit('front', 0, gLamps.plateY), { ht: 0.08 });
    const g = (dir, poly) => on.decal(k, 'front', poly, { col: COL.streak, surf: 'glass', off: 0.004, face: 0.1, filter: (t) => t.surf === 'glass' });
    g(0, [[-0.5, 1.18], [-0.38, 1.18], [-0.2, 1.8], [-0.32, 1.8]]); g(0, [[-0.32, 1.18], [-0.28, 1.18], [-0.1, 1.8], [-0.14, 1.8]]);
    F.wipers(k, (u, v) => on.hit('front', u, v), [[-0.52, 1.17, -0.05, 1.21], [0.08, 1.17, 0.54, 1.21]]);
  },
};
export const garbage = base(G);
