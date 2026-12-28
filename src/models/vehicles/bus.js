// The town bus: coral below a cream belt, big windows all round, a white roof with its air conditioner, lit destination boards.
// The passengers' door is on its right (local -x, the kerb), behind the front wheel: two leaves that swing out and slide apart.
import * as THREE from 'three';
import { Kit } from '../cars/kit-mesh.js';
import { F, COL, GLASS, SEAM, role, base, plan, cabTag, wallTag, fittings, litTail, skin } from './big-kit.js';

const DOOR = [1.24, 0.4], LEAF = (DOOR[0] - DOOR[1]) / 2, SILL = 0.44, HEAD = 1.83, CREAM = 0xf6ecd8, AMBER = 0xffb938;
const L = { fy: 0.6, fx: 0.55, ax: 0.73, ry: 0.62, rx: 0.735, plateY: 0.34, plateR: 0.55, mirror: [0.8, 1.32, 2.36], mirrorSize: 1.7, fr: 0.082 };
const inDoor = (c) => c.sx < 0 && c.z < DOOR[0] && c.z > DOOR[1];
const Hb = 0.862, Ht = 0.8, win = [[2.24, 1.32], [1.22, 0.42], [0.32, -0.46], [-0.56, -1.34], [-1.44, -2.2]];
const B = {
  id: 'bus', L: 5.2, W: 1.8, r: 0.36, wr: 0.26, ax: 1.75, axR: -1.5, wx: 0.745, sill: 0.3, top: 2.09, belt: 1.0, hub: 0xe8e2d2, lampX: 0.66, sway: 0.4,
  palette: { paint: 0xf26b5b, roof: 0xf7f3ea }, roofRole: 'roof', pillarRole: 'roof', glass: ['ws', 'w', 'rw'], black: ['p'],
  y0: { side: 0.3, front: 0.26, rear: 0.3 }, plan: plan(0.89, 2.595, -2.595, 0.75, 0.75),
  lid: [[-2.6, 1.0], [2.6, 1.0]], front: [0, 0.28, 0.55, 0.75], side: [-0.4], rear: [0, 0.35, 0.66, 0.76],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }], wellF: 0.42, wellR: 0.58, nose: [0.72, 0.7], tail: [0.76, 0.74],
  cabin: {
    cols: [{ name: 'ws', base: [0, 2.56], top: [0, 2.46], n: 3 }, { name: 'pa', base: [0.735, 2.51], top: [0.68, 2.41], n: 1 }, { name: 'pa', base: [0.845, 2.38], top: [0.785, 2.3], n: 1 },
      ...win.flatMap(([a, b]) => [{ name: 'w', base: [Hb, a], top: [Ht, a], n: 1 }, { name: 'p', base: [Hb, b], top: [Ht, b], n: 1 }]).slice(0, -1),
      { name: 'pc', base: [Hb, -2.2], top: [Ht, -2.2], n: 2 }, { name: 'rw', base: [0.74, -2.53], top: [0.68, -2.47], n: 2 }, { name: 'end', base: [0, -2.56], top: [0, -2.5] }],
    rows: [0, 0.1, 0.48, 0.8, 1], roof: [[-2.5, 2.04], [-2.1, 2.085], [1.9, 2.09], [2.46, 2.02]], crown: 0.03, spine: [1.9, -1.95], bulge: 0.008, round: 0.06, roofRows: [0.12, 0.5, 1],
  },
  wall(c) { return inDoor(c) && !c.lip && c.wall !== 0 ? null : wallTag(this, c); },
  cab(c) {
    if (inDoor(c) && c.r <= 2 && c.name === 'w') return null;
    if (c.r === 3 && (c.name === 'ws' || c.name === 'rw')) return { col: COL.dark, surf: 'plastic' };      // the boards
    return cabTag(this, c);
  },
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab);
    // the entrance: a lit step, dark inside, a yellow pole
    const [f, b] = DOOR, i = -0.36, o = -0.88, q = (...a) => k.quad(...a), W = 0x8d7f70;
    k.with({ surf: 'matte' }, () => {
      q([o, SILL, f], [i, SILL, f], [i, SILL, b], [o, SILL, b], 0x5a6067); q([i, SILL, b], [i, SILL, f], [i, HEAD, f], [i, HEAD, b], role(W, 0.75));
      q([o, SILL, b], [i, SILL, b], [i, HEAD, b], [o, HEAD, b], W); q([i, SILL, f], [o, SILL, f], [o, HEAD, f], [i, HEAD, f], W); q([o, HEAD, b], [i, HEAD, b], [i, HEAD, f], [o, HEAD, f], role(W, 0.6));
      k.box(0.24, 0.16, f - b - 0.02, 0x6b727a, i - 0.12, SILL + 0.08, (f + b) / 2);
    });
    k.with({ surf: 'satin' }, () => k.tube([[-0.62, SILL, 0.82], [-0.62, HEAD, 0.82]], 0.02, 0xf6c12f, 6));
  },
  shadow(k) { k.box(0.9, 0.14, 1.1, 0, 0, 2.13, -0.9); },
  driver: (k, on) => F.driverGlass(k, on, { front: [0.42, 1.36, 0.17], left: [2.02, 1.36, 0.13], rear: null, foot: 1.11, squash: 0.95 }),
  details(k, shape, on) {
    fittings(k, on, this, L);
    for (const dir of ['left', 'right']) for (const [a, b] of [[2.2, DOOR[0] + 0.012], ...(dir === 'left' ? [[DOOR[0] - 0.012, DOOR[1] + 0.012]] : []), [DOOR[1] - 0.012, -2.35]]) on.ribbon(k, dir, [[a, 0.9], [b, 0.9]], 0.085, { col: CREAM, off: 0.005, filter: skin });
    F.slats(k, -0.38, 0.38, [0.55, 0.65], (x) => on.hit('front', x, 0.6).p[2] + 0.012, { n: 3, h: 0.03 });
    F.disc(k, on.hit('front', 0, 0.86), 0.05, COL.chrome, 0.014, 'chrome');
    // destination: a number and a word made of amber blocks
    const board = (dir, s, y) => { for (const [x, w] of [[-0.46, 0.13], [-0.24, 0.17], [-0.03, 0.1], [0.14, 0.17], [0.36, 0.13]]) on.decal(k, dir, [[s * (x - w / 2), y - 0.036], [s * (x + w / 2), y - 0.036], [s * (x + w / 2), y + 0.036], [s * (x - w / 2), y + 0.036]], { col: AMBER, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'plastic' }); };
    board('front', 1, 1.9); board('rear', -1, 1.9);
    // roof: air conditioner, two hatches, ribs
    const y = shape.roof(0, 0);
    k.with({ surf: 'plastic' }, () => {
      k.box(0.96, 0.15, 1.15, 0xdfe3e4, 0, y + 0.05, -0.95, 0.04); for (const z of [-1.28, -1.1, -0.92]) k.box(0.7, 0.012, 0.07, 0x5b646c, 0, y + 0.13, z);
      k.cyl(0.13, 0.13, 0.015, 0x5b646c, 0, y + 0.13, -0.62, 'y', 12);
      for (const z of [0.35, 1.45]) { k.box(0.56, 0.05, 0.5, 0xc9ced1, 0, y + 0.012, z, 0.014); }
    });
    k.with({ surf: 'glass' }, () => { for (const z of [0.35, 1.45]) k.box(0.4, 0.02, 0.34, GLASS.mid, 0, y + 0.036, z); });
    // the engine's flap at the tail
    for (const v of [0.72, 0.8]) on.ribbon(k, 'rear', [[-0.42, v], [0.42, v]], 0.034, { col: SEAM, surf: 'matte', off: 0.004, filter: skin });
    const g = (p) => on.decal(k, 'front', p, { col: COL.streak, surf: 'glass', off: 0.004, face: 0.1, filter: (t) => t.surf === 'glass' });
    g([[-0.6, 1.12], [-0.46, 1.12], [-0.28, 1.78], [-0.42, 1.78]]); g([[-0.4, 1.12], [-0.35, 1.12], [-0.17, 1.78], [-0.22, 1.78]]);
    F.wipers(k, (u, v) => on.hit('front', u, v), [[-0.56, 1.13, -0.06, 1.17], [0.06, 1.13, 0.56, 1.17]]);
  },
  extra(rig) {
    let geo = this.leaf;
    if (!geo) {
      const k = new Kit(), w = LEAF - 0.012, h = HEAD - SILL + 0.02, y = SILL + h / 2;
      k.box(0.034, h, w, 'paint', 0, y, 0, 0.008);
      for (const s of [1, -1]) k.with({ surf: 'glass' }, () => { const x = s * 0.021, a = SILL + 0.16, b = HEAD - 0.08, m = (a + b) / 2, z = s * (w / 2 - 0.05), p = (y0, y1, c0, c1) => k.quad([x, y0, z], [x, y0, -z], [x, y1, -z], [x, y1, z], [c0, c0, c1, c1]); p(a, m, GLASS.lo, GLASS.mid); p(m, b, GLASS.mid, GLASS.hi); });
      geo = this.leaf = k.finish().geometry(this.palette, ['body']);
    }
    const mid = (DOOR[0] + DOOR[1]) / 2, leaves = [1, -1].map((s) => { const m = rig.add(rig.chassis, geo); m.userData.s = s; return m; });
    let goal = 0, k = 0;
    const pose = () => {      // first out of the frame, then apart along the side
      const out = THREE.MathUtils.smoothstep(k, 0, 0.35), apart = THREE.MathUtils.smoothstep(k, 0.2, 1);
      for (const m of leaves) m.position.set(-0.884 - 0.05 * out, 0, mid + m.userData.s * (LEAF / 2 + (LEAF - 0.02) * apart));
    };
    pose();
    return { setDoors(on) { goal = on ? 1 : 0; }, update(dt) { if (k === goal) return; k += Math.sign(goal - k) * Math.min(Math.abs(goal - k), dt * 1.8); pose(); } };
  },
};
export const bus = base({ ...B, lit: litTail(B, L) });
