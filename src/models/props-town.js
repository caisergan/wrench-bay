// Town kit (TOWN.md section 7 "Town kit") + the small shared helpers used by buildings-home.js / buildings-main.js.
// Same way of working as props.js: every rigid piece is one merged vertex-coloured mesh (voxel.js Builder) cached
// per look; moving bits are separate small meshes sharing materials. Everything faces +z, origin at floor level.
import * as THREE from 'three';
import { PALETTE as P } from '../config.js';
export {
  createForSaleSign, createHoardingPanel, createBoomGate, createChainBarrier, createParkingBay, createDropRing, createGoldenWrench,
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
/** Group holding one cached merged mesh. */
export function solidGroup(g, opts = { cast: true, receive: true }) {
  const grp = new THREE.Group();
  grp.add(mesh(g, litMat, opts));
  return grp;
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
/** Big lettering sign texture: rounded board, outline, text with a drop shadow. */
export function signTex(text, { bg = TC.NAVY, fg = TC.CREAM_L, shadow = TC.CORAL, border = TC.MUSTARD, w = 1024, h = 256,
  size = 0.5, sub = null, subColor = null, dashed = true, icon = null } = {}) {
  return canvasTex(`sign|${text}|${bg}|${fg}|${shadow}|${border}|${w}|${h}|${sub}|${icon}`, w, h, (g) => {
    g.fillStyle = css(bg); g.fillRect(0, 0, w, h);
    if (border !== null) {
      g.strokeStyle = css(border); g.lineWidth = h * 0.035;
      if (dashed) g.setLineDash([h * 0.1, h * 0.065]);
      g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14); g.setLineDash([]);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const fs = Math.round(h * size);
    g.font = `700 ${fs}px ${FONT}`;
    let tw = g.measureText(text).width;
    const maxW = w - h * (icon ? 0.9 : 0.4);
    if (tw > maxW) { g.font = `700 ${Math.round(fs * maxW / tw)}px ${FONT}`; tw = maxW; }
    const ty = sub ? h * 0.42 : h * 0.53;
    const cx = w / 2 + (icon ? h * 0.18 : 0);
    if (shadow !== null) { g.fillStyle = css(shadow); g.fillText(text, cx + h * 0.025, ty + h * 0.03); }
    g.fillStyle = css(fg); g.fillText(text, cx, ty);
    if (sub) {
      g.font = `600 ${Math.round(h * 0.17)}px ${FONT}`;
      g.fillStyle = css(subColor ?? border ?? fg); g.fillText(sub, cx, h * 0.78);
    }
    if (icon) icon(g, cx - tw / 2 - h * 0.32, h * 0.5, h * 0.3);
  });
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
/** A transparent glass pane (box) in world/local coordinates. */
export function glassPane(w, h, d, x, y, z, mat = glassMat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.renderOrder = 3;
  return m;
}
/** Animate an object without an update() call: fn(timeSeconds) runs right before it renders (only when visible). */
export function onRender(obj, fn) {
  const target = obj.isMesh ? obj : (() => { let m = null; obj.traverse((o) => { if (!m && o.isMesh) m = o; }); return m; })();
  if (!target) return;
  let last = -1;
  target.onBeforeRender = () => {
    const t = performance.now() / 1000;
    if (t === last) return;
    last = t;
    fn(t);
  };
}
export const flat = (b, x0, x1, z0, z1, y, h, c) => b.box(x1 - x0, h, z1 - z0, c, (x0 + x1) / 2, y, (z0 + z1) / 2);
export function mixHex(a, b, k) { return new THREE.Color(a).lerp(new THREE.Color(b), k).getHex(); }

/** Floor texture tiles: 'epoxy' | 'paintfloor' | 'marble' | 'wood' | 'carpet' | 'gravel' | 'paving' | 'darkstone' | 'checker'. */
export function floorTex(kind, repeat) {
  const t = canvasTex(`floor|${kind}`, 256, 256, (g, w, h) => {
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    if (kind === 'epoxy') {
      g.fillStyle = '#dfe3e6'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 400; k++) { g.fillStyle = ['rgba(155,143,212,0.25)', 'rgba(242,107,91,0.2)', 'rgba(42,157,143,0.2)', 'rgba(255,255,255,0.4)'][(rnd() * 4) | 0]; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      g.fillStyle = 'rgba(90,100,110,0.25)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
    } else if (kind === 'marble') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const dark = (i + j) % 2;
        g.fillStyle = dark ? '#2a2d34' : '#ece8e1'; g.fillRect(i * 128, j * 128, 128, 128);
        g.strokeStyle = dark ? 'rgba(217,165,33,0.35)' : 'rgba(150,140,130,0.35)'; g.lineWidth = 2;
        for (let k = 0; k < 3; k++) { g.beginPath(); let x = i * 128 + rnd() * 128, y = j * 128; g.moveTo(x, y); for (let q = 0; q < 5; q++) { x += (rnd() - 0.5) * 50; y += 26; g.lineTo(Math.max(i * 128, Math.min(i * 128 + 128, x)), y); } g.stroke(); }
      }
      g.fillStyle = 'rgba(217,165,33,0.9)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillRect(0, 127, w, 2); g.fillRect(127, 0, 2, h);
    } else if (kind === 'darkstone') {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        g.fillStyle = `rgb(${52 + rnd() * 14},${54 + rnd() * 12},${62 + rnd() * 12})`; g.fillRect(i * 64, j * 64, 64, 64);
        g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(i * 64 + rnd() * 40, j * 64 + rnd() * 40, 20, 3);
      }
      g.fillStyle = 'rgba(217,165,33,0.55)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 2, h); g.fillRect(0, i * 64, w, 2); }
    } else if (kind === 'wood') {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = `rgb(${176 + rnd() * 26},${124 + rnd() * 20},${82 + rnd() * 16})`; g.fillRect(0, i * 32, w, 32);
        g.fillStyle = 'rgba(80,45,20,0.45)'; g.fillRect(0, i * 32 + 30, w, 2);
        const j = rnd() * w; g.fillRect(j, i * 32, 2, 32);
        for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(90,55,30,0.15)'; g.fillRect(rnd() * w, i * 32 + 4 + rnd() * 24, 30 + rnd() * 60, 1.5); }
      }
    } else if (kind === 'carpet') {
      g.fillStyle = '#3f6f7a'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 900; k++) { g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      g.strokeStyle = 'rgba(246,196,83,0.35)'; g.lineWidth = 3;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(i * 64 + 32, j * 64 + 32, 12, 0, 7); g.stroke(); }
    } else if (kind === 'gravel') {
      g.fillStyle = '#a89a86'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 1500; k++) { g.fillStyle = ['rgba(90,80,70,0.25)', 'rgba(255,255,255,0.18)', 'rgba(140,110,80,0.25)'][(rnd() * 3) | 0]; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 2); }
    } else if (kind === 'paving') {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
        const off = (j % 2) * 32;
        g.fillStyle = `rgb(${210 + rnd() * 16},${200 + rnd() * 14},${180 + rnd() * 14})`; g.fillRect(i * 64 + off - 64, j * 32, 64, 32); g.fillRect(i * 64 + off, j * 32, 64, 32);
        g.fillStyle = 'rgba(110,90,60,0.3)'; g.fillRect(i * 64 + off, j * 32, 2, 32); g.fillRect(0, j * 32, w, 2);
      }
    } else if (kind === 'paintfloor') {                                 // paint shop: light grey epoxy, sparse fine speckles
      g.fillStyle = '#dadfe2'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 160; k++) { g.fillStyle = ['rgba(120,130,140,0.22)', 'rgba(255,255,255,0.5)', 'rgba(150,158,166,0.18)'][(rnd() * 3) | 0]; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
      g.fillStyle = 'rgba(120,130,140,0.12)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h);
    } else if (kind === 'checker') {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#2f4858' : '#f6ecd8'; g.fillRect(i * 64, j * 64, 64, 64); }
    } else {
      g.fillStyle = '#cccccc'; g.fillRect(0, 0, w, h);
    }
  });
  const c = t.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(repeat[0], repeat[1]);
  c.needsUpdate = true;
  return c;
}
/** Textured floor slab top (plane) over [minX,maxX] x [minZ,maxZ] at height y. tile = metres per texture repeat. */
export function floorPlane(minX, maxX, minZ, maxZ, y, kind, tile = 4) {
  const w = maxX - minX, d = maxZ - minZ;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: floorTex(kind, [w / tile, d / tile]) }));
  m.rotation.x = -R90; m.position.set((minX + maxX) / 2, y, (minZ + maxZ) / 2); m.receiveShadow = true;
  return m;
}

/** Hall shell like the garage: back + two side walls (inner faces on W.minZ / W.minX / W.maxX), front (maxZ) open.
 *  Wainscot + upper wall in alternating panels, trim lines, cap, two front pillars. */
export function hallShell(b, glow, W, o) {
  const T = W.thickness ?? 0.4, H = W.height ?? 2.6, seg = o.seg ?? 1.1;
  const hallD = W.maxZ - W.minZ, backLen = (W.maxX - W.minX) + 2 * T, cx = (W.minX + W.maxX) / 2;
  const wainH = o.wainH ?? 0.95;
  for (let i = 0, x = W.minX - T; x < W.maxX + T - 0.01; i++, x += seg) {
    const e = Math.min(x + seg, W.maxX + T), w = e - x;
    b.box(w, wainH, T, i % 2 ? o.wainB : o.wainA, (x + e) / 2, 0, W.minZ - T / 2);
    b.box(w, H - wainH, T, i % 2 ? o.wallB : o.wallA, (x + e) / 2, wainH, W.minZ - T / 2);
  }
  for (const sx of [-1, 1]) {
    if (o.skipSide === sx) continue;
    const x = sx < 0 ? W.minX - T / 2 : W.maxX + T / 2;
    for (let i = 0, z = W.minZ; z < W.maxZ - 0.01; i++, z += seg) {
      const e = Math.min(z + seg, W.maxZ), d = e - z;
      b.box(T, wainH, d, i % 2 ? o.wainB : o.wainA, x, 0, (z + e) / 2);
      b.box(T, H - wainH, d, i % 2 ? o.wallB : o.wallA, x, wainH, (z + e) / 2);
    }
  }
  // inner trim lines span the room only: run through the side walls, their ends z-fought with the outer faces
  const inLen = W.maxX - W.minX;
  b.box(inLen, 0.1, 0.05, o.trim, cx, wainH, W.minZ + 0.02);
  b.box(backLen, 0.12, T + 0.14, o.cap ?? o.trim, cx, H, W.minZ - T / 2 - 0.02);
  b.box(inLen, 0.06, 0.04, o.trim, cx, H - 0.2, W.minZ + 0.01);
  b.box(inLen, 0.12, 0.06, o.base ?? 0x1b2a36, cx, 0, W.minZ + 0.03);
  for (const sx of [-1, 1]) {
    if (o.skipSide === sx) continue;
    const xi = sx < 0 ? W.minX : W.maxX, xc = sx < 0 ? W.minX - T / 2 : W.maxX + T / 2;
    b.box(0.05, 0.1, hallD, o.trim, xi - sx * 0.02, wainH, (W.minZ + W.maxZ) / 2);
    b.box(T + 0.14, 0.12, hallD + T, o.cap ?? o.trim, xc + sx * 0.02, H, (W.minZ + W.maxZ) / 2 - T / 2);
    b.box(0.04, 0.06, hallD, o.trim, xi - sx * 0.01, H - 0.2, (W.minZ + W.maxZ) / 2);
    b.box(0.06, 0.12, hallD, o.base ?? 0x1b2a36, xi - sx * 0.03, 0, (W.minZ + W.maxZ) / 2);
  }
  if (o.pillars !== false) for (const sx of [-1, 1]) {
    const px = sx < 0 ? W.minX - T / 2 : W.maxX + T / 2, pz = W.maxZ - 0.15;
    const pw = o.pillarW ?? 0.8;
    b.box(pw, H + 0.3, pw, o.pillar ?? o.wallB, px, 0, pz);
    b.box(pw + 0.12, 0.12, pw + 0.12, o.cap ?? o.trim, px, H + 0.3, pz);
    b.box(pw + 0.02, 0.4, pw + 0.02, o.pillarBase ?? o.wainA, px, 0, pz);
    if (glow && o.pillarLamp !== false) glow.box(pw * 0.5, 0.16, pw * 0.5, TC.LAMP, px, H + 0.42, pz);
  }
}
/** Window on a wall face: frame + two-tone glow glass. Builder must be in the wall's frame (local +z into the room). */
export function wallWindow(b, glow, lx, y, w, h, frame = TC.CREAM) {
  b.box(w + 0.18, h + 0.18, 0.08, frame, lx, y - 0.09, 0.04);
  glow.box(w, h / 2, 0.05, TC.GLASS_L, lx, y + h / 2, 0.09);
  glow.box(w, h / 2, 0.05, TC.GLASS, lx, y, 0.09);
  b.box(0.06, h, 0.07, frame, lx, y, 0.1);
  b.box(w, 0.06, 0.07, frame, lx, y + h / 2 - 0.03, 0.1);
  b.box(w + 0.3, 0.06, 0.2, frame, lx, y - 0.14, 0.1);
}
export function plant(b, x, z, s = 1, pot = 0xc0714f, leaf = TC.LEAF) {
  b.cyl(0.2 * s, 0.16 * s, 0.4 * s, pot, x, 0, z, 8);
  b.cyl(0.21 * s, 0.21 * s, 0.05 * s, mixHex(pot, 0x000000, 0.2), x, 0.38 * s, z, 8);
  b.box(0.42 * s, 0.4 * s, 0.42 * s, leaf, x, 0.42 * s, z, 0, 0.4);
  b.box(0.3 * s, 0.35 * s, 0.3 * s, mixHex(leaf, 0xffffff, 0.15), x + 0.04 * s, 0.75 * s, z, 0, 0.9);
  b.box(0.16 * s, 0.25 * s, 0.16 * s, mixHex(leaf, 0xffffff, 0.25), x - 0.03 * s, 1.0 * s, z, 0, 0.2);
}
export function tireFlat(b, x, y, z, r, h) {
  b.cyl(r, r, h, TC.RUBBER, x, y, z, 12);
  b.cyl(r * 0.88, r * 0.88, h + 0.012, 0x3d4450, x, y - 0.006, z, 12);
  b.cyl(r * 0.55, r * 0.55, h + 0.02, TC.CHROME, x, y - 0.01, z, 10);
}
export function tireUp(b, x, y, z, r, w, ry = 0) {
  b.push(x, y, z, ry);
  b.cyl(r, r, w, TC.RUBBER, 0, -w / 2, 0, 12, R90);
  b.cyl(r * 0.88, r * 0.88, w + 0.012, 0x3d4450, 0, -(w + 0.012) / 2, 0, 12, R90);
  b.cyl(r * 0.55, r * 0.55, w + 0.024, TC.CHROME, 0, -(w + 0.024) / 2, 0, 10, R90);
  b.pop();
}
