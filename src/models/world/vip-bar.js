// Sparkling bar of the Platinum Club: a walnut counter with a pale stone top that turns round a wide corner to the wall, two velvet stools, a lit shelf in two steps.
// Lemonade and sparkling water only: bottles without labels. Origin at VIP.bar, front to +z (gameplay turns it by PLACES.bar.yaw: the guests come from the west);
// the wall is at z = -0.8. A barista stands behind it at BARISTA, coming in at the open end (+x).
import * as THREE from 'three';
import { glowMat } from '../voxel.js';
import { Sculpt } from './sculpt.js';
import { ground, undersides } from './shade.js';
import { stamp } from './home-kit.js';
import { CLUB as K, darker, lighter } from './vip-kit.js';

/** Where the barista's feet are, in the bar's own frame, and where a guest sits. */
export const BARISTA = { x: 0.25, z: -0.36 }, STOOLS = [{ x: -0.42, z: 0.6 }, { x: 0.42, z: 0.6 }];
const WATER = 0xc6e6ea, LEMON = 0xf0cf62, ROSE = 0xecaaa6, LIME = 0xb9d886;
/** Counter from above (x along it, y towards the wall), grown by e. */
const plan = (e) => [[-1.36 - e, -0.33 - e, 0.44, 5], [1.34 + e, -0.33 - e, 0.17 + e, 3], [1.34 + e, 0.0 + e, 0.17 + e, 3], [-1.04 + e, 0.0 + e, 0.05], [-1.04 + e, 0.77 - e], [-1.36 - e, 0.77 - e]];
const bottle = (n, x, y, z, c) => { n.lathe([[0.048, 0], [0.05, 0.15, 0.04], [0.019, 0.22], [0.019, 0.27]], [darker(c, 0.12), lighter(c, 0.25)], x, y, z, { seg: 6, fade: 0 }); n.cyl(0.025, 0.025, 0.035, K.gold, x, y + 0.262, z, { seg: 5, r: 0 }); };

function build(group) {
  const k = new Sculpt({ shades: [ground({ h: 0.6, k: 0.18 }), undersides()] }), n = new Sculpt({ shades: [undersides()] }), g = new Sculpt();
  // counter: dark foot, walnut body with a thin light line under the top, one slab of stone
  n.extrude(plan(-0.05), 0.12, K.ink, 0, 0.012, 0, { flat: true, bevel: 0, fade: 0 });
  k.extrude(plan(0), 0.82, [darker(K.walnut, 0.25), K.walnut], 0, 0.1, 0, { flat: true, bevel: 0, fade: 0.1 });
  g.extrude(plan(-0.012), 0.045, 0xffe3a6, 0, 0.92, 0, { flat: true, bevel: 0, fade: 0 });
  n.extrude(plan(0.07), 0.075, [darker(K.cream, 0.1), K.cream], 0, 0.965, 0, { flat: true, bevel: 0.025, n: 1, fade: 0 });
  n.tube([[-0.86, 0.2, 0.41], [1.1, 0.2, 0.41]], 0.022, K.gold, 0, 0, 0, { sides: 6 }); for (const x of [-0.6, 0.85]) n.box(0.03, 0.03, 0.1, K.goldDark, x, 0.185, 0.36, { r: 0, open: 'zZ' });
  // back shelf in two steps, so that both rows show from above; the wall behind it glows
  k.box(2.2, 0.94, 0.2, [darker(K.walnut, 0.35), darker(K.walnut, 0.1)], 0.18, 0.012, -0.695, { r: 0.015, open: 'yz' }); n.box(2.26, 0.05, 0.24, K.cream, 0.18, 0.94, -0.68, { r: 0.015, open: 'z' });
  g.box(2.1, 0.46, 0.015, [0xffeac0, 0xffd894], 0.18, 0.99, -0.75, { r: 0, open: 'yYz', fade: 0 });       // clear of the hall's walnut panels (3 cm)
  n.box(2.2, 0.045, 0.16, K.walnut, 0.18, 1.4, -0.71, { r: 0.012, open: 'z' });
  [WATER, LEMON, WATER, ROSE, WATER, LIME, LEMON].forEach((c, i) => bottle(n, -0.72 + i * 0.3, 0.99, -0.66, c)); [LEMON, ROSE, WATER, LIME, LEMON].forEach((c, i) => bottle(n, -0.62 + i * 0.4, 1.445, -0.675, c));
  // on the counter: a tall jar of lemonade with a tap, glasses, a bowl of lemons
  const y = 1.04, jar = -0.88; n.cyl(0.1, 0.12, 0.05, K.gold, jar, y, 0.14, { seg: 10, r: 0 }); n.lathe([[0.11, 0.05], [0.125, 0.09, 0.02], [0.125, 0.36, 0.03], [0.05, 0.41]], [LEMON, 0xfbeeb4], jar, y, 0.14, { seg: 11, fade: 0 }); n.cyl(0.06, 0.06, 0.03, K.gold, jar, y + 0.405, 0.14, { seg: 9, r: 0.01 }); n.box(0.035, 0.035, 0.08, K.goldDark, jar, y + 0.09, 0.29, { r: 0.01 });
  for (const [x, z] of [[-0.62, 0.05], [-0.52, 0.2], [-0.4, 0.06]]) n.cyl(0.036, 0.027, 0.11, 0xdff0f2, x, y, z, { seg: 7, r: 0 });
  n.lathe([[0.06, 0], [0.15, 0.08, 0.02], [0.14, 0.08], [0.09, 0.04], [0, 0.04]], K.goldDark, 1.0, y, 0.14, { seg: 11, fade: 0 }); for (const [a, b] of [[-0.05, 0.03], [0.05, 0.04], [0, -0.055]]) n.ball(0.055, 0.045, 0.045, 0xf3cf3f, 1.0 + a, y + 0.085, 0.14 + b, { detail: 0, fade: 0.1 });
  for (const s of STOOLS) { n.cyl(0.15, 0.17, 0.025, K.goldDark, s.x, 0.012, s.z, { seg: 11, r: 0 }); n.cyl(0.025, 0.025, 0.6, K.gold, s.x, 0.035, s.z, { seg: 6, r: 0, open: 'yY' }); k.lathe([[0.13, 0], [0.165, 0.025, 0.02], [0.165, 0.085, 0.03], [0, 0.1]], [K.redDark, K.redLight], s.x, 0.63, s.z, { seg: 12, open: '', fade: 0 }); }
  k.build(group, undefined, { still: false }); n.build(group, undefined, { cast: false, still: false }); g.build(group, glowMat, { cast: false, receive: false, still: false });
}
export function createVipBar() { const g = new THREE.Group(); g.add(stamp('vip-bar', build)); return g; }
