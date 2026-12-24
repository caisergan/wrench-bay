// The surf bus: a flat face with a V of the roof's colour, a split windshield, windows all round, the engine in the tail,
// two boards on the roof.
//   wreck     forgotten behind the dunes: sand drifts, seaweed, a starfish on the roof, the board snapped, cardboard in a window
//   patched   grey roof, one door in red primer, an empty rack
//   painted   two fresh colours, cream wheels, the rack still empty
//   show      both boards, chrome along the V and the waist, curtains, whitewalls
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside } from '../kit-inside.js';
import * as F from '../kit-parts.js';
import * as K from '../kit-classic.js';
const { COL, GLASS } = F;

const DOOR = [0.5, -0.05], CREAM = 0xf2e8d5, TEAL = 0x2a9d8f, SAND = 0xd9bf8c;
const SEAM2 = role('roof', 0.4);

export default {
  id: 'surfvan',
  L: 2.66, W: 1.38, r: 0.27, wr: 0.24, ax: 0.86, axR: -0.88, yb: 0.76, sill: 0.22, top: 1.6,
  wx: 0.6, wxf: 0.595, rim: 'disc', hub: 'paint', white: true,
  palette: (look, stage = 3, bare = false) => {
    const roof = look.color === CREAM ? TEAL : CREAM;
    return {
      paint: look.color, 'paint:nose': bare && stage === 1 ? K.PRIMER : look.color, 'paint:doorL': look.color, 'paint:doorR': bare ? (stage === 1 ? K.OXIDE : 0xc9b68c) : look.color,
      roof: bare && stage === 1 ? 0xaab0b4 : roof, hub: look.color === CREAM ? TEAL : look.color, curtain: (look.color >> 16) > 0xc0 && ((look.color >> 8) & 255) < 0xa8 ? 0x3fa9a6 : 0xf08a6b,
    };
  },
  restore: {
    wear: [0.9, 0.2, 0, 0],
    wheels: [{ rim: 'disc', hub: 0x9c8f7c, white: false, odd: { 0: { rim: 'bare', hub: K.RUSTY }, 3: { rim: 'bare', hub: 0x86492c } } }, { rim: 'bare', hub: 0x4a4f55, white: false }, { rim: 'disc', hub: CREAM, white: false }, null],
  },

  // ---- shape
  y0: { side: 0.22, front: 0.2, rear: 0.22 },
  plan: [[0, 1.322], [0.25, 1.316], [0.46, 1.292], [0.6, 1.247], [0.68, 1.175], [0.704, 1.05], [0.708, 0.86], [0.706, 0.4], [0.706, 0], [0.706, -0.5], [0.708, -0.88], [0.704, -1.1], [0.68, -1.22], [0.59, -1.29], [0.42, -1.318], [0.2, -1.325], [0, -1.327]],
  lid: [[-1.33, 0.79], [0, 0.8], [0.9, 0.8], [1.1, 0.795], [1.32, 0.74]],
  crown: 0.02, humps: [],
  shoulder: { side: 0.026, front: 0.045, rear: 0.026 },
  inset: {
    side: [[0, 0.045], [0.14, 0.016], [0.4, 0.002], [0.8, 0], [1, 0.016]],
    front: [[0, 0.03], [0.16, 0.004], [0.4, 0], [0.75, 0.012], [1, 0.035]],
    rear: [[0, 0.02], [0.16, 0.002], [0.4, 0], [1, 0.02]],
  },
  flare: { w: 0.09, out: 0.012 },
  rows: [[0, 0, 0], [0.15, 0.17, 0.17], [0.42, 0.5, 0.45], [1, 1, 1]],
  front: [0, 0.22, 0.44, 0.58], side: [-0.3], rear: [0, 0.25, 0.48, 0.6],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.32, wellR: 0.45, archSeg: 7, lip: 0.032, ring: [1],
  hood: { z0: 1.035, z1: 1.16, bow0: 0.075, bow1: 0.05, w0: 0.47, w1: 0.44, corner: 0.47, gutter: 0.015 },
  tail: [0.58, 0.5],
  cabin: {
    cols: [
      { name: 'ws', base: [0, 1.085], top: [0, 0.95], n: 3 },
      { name: 'pa', base: [0.52, 0.985], top: [0.47, 0.865], n: 1 },
      { name: 'wq', base: [0.632, 0.885], top: [0.566, 0.785], n: 1 },
      { name: 'pq', base: [0.655, 0.57], top: [0.592, 0.555], n: 1 },
      { name: 'sa', base: [0.655, 0.5075], top: [0.594, 0.5075], n: 1 },
      { name: 'wf', base: [0.655, 0.4925], top: [0.594, 0.4925], n: 2 },
      { name: 'pd', base: [0.655, 0.02], top: [0.595, 0.02], n: 1 },
      { name: 'sb', base: [0.655, -0.0425], top: [0.595, -0.0425], n: 1 },
      { name: 'pn', base: [0.655, -0.0575], top: [0.595, -0.0575], n: 1 },
      { name: 'w1', base: [0.655, -0.12], top: [0.595, -0.12], n: 1 },
      { name: 'p1', base: [0.655, -0.55], top: [0.595, -0.55], n: 1 },
      { name: 'w2', base: [0.654, -0.64], top: [0.594, -0.64], n: 1 },
      { name: 'pc', base: [0.645, -1.07], top: [0.588, -1.05], n: 2 },
      { name: 'rw', base: [0.46, -1.292], top: [0.41, -1.225], n: 2 },
      { name: 'end', base: [0, -1.302], top: [0, -1.235] },
    ],
    rows: [0, 0.1, 0.46, 0.8, 1], roof: [[-1.24, 1.53], [-1.0, 1.582], [-0.3, 1.6], [0.5, 1.595], [0.8, 1.575], [0.96, 1.53]], crown: 0.045, spine: [0.6, -0.95], bulge: 0.014, round: 0.075, roofRows: [0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' };
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      if (!c.arch && c.z < DOOR[0] && c.z > DOOR[1]) return { col: c.ring >= 0 || c.round ? 'roof' : c.sx > 0 ? 'paint:doorL' : 'paint:doorR', part: c.sx > 0 ? 'doorL' : 'doorR' };
    }
    if (c.ring >= 0 || c.round) return { col: 'roof' };
    return { col: c.zone === 'front' ? 'paint:nose' : 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'roof' };
    const part = c.name === 'wf' || c.name === 'pd' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'sa' || c.name === 'sb') return { col: SEAM2, surf: 'matte' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    if (glass && ['ws', 'wq', 'wf', 'w1', 'w2', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'roof', part };
  },
  belt: 0.8,
  door: { hinge: [0.665, 0.508], open: 1.12, stand: [1.14, 0.12] },
  inside: { floor: 0.3, x: 0.6, z0: 0.515, z1: -0.14, seat: [0.29, 0.56, 0.16], rearSeat: null, col: 0xc98f4e, wheelAt: [0.29, 0.86, 0.36] },
  bay: { floor: 0.66, shelf: 0.7, x: 0.3, battery: [0.2, 0.765, 1.13] },
  pipe: [-0.36, 0.215, -1.33],
  damage: { hood: [0, 1.12], roof: [0, 0.4], deck: null, doors: 0.52, size: 0.4, rustFace: 0.75, roofCol: 'roof' },
  glints: [[0.5, 1.56, 0.5], [-0.5, 1.56, -0.2], [0.5, 1.56, -0.8], [0.45, 0.8, 1.15], [-0.5, 0.78, 1.12], [-0.72, 0.6, 0.2], [0.72, 0.6, -0.3], [0.68, 1.0, -0.6], [0, 0.6, 1.33], [-0.3, 0.9, -1.33]],
  sway: 0.85, foamSide: [1.0, 1.42], foamOn: [[0.46, -1.15, 0.85, 0.1, 1.72]],
  smoke: { y: 0.6, z: -1.3 }, sump: -1.0,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 1, tag: () => ({ col: 'roof' }) });
    shape.buildDoorInside(k, { card: 0xc98f4e });
    inside(k, shape);
    this.box(k, shape);
  },
  /** Under the flap in front of the windshield: a tray with the battery and the washer bottle. */
  box(k, shape) {
    const [bx, by, bz] = this.bay.battery, y0 = by - 0.13, H = this.hood, G = H.grid, N = G[0].length - 1, X = H.w1 - 0.02, z0 = 1.02, z1 = 1.24;
    k.with({ part: 'bay', surf: 'matte' }, () => {
      k.quad([X, y0, z1], [X, y0, z0], [-X, y0, z0], [-X, y0, z1], 0x2a2e34);
      k.quad([-X, y0, z0], [-X, y0, z0], [X, by, z0], [X, y0, z0], 0x3a3f47); k.quad([-X, y0, z0], [-X, by, z0], [X, by, z0], [X, y0, z0], 0x3a3f47);
      k.box(0.21, 0.11, 0.1, 0x2f6fb0, bx, by - 0.07, bz, 0.008); k.box(0.224, 0.024, 0.114, 0x1c2a3c, bx, by - 0.016, bz);
      k.with({ surf: 'chrome' }, () => { for (const d of [-1, 1]) k.cyl(0.015, 0.017, 0.022, 0xb9c0c6, bx + d * 0.068, by, bz + 0.02, 'y', 7); });
      k.box(0.18, 0.08, 0.1, 0xe8edf0, -0.18, by - 0.07, bz, 0.012); k.cyl(0.024, 0.024, 0.02, 0x3f8fd6, -0.18, by - 0.02, bz, 'y', 8);
    });
    const low = (p) => [p[0], p[1] - 0.02, p[2]];
    k.with({ part: 'hoodX', surf: 'matte' }, () => { for (let i = 0; i < N; i++) k.quad(low(G[0][i + 1]), low(G[1][i + 1]), low(G[1][i]), low(G[0][i]), role('roof', 0.62)); });
  },
  lamps: {
    brake: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.56, 0.5), 0.05, 0xff4a3d, 0.036)),
    reverse: (k, on) => k.mirror(() => F.disc(k, on.hit('rear', 0.42, 0.46), 0.034, 0xffffff, 0.026)),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.disc(k, on.hit('front', 0.55, 0.655), 0.042, A, 0.03); F.disc(k, on.hit('rear', 0.57, 0.63), 0.042, A, 0.03);
      F.disc(k, on.hit('top', 0.6, 0.98), 0.034, A, 0.024);
    }),
  },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.28, 1.13, 0.16], left: [0.16, 1.13, 0.13], rear: null, foot: 0.87 }),

  // ---- fittings
  details(k, shape, on) {
    const { stage } = K, eye = [0.4, 0.485];
    // the V: the roof's colour runs down the nose to a point
    const V = [[-0.63, 0.785], [0, 0.34], [0.63, 0.785]], up = (t) => t.surf === 'paint' && !t.lay;
    on.decal(k, 'front', V, { col: 'roof', off: 0.004, face: 0.2, filter: up });
    stage(k, '3', () => k.mirror(() => on.ribbon(k, 'front', [[0.012, 0.345], [0.6, 0.765]], 0.03, { col: COL.chrome, surf: 'chrome', off: 0.0085, face: 0.2, filter: up })));
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR', h = on.hit('front', ...eye);
      stage(k, '123', () => F.roundLamp(k, h, 0.086, { depth: 0.03 }));
      stage(k, '0', () => k.onto(h.p, h.n, () => { k.with({ surf: 'matte' }, () => k.lathe([[0.1, -0.02], [0.1, 0.018], [0.082, 0.03]], 0x7d6f62, 0, 0, 0, 'z', 12)); K.lens(k, 0, 0, 0.03, 0.082, sx > 0 ? 'lost' : 'dull', 11, 0.018); }));
      F.disc(k, on.hit('front', 0.55, 0.655), 0.034, COL.amber, 0.02);
      F.roundLamp(k, on.hit('rear', 0.56, 0.5), 0.052, { lens: COL.tail, depth: 0.024 });
      F.disc(k, on.hit('rear', 0.57, 0.63), 0.034, COL.amber, 0.02); F.chip(k, on.hit('rear', 0.42, 0.46), 0.05, 0.04, COL.white, { depth: 0.014 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', 0.03, 0.7), { w: 0.1 }); stage(k, sx > 0 ? '0123' : '123', () => F.mirror(k, [0.597, 0.9, 0.44], { col: COL.chrome, size: 0.82 })); });
      // air slots of the engine behind the rear windows
      for (let i = 0; i < 3; i++) on.ribbon(k, 'left', [[-0.88 - i * 0.065, 0.69], [-0.88 - i * 0.065, 0.765]], 0.032, { col: COL.dark, surf: 'matte', off: 0.005, filter: up });
      stage(k, '3', () => {
        for (const [a, b] of [[1.12, 0.515], [0.485, -0.035], [-0.065, -1.18]]) on.ribbon(k, 'left', [[a, 0.785], [b, 0.785]], 0.026, { col: COL.chrome, surf: 'chrome', off: 0.0085, face: 0.15 });
        // curtains, drawn to the sides of the rear windows
        for (const [a, b] of [[-0.14, -0.24], [-0.43, -0.53], [-0.66, -0.75], [-0.94, -1.03]]) on.decal(k, 'left', [[a, 0.83], [b, 0.83], [b, 1.5], [a, 1.5]], { col: 'curtain', surf: 'matte', off: 0.004, filter: (t) => t.surf === 'glass' });
      });
    });
    // split windshield: the post in the middle
    on.ribbon(k, 'front', [[0, 0.84], [0, 1.5]], 0.05, { col: 'roof', off: 0.025, face: 0.1, filter: (t) => t.surf === 'glass' });
    // the emblem: a rising sun in a ring
    stage(k, '3', () => { const h = on.hit('front', 0, 0.6); k.onto(h.p, h.n, () => { k.with({ surf: 'chrome' }, () => k.lathe([[0.105, 0], [0.1, 0.018], [0.078, 0.022], [0.075, 0.006]], COL.chrome, 0, 0, 0, 'z', 10)); k.with({ surf: 'paint' }, () => { k.fan(Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 7) * 0.05, -0.018 + Math.sin(i * Math.PI / 7) * 0.05, 0.012]), 0xf39a2c); k.box(0.12, 0.018, 0.008, 0x2a9d8f, 0, -0.034, 0.01); }); }); });
    F.plate(k, on.hit('front', 0, 0.3), { w: 0.26, ht: 0.07 }); F.plate(k, on.hit('rear', 0, 0.46), { w: 0.26, ht: 0.075 });
    // tail: engine lid with its handle
    for (const l of [[[-0.31, 0.3], [-0.31, 0.58]], [[-0.31, 0.58], [0.31, 0.58]], [[0.31, 0.58], [0.31, 0.3]]]) on.ribbon(k, 'rear', l, 0.014, { col: SEAM, surf: 'matte', off: 0.004, filter: up });
    F.chip(k, on.hit('rear', 0, 0.545), 0.1, 0.026, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.chip(k, on.hit('rear', 0, 0.71), 0.13, 0.026, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.exhaust(k, -0.36, 0.215, -1.27, 0.03, 0.09);
    for (const dir of ['front', 'rear']) stage(k, dir === 'front' ? '23' : '0123', () => K.blade(k, K.around(on, dir, { y: 0.235, at: 0.3, X: 0.55, out: 0.0, wrap: 0.09, n: 4 }), 0.075, 0.026, dir === 'front' ? COL.chrome : COL.chrome));
    stage(k, '0', () => K.blade(k, K.around(on, 'front', { y: 0.24, at: 0.3, X: 0.55, out: 0.0, wrap: 0.09, n: 4, drop: 0.1, side: -1 }), 0.075, 0.026, 0x9a7f68, 'satin'));

    this.roof(k, shape, on);
    F.skyBands(k, on, 1.07, 0.93, 0.42);
    F.wipers(k, (u, v) => { const h = on.hit('front', u, v); return h; }, [[-0.4, 0.885, -0.1, 0.92], [0.1, 0.885, 0.4, 0.92]]);

    // ---- the years behind the dunes
    stage(k, '0', () => {
      const cover = [[-0.46, 0.93], [-0.09, 0.93], [-0.09, 1.3], [-0.44, 1.3]];      // cardboard instead of the right-hand pane
      on.decal(k, 'front', cover, { col: 0xb58a57, surf: 'matte', off: 0.0085, face: 0.05, filter: (t) => t.surf === 'glass' });
      K.tape(k, on, 'front', [[[-0.49, 0.95], [-0.05, 0.99]], [[-0.47, 1.27], [-0.06, 1.24]]], { w: 0.05, col: 0xd6d2c4, off: 0.0135, face: 0.05, filter: (t) => t.surf === 'glass' });
      K.crack(k, on, 'left', -0.33, 1.12, 0.16);
      const rnd = (s) => ({ seed: s, col: [0xcaa566, SAND, 0xb8904f], puffs: 1 });
      K.moss(k, on, 'top', 0.3, 0.72, 0.17, rnd(3)); K.moss(k, on, 'top', -0.3, -0.85, 0.2, rnd(6)); K.moss(k, on, 'top', 0.2, 1.17, 0.13, { ...rnd(9), max: 1.0 });
      // a starfish that found a quiet place
      const h = on.hit('top', -0.22, 0.3);
      k.onto(h.p, h.n, () => k.with({ surf: 'matte' }, () => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3, p = (r, b, z) => [Math.cos(b) * r, Math.sin(b) * r, z], t = p(0.135, a, 0.006), l = p(0.05, a - 0.628, 0.006), r = p(0.05, a + 0.628, 0.006), c = [0, 0, 0.045]; k.tri(c, l, t, 0xe8693a); k.tri(c, t, r, 0xd4552b); } }));
    });
  },
  /** The rack and what is on it. */
  roof(k, shape, on) {
    const { stage } = K, y = 1.632, bars = [0.55, -0.75];
    k.with({ surf: 'chrome' }, () => { for (const z of bars) { k.box(0.98, 0.026, 0.045, COL.chrome, 0, y, z); k.mirror(() => k.box(0.05, 0.075, 0.06, COL.chrome, 0.46, y - 0.04, z)); } });
    // a board: outline from nose (front) to tail, a stripe along it, a fin. cut: it ends here, torn
    const board = (x, len, w, zc, col, mark, turn, cut = null) => k.at(x, y + 0.014, zc, -Math.PI / 2, 0, turn, () => {
      const prof = [[-0.5, 0.0], [-0.42, 0.24], [-0.2, 0.47], [0.1, 0.5], [0.4, 0.33], [0.5, 0.16]].filter(([t]) => cut == null || t < cut);
      if (cut != null) prof.push([cut, 0.49]);
      const half = prof.map(([t, h]) => [h * w, t * len]), O = [...half, ...half.slice().reverse().filter((p) => p[0] > 1e-6).map(([a, b]) => [-a, b])];
      if (cut != null) O.splice(half.length, 0, [w * 0.12, cut * len + 0.09], [-w * 0.18, cut * len + 0.05]);
      k.with({ surf: 'plastic' }, () => { k.puck(O, 0.042, col); const L = (cut ?? 0.42) * len - 0.02; k.quad([-0.032, -0.4 * len, 0.047], [0.032, -0.4 * len, 0.047], [0.032, L, 0.047], [-0.032, L, 0.047], mark); });
      if (cut == null) { const f = [[0, 0.33 * len, 0.04], [0, 0.45 * len, 0.04], [0, 0.46 * len, 0.09]]; k.with({ surf: 'plastic' }, () => { k.tri(...f, mark); k.tri(f[0], f[2], f[1], mark); }); }
    });
    stage(k, '3', () => { board(0.21, 1.95, 0.38, -0.12, 0xf6c453, 0xf26b5b, 0.02); board(-0.21, 1.55, 0.34, -0.1, 0x3fa9a6, 0xfaf3e4, -0.03); });
    stage(k, '0', () => {
      board(0.2, 1.95, 0.38, -0.12, 0xb9a472, 0xa87a66, 0.1, 0.08);
      // seaweed over the rear bar
      const weed = [[-0.12, 0], [-0.24, 0.05], [-0.33, 0.02]];
      k.with({ surf: 'matte' }, () => weed.forEach(([x, dz], i) => k.tube([[x, y + 0.03, -0.72 + dz], [x + 0.02, y + 0.02, -0.8 + dz], [x - 0.03, y - 0.015, -0.92 - dz], [x + 0.03, y - 0.03, -1.05 + dz * 2]], 0.024, [0x4c6a2d, 0x6b7d2c, 0x3f5a2f][i], 4)));
    });
  },
};
