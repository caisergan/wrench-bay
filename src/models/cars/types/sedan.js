// The everyday car: a friendly three-box saloon. Round-cornered nose with big lamps that wrap round the corner, a chrome
// smile of a grille, a clear shoulder line, a glassy cabin with slim pillars and a proper boot.
import { role } from '../kit-mesh.js';
import { SEAM } from '../kit-body.js';
import { inside, engineBay } from '../kit-inside.js';
import * as F from '../kit-parts.js';
const { COL, GLASS } = F, TAIL = role(COL.tail).id;

const DOOR = [0.40, -0.12, -0.50];       // front edge of the front door, B-pillar, rear edge of the rear door

export default {
  id: 'sedan',
  // gameplay numbers (today's)
  L: 2.7, W: 1.28, r: 0.27, wr: 0.25, ax: 0.86, axR: -0.86, yb: 0.62, sill: 0.2, top: 1.205,
  wx: 0.6, wxf: 0.592, rim: 'five', hub: 0xc3cad0,
  palette: (look) => ({ paint: look.color }),

  // ---- shape
  y0: { side: 0.2, front: 0.17, rear: 0.2 },
  plan: [[0, 1.345], [0.3, 1.332], [0.53, 1.28], [0.672, 1.165], [0.703, 1.0], [0.708, 0.86], [0.7, 0.4], [0.695, 0], [0.7, -0.45], [0.708, -0.86], [0.702, -1.0], [0.665, -1.17], [0.55, -1.28], [0.32, -1.335], [0, -1.345]],
  lid: [[-1.35, 0.69], [-1.18, 0.735], [-0.9, 0.75], [-0.4, 0.725], [0.1, 0.71], [0.5, 0.705], [0.85, 0.68], [1.12, 0.63], [1.3, 0.565]],
  crown: 0.03, humps: [{ z: 0.86, w: 0.46, h: 0.016 }, { z: -0.86, w: 0.5, h: 0.012 }],
  lidExtra: (x, z) => (z > 0.5 ? 0.012 * Math.max(0, 1 - (Math.abs(x) / 0.3) ** 4) * Math.min(1, (z - 0.5) * 4) : 0),   // raised middle of the hood
  shoulder: { side: 0.034, front: 0.04, rear: 0.036 },
  inset: {
    side: [[0, 0.045], [0.14, 0.02], [0.42, 0.006], [0.74, 0], [0.78, 0.004], [1, 0.05]],
    front: [[0, 0.035], [0.16, 0.004], [0.42, 0], [0.47, 0.018], [1, 0.05]],
    rear: [[0, 0.04], [0.16, 0.004], [0.4, 0], [0.45, 0.018], [1, 0.04]],
  },
  flare: { w: 0.1, out: 0.02 },
  rows: [[0, 0, 0], [0.16, 0.2, 0.2], [0.42, 0.46, 0.44], [0.75, 0.94, 0.9], [1, 1, 1]],
  front: [0, 0.16, 0.31, 0.35, 0.45, 0.54], side: [1.2, 0.2, -0.3, -1.2], rear: [0, 0.17, 0.31, 0.35, 0.46, 0.55],
  seams: [{ name: 'a', z: DOOR[0] }, { name: 'b', z: DOOR[1] }, { name: 'c', z: DOOR[2] }],
  wellF: 0.315, wellR: 0.44, archSeg: 7,
  hood: { z0: 0.53, z1: 1.13, bow0: 0.09, bow1: 0.085, w0: 0.56, w1: 0.48, corner: 0.5 },
  trunk: { z0: -1.16, z1: -0.955, bow0: -0.075, bow1: -0.055, w0: 0.5, w1: 0.55, corner: 0.52 },
  cabin: {
    cols: [
      { name: 'ws', base: [0, 0.545], top: [0, 0.075], n: 3 },
      { name: 'pa', base: [0.5, 0.455], top: [0.4, 0.02], n: 1 },
      { name: 'wf', base: [0.578, 0.37], top: [0.458, -0.035], n: 2 },
      { name: 'pb', base: [0.607, -0.095], top: [0.487, -0.17], n: 1 },
      { name: 'wr', base: [0.607, -0.145], top: [0.487, -0.215], n: 2 },
      { name: 'pc', base: [0.588, -0.62], top: [0.468, -0.52], n: 2 },
      { name: 'rw', base: [0.515, -0.86], top: [0.41, -0.63], n: 3 },
      { name: 'end', base: [0, -0.935], top: [0, -0.685] },
    ],
    rows: [0, 0.09, 0.5, 0.92, 1], roof: [[-0.7, 1.15], [-0.45, 1.193], [-0.2, 1.205], [0.08, 1.172]], crown: 0.03, spine: [-0.1, -0.5], bulge: 0.022, round: 0.034, roofRows: [0.12, 0.5, 1],
  },

  // ---- colours of the shell, cell by cell
  wall(c) {
    const dark = { col: COL.trim, surf: 'plastic' };
    if (c.lip) return c.arch ? { col: role('paint', 0.5) } : c.zone === 'side' ? dark : { col: role('paint', 0.5) };
    if (c.zone === 'side') {
      if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
      if (c.wall === 0 && !c.arch) return dark;
      const door = !c.arch && c.z < DOOR[0] && c.z > DOOR[1];
      return { col: 'paint', part: door ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body' };
    }
    const ax = Math.abs(c.x);
    if (c.wall === 0) return ax < 0.45 ? { col: COL.dark, surf: 'plastic' } : { col: 'paint' };
    if (c.wall === 2) {
      if (ax > 0.35) return c.zone === 'front' ? { col: 0x59656d, surf: 'chrome', depth: 0.022, step: COL.dark } : { col: COL.tail, surf: 'lens', depth: 0.01, step: COL.tailD };
      if (ax < 0.31) return c.zone === 'front' ? { col: COL.dark, surf: 'matte', depth: 0.03, step: COL.dark } : { col: 'paint', depth: 0.014, step: role('paint', 0.5) };
    }
    return { col: 'paint' };
  },
  cab(c) {
    if (c.roof >= 0 || c.round) return { col: 'paint' };
    const glass = c.r >= 1 && c.r <= 2, g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
    const part = c.name === 'wf' ? (c.sx > 0 ? 'doorL' : 'doorR') : 'body';
    if (c.name === 'pb' && c.r < 3) return { col: COL.dark, surf: 'plastic' };
    if (glass && ['ws', 'wf', 'wr', 'rw'].includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, part, step: COL.dark };
    return { col: 'paint', part };
  },
  belt: 0.7,
  // ---- what is behind the panels: only drawn while a door or the hood is open
  door: { hinge: [0.655, 0.408], open: 1.12, stand: [1.12, -0.12] },
  inside: { floor: 0.27, x: 0.6, z0: 0.44, z1: -0.53, seat: [0.275, 0.45, -0.02], rearSeat: -0.43, col: 0x9a6a48, wheelAt: [0.275, 0.74, 0.2] },
  bay: { floor: 0.31, shelf: 0.594, x: 0.303, battery: [0.2, 0.62, 0.99], engine: [-0.04, 0.8] },
  pipe: [-0.4, 0.2, -1.36],
  damage: { hood: [0, 0.86], roof: [0, -0.28], deck: [0.12, -1.07], doors: 0.52 },
  glints: [[0.42, 1.2, -0.02], [-0.42, 1.2, -0.5], [0.1, 1.24, -0.25], [0.55, 0.74, 1.0], [-0.55, 0.74, 0.8], [0.6, 0.76, -1.1], [-0.74, 0.6, 0.2], [0.74, 0.6, -0.4], [0, 0.66, 1.28], [-0.3, 0.78, -1.2]],
  smoke: { y: 0.7, z: 0.86 }, sump: 0.96,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 4 });
    shape.buildPanel(k, this.trunk, { nx: 6, nz: 2 });
    shape.buildDoorInside(k);
    inside(k, shape); engineBay(k, shape);
  },
  // ---- lamps that light up: each fills its own small mesh
  lamps: {
    brake: (k, on) => k.mirror(() => { on.decal(k, 'rear', [[0.365, 0.37], [0.62, 0.37], [0.62, 0.57], [0.365, 0.57]], { col: 0xff4a3d, surf: 'glow', off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL }); }),
    reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', 0.41, 0.46), 0.075, 0.085, 0xffffff, { depth: 0.012 })),
    hazard: (k, on) => k.mirror(() => {
      const A = 0xffb02e;
      F.chip(k, on.hit('front', 0.565, 0.455), 0.066, 0.115, A, { depth: 0.012 }); F.chip(k, on.hit('rear', 0.575, 0.5), 0.075, 0.085, A, { depth: 0.012 });
      F.chip(k, on.hit('top', 0.675, 0.315), 0.085, 0.05, A, { depth: 0.012 });      // repeater on the mirror: this one reads from above
    }),
  },
  // the driver as seen through the (opaque) windows: hair, face, shoulders cut into the glass
  driver(k, on) {
    const glass = { surf: 'glass', filter: (t) => t.surf === 'glass', face: 0.05 }, egg = (u, v, a, b) => Array.from({ length: 10 }, (_, i) => [u + Math.cos(i * 0.6283) * a, v + Math.sin(i * 0.6283) * b]);
    const cut = (dir, poly, col, off) => on.decal(k, dir, poly, { ...glass, col: role(col, 0.8, 0.25, GLASS.mid), off });
    const at = (dir, u, y, w) => { cut(dir, [[u - w, 0.7], [u + w, 0.7], [u + w * 0.8, y - 0.09], [u - w * 0.8, y - 0.09]], 'shirt', 0.0085); const f = dir === 'left' ? 1 : 0.72; cut(dir, egg(u, y + 0.012, 0.09, 0.1 * f), 'hair', 0.0125); cut(dir, egg(dir === 'left' ? u + 0.02 : u, y - 0.014 * f, 0.077, 0.078 * f), dir === 'rear' ? 'hair' : 'skin', 0.0165); };
    at('front', 0.255, 0.955, 0.17); at('left', 0.0, 0.965, 0.13); at('rear', 0.255, 0.955, 0.17);
  },
  // ---- fittings, placed on the finished shell
  details(k, shape, on) {
    k.mirror((sx) => {
      const door = sx > 0 ? 'doorL' : 'doorR';
      // the face: a big round lamp in a dark chrome bowl that wraps round the corner, the indicator outside it
      F.roundLamp(k, on.hit('front', 0.44, 0.45), 0.068, { depth: 0.026 });
      F.chip(k, on.hit('front', 0.565, 0.455), 0.05, 0.1, COL.amber, { depth: 0.012 });
      // tail: red lens with a white reversing lamp and an indicator in it
      F.chip(k, on.hit('rear', 0.41, 0.46), 0.06, 0.07, COL.white, { depth: 0.012 });
      F.chip(k, on.hit('rear', 0.575, 0.5), 0.06, 0.07, COL.amber, { depth: 0.012 });
      // chrome along the doors, handles, mirrors
      for (const [z0, z1] of [[0.5, 0.41], [0.39, -0.11], [-0.13, -0.49]]) on.ribbon(k, 'left', [[z0, 0.42], [z1, 0.42]], 0.024, { col: COL.chrome, surf: 'chrome', off: 0.006 });
      k.with({ part: door }, () => { F.handle(k, on.hit('left', -0.02, 0.585)); F.mirror(k, [0.592, 0.745, 0.31]); });
      F.handle(k, on.hit('left', -0.41, 0.585));
    });
    F.slats(k, -0.3, 0.3, [0.4, 0.455, 0.505], (x) => on.hit('front', x, 0.45).p[2] + 0.02, { n: 4, h: 0.022 });
    F.chip(k, on.hit('front', 0, 0.55), 0.09, 0.03, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.plate(k, on.hit('front', 0, 0.285));
    F.plate(k, on.hit('rear', 0, 0.45));
    F.chip(k, on.hit('rear', 0, 0.62), 0.12, 0.022, COL.chrome, { surf: 'chrome', r: 0.5 });
    F.exhaust(k, -0.4, 0.2, -1.3);
    // the sky mirrored in the glass: two slanted bands on the windshield, one on the doors' windows
    const band = (dir, poly, col, o) => on.decal(k, dir, poly, { col, surf: 'glass', off: 0.004, face: 0.1, filter: (t) => t.surf === 'glass', ...o });
    band('top', [[-0.36, 0.5], [-0.24, 0.5], [-0.08, 0.04], [-0.17, 0.04]], COL.streak); band('top', [[-0.18, 0.52], [-0.14, 0.52], [0, 0.04], [-0.035, 0.04]], COL.streak);
    const glass = (u, v) => on.hit('top', u, v);
    F.wipers(k, glass, [[-0.36, 0.47, -0.02, 0.42], [0.08, 0.5, 0.4, 0.42]]);
  },
};
