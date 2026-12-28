// Premium cabinet of the Platinum Club: a walnut show case whose glass slopes towards the camera, six gold service cases on dark velvet under it, and the pick-up
// counter in front. Footprint 2.2 x 1.2, back to the wall at z = -0.6; pile of parts, progress bar and API exactly as at the kit's stations (stations.js).
import * as THREE from 'three';
import { Sculpt } from './sculpt.js';
import { ground, undersides } from './shade.js';
import { ringPts } from './outline.js';
import { part, piece, clearMat } from './home-kit.js';
import { CLUB as K, darker, lighter } from './vip-kit.js';

const LOW = { y: 0.8, z: -0.03 }, HIGH = { y: 1.5, z: -0.52 }, TILT = Math.atan2(LOW.z - HIGH.z, HIGH.y - LOW.y), LEN = Math.hypot(LOW.z - HIGH.z, HIGH.y - LOW.y), W = 2.0, G = 0xe2b437;
const body = () => part('vip-cabinet', (k) => {
  // the case: walnut base and two cheeks, a pale ledge along the top
  k.box(W + 0.06, 0.78, 0.54, [darker(K.walnut, 0.3), K.walnut], 0, 0.02, -0.33, { r: 0.02, open: 'yYz', fade: 0.1 }); k.box(W - 0.06, 0.06, 0.5, K.ink, 0, 0, -0.33, { r: 0, open: 'yYz', fade: 0 });
  for (const s of [-1, 1]) k.extrude([[-0.6, 0.012], [0.0, 0.012, 0.02], [0.0, 0.98, 0.05], [-0.47, 1.66, 0.05], [-0.6, 1.66, 0.02]], 0.055, [darker(K.walnut, 0.25), lighter(K.walnut, 0.08)], s * (W / 2 + 0.06) + 0.0275, 0, 0, { ry: -Math.PI / 2, bevel: 0.012, back: true, fade: 0 });
  k.box(W + 0.18, 0.05, 0.17, K.cream, 0, 1.66, -0.525, { r: 0.018, fade: 0 });
  // velvet slope with two gold ledges, three cases on each
  k.at(0, LOW.y, LOW.z, 0, () => {
    k.box(W + 0.03, LEN, 0.03, [K.ink, K.navy], 0, 0, -0.015, { r: 0, open: 'yzxX', fade: 0 });
    for (const y of [0.05, 0.46]) {
      k.box(W + 0.01, 0.025, 0.12, K.gold, 0, y, 0.06, { r: 0.006, open: 'zxX', fade: 0 });
      for (const x of [-0.64, 0, 0.64]) {
        k.box(0.46, 0.31, 0.1, [darker(G, 0.12), lighter(G, 0.1)], x, y + 0.027, 0.055, { r: 0.028, open: 'z', fade: 0 }); k.box(0.468, 0.318, 0.018, 0x2b2f36, x, y + 0.026, 0.045, { r: 0, open: 'zZ', fade: 0 });
        k.extrude(ringPts(5, 0.082, { inner: 0.037, turn: Math.PI / 2 }), 0.008, 0xfff3c4, x, y + 0.175, 0.105, { bevel: 0, fade: 0 }); k.box(0.17, 0.028, 0.03, 0x2b2f36, x, y + 0.345, 0.055, { r: 0.008, fade: 0 });
      }
    }
  }, 1, -TILT);
  // pick-up counter: same measures as the kit's, in the club's materials; the slot in its front holds the progress bar
  k.box(0.94, 0.1, 0.42, K.ink, 0, 0, 0.31, { r: 0.012, open: 'yY', fade: 0 }); k.box(1.0, 0.57, 0.5, [darker(K.walnut, 0.25), K.walnut], 0, 0.07, 0.32, { r: 0.04, open: 'y', fade: 0.1 });
  k.box(0.86, 0.135, 0.02, K.ink, 0, 0.3425, 0.567, { r: 0.008, open: 'z', fade: 0 }); k.box(1.03, 0.025, 0.53, K.gold, 0, 0.637, 0.32, { r: 0.008, open: 'yY', fade: 0 }); k.box(1.08, 0.06, 0.58, [darker(K.cream, 0.14), K.cream], 0, 0.66, 0.32, { r: 0.022, fade: 0 });
}, [undersides(), ground({ h: 0.55, k: 0.2 })]);
/** Hidden shapes that throw the shadow. */
const cast = () => part('vip-cabinet|cast', (k) => {
  const p = { r: 0, fade: 0, open: 'y' }, c = 0x2b3037;
  k.box(W, 0.7, 0.5, c, 0, 0.04, -0.33, p); k.box(W, 0.55, 0.1, c, 0, 0.72, -0.53, { r: 0, fade: 0, open: 'y' }); k.box(0.94, 0.6, 0.44, c, 0, 0.08, 0.32, p);
}, []);
const glass = () => part('vip-cabinet|glass', (k) => k.at(0, 0.985, -0.012, 0, () => { k.box(W + 0.04, Math.hypot(0.47, 0.68) - 0.04, 0.012, 0xffffff, 0, 0.02, 0, { r: 0, open: 'yYxXz', fade: 0 }); }, 1, -Math.atan2(0.47, 0.68)), []);
const barGeo = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0), barMat = new THREE.MeshBasicMaterial({ color: 0xffd34d });

export function createPremiumCabinet() {
  const group = new THREE.Group(), partAnchor = new THREE.Object3D(), bar = new THREE.Mesh(barGeo, barMat);
  partAnchor.position.set(0, 0.72, 0.32);
  bar.position.set(-0.4, 0.41, 0.582); bar.scale.set(0.001, 0.085, 0.02); bar.visible = false;
  group.add(piece(body(), undefined, { receive: true }), piece(cast(), undefined, { cast: true }), piece(glass(), clearMat, { order: 3 }), partAnchor, bar);
  function setProgress(p) { const v = Math.max(0, Math.min(1, p || 0)); bar.visible = v > 0.004; bar.scale.x = Math.max(0.001, v * 0.8); }
  return { group, partAnchor, setProgress, update() {} };
}
