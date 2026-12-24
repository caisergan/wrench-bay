// Garage props: parts, part stations, lift, cash, pads, zone ring and the decorative unlockables.
// Every rigid piece is one merged vertex-coloured mesh (voxel.js Builder) cached per kind; moving bits (lift arms,
// pump handle, hoist chain, mixer can, blinking LEDs) are separate small meshes sharing materials.
import * as THREE from 'three';
import { PALETTE as P } from '../config.js';
import { Builder, litMat, memo, mesh, roundedRect } from './voxel.js';
export { createLift, LIFT_RISE } from './world/lift.js';
export { createCashStack, kitPart as createPart } from './world/parts.js';
export { kitStation as createPartStation } from './world/stations.js';

export const PART_H = 0.26;    // vertical spacing when parts are stacked
export const CASH_H = 0.09;    // vertical spacing when cash bundles are stacked

const CREAM = 0xf6ecd8;
const NAVY = P.wall;
const NAVY_D = 0x22384a;
const CORAL = P.wallTrim;
const MUSTARD = P.accent;
const TEAL = P.teal;
const STEEL = 0xb9c4cc;
const STEEL_D = 0x8a98a2;
const RUBBER = 0x2b2f36;
const RUBBER_L = 0x3d4450;
const TRIM = 0x3d434c;
const CHROME = 0xdfe4e6;
const DARK = 0x1f2329;
const R90 = Math.PI / 2;

const geoCache = new Map();
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitBoxL = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0, 0);   // origin at the left edge

/** Upright tyre facing +x, centre (x, y, z). */
function tireX(b, x, y, z, r, w, rim = CHROME) {
  b.cyl(r, r, w, RUBBER, x, y - w / 2, z, 12, 0, 0, R90);
  b.cyl(r * 0.9, r * 0.9, w + 0.012, RUBBER_L, x, y - (w + 0.012) / 2, z, 12, 0, 0, R90);
  b.cyl(r * 0.56, r * 0.56, w + 0.024, rim, x, y - (w + 0.024) / 2, z, 10, 0, 0, R90);
  b.cyl(r * 0.2, r * 0.2, w + 0.036, TRIM, x, y - (w + 0.036) / 2, z, 8, 0, 0, R90);
}
// ---------------------------------------------------------------- pads
function padGeo(key, size, baseColor, innerColor, build) {
  return memo(geoCache, key, () => {
    const b = new Builder();
    const R = -Math.PI / 2;
    b.shape(roundedRect(size, size, size * 0.14), 0.05, baseColor, 0, 0, 0, R);
    b.shape(roundedRect(size * 0.82, size * 0.82, size * 0.09), 0.012, innerColor, 0, 0.05, 0, R);
    build(b);
    return b.build();
  });
}

export function createUnlockPad() {
  const geo = padGeo('unlockPad', 1.6, P.padBase, 0x3d5d70, (b) => {
    const r = 0.7, dash = 0.14;
    for (let i = -2; i <= 2; i++) {
      const p = i * 0.27;
      b.box(dash, 0.012, 0.05, MUSTARD, p, 0.05, r);
      b.box(dash, 0.012, 0.05, MUSTARD, p, 0.05, -r);
      b.box(0.05, 0.012, dash, MUSTARD, r, 0.05, p);
      b.box(0.05, 0.012, dash, MUSTARD, -r, 0.05, p);
    }
  });
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  inner.add(mesh(geo, litMat, { cast: false, receive: true }));
  const fMat = new THREE.MeshLambertMaterial({ color: P.padFill, emissive: 0x6a4d10, flatShading: true });
  const fill = new THREE.Mesh(unitBox, fMat);
  fill.position.y = 0.06;
  fill.visible = false;
  inner.add(fill);
  const SPAN = 1.1;
  let p = 0, t = Math.random() * 6;
  function setProgress(v) {
    p = Math.max(0, Math.min(1, v || 0));
    fill.visible = p > 0.003;
    fill.scale.set(SPAN, 0.025, Math.max(0.001, SPAN * p));
    fill.position.z = SPAN / 2 - (SPAN * p) / 2;          // grows from the near (camera) edge
  }
  function update(dt = 0.016) {
    t += dt;
    const s = 1 + Math.sin(t * 2.6) * 0.025;
    inner.scale.set(s, 1, s);
    fMat.emissiveIntensity = 0.7 + Math.sin(t * 5) * 0.3;
  }
  setProgress(0);
  return { group, setProgress, update };
}

function arrowGeo() {
  return memo(geoCache, 'arrow', () => {
    const b = new Builder();
    b.box(0.22, 0.07, 0.4, CREAM, 0, 0, 0.2);
    b.box(0.66, 0.07, 0.1, CREAM, 0, 0, -0.04);
    b.box(0.44, 0.07, 0.1, CREAM, 0, 0, -0.14);
    b.box(0.22, 0.07, 0.1, CREAM, 0, 0, -0.24);
    return b.build();
  });
}

export function createUpgradePad() {
  const geo = padGeo('upgradePad', 1.4, TEAL, 0x3ec4b3, (b) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.05, 0.05, 0.02, MUSTARD, sx * 0.58, 0.05, sz * 0.58, 8);
  });
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);
  inner.add(mesh(geo, litMat, { cast: false, receive: true }));
  const arrow = mesh(arrowGeo());
  arrow.position.y = 0.07;
  inner.add(arrow);
  let t = Math.random() * 6;
  function update(dt = 0.016) {
    t += dt;
    const s = 1 + Math.sin(t * 2.2) * 0.025;
    inner.scale.set(s, 1, s);
    arrow.position.y = 0.09 + (Math.sin(t * 3.4) * 0.5 + 0.5) * 0.08;
  }
  return { group, update };
}

// ---------------------------------------------------------------- zone ring
const ringGeos = new Map();
export function createZoneRing(radius = 0.9) {
  // White band on a wider navy band, so the ring reads on the light hall floor and the cream forecourt alike.
  const w = Math.max(0.07, radius * 0.13);
  const band = (grow, width) => {
    const size = radius * 2 + grow * 2, r = radius * 0.38 + grow;
    const outer = roundedRect(size, size, r);
    outer.holes.push(roundedRect(size - width * 2, size - width * 2, Math.max(0.02, r - width * 0.6)));
    return new THREE.ShapeGeometry(outer, 4);
  };
  const geo = memo(ringGeos, radius.toFixed(2), () => band(0, w));
  const backGeo = memo(ringGeos, radius.toFixed(2) + 'b', () => band(w * 0.55, w * 2.1));
  const m = new THREE.Mesh(geo, ringMat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.035;
  m.renderOrder = 2;
  const back = new THREE.Mesh(backGeo, ringBackMat);
  back.position.z = -0.004;       // local z = world y after the rotation: just under the white band
  back.renderOrder = 1;
  m.add(back);
  return m;
}
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false });
const ringBackMat = new THREE.MeshBasicMaterial({ color: 0x2f4858, transparent: true, opacity: 0.42, depthWrite: false });

// ---------------------------------------------------------------- decorative unlockables
function propGroup(geo, opts) {
  const g = new THREE.Group();
  g.add(mesh(geo, litMat, opts || { cast: true, receive: true }));
  return g;
}

export function createScrapBin() {
  const geo = memo(geoCache, 'scrapBin', () => {
    const b = new Builder();
    const G = 0x3f7a6a, GD = 0x2c5a4d;
    b.box(1.0, 0.1, 0.8, DARK, 0, 0.06, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl(0.07, 0.07, 0.06, RUBBER, sx * 0.38, 0.0, sz * 0.28, 8, 0, 0, R90);
    b.box(1.0, 0.68, 0.8, G, 0, 0.12, 0);
    b.box(1.06, 0.06, 0.86, GD, 0, 0.8, 0);                                 // rim
    for (const x of [-0.3, 0, 0.3]) b.box(0.06, 0.6, 0.02, GD, x, 0.14, 0.405);   // ribs
    b.box(1.02, 0.12, 0.02, P.hazardA, 0, 0.5, 0.41);                       // hazard band
    for (let i = 0; i < 6; i++) b.box(0.07, 0.12, 0.022, P.hazardB, -0.4 + i * 0.16, 0.5, 0.412, 0, 0, 0.6);
    b.box(0.3, 0.14, 0.022, CREAM, 0, 0.26, 0.412);                         // "X" plate
    b.box(0.03, 0.14, 0.024, CORAL, 0, 0.26, 0.414, 0, 0, 0.7);
    b.box(0.03, 0.14, 0.024, CORAL, 0, 0.26, 0.414, 0, 0, -0.7);
    // lid flipped open at the back
    b.box(1.04, 0.05, 0.5, GD, 0, 0.98, -0.62, -1.1);
    // scrap sticking out
    b.box(0.92, 0.04, 0.72, 0x23272d, 0, 0.78, 0);
    tireX(b, -0.2, 0.86, 0.06, 0.2, 0.14);
    b.box(0.06, 0.06, 0.5, STEEL_D, 0.2, 0.84, -0.05, 0.4, 0.5, 0);         // bent pipe
    b.box(0.16, 0.12, 0.2, 0x4f9bd9, 0.28, 0.82, 0.18, 0, 0.4, 0);          // old battery
    b.box(0.12, 0.12, 0.12, 0xa8552e, 0.05, 0.84, -0.22, 0.4, 0.4, 0);       // rusty bits
    b.cyl(0.1, 0.1, 0.05, CORAL, -0.3, 0.84, -0.22, 8, 0.6);
    return b.build();
  });
  return propGroup(geo);
}

export function createCoffeeCart() {
  const geo = memo(geoCache, 'coffeeCart', () => {
    const b = new Builder();
    const W = 0xc08a5a;
    // body
    b.box(1.3, 0.7, 0.7, CREAM, 0, 0.22, 0);
    b.box(1.32, 0.12, 0.72, CORAL, 0, 0.22, 0);
    b.box(1.32, 0.05, 0.72, CORAL, 0, 0.86, 0);
    b.box(1.4, 0.07, 0.78, W, 0, 0.92, 0);                                  // wooden top
    for (const x of [-0.42, 0, 0.42]) b.box(0.03, 0.44, 0.02, 0xe6dcc8, x, 0.36, 0.355);
    // big wheels on the sides + leg
    for (const sx of [-1, 1]) {
      b.cyl(0.24, 0.24, 0.07, RUBBER, sx * 0.7, 0.25 - 0.035, -0.12, 12, 0, 0, R90);
      b.cyl(0.14, 0.14, 0.08, MUSTARD, sx * 0.7, 0.25 - 0.04, -0.12, 10, 0, 0, R90);
    }
    b.box(0.08, 0.24, 0.08, DARK, 0, 0, 0.25);
    b.box(0.6, 0.04, 0.04, STEEL_D, 0, 0.6, -0.42);                         // push handle
    // espresso machine + cups
    b.box(0.46, 0.34, 0.32, STEEL, -0.28, 0.99, -0.1);
    b.box(0.48, 0.05, 0.34, CORAL, -0.28, 1.33, -0.1);
    b.box(0.12, 0.06, 0.08, DARK, -0.36, 1.06, 0.08);
    b.box(0.06, 0.06, 0.04, CREAM, -0.36, 0.99, 0.1);
    b.cyl(0.05, 0.05, 0.05, MUSTARD, -0.16, 1.2, 0.07, 8, R90);             // gauge
    for (let i = 0; i < 3; i++) b.cyl(0.055, 0.045, 0.1, i === 1 ? CORAL : CREAM, 0.12 + i * 0.13, 0.99, 0.15, 8);
    for (let i = 0; i < 3; i++) b.cyl(0.055, 0.045, 0.1, CREAM, 0.2, 0.99 + i * 0.1, -0.15, 8);
    // awning
    for (const sx of [-1, 1]) b.box(0.05, 1.0, 0.05, W, sx * 0.62, 0.99, -0.3);
    for (let i = 0; i < 6; i++) {
      b.box(0.25, 0.05, 0.86, i % 2 ? CREAM : CORAL, -0.625 + i * 0.25, 2.0, -0.02, -0.18);
    }
    for (let i = 0; i < 6; i++) b.box(0.25, 0.1, 0.03, i % 2 ? CREAM : CORAL, -0.625 + i * 0.25, 1.85, 0.42);
    // cup sign on top
    b.box(0.3, 0.26, 0.08, CREAM, 0, 2.1, -0.1);
    b.box(0.08, 0.14, 0.06, CREAM, 0.18, 2.16, -0.1);
    b.box(0.32, 0.04, 0.1, CORAL, 0, 2.1, -0.1);
    b.box(0.18, 0.04, 0.09, 0x7a4f32, 0, 2.34, -0.1);
    for (const x of [-0.06, 0.06]) b.box(0.04, 0.14, 0.04, 0xffffff, x, 2.42, -0.1);
    return b.build();
  });
  return propGroup(geo);
}

let billboardTex = null;
function billboardTexture() {
  if (billboardTex) return billboardTex;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const draw = () => {
    g.fillStyle = '#2f4858'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#f26b5b'; g.fillRect(0, 196, 512, 60);
    g.fillStyle = '#f6c453'; g.fillRect(0, 190, 512, 8);
    // little car
    g.fillStyle = '#f6c453';
    g.beginPath(); g.roundRect(330, 92, 150, 58, 14); g.fill();
    g.beginPath(); g.roundRect(362, 58, 82, 44, 12); g.fill();
    g.fillStyle = '#a8dcea'; g.beginPath(); g.roundRect(372, 66, 28, 28, 6); g.fill();
    g.beginPath(); g.roundRect(406, 66, 28, 28, 6); g.fill();
    g.fillStyle = '#1f2329';
    for (const x of [365, 445]) { g.beginPath(); g.arc(x, 152, 22, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#dfe4e6';
    for (const x of [365, 445]) { g.beginPath(); g.arc(x, 152, 9, 0, Math.PI * 2); g.fill(); }
    // sparkles
    g.fillStyle = '#fff6e6';
    for (const [x, y, s] of [[312, 70, 9], [470, 50, 7], [490, 100, 5]]) { g.fillRect(x - s, y - 2, s * 2, 4); g.fillRect(x - 2, y - s, 4, s * 2); }
    // text
    g.fillStyle = '#fff6e6';
    g.font = 'bold 64px Fredoka, "Arial Rounded MT Bold", Arial, sans-serif';
    g.textBaseline = 'alphabetic';
    g.fillText('WRENCH', 28, 96);
    g.fillText('BAY', 28, 162);
    g.fillStyle = '#fff6e6';
    g.font = 'bold 30px Fredoka, "Arial Rounded MT Bold", Arial, sans-serif';
    g.fillText('FAST FIXES  ·  HAPPY CARS', 30, 238);
  };
  draw();
  billboardTex = new THREE.CanvasTexture(c);
  billboardTex.colorSpace = THREE.SRGBColorSpace;
  billboardTex.anisotropy = 4;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); billboardTex.needsUpdate = true; });
  return billboardTex;
}
let billboardFaceMat = null;
export function createBillboard() {
  const geo = memo(geoCache, 'billboard', () => {
    const b = new Builder();
    for (const x of [-1.0, 1.0]) {
      b.box(0.5, 0.12, 0.6, 0x8f9aa3, x, 0, -0.1);
      b.box(0.18, 1.6, 0.18, NAVY, x, 0.12, -0.22);
      b.box(0.3, 0.12, 0.12, NAVY_D, x, 0.12, 0.0);
    }
    b.box(3.3, 1.72, 0.16, NAVY_D, 0, 1.3, -0.04);                          // frame
    b.box(3.36, 0.08, 0.2, MUSTARD, 0, 3.0, -0.04);
    b.box(3.2, 0.06, 0.5, 0x8f9aa3, 0, 1.0, 0.2);                            // catwalk
    for (let i = 0; i < 9; i++) b.box(0.03, 0.26, 0.03, 0x8f9aa3, -1.6 + i * 0.4, 1.06, 0.43);
    b.box(3.2, 0.03, 0.03, 0x8f9aa3, 0, 1.3, 0.43);
    for (const x of [-1.0, 1.0]) b.box(0.06, 0.06, 0.5, NAVY_D, x, 0.94, 0.2);
    for (const x of [-0.9, 0.9]) {                                          // lamps
      b.box(0.05, 0.05, 0.4, TRIM, x, 3.04, 0.15);
      b.box(0.24, 0.08, 0.14, TRIM, x, 2.98, 0.36);
    }
    return b.build();
  });
  const g = propGroup(geo);
  if (!billboardFaceMat) billboardFaceMat = new THREE.MeshLambertMaterial({ map: billboardTexture() });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.55), billboardFaceMat);
  face.position.set(0, 2.16, 0.045);
  face.receiveShadow = true;
  g.add(face);
  return g;
}

export function createValetStand() {
  const geo = memo(geoCache, 'valetStand', () => {
    const b = new Builder();
    const W = 0xc08a5a;
    b.box(0.66, 0.06, 0.5, NAVY_D, 0, 0, 0);
    b.box(0.56, 0.86, 0.4, NAVY, 0, 0.06, 0);
    b.box(0.58, 0.08, 0.42, CORAL, 0, 0.62, 0);
    b.box(0.62, 0.06, 0.5, W, 0, 0.94, 0.04, 0.25);                         // slanted desk
    b.box(0.3, 0.2, 0.02, MUSTARD, 0, 0.3, 0.205);                          // key emblem plate
    b.cyl(0.05, 0.05, 0.02, NAVY_D, -0.06, 0.39, 0.21, 8, R90);
    b.box(0.14, 0.03, 0.02, NAVY_D, 0.04, 0.38, 0.217);
    b.box(0.03, 0.05, 0.02, NAVY_D, 0.09, 0.35, 0.217);
    b.cyl(0.05, 0.06, 0.05, MUSTARD, 0.18, 1.0, 0.0, 8);                    // service bell
    b.box(0.02, 0.03, 0.02, NAVY_D, 0.18, 1.05, 0.0);
    // key board on a post behind
    b.box(0.06, 1.5, 0.06, NAVY_D, 0, 0, -0.26);
    b.box(0.56, 0.44, 0.05, W, 0, 1.3, -0.26);
    b.box(0.6, 0.04, 0.07, CORAL, 0, 1.74, -0.26);
    const tags = [CORAL, TEAL, MUSTARD, 0x5aa9e6, 0x9b8fd4, 0x8fd1b0];
    for (let i = 0; i < 6; i++) {
      const x = -0.18 + (i % 3) * 0.18, y = 1.58 - Math.floor(i / 3) * 0.2;
      b.box(0.02, 0.02, 0.04, STEEL_D, x, y, -0.22);
      b.box(0.03, 0.07, 0.02, STEEL, x, y - 0.08, -0.225);
      b.box(0.06, 0.05, 0.02, tags[i], x, y - 0.13, -0.225);
    }
    return b.build();
  });
  return propGroup(geo);
}

export function createToolbox() {
  const geo = memo(geoCache, 'toolbox', () => {
    const b = new Builder();
    const C = CORAL, CD = 0xc9503f;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box(0.06, 0.08, 0.06, STEEL_D, sx * 0.42, 0.08, sz * 0.18);
      b.cyl(0.05, 0.05, 0.04, RUBBER, sx * 0.42, 0.03, sz * 0.18, 8, 0, 0, R90);
    }
    b.box(1.0, 0.66, 0.5, C, 0, 0.14, 0);
    for (let i = 0; i < 5; i++) {
      const y = 0.18 + i * 0.12;
      b.box(0.92, 0.1, 0.02, i % 2 ? C : CD, 0, y, 0.255);
      b.box(0.36, 0.025, 0.04, CHROME, 0, y + 0.05, 0.27);
    }
    b.box(1.02, 0.04, 0.52, NAVY_D, 0, 0.8, 0);
    // top chest
    b.box(0.86, 0.22, 0.42, C, 0, 0.84, -0.02);
    b.box(0.88, 0.04, 0.44, CD, 0, 1.06, -0.02);
    b.box(0.3, 0.025, 0.04, CHROME, 0, 0.94, 0.2);
    // side handle
    b.box(0.04, 0.04, 0.4, CHROME, 0.56, 0.68, 0);
    b.box(0.08, 0.04, 0.04, CHROME, 0.53, 0.68, -0.18);
    b.box(0.08, 0.04, 0.04, CHROME, 0.53, 0.68, 0.18);
    // tools on top: wrench + screwdriver
    b.box(0.4, 0.03, 0.06, STEEL, -0.12, 1.1, 0.02, 0, 0.3, 0);
    b.box(0.1, 0.035, 0.11, STEEL, -0.32, 1.1, 0.08, 0, 0.3, 0);
    b.box(0.12, 0.05, 0.05, MUSTARD, 0.2, 1.1, -0.06, 0, -0.4, 0);
    b.box(0.18, 0.02, 0.02, STEEL, 0.34, 1.115, -0.12, 0, -0.4, 0);
    return b.build();
  });
  return propGroup(geo);
}
