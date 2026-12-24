// Town kit (TOWN.md section 7 "Town kit") + the small shared helpers used by buildings-home.js / buildings-main.js.
// Same way of working as props.js: every rigid piece is one merged vertex-coloured mesh (voxel.js Builder) cached
// per look; moving bits are separate small meshes sharing materials. Everything faces +z, origin at floor level.
import * as THREE from 'three';
import { PALETTE as P } from '../config.js';
export {
  createForSaleSign, createHoardingPanel, createBoomGate, createChainBarrier, createParkingBay, createDropRing, createGoldenWrench,
  createTipTray, createCoinStack, createSafe, createCrewTable, createBusStop,
} from './world/town-props.js';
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
export const glassMat = new THREE.MeshLambertMaterial({ color: 0xbfe8f5, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
export const glassTintMat = new THREE.MeshLambertMaterial({ color: 0x9fd0e6, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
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
/** Simple voxel worker / figure (hard hat), for building sites. Returns { group, arm }. */
function workerFigure(vest = 0xf2813a) {
  const g = geo(`worker|${vest}`, (b) => {
    for (const x of [-0.09, 0.09]) b.box(0.13, 0.5, 0.16, 0x3d5a80, x, 0, 0);
    b.box(0.36, 0.42, 0.24, vest, 0, 0.5, 0);
    b.box(0.37, 0.05, 0.25, 0xe8f06a, 0, 0.64, 0);
    b.box(0.37, 0.05, 0.25, 0xe8f06a, 0, 0.78, 0);
    b.box(0.1, 0.36, 0.12, vest, -0.23, 0.55, 0);
    b.box(0.24, 0.24, 0.22, 0xe0ac7e, 0, 0.92, 0);
    b.box(0.3, 0.1, 0.28, TC.MUSTARD, 0, 1.13, 0);
    b.box(0.2, 0.08, 0.2, TC.MUSTARD, 0, 1.2, 0);
    b.box(0.32, 0.03, 0.06, TC.MUSTARD, 0, 1.13, 0.14);
  });
  const ag = geo('workerArm', (b) => {
    b.box(0.1, 0.36, 0.12, 0xf2813a, 0, -0.36, 0);
    b.box(0.04, 0.3, 0.04, TC.WOOD_D, 0, -0.4, 0.12, R90);
    b.box(0.14, 0.08, 0.08, TC.STEEL_DD, 0, -0.4, 0.27);
  });
  const group = new THREE.Group();
  group.add(mesh(g));
  const arm = new THREE.Group();
  arm.position.set(0.23, 0.9, 0);
  arm.add(mesh(ag));
  group.add(arm);
  return { group, arm };
}

// ---------------------------------------------------------------- construction site (any footprint 3x6 .. 26x23)
const dustMat = new THREE.MeshLambertMaterial({ color: 0xe0d2b8, transparent: true, opacity: 0.42, depthWrite: false, flatShading: true });
const unitBox = new THREE.BoxGeometry(1, 1, 1);
const puffGeo = new THREE.IcosahedronGeometry(0.5, 0);
export function createConstructionSite(w = 6, d = 6) {
  w = Math.max(2.5, w); d = Math.max(2.5, d);
  const key = `${w.toFixed(1)}x${d.toFixed(1)}`;
  const ix = w / 2 - 0.75, iz = d / 2 - 0.75;                  // scaffold line
  const bx = Math.max(0.5, ix - 0.6), bz = Math.max(0.5, iz - 0.6);   // building core half extents
  const big = w * d > 110;
  const ground = geo(`site|ground|${key}`, (b) => {
    b.box(w, 0.04, d, 0xa58c6c, 0, 0, 0);
    let s = Math.round(w * 13 + d * 7);
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < Math.round(w * d / 6); i++) b.box(0.4 + rnd() * 1.2, 0.012, 0.3 + rnd(), rnd() > 0.5 ? 0x8f7758 : 0xbba184, (rnd() - 0.5) * (w - 1.5), 0.04, (rnd() - 0.5) * (d - 1.5), 0, rnd() * 3);
    // tyre tracks into the site
    for (const x of [-0.55, 0.55]) b.box(0.28, 0.01, d * 0.45, 0x7d6649, x, 0.04, d * 0.27);
    // fence: tall mesh panels on the north, west and east, low orange barrier along the open south side
    const panel = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
      b.push((x0 + x1) / 2, 0, (z0 + z1) / 2, -ang);
      const n = Math.max(1, Math.round(len / 2.4));
      for (let i = 0; i < n; i++) {
        const cx = -len / 2 + (i + 0.5) * (len / n), pw = len / n - 0.06;
        b.box(0.34, 0.12, 0.5, 0x8b8f96, cx - pw / 2, 0, 0);               // concrete foot
        b.box(0.05, 1.8, 0.05, TC.STEEL, cx - pw / 2, 0.1, 0);
        b.box(pw, 0.05, 0.05, TC.STEEL, cx, 1.85, 0); b.box(pw, 0.05, 0.05, TC.STEEL, cx, 0.12, 0);
        for (let k = 1; k < 8; k++) b.box(0.015, 1.72, 0.015, TC.STEEL_D, cx - pw / 2 + k * pw / 8, 0.15, 0);
        b.box(pw, 0.9, 0.02, 0x2f7d4f, cx, 0.75, -0.03);                   // green privacy net, lower half
      }
      b.pop();
    };
    panel(-w / 2 + 0.15, -d / 2 + 0.15, w / 2 - 0.15, -d / 2 + 0.15);
    panel(-w / 2 + 0.15, -d / 2 + 0.15, -w / 2 + 0.15, d / 2 - 0.15);
    panel(w / 2 - 0.15, -d / 2 + 0.15, w / 2 - 0.15, d / 2 - 0.15);
    // south: red / white plastic barriers with a gap for the site entrance
    const zS = d / 2 - 0.2;
    for (let x = -w / 2 + 0.2; x < w / 2 - 0.4; x += 1.25) {
      if (Math.abs(x + 0.6) < 1.3) continue;
      b.box(1.15, 0.12, 0.4, TC.RED, x + 0.6, 0, zS);
      b.box(1.15, 0.5, 0.18, (Math.round(x) & 1) ? TC.RED : TC.WHITE, x + 0.6, 0.12, zS);
      b.box(1.15, 0.12, 0.2, TC.RED, x + 0.6, 0.62, zS);
    }
    // building core: footing slab + corner columns already standing
    b.box(bx * 2 + 0.3, 0.2, bz * 2 + 0.3, TC.CONCRETE_D, 0, 0, -0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.box(0.3, 0.6, 0.3, TC.CONCRETE, sx * bx, 0.2, sz * bz - 0.2);
      for (let k = 0; k < 4; k++) b.box(0.03, 0.7, 0.03, 0x8a4a2a, sx * bx + (k % 2 - 0.5) * 0.14, 0.8, sz * bz - 0.2 + ((k >> 1) - 0.5) * 0.14);   // rebar
    }
    // materials: brick pallets, plank stack, cement mixer base, wheelbarrow
    const pallet = (x, z, c, h) => {
      b.box(1.0, 0.12, 0.8, TC.WOOD, x, 0, z);
      for (let r = 0; r < h; r++) for (let q = 0; q < 3; q++) b.box(0.94, 0.12, 0.24, (r + q) % 2 ? c : mixHex(c, 0x000000, 0.12), x, 0.12 + r * 0.13, z - 0.27 + q * 0.27);
      b.box(1.02, h * 0.13, 0.82, 0xdbe7ee, x, 0.12, z);                  // shrink wrap (drawn under the bricks)
    };
    const ex = w / 2 - 1.2, ez = d / 2 - 1.3;
    pallet(-ex + 0.2, ez - 0.2, TC.BRICK, 3);
    if (w > 5) pallet(-ex + 1.35, ez - 0.2, TC.BRICK, 2);
    if (w > 7) { for (let i = 0; i < 4; i++) b.box(2.4, 0.06, 0.2, i % 2 ? TC.WOOD_L : TC.WOOD, ex - 1.2, 0.1 + i * 0.07, ez - 0.4 + (i % 2) * 0.05); b.box(0.12, 0.1, 0.4, TC.WOOD_D, ex - 2.1, 0, ez - 0.35); b.box(0.12, 0.1, 0.4, TC.WOOD_D, ex - 0.3, 0, ez - 0.35); }
    // wheelbarrow
    const wx = w > 7 ? 0.3 : ex - 0.1, wz = ez - (w > 7 ? 0.2 : 1.6);
    b.push(wx, 0, wz, 0.5);
    b.cyl(0.14, 0.14, 0.06, TC.RUBBER, 0, 0.0, 0.42, 8, 0, 0, R90);
    b.box(0.5, 0.25, 0.6, TC.TEAL, 0, 0.18, 0.05); b.box(0.42, 0.04, 0.5, 0x9a9384, 0, 0.42, 0.05);
    for (const x of [-0.2, 0.2]) { b.box(0.04, 0.04, 0.6, TC.STEEL_DD, x, 0.25, -0.4); b.box(0.04, 0.22, 0.04, TC.STEEL_DD, x, 0, -0.1); }
    b.pop();
    // site sign on the north fence (camera-readable board is a separate face)
    b.box(0.08, 1.4, 0.08, TC.WOOD_D, -1.0, 0, -d / 2 + 0.45); b.box(0.08, 1.4, 0.08, TC.WOOD_D, 1.0, 0, -d / 2 + 0.45);
    // bigger sites: a skip full of rubble, a sand heap and a rebar bundle inside the core
    if (bx > 2.6 && bz > 2.6) {
      const kx = -bx + 1.3, kz = bz - 1.7;
      b.box(1.7, 0.12, 1.0, TC.STEEL_DD, kx, 0, kz);
      b.box(1.7, 0.66, 1.0, TC.MUSTARD, kx, 0.1, kz);
      b.box(1.74, 0.08, 1.04, TC.MUSTARD_D, kx, 0.72, kz);
      b.box(1.5, 0.05, 0.84, 0x6f6a62, kx, 0.72, kz);
      for (const [x, z, c, s] of [[-0.4, -0.15, TC.BRICK, 0.3], [0.1, 0.2, TC.CONCRETE, 0.36], [0.45, -0.1, TC.WOOD, 0.26], [-0.1, -0.2, TC.CONCRETE_D, 0.24]]) {
        b.box(s, s * 0.6, s * 0.8, c, kx + x, 0.74, kz + z, 0, x * 2, 0);
      }
      const sx = bx - 1.4, sz = bz - 1.7;
      b.cyl(0.06, 0.95, 0.5, 0xd9bf86, sx, 0, sz, 7);
      b.cyl(0.05, 0.55, 0.72, 0xe2c994, sx + 0.2, 0, sz - 0.1, 7);
      b.box(0.08, 0.7, 0.04, TC.WOOD_D, sx - 0.4, 0.3, sz + 0.3, 0.5, 0, 0.6);       // shovel stuck in it
      if (bx > 4.5) {
        for (const x of [-0.9, 0.9]) b.box(0.14, 0.1, 0.8, TC.WOOD_D, x, 0, bz - 1.5);
        for (let i = 0; i < 7; i++) b.box(2.6, 0.035, 0.035, i % 2 ? 0x8a4a2a : 0x7a4026, 0, 0.1 + (i > 3 ? 0.035 : 0), bz - 1.68 + (i % 4) * 0.08);
      }
    }
  });
  const group = new THREE.Group();
  group.add(mesh(ground, litMat, { cast: true, receive: true }));
  const sf = face(signTex('BUILDING SITE', { bg: TC.MUSTARD, fg: TC.NAVY, shadow: null, border: TC.NAVY, w: 512, h: 128, size: 0.5 }), Math.min(2.6, w - 1), Math.min(2.6, w - 1) / 4, { lit: true });
  sf.position.set(0, 1.4, -d / 2 + 0.52); sf.rotation.x = -0.15;
  group.add(sf);

  // rising walls (brick + concrete band), scaled with progress
  const rise = new THREE.Group();
  rise.position.z = -0.2;
  rise.add(mesh(geo(`site|walls|${key}`, (b) => {
    const H = 2.4, t = 0.22;
    const wall = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
      b.push((x0 + x1) / 2, 0.2, (z0 + z1) / 2, -ang);
      for (let r = 0; r < 8; r++) b.box(len, H / 8, t, r % 2 ? TC.BRICK : TC.BRICK_D, (r % 2) * 0.06, r * H / 8, 0);
      b.pop();
    };
    wall(-bx, -bz, bx, -bz); wall(-bx, -bz, -bx, bz); wall(bx, -bz, bx, bz);
    if (bx > 1.2) { wall(-bx, bz, -bx * 0.35, bz); wall(bx * 0.35, bz, bx, bz); } else wall(-bx, bz, bx, bz);
    b.box(bx * 2 + 0.3, 0.14, 0.3, TC.CONCRETE, 0, 2.6, -bz);
    // bigger cores: a grid of reinforced concrete columns with rebar starters (the frame going up inside)
    if (bx > 2.2 && bz > 2.2) {
      const nx = Math.max(2, Math.round(bx * 2 / 3.8)), nz = Math.max(2, Math.round(bz * 2 / 3.8));
      for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) {
        const x = -bx + i * (2 * bx / nx), z = -bz + j * (2 * bz / nz);
        b.box(0.34, 0.12, 0.34, TC.CONCRETE_D, x, 0.2, z);
        b.box(0.28, 2.1, 0.28, TC.CONCRETE, x, 0.3, z);
        for (let k = 0; k < 4; k++) b.box(0.03, 0.5, 0.03, 0x8a4a2a, x + ((k & 1) - 0.5) * 0.16, 2.4, z + ((k >> 1) - 0.5) * 0.16);
      }
      // half-built partition wall
      b.push(-bx * 0.55, 0.2, -bz + bz / nz, 0);                          // between the first two column rows
      for (let r = 0; r < 5; r++) b.box(bx * 0.9 - r * 0.25, 0.3, 0.2, r % 2 ? TC.BRICK : TC.BRICK_D, -r * 0.12, r * 0.3, 0);
      b.pop();
    }
  }), litMat, { cast: true, receive: true }));
  group.add(rise);

  // scaffolding in three lifts that appear one after another (pipes, planks, toe boards, green netting)
  const lifts = [];
  for (let L = 0; L < 3; L++) {
    const m = mesh(geo(`site|scaf|${key}|${L}`, (b) => {
      const y0 = L * 1.05, h = 1.05;
      const sides = [[-ix, -iz, ix, -iz, -1], [-ix, -iz, -ix, iz, 1], [ix, -iz, ix, iz, 1]];
      for (const [x0, z0, x1, z1] of sides) {
        const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
        b.push((x0 + x1) / 2, 0, (z0 + z1) / 2, -ang);
        const n = Math.max(1, Math.round(len / 2));
        for (let i = 0; i <= n; i++) {
          const x = -len / 2 + i * (len / n);
          for (const z of [-0.25, 0.25]) b.box(0.05, h, 0.05, TC.STEEL, x, y0, z);
        }
        for (const z of [-0.25, 0.25]) b.box(len, 0.05, 0.05, TC.STEEL, 0, y0 + h - 0.05, z);
        b.box(len, 0.04, 0.5, TC.WOOD_L, 0, y0 + h - 0.08, 0);             // planks
        b.box(len, 0.15, 0.03, TC.MUSTARD, 0, y0 + h - 0.05, -0.27);       // toe board
        for (let i = 0; i < n; i++) b.box(Math.hypot(len / n, h) - 0.05, 0.035, 0.035, TC.STEEL_D, -len / 2 + (i + 0.5) * (len / n), y0 + h / 2, -0.26, 0, 0, (i % 2 ? 1 : -1) * Math.atan2(h, len / n));
        if (L > 0) b.box(len, h * 0.8, 0.02, 0x2f8a55, 0, y0 + 0.08, -0.32);   // netting on the outside
        b.pop();
      }
    }), litMat, { cast: true, receive: true });
    m.visible = false;
    group.add(m); lifts.push(m);
  }
  // cement mixer with a turning drum
  const mixer = new THREE.Group();
  mixer.position.set(w / 2 - 1.2, 0, -d / 2 + 1.3 + (d > 6 ? 0.4 : 0));
  if (w < 4.5) mixer.position.set(0, 0, d / 2 - 1.0);
  mixer.add(mesh(geo('site|mixerBase', (b) => {
    b.box(0.08, 0.5, 0.6, TC.STEEL_DD, -0.25, 0, 0); b.box(0.08, 0.5, 0.6, TC.STEEL_DD, 0.25, 0, 0);
    b.cyl(0.14, 0.14, 0.06, TC.RUBBER, -0.32, 0.0, 0.25, 8, 0, 0, R90);
    b.box(0.3, 0.3, 0.3, TC.CORAL, 0, 0.3, -0.35);
  })));
  const drum = new THREE.Group();
  drum.position.set(0, 0.75, 0.05); drum.rotation.x = -0.6;
  drum.add(mesh(geo('site|drum', (b) => {
    b.cyl(0.3, 0.38, 0.4, TC.CORAL, 0, -0.2, 0, 10);
    b.cyl(0.16, 0.3, 0.25, TC.CORAL_D, 0, 0.2, 0, 10);
    b.cyl(0.39, 0.39, 0.06, TC.MUSTARD, 0, -0.05, 0, 10);
  })));
  mixer.add(drum);
  group.add(mixer);
  // tower crane on big sites, slewing slowly
  let jib = null;
  if (big) {
    const cx = -w / 2 + 1.4, cz = -d / 2 + 1.4, H = 7.5;
    group.add(mesh(geo(`site|crane|${H}`, (b) => {
      b.box(1.2, 0.3, 1.2, TC.CONCRETE_D, cx, 0, cz);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.07, H, 0.07, TC.MUSTARD, cx + sx * 0.3, 0.3, cz + sz * 0.3);
      for (let y = 0.3; y < H; y += 0.6) {
        b.box(0.66, 0.05, 0.05, TC.MUSTARD_D, cx, y, cz - 0.3); b.box(0.66, 0.05, 0.05, TC.MUSTARD_D, cx, y, cz + 0.3);
        b.box(0.05, 0.05, 0.66, TC.MUSTARD_D, cx - 0.3, y, cz); b.box(0.05, 0.05, 0.66, TC.MUSTARD_D, cx + 0.3, y, cz);
        b.box(0.05, 0.75, 0.05, TC.MUSTARD_D, cx, y + 0.02, cz - 0.3, 0, 0, 0.8);
      }
    }), litMat, { cast: true, receive: false }));
    jib = new THREE.Group();
    jib.position.set(cx, H + 0.3, cz);
    jib.add(mesh(geo('site|jib', (b) => {
      b.box(0.8, 0.5, 0.8, TC.MUSTARD, 0, 0, 0);
      b.box(0.5, 0.4, 0.5, TC.CREAM, 0.3, 0.1, 0.3);                       // cab
      b.box(0.4, 0.2, 0.05, TC.GLASS, 0.3, 0.2, 0.56);
      b.box(7.0, 0.3, 0.3, TC.MUSTARD, 3.3, 0.45, 0);                      // jib
      for (let x = 0.2; x < 6.8; x += 0.5) b.box(0.04, 0.3, 0.32, TC.MUSTARD_D, x, 0.45, 0, 0, 0, 0.6);
      b.box(2.4, 0.3, 0.3, TC.MUSTARD, -1.4, 0.45, 0);                     // counter jib
      b.box(0.8, 0.6, 0.6, TC.CONCRETE_D, -2.2, 0.1, 0);                   // counterweight
      b.box(0.15, 1.3, 0.15, TC.MUSTARD, 0, 0.5, 0);                       // apex
      b.box(5.0, 0.03, 0.03, TC.STEEL_DD, 2.4, 1.3, 0, 0, 0, -0.22);
      b.box(0.03, 2.6, 0.03, TC.STEEL_DD, 4.6, -2.1, 0);                   // hook cable
      b.box(0.2, 0.15, 0.2, TC.CORAL, 4.6, -2.2, 0);
      for (let i = 0; i < 3; i++) b.box(0.9, 0.12, 0.25, TC.WOOD_L, 4.6, -2.65 + i * 0.12, 0);   // load of planks
    }), litMat, { cast: true, receive: false }));
    group.add(jib);
  }
  // workers hammering on the scaffold / site
  const workers = [];
  const nW = big ? 3 : w * d > 30 ? 2 : 1;
  const spots = [[-ix + 0.6, -iz, 0], [ix, -iz + 1.0, -R90], [-ix, 0.2, R90]];
  for (let i = 0; i < nW; i++) {
    const wk = workerFigure([0xf2813a, 0xf6c453, 0xf2813a][i]);
    const [x, z, ry] = spots[i];
    wk.group.position.set(x, 0, z);
    wk.group.rotation.y = ry + PI;     // face the wall they build
    group.add(wk.group);
    workers.push({ ...wk, ph: i * 0.37, level: i === 0 ? 1 : 0 });
  }
  // dust puffs: soft low-poly clouds that rise from the foot of the walls being built and fade
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(puffGeo, dustMat);
    m.visible = false;
    m.castShadow = false;
    group.add(m);
    puffs.push({ m, t: -Math.random() * 2, x: 0, z: 0 });
  }
  let prog = 0, t = 0;
  function setProgress(p) {
    prog = Math.max(0, Math.min(1, p || 0));
    rise.scale.y = 0.08 + prog * 0.92;
    lifts.forEach((m, i) => { m.visible = prog >= i * 0.3; });
    for (const wk of workers) wk.group.position.y = wk.level ? Math.min(2, Math.floor(prog * 3)) * 1.05 * (prog > 0.3 ? 1 : 0) : 0;
  }
  function update(dt = 0.016) {
    t += dt;
    drum.rotation.y += dt * 3;
    if (jib) jib.rotation.y = Math.sin(t * 0.35) * 0.9;
    for (const wk of workers) {
      const k = (t * 2.6 + wk.ph) % 1;
      wk.arm.rotation.x = k < 0.25 ? -2.0 + k * 6 : -0.5 - (k - 0.25) * 2;
    }
    for (const p of puffs) {
      p.t += dt;
      if (p.t > 1.6) {
        p.t = -Math.random() * 0.9;
        // somewhere along the walls (north, west, east), where the bricklaying happens
        const side = (Math.random() * 3) | 0, u = Math.random() * 2 - 1;
        if (side === 0) { p.x = u * bx; p.z = -bz - 0.2 + 0.3; }
        else { p.x = (side === 1 ? -bx : bx) + (side === 1 ? 0.3 : -0.3); p.z = u * bz - 0.2; }
      }
      const k = p.t / 1.6;
      p.m.visible = k > 0;
      if (k > 0) {
        const s = 0.18 + Math.sin(Math.min(1, k * 1.3) * PI * 0.5) * 0.42 * (1 - k * 0.5);
        p.m.scale.set(s, s * 0.75, s);
        p.m.position.set(p.x + k * 0.35, 0.15 + k * 0.9 * (0.3 + prog), p.z);
        p.m.rotation.y = k * 2;
      }
    }
  }
  setProgress(0);
  update(0);
  return { group, setProgress, update };
}

