// The sports car: low and wide, wheels under muscular fenders with the hood sunk between them, a small teardrop cabin set
// back, slim lamps, a light bar across the tail, a wing on two posts, twin stripes. The gold VIP car wears a crown.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.37, -0.355];

export const sports = {
  id: 'sports',
  L: 2.72, W: 1.36, r: 0.28, wr: 0.25, ax: 0.88, axR: -0.86, yb: 0.5, sill: 0.16, top: 1.03,
  wx: 0.594, wxf: 0.592, rim: 'twin', hub: 0x7d868e,
  palette: (look) => ({ paint: look.color, stripe: 0xf6ecd8, wing: 0x23272d }),

  // ---- shape
  y0: { side: 0.165, front: 0.14, rear: 0.19 },
  plan: [[0, 1.355], [0.3, 1.33], [0.53, 1.268], [0.67, 1.165], [0.708, 1.0], [0.712, 0.88], [0.692, 0.45], [0.672, 0.05], [0.695, -0.42], [0.714, -0.86], [0.71, -1.02], [0.672, -1.18], [0.55, -1.29], [0.3, -1.345], [0, -1.355]],
  lid: [[-1.36, 0.6], [-1.15, 0.628], [-0.87, 0.632], [-0.4, 0.605], [0.1, 0.588], [0.42, 0.582], [0.8, 0.556], [1.1, 0.505], [1.32, 0.43]],
  crown: 0.018, humps: [{ z: 0.87, w: 0.56, h: 0.152, from: 0.44, to: 0.88 }, { z: -0.86, w: 0.62, h: 0.11, from: 0.44, to: 0.9 }],
  shoulder: { side: 0.03, front: 0.03, rear: 0.03 },
  inset: {
    side: [[0, 0.03], [0.14, 0.006], [0.3, 0.02], [0.5, 0.02], [0.74, 0], [0.8, 0.004], [1, 0.04]],
    front: [[0, -0.012], [0.14, 0], [0.2, 0.012], [0.55, 0.014], [1, 0.05]],
    rear: [[0, 0.05], [0.24, 0.012], [0.5, 0], [0.9, 0.006], [1, 0.014]],
  },
  flare: { w: 0.09, out: 0.014 },
  rows: [[0, 0, 0], [0.16, 0.15, 0.26], [0.44, 0.56, 0.62], [0.76, 0.97, 0.88], [1, 1, 1]],
  front: [0, 0.2, 0.33, 0.42, 0.54], side: [1.223, 0.0, -0.39, -0.5, -1.205], rear: [0, 0.22, 0.4, 0.55],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }],
  wellF: 0.312, wellR: 0.43, archSeg: 7, lip: 0.03,
  hood: { z0: 0.35, z1: 1.09, bow0: 0.095, bow1: 0.1, w0: 0.436, w1: 0.37, corner: 0.5, gutter: 0.02 },
  trunk: { z0: -1.17, z1: -0.93, bow0: -0.07, bow1: -0.03, w0: 0.46, w1: 0.42, corner: 0.52 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.355], top: [0, -0.115], n: 3 },
      { name: 'pa', base: [0.47, 0.25], top: [0.355, -0.17], n: 1 },
      { name: 'wf', base: [0.545, 0.155], top: [0.41, -0.225], n: 3 },
      { name: 'pb', base: [0.565, -0.335], top: [0.42, -0.375], n: 1 },
      { name: 'wr', base: [0.562, -0.385], top: [0.418, -0.405], n: 2 },
      { name: 'pc', base: [0.515, -0.63], top: [0.393, -0.495], n: 1 },
      { name: 'rw', base: [0.42, -0.8], top: [0.335, -0.555], n: 3 },
      { name: 'end', base: [0, -0.88], top: [0, -0.6] },
    ],
    rows: [0, 0.1, 0.5, 0.9, 1], roof: [[-0.62, 0.985], [-0.45, 1.018], [-0.3, 1.03], [-0.1, 1.0]], crown: 0.028, spine: [-0.24, -0.46], bulge: 0.024, round: 0.032, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : dark;
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      if ((c.wall === 1 || c.wall === 2) && !c.arch && c.z < -0.39 && c.z > -0.5) return { col: COL.dark, surf: 'matte', depth: 0.035, step: role('paint', 0.5) };   // air intake
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    if (c.wall === 0) return dark;
    if (c.zone === 'front') {
      if (c.wall === 1 && ax < 0.42) return { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.dark };
      if (c.wall === 2 && ax > 0.33) return { col: 0x2b3238, surf: 'lens', depth: 0.012, step: COL.dark };
    } else if (c.wall === 2) return { col: COL.tail, surf: 'lens', depth: 0.01, step: COL.dark };
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'pb' && c.r < 3) return { col: COL.dark, surf: 'plastic' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.01, part, step: COL.dark };
    return { col: 'paint', part };
  },

  // ---- behind the panels
  belt: 0.585,
  door: { hinge: [0.64, 0.378], open: 1.0, stand: [1.12, -0.2] },
  inside: { floor: 0.21, x: 0.57, z0: 0.3, z1: -0.51, seat: [0.265, 0.33, -0.19], rearSeat: null, col: 0xb5432f, wheelAt: [0.265, 0.61, 0.02] },
  bay: { floor: 0.24, shelf: 0.452, x: 0.3, slope: true, battery: [0.2, 0.475, 0.98], engine: [-0.04, 0.72] },
  pipe: [-0.2, 0.225, -1.38],
  damage: { hood: [-0.03, 0.72], size: 0.8, roof: [0, -0.36], deck: [0.12, -1.05], doors: 0.44 },
  glints: [[0.36, 1.03, -0.2], [-0.36, 1.03, -0.5], [0.1, 1.06, -0.35], [0.62, 0.7, 0.9], [-0.62, 0.7, 0.8], [0.62, 0.72, -0.9], [-0.7, 0.5, 0.2], [0.7, 0.5, -0.2], [0, 0.5, 1.2], [-0.3, 0.86, -1.2]],
  smoke: { y: 0.58, z: 0.8 }, sump: 0.98,
  foamOn: [[0.62, -1.265, -1.075, 0.012]],      // the wing's blade
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    shape.buildPanel(k, this.trunk, { nx: 6, nz: 1 });
    shape.buildDoorInside(k, { card: 0xb5432f });
    inside(k, shape); engineBay(k, shape);
  },
  lamps: {
    brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[-0.001, 0.38], [0.7, 0.38], [0.7, 0.62], [-0.001, 0.62]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.33, 0.345), 0.1, 0.045, 0xffffff, { depth: 0.014 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      on.decal(k, 'front', [[0.56, 0.31], [0.65, 0.31], [0.64, 0.4], [0.55, 0.4]], { col: A, surf: 'glow', off: 0.01, filter: (t) => t.surf === 'lens' }); F.chip(k, on.hit('rear', 0.56, 0.485), 0.1, 0.06, A, { depth: 0.014 });
      F.chip(k, on.hit('top', 0.645, 0.125), 0.085, 0.05, A, { depth: 0.012 });
    }),
  },
  driver(k, on) {
    const glass = { surf: 'glass', filter: (t) => t.surf === 'glass', face: 0.05 }, egg = (u, v, a, b) => Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.6283) * a, v + Math.sin(i * 0.6283) * b]);
    const cut = (dir, poly, col, off) => on.decal(k, dir, poly, { ...glass, col: role(col, 0.8, 0.25, GLASS.mid), off });
    const at = (dir, u, y, w) => { const f = dir === 'left' ? 0.9 : 0.6; cut(dir, [[u - w, 0.55], [u + w, 0.55], [u + w * 0.8, y - 0.07], [u - w * 0.8, y - 0.07]], 'shirt', 0.0085); cut(dir, egg(u, y + 0.01, 0.086, 0.1 * f), 'hair', 0.0125); cut(dir, egg(dir === 'left' ? u + 0.02 : u, y - 0.014 * f, 0.075, 0.078 * f), dir === 'rear' ? 'hair' : 'skin', 0.0165); };
    at('front', 0.23, 0.835, 0.15); at('left', -0.18, 0.835, 0.12); at('rear', 0.2, 0.84, 0.13);
  },

  // ---- fittings
  details(k, shape, on) {
    const paint = (t) => t.surf === 'paint';
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      // lamps: two bright bars in a dark slit that wraps round the corner, the indicator at its end
      const slit = (poly, col) => on.decal(k, 'front', poly, { col, surf: 'lens', off: 0.006, filter: (t) => t.surf === 'lens' });
      slit([[0.35, 0.315], [0.455, 0.32], [0.445, 0.365], [0.365, 0.362]], COL.head); slit([[0.47, 0.32], [0.565, 0.328], [0.555, 0.37], [0.46, 0.366]], COL.head);
      slit([[0.58, 0.32], [0.63, 0.32], [0.62, 0.39], [0.57, 0.385]], COL.amber);
      // hood vents, stripes over hood, roof and tail
      on.decal(k, 'top', [[0.24, 0.62], [0.34, 0.66], [0.33, 0.72], [0.23, 0.68]], { col: COL.dark, surf: 'matte', off: 0.004, filter: paint });
      on.decal(k, 'top', [[0.235, 0.74], [0.325, 0.775], [0.315, 0.83], [0.225, 0.795]], { col: COL.dark, surf: 'matte', off: 0.004, filter: paint });
      on.decal(k, 'top', [[0.06, -1.3], [0.17, -1.3], [0.17, 1.34], [0.06, 1.34]], { col: 'stripe', off: 0.004, filter: paint, face: 0.35 });
      k.with({ part: door }, () => { const h = on.hit('left', -0.25, 0.465); F.handle(k, h, { col: COL.trim, surf: 'plastic', w: 0.11 }); F.mirror(k, [0.553, 0.625, 0.12], { col: 'wing', size: 0.95 }); });
      // wing: post and end plate
      k.with({ surf: 'plastic' }, () => { k.box(0.03, 0.17, 0.1, 'wing', 0.4, 0.7, -1.155); k.box(0.022, 0.1, 0.27, 'wing', 0.655, 0.8, -1.17); });
      F.exhaust(k, 0.2, 0.225, -1.3, 0.042, 0.12);
    });
    k.at(0, 0.805, -1.17, 0.1, 0, 0, () => k.box(1.29, 0.032, 0.23, 'paint', 0, 0, 0, 0.012));            // the blade
    F.slats(k, -0.4, 0.4, [0.235], (x) => on.hit('front', x, 0.24).p[2] + 0.018, { n: 4, h: 0.02, col: COL.trim, surf: 'plastic' });
    F.chip(k, on.hit('front', 0, 0.335), 0.075, 0.045, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.plate(k, on.hit('rear', 0, 0.345));
    k.mirror(() => on.decal(k, 'rear', [[-0.0001, 0.475], [0.66, 0.475], [0.66, 0.503], [-0.0001, 0.503]], { col: 0xff6a5c, surf: 'lens', off: 0.005, filter: (t) => t.surf === 'lens' }));
    const band = (poly) => on.decal(k, 'top', poly, { col: COL.streak, surf: 'glass', off: 0.004, face: 0.1, filter: (t) => t.surf === 'glass' });
    band([[-0.34, 0.33], [-0.23, 0.33], [-0.09, -0.15], [-0.17, -0.15]]); band([[-0.17, 0.34], [-0.13, 0.34], [-0.01, -0.15], [-0.045, -0.15]]);
    F.wipers(k, (u, v) => on.hit('top', u, v), [[-0.32, 0.285, 0.0, 0.24], [0.06, 0.31, 0.36, 0.235]]);
    if (this.vip) crown(k, shape);
  },
};

/** The crown on the VIP car's roof: a jewelled ring with five points. */
function crown(k, shape) {
  const z = -0.38, y = shape.roof(0, z) - 0.012, G = 0xffd54d, GD = 0xd99a1c, n = 10, R = 0.175;
  const at = (i, r, h) => [Math.sin(i / n * Math.PI * 2) * r, y + h, z + Math.cos(i / n * Math.PI * 2) * r];
  k.with({ surf: 'satin' }, () => {
    k.lathe([[R + 0.012, 0], [R + 0.006, 0.034]], GD, 0, y, z, 'y', n);
    for (let i = 0; i < n; i++) {
      const h = (j) => (j % 2 ? 0.075 : 0.165), r = (j) => (j % 2 ? R : R + 0.018);
      const a = at(i, R, 0.03), b = at(i + 1, R, 0.03), c = at(i + 1, r(i + 1), h(i + 1)), d = at(i, r(i), h(i));
      k.quad(a, b, c, d, G); k.quad(d, c, b, a, GD);
    }
    for (let i = 0; i < n; i += 2) { const p = at(i, R + 0.02, 0.175); k.lathe([[0, -0.022], [0.022, 0], [0, 0.022]], 0xfff0b0, ...p, 'y', 4); }
  });
  k.with({ surf: 'lens' }, () => { for (let i = 1; i < n; i += 2) { const p = at(i, R + 0.004, 0.056); k.lathe([[0, -0.02], [0.02, 0], [0, 0.02]], i % 4 === 1 ? 0xe5484d : 0x1fae9c, ...p, 'y', 4); } });
  k.with({ surf: 'matte' }, () => k.lathe([[R - 0.004, 0.05], [0, 0.062]], 0xa3263a, 0, y, z, 'y', n));     // velvet inside
}

/** Gold, with the crown. */
export const sportsVip = { ...sports, id: 'sports-vip', vip: true, hub: 0xffd54d, palette: (look) => ({ paint: look.color, stripe: 0xffffff, wing: 0x23272d }) };
export default sports;
