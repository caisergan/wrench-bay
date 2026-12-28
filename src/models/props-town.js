// Town kit (TOWN.md section 7 "Town kit") + the small shared helpers used by buildings-home.js / buildings-main.js.
// Same way of working as props.js: every rigid piece is one merged vertex-coloured mesh (voxel.js Builder) cached
// per look; moving bits are separate small meshes sharing materials. Everything faces +z, origin at floor level.
import * as THREE from 'three';
import { PALETTE as P } from '../config.js';
export {
  createForSaleSign, createHoardingPanel, createBoomGate, createChainBarrier, createParkingBay, createDropRing, createGoldenWrench, createGlint,
  createTipTray, createCoinStack, createSafe, createCrewTable, createBusStop,
} from './world/town-props.js';
export { createConstructionSite } from './world/site.js';
import { Builder, litMat, glowMat, memo, mesh, polygon } from './voxel.js';

// ---------------------------------------------------------------- shared palette + helpers (also used by buildings-*)
export const TC = {
  NAVY: P.wall, NAVY_D: 0x22384a, NAVY_L: 0x3c5a6a, CORAL: P.wallTrim, CORAL_D: 0xc9503f, MUSTARD: P.accent,
  MUSTARD_D: 0xd9a23a, TEAL: P.teal, TEAL_D: 0x1f7a6f, CREAM: 0xf6ecd8, CREAM_L: 0xfff6e6, STEEL: 0xb9c4cc,
  STEEL_D: 0x8a98a2, STEEL_DD: 0x5c6670, RUBBER: 0x2b2f36, DARK: 0x1f2329, CHROME: 0xdfe4e6, WOOD: P.wood,
  WOOD_D: P.woodDark, WOOD_L: 0xc89a6a, GOLD: 0xd9a521, GOLD_L: 0xf3cf6a, GOLD_D: 0xa87a14, GLASS: 0xa6dbec,
  GLASS_L: 0xcdeef7, LAMP: 0xfff1b8, LEAF: 0x3f9d6a, LEAF_L: 0x56b97a, BRICK: 0xb8614a, BRICK_D: 0x96493a,
  CONCRETE: 0xc9c4ba, CONCRETE_D: 0xa9a399, ASPHALT: 0x5b5f6b, RED: 0xd94848, WHITE: 0xf4f1ea, BLUE: 0x3b7dd8,
  PLUM: 0x3a2a3f, BLACK: 0x24262b,
};
export const PI = Math.PI;
export const R90 = Math.PI / 2;
export const FONT = '"Fredoka", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
export const css = (hex) => '#' + hex.toString(16).padStart(6, '0');

const geoCache = new Map();
/** Cached merged geometry built by fn(builder). */
export function geo(key, fn) {
  return memo(geoCache, key, () => { const b = new Builder(); fn(b); return b.build(); });
}

const texCache = new Map();
/** Canvas texture, cached by key, redrawn once the Fredoka font is ready. */
export function canvasTex(key, w, h, draw, { repeat = null } = {}) {
  return memo(texCache, key, () => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; });
    return t;
  });
}
const faceMats = new Map();
/** Flat sign face (plane facing +z). lit = false: unlit like the garage sign (always readable). */
export function faceMat(tex, { lit = false, transparent = false } = {}) {
  const key = tex.uuid + (lit ? 'L' : 'B') + (transparent ? 'T' : '');
  return memo(faceMats, key, () => lit
    ? new THREE.MeshLambertMaterial({ map: tex, transparent, depthWrite: !transparent })
    : new THREE.MeshBasicMaterial({ map: tex, transparent, depthWrite: !transparent, toneMapped: false }));
}
export function face(tex, w, h, { lit = false, transparent = false } = {}) {
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat(tex, { lit, transparent }));
  pm.receiveShadow = lit;
  return pm;
}
/** Flat decal lying on the floor (texture top = -z). */
export function decal(tex, w, d, y = 0.02) {
  const m = face(tex, w, d, { lit: true, transparent: true });
  m.rotation.x = -R90;
  m.position.y = y;
  m.renderOrder = 1;
  return m;
}
/** Raised sign board for the top of a back wall (like the garage's): board + bulbs + face, tilted to the camera. */
export function roofSign(tex, w, h, { board = TC.CORAL, bulbs = true, tilt = -0.2, legs = true } = {}) {
  const grp = new THREE.Group();
  const g = geo(`roofSign|${w}|${h}|${board}|${bulbs}|${legs}`, (b) => {
    b.box(w + 0.2, h + 0.2, 0.2, board, 0, 0.25, 0);
    if (legs) for (const s of [-1, 1]) b.box(0.24, 0.5, 0.22, TC.STEEL_DD, s * w * 0.36, -0.2, -0.03);   // behind the board face
  });
  grp.add(mesh(g, litMat, { cast: true, receive: false }));
  if (bulbs) {
    const gg = geo(`roofSignBulbs|${w}|${h}`, (b) => {
      const n = Math.round(w / 0.45);
      for (let i = 0; i <= n; i++) {
        const x = -w / 2 - 0.02 + i * ((w + 0.04) / n);
        b.box(0.1, 0.1, 0.06, TC.LAMP, x, 0.2, 0.11); b.box(0.1, 0.1, 0.06, TC.LAMP, x, 0.25 + h + 0.0, 0.11);
      }
    });
    grp.add(mesh(gg, glowMat, { cast: false }));
  }
  const f = face(tex, w, h);
  f.position.set(0, 0.35 + h / 2, 0.105);
  grp.add(f);
  grp.rotation.x = tilt;
  return grp;
}
export const glassMat = new THREE.MeshLambertMaterial({ color: 0xbfe8f5, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
export const glassTintMat = new THREE.MeshLambertMaterial({ color: 0x9fd0e6, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
export const flat = (b, x0, x1, z0, z1, y, h, c) => b.box(x1 - x0, h, z1 - z0, c, (x0 + x1) / 2, y, (z0 + z1) / 2);
export function mixHex(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k).getHex(); }

export function plant(b, x, z, s = 1, pot = 0xc0714f, leaf = TC.LEAF) {
  b.cyl(0.2 * s, 0.16 * s, 0.4 * s, pot, x, 0, z, 8);
  b.cyl(0.21 * s, 0.21 * s, 0.05 * s, mixHex(pot, 0x000000, 0.2), x, 0.38 * s, z, 8);
  b.box(0.42 * s, 0.4 * s, 0.42 * s, leaf, x, 0.42 * s, z, 0, 0.4);
  b.box(0.3 * s, 0.35 * s, 0.3 * s, mixHex(leaf, 0xffffff, 0.15), x + 0.04 * s, 0.75 * s, z, 0, 0.9);
  b.box(0.16 * s, 0.25 * s, 0.16 * s, mixHex(leaf, 0xffffff, 0.25), x - 0.03 * s, 1.0 * s, z, 0, 0.2);
}
