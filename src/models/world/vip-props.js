// Small things of the Platinum Club: red carpet, photo wall with two cameras, the host's desk, the polish trolley. All at the origin, front to +z;
// where they stand is in vip-places.js.
import * as THREE from 'three';
import { VIP } from '../../config.js';
import { css, mix } from './color.js';
import { Sculpt } from './sculpt.js';
import { ground, undersides } from './shade.js';
import { rectPts } from './outline.js';
import { SignSheet } from './signs.js';
import { stamp, part, piece } from './home-kit.js';
import { CLUB as K, drawEmblem, darker, lighter } from './vip-kit.js';
import { CAMERAS } from './vip-places.js';

const R90 = Math.PI / 2;
// ------------------------------------------------------------------ carpet
/** One flat piece with bevelled edges: red between two gold lines, which the floor of the hall carries on. Strips lie side by side, nothing overlaps. */
export function createRedCarpet() {
  const C = VIP.redCarpet, w = C.width / 2, L = Math.abs(C.zFrom - C.zTo) / 2, Y = 0.03;
  return new THREE.Group().add(piece(part('vip-carpet', (k) => {
    const strip = (x0, x1, c, y0 = Y, y1 = Y) => k.mould([[0, -L], [0, L]], [[x1, y1], [x0, y0]], c, 0, 0, 0, { fade: 0 });
    strip(-w + 0.095, w - 0.095, K.red);
    for (const s of [-1, 1]) { const q = (a, b, c, ya, yb) => (s > 0 ? strip(a, b, c, ya, yb) : strip(-b, -a, c, yb, ya)); q(w - 0.095, w - 0.012, K.gold, Y, Y); q(w - 0.012, w, K.goldDark, Y, 0.015); }
    k.box(w * 2, 0.0149, 0.012, K.redDark, 0, 0.015, L - 0.006, { r: 0, open: 'yYzxX', fade: 0 });
  }, []), undefined, { receive: true }));
}

// ------------------------------------------------------------------ photo wall
const WALL = { w: 3, h: 2.15 };
function photoWall(group) {
  const k = new Sculpt({ shades: [undersides()] }), sheet = new SignSheet(1024, 720);
  sheet.cell('wall', 1000, 706, (g, w, h) => {
    g.fillStyle = css(K.sign); g.fillRect(0, 0, w, h);
    const u = w / 4; for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) drawEmblem(g, (i + (j % 2 ? 1 : 0.5)) * u, (j + 0.5) * (h / 3), 150, K.gold, K.platinum, K.sign);
  });
  k.box(WALL.w, WALL.h, 0.07, K.sign, 0, 0.06, 0, { r: 0.02, fade: 0 }); sheet.face('wall', WALL.w - 0.06, WALL.h - 0.06, k, 0, 0.06 + WALL.h / 2, 0.041, { bright: 1.1 });
  for (const s of [-1, 1]) k.box(0.12, 0.05, 0.5, K.goldDark, s * 1.2, 0.012, 0.02, { r: 0.015, open: 'y', fade: 0 });
  // cameras: a slim tripod, a dark body, the lens to the wall
  for (const c of CAMERAS) k.at(c.x, 0.012, c.z, Math.atan2(c.x * 0.7, c.z - 0.1), () => {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + R90; k.tube([[Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], [Math.cos(a) * 0.02, 0.98, Math.sin(a) * 0.02]], 0.016, K.ink, 0, 0, 0, { sides: 5, caps: false }); }
    k.box(0.09, 0.05, 0.09, K.goldDark, 0, 0.96, 0, { r: 0.015 }); k.box(0.24, 0.17, 0.13, [0x20262d, 0x39424b], 0, 1.01, 0, { r: 0.03 });
    k.drum(0.066, 0.13, 0x20262d, 0, 1.095, -0.12, { axis: 'z', seg: 11, r: 0.012 }); k.drum(0.05, 0.012, 0x7fb6c4, 0, 1.095, -0.19, { axis: 'z', seg: 9, r: 0 }); k.box(0.15, 0.09, 0.06, 0xeef2f4, 0, 1.2, -0.02, { r: 0.015 });
  });
  k.build(group, undefined, { still: false }); sheet.build(group);
}
/** Soft round light: white in the middle, nothing at the rim. */
const glowGeo = () => { const g = new THREE.CircleGeometry(1, 28), n = g.attributes.position.count, c = new Float32Array(n * 4).fill(1); for (let i = 0; i < n; i++) c[i * 4 + 3] = i ? 0 : 1; g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; };
let glow = null;
const FLASH = 0.55, REST = 1.6;                  // length of one flash, and the least time between two: never a flicker
export function createPaparazziWall() {
  const group = new THREE.Group(); group.add(stamp('vip-photo-wall', photoWall));
  const mat = new THREE.MeshBasicMaterial({ color: 0xfff6e2, vertexColors: true, transparent: true, opacity: 0, depthWrite: false }), geo = (glow ??= glowGeo());
  // the light on the wall and a small star at the camera: seen only while a flash lasts
  const pool = new THREE.Mesh(geo, mat), spark = new THREE.Mesh(geo, mat); pool.position.set(0, 1.2, 0.055); pool.scale.set(1.35, 1.0, 1); spark.scale.setScalar(0.34); spark.rotation.x = -1; pool.renderOrder = spark.renderOrder = 4; pool.visible = spark.visible = false;
  group.add(pool, spark);
  let t = -1, rest = 0, next = 6 + Math.random() * 6, who = 0;
  /** One soft flash, from the two cameras in turn. Ignored while the last one is hardly over. */
  function setFlash(on = true) {
    if (!on || rest > 0) return false;
    const c = CAMERAS[(who ^= 1)]; spark.position.set(c.x, 1.3, c.z); t = 0; rest = REST; pool.visible = spark.visible = true;
    return true;
  }
  /** Now and then a flash of its own; `busy` (0..1) = how much there is to photograph. */
  function update(dt = 0.016, busy = 0) {
    rest = Math.max(0, rest - dt);
    if ((next -= dt * (1 + busy * 2)) <= 0) { next = 8 + Math.random() * 8; setFlash(); }
    if (t < 0) return;
    t += dt; const k = t / FLASH;
    if (k >= 1) { t = -1; pool.visible = spark.visible = false; mat.opacity = 0; return; }
    mat.opacity = 0.62 * (k < 0.15 ? k / 0.15 : (1 - (k - 0.15) / 0.85) ** 2);
  }
  return { group, setFlash, update };
}

// ------------------------------------------------------------------ the host's desk
export function createHostStand() {
  const g = new THREE.Group();
  g.add(piece(part('vip-host', (k) => {
    k.box(0.54, 0.06, 0.42, K.ink, 0, 0, 0, { r: 0.012, open: 'y', fade: 0 }); k.box(0.52, 0.92, 0.38, [darker(K.walnut, 0.3), K.walnut], 0, 0.055, 0, { r: 0.05, open: 'yY', taper: 1.08, fade: 0.1 });
    // the top leans to the host, who stands behind it (-z); the guest list lies on it
    k.at(0, 0.985, 0, 0, () => { k.box(0.64, 0.05, 0.46, K.cream, 0, 0, 0, { r: 0.02, fade: 0 }); k.box(0.36, 0.02, 0.26, K.redDark, 0, 0.052, -0.03, { r: 0.006, open: 'y', fade: 0 }); k.box(0.33, 0.016, 0.23, 0xfffaf0, 0, 0.068, -0.03, { r: 0, open: 'y', fade: 0 }); }, 1, -0.14);
    // key board: a dark panel on the front that leans back, two rows of keys on gold hooks
    k.at(0, 0.42, 0.215, 0, () => {
      k.box(0.44, 0.44, 0.03, K.navy, 0, 0, 0.015, { r: 0.015, fade: 0 });
      for (let j = 0; j < 2; j++) for (let i = -1; i < 2; i++) { const x = i * 0.13, y = 0.37 - j * 0.2; k.box(0.03, 0.03, 0.04, K.gold, x, y, 0.045, { r: 0.008, open: 'z', fade: 0 }); k.drum(0.034, 0.014, K.gold, x, y - 0.045, 0.05, { axis: 'z', seg: 8, r: 0 }); k.box(0.024, 0.08, 0.012, i ? K.platinum : K.redLight, x, y - 0.155, 0.045, { r: 0, open: 'z', fade: 0 }); }
    }, 1, -0.1);
    // umbrellas in a tall round stand
    k.lathe([[0.1, 0], [0.12, 0.42, 0.012], [0.105, 0.42], [0.1, 0.36], [0, 0.36]], [darker(K.gold, 0.2), K.gold], 0.44, 0.012, 0, { seg: 12, fade: 0 });
    for (const [x, z, c, rx, rz] of [[-0.03, 0.02, K.red, 0.1, 0.12], [0.04, -0.02, K.navy, -0.12, -0.1], [0.0, 0.05, K.cream, 0.2, -0.02]]) k.at(0.44 + x, 0.1, z, 0, () => { k.lathe([[0.018, 0], [0.045, 0.3], [0.03, 0.6], [0.012, 0.66]], [darker(c, 0.15), c], 0, 0, 0, { seg: 7, fade: 0 }); k.tube([[0, 0.64, 0], [0, 0.84, 0], [0.07, 0.86, 0], [0.07, 0.79, 0]], 0.014, K.walnut, 0, 0, 0, { sides: 5, bend: 0.03, bendN: 2, caps: false }); }, 1, rx, rz);
  }, [undersides(), ground({ h: 0.5, k: 0.18 })]), undefined, { receive: true }), piece(part('vip-host|cast', (k) => {
    const o = { r: 0, fade: 0, open: 'y' }; k.box(0.44, 0.92, 0.32, K.ink, 0, 0.03, 0, o); k.box(0.56, 0.035, 0.38, K.ink, 0, 0.992, 0, { r: 0, fade: 0, rx: -0.14 }); k.cyl(0.09, 0.08, 0.3, K.ink, 0.44, 0.03, 0, { seg: 6, r: 0 }); k.box(0.05, 0.5, 0.05, K.ink, 0.44, 0.2, 0, o);
  }, []), undefined, { cast: true }));
  return g;
}

// ------------------------------------------------------------------ polish trolley
/** Trolley with cloths and bottles, 0.76 long (x) and 0.46 wide. */
export function createPolishKit() {
  const g = new THREE.Group();
  g.add(piece(part('vip-polish-kit', (k) => {
    for (const s of [-1, 1]) for (const z of [-0.17, 0.17]) { k.drum(0.045, 0.03, K.ink, s * 0.31, 0.057, z, { axis: 'z', seg: 8, r: 0 }); }
    for (const z of [-0.2, 0.2]) k.tube([[-0.34, 0.09, z], [-0.34, 0.68, z], [0.34, 0.68, z], [0.34, 0.09, z]], 0.016, K.gold, 0, 0, 0, { sides: 5, bend: 0.06, bendN: 1 });
    k.tube([[0.34, 0.66, -0.2], [0.42, 0.8, -0.2], [0.42, 0.8, 0.2], [0.34, 0.66, 0.2]], 0.016, K.gold, 0, 0, 0, { sides: 5, bend: 0.05, bendN: 1 });
    for (const y of [0.14, 0.56]) k.box(0.68, 0.045, 0.4, [K.walnutDark, K.walnut], 0, y, 0, { r: 0.012, fade: 0 });
    // top: folded cloths, three bottles, a tin of wax; below: rolled towels
    for (const [i, c] of [K.cream, K.red, K.cream].entries()) k.box(0.24 - i * 0.012, 0.045, 0.27 - i * 0.012, c, -0.18, 0.606 + i * 0.047, 0.01, { r: 0.018, open: 'y', fade: 0.1 });
    [[0.04, -0.09, 0x3f6f8f], [0.16, -0.09, K.cream], [0.28, -0.09, 0xd9a94a]].forEach(([x, z, c]) => { k.lathe([[0.042, 0], [0.046, 0.12, 0.02], [0.02, 0.165, 0.012], [0.02, 0.19]], [darker(c, 0.1), lighter(c, 0.12)], x, 0.606, z, { seg: 8, fade: 0 }); k.box(0.035, 0.04, 0.07, K.ink, x, 0.79, z + 0.012, { r: 0.01, fade: 0 }); });
    k.cyl(0.07, 0.07, 0.04, K.gold, 0.12, 0.606, 0.1, { seg: 12, r: 0.008, fade: 0 }); k.cyl(0.05, 0.05, 0.006, mix(K.gold, 0xffffff, 0.45), 0.12, 0.647, 0.1, { seg: 10, r: 0, fade: 0 });
    for (const [x, c] of [[-0.2, K.cream], [-0.06, 0xd8dfe4], [0.08, K.cream]]) k.drum(0.062, 0.3, c, x, 0.248, 0, { axis: 'z', seg: 9, r: 0.012 });
  }, [undersides(), ground({ h: 0.4, k: 0.12 })]), undefined, { receive: true }), piece(part('vip-polish-kit|cast', (k) => {
    const o = { r: 0, fade: 0 }; for (const y of [0.147, 0.567]) k.box(0.64, 0.03, 0.36, K.ink, 0, y, 0, o); k.box(0.2, 0.1, 0.22, K.ink, -0.18, 0.6, 0.01, o);
  }, []), undefined, { cast: true }));
  return g;
}
