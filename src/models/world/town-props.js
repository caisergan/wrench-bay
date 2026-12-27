// Town props made with the kit: signs, gates, painted ground marks, the collectible wrench, tip tray, coins, safe, crew table,
// bus stop. They face +z with their origin on the floor; sizes, anchors and seats are the old ones (gameplay counts on them).
// The construction site is in site.js.
import * as THREE from 'three';
import { TC, FONT, canvasTex, face, faceMat, decal, glassMat, glassTintMat } from '../props-town.js';
import { TONE, css, darker, lighter } from './color.js';
import { rectPts } from './outline.js';
import { wrenchPts } from './fittings.js';
import { lettering, roundRect } from './signs.js';
import { prop, shape, solid } from './parts.js';
import { crowd } from '../crowd.js';
import { Sculpt } from './sculpt.js';

const DARK = 0x2b3037, plain = { r: 0, fade: 0 }, GOLD = 0xe2ad2c, GOLD_L = 0xf6d574, GOLD_D = 0xab7d16, W = TONE.wood, WL = TONE.woodLight;
const post = (k, x, h, { z = 0, w = 0.11, c = W, cap = TONE.coral } = {}) => { k.box(w, h, w, [darker(c, 0.3), c], x, 0, z, { r: 0.025, open: 'yY', fade: 0 }); if (cap !== null) k.box(w + 0.05, 0.07, w + 0.05, cap, x, h - 0.01, z, { r: 0.025, fade: 0 }); };

// ------------------------------------------------------------------ for-sale sign: 'sale' | 'locked' (a fame number) | 'soon'
const BW = 1.56, BH = 0.96;
/** Board print: coloured head with rounded letters, below it a picture or a big word. */
function boardTex(kind) {
  return canvasTex('signboard|' + kind, 512, 316, (g, w, h) => {
    const soon = kind === 'soon'; g.fillStyle = css(TONE.paint); g.fillRect(0, 0, w, h);
    g.fillStyle = css(soon ? TONE.teal : TONE.coral); g.fillRect(0, 0, w, 122); g.fillStyle = 'rgba(20,32,44,.16)'; g.fillRect(0, 122, w, 8);
    lettering(g, soon ? 'OPENING' : 'FOR SALE', w / 2, 66, { size: 86, maxW: w - 60, fill: TONE.paint, block: soon ? TONE.tealDeep : TONE.coralDeep, depth: 6 });
    if (soon) { lettering(g, 'SOON', w / 2, 224, { size: 150, maxW: w - 70, fill: TONE.navy, block: TONE.mustard, depth: 8, shine: false }); return; }
    // a little house and its key
    g.lineJoin = 'round'; g.fillStyle = css(TONE.navy); roundRect(g, 78, 218, 122, 76, 8); g.fill();
    g.fillStyle = css(TONE.coral); g.strokeStyle = css(TONE.coral); g.lineWidth = 14; g.beginPath(); g.moveTo(66, 220); g.lineTo(139, 158); g.lineTo(212, 220); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = css(TONE.mustard); roundRect(g, 123, 246, 34, 48, 6); g.fill();
    g.strokeStyle = css(TONE.teal); g.lineCap = 'round'; g.lineWidth = 20; g.beginPath(); g.arc(312, 226, 30, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(344, 226); g.lineTo(446, 226); g.moveTo(414, 230); g.lineTo(414, 254); g.moveTo(444, 230); g.lineTo(444, 262); g.stroke();
  });
}
function plateTex(kind, level) {
  return canvasTex(`plate|${kind}|${level}`, 256, 128, (g, w, h) => {
    const lock = kind === 'locked'; g.fillStyle = css(lock ? TONE.navy : TONE.teal); g.fillRect(0, 0, w, h);
    if (!lock) { lettering(g, 'BUY', w / 2, 62, { size: 88, fill: TONE.paint, block: TONE.tealDeep, depth: 5 }); return; }
    g.save(); g.translate(76, 64); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = css(TONE.mustard); g.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 19 : 42; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke(); g.fill(); g.restore();
    lettering(g, level ? String(level) : '?', 172, 64, { size: 84, maxW: 130, fill: TONE.paint, block: TONE.navyDeep, depth: 5 });
  });
}
function saleSign(k) {
  for (const s of [-1, 1]) post(k, s * 0.72, 1.98);
  k.box(1.7, 1.1, 0.06, TONE.navy, 0, 0.79, 0.068, { r: 0.024, fade: 0 });
  k.box(1.6, 0.075, 0.075, darker(W, 0.15), 0, 0.62, 0.066, { r: 0.02, fade: 0 }); for (const x of [-0.34, 0.34]) k.box(0.03, 0.1, 0.03, TONE.iron, x, 0.55, 0.08, { r: 0, open: 'yY', fade: 0 });
}
const saleCast = (k) => { for (const s of [-1, 1]) k.box(0.08, 1.95, 0.08, DARK, s * 0.72, 0, 0, { r: 0, open: 'yY' }); k.box(1.62, 1.02, 0.03, DARK, 0, 0.83, 0.068, plain); };
/** Two chains across the board and a fat padlock where they cross. */
function saleLock(k) {
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9 - 0.5; if (Math.abs(t) < 0.1) continue;
    k.box(0.15, i % 2 ? 0.035 : 0.075, 0.03, i % 2 ? TONE.steelDark : TONE.steel, t * 1.56, 1.34 + s * t * 0.86 - 0.03, 0.128 + (s > 0 ? 0.012 : 0), { r: 0, open: 'z', rz: s * 0.504, fade: 0 });
  }
  k.tube([[-0.1, 1.32, 0.18], [-0.1, 1.53, 0.18], [0.1, 1.53, 0.18], [0.1, 1.32, 0.18]], 0.032, TONE.steel, 0, 0, 0, { sides: 6, bend: 0.1, caps: false });
  k.box(0.36, 0.3, 0.13, [TONE.mustardDeep, TONE.mustard], 0, 1.07, 0.185, { r: 0.045, fade: 0 });
  k.drum(0.042, 0.012, TONE.navyDeep, 0, 1.24, 0.254, { axis: 'z', seg: 9, r: 0 }); k.box(0.034, 0.09, 0.012, TONE.navyDeep, 0, 1.14, 0.254, { r: 0, open: 'z', fade: 0 });
}
/** Hanging plate as one mesh: a slab whose print covers its face; the rim takes the print's border colour. Origin = its hinge. */
let plateGeo = null;
function hangingPlate() {
  if (!plateGeo) {
    const k = new Sculpt(); k.extrude(rectPts(0.88, 0.44, 0.07), 0.045, 0xffffff, 0, -0.27, -0.022, { bevel: 0.014, n: 2, back: true, fade: 0 }); plateGeo = k.geometry();
    const p = plateGeo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 0.88 + 0.5; uv[i * 2 + 1] = (p.getY(i) + 0.27) / 0.44 + 0.5; }
    plateGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); plateGeo.deleteAttribute('color');
  }
  return new THREE.Mesh(plateGeo, faceMat(plateTex('sale', 0), { lit: true }));
}
/** setState('sale' | 'locked' | 'soon', fame): BUY plate; chains, padlock and the fame it needs; "Opening soon" without a plate. */
export function createForSaleSign() {
  const group = prop('sale-sign', saleSign, saleCast), board = face(boardTex('sale'), BW, BH, { lit: true });
  board.position.set(0, 1.34, 0.108); board.receiveShadow = true;
  const lock = solid(shape('sale-lock', saleLock), { cast: false }), plate = new THREE.Group(), tag = hangingPlate(); lock.visible = false;
  plate.position.set(0, 0.6, 0.09); tag.castShadow = true; plate.add(tag); group.add(board, lock, plate);
  let t = Math.random() * 5;
  function setState(s, fame = 0) {
    const locked = s === 'locked', soon = s === 'soon';
    lock.visible = locked; plate.visible = !soon; board.material = faceMat(boardTex(soon ? 'soon' : 'sale'), { lit: true });
    if (!soon) tag.material = faceMat(plateTex(locked ? 'locked' : 'sale', fame), { lit: true });
  }
  function update(dt = 0.016) { t += dt; plate.rotation.x = Math.sin(t * 1.7) * 0.06; }
  setState('sale');
  return { group, setState, update };
}

// ------------------------------------------------------------------ hoarding panel, 3 m (Main Street gate)
function hoardTex(v) {
  return canvasTex('hoard|' + v, 512, 372, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, css(TONE.navySoft)); sky.addColorStop(1, css(TONE.navy)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = css(TONE.mustard); g.fillRect(0, 0, w, 36); g.fillStyle = css(TONE.navyDeep); for (let x = -40; x < w; x += 72) { g.beginPath(); g.moveTo(x + 30, 0); g.lineTo(x + 66, 0); g.lineTo(x + 36, 36); g.lineTo(x, 36); g.fill(); }
    g.fillStyle = css(TONE.coral); g.fillRect(0, h - 38, w, 38);
    if (v === 0) { lettering(g, 'MAIN STREET', w / 2, 132, { size: 84, maxW: w - 50, block: TONE.coral, depth: 6 }); lettering(g, 'COMING SOON', w / 2, 236, { size: 62, maxW: w - 90, fill: TONE.mustard, block: TONE.navyDeep, depth: 5 }); }
    else if (v === 1) {
      for (const [x, hh, c] of [[34, 150, TONE.coral], [148, 116, TONE.teal], [262, 170, TONE.mustard], [376, 136, TONE.creamDeep]]) {
        g.fillStyle = css(c); roundRect(g, x, h - 38 - hh, 102, hh + 10, 10); g.fill(); g.fillStyle = css(0xbfe6ee); for (const q of [14, 56]) { roundRect(g, x + q, h - 22 - hh, 32, 30, 5); g.fill(); }
        g.fillStyle = css(TONE.navyDeep); roundRect(g, x + 34, h - 96, 34, 58, 6); g.fill(); g.fillStyle = css(TONE.paint); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 13 + i * 25, h - 112, 12.5, 0, Math.PI); g.fill(); }
      }
      lettering(g, 'SHOPS · DINER · PARTS', w / 2, 92, { size: 46, maxW: w - 40, block: TONE.navyDeep, depth: 4 });
    } else {
      lettering(g, 'PARDON OUR', w / 2, 108, { size: 66, maxW: w - 60, block: TONE.navyDeep, depth: 5 }); lettering(g, 'DUST!', w / 2, 190, { size: 92, fill: TONE.mustard, block: TONE.coral, depth: 6 });
      g.strokeStyle = css(TONE.paint); g.lineWidth = 20; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(166, 284); g.lineTo(338, 284); g.moveTo(306, 256); g.lineTo(342, 284); g.lineTo(306, 312); g.stroke();
    }
  });
}
let hoardN = 0;
export function createHoardingPanel() {
  const group = prop('hoarding', (k) => {
    k.box(3.0, 2.24, 0.055, WL, 0, 0.05, -0.034, { r: 0.012, open: 'y' }); k.box(3.02, 0.1, 0.13, TONE.coral, 0, 2.24, -0.055, { r: 0.03, fade: 0 });
    for (const x of [-1.4, 1.4]) { k.box(0.1, 2.24, 0.09, W, x, 0, -0.115, { r: 0.015, open: 'yY' }); k.box(0.09, 1.75, 0.08, W, x, 0.05, -0.95, { r: 0.012, open: 'yY', rx: 0.5 }); k.box(0.09, 0.09, 1.0, W, x, 0, -0.6, { r: 0.012, open: 'y' }); k.box(0.5, 0.2, 0.34, 0xc9b48e, x, 0.02, -1.05, { r: 0.08, open: 'y' }); }
  }, (k) => { k.box(2.96, 2.2, 0.03, DARK, 0, 0.06, -0.034, plain); for (const x of [-1.4, 1.4]) k.box(0.05, 1.7, 0.04, DARK, x, 0.06, -0.95, { r: 0, open: 'yY', rx: 0.5 }); });
  const f = face(hoardTex(hoardN++ % 3), 2.92, 2.12, { lit: true }); f.position.set(0, 1.15, 0.003); f.receiveShadow = true; group.add(f);
  return group;
}

// ------------------------------------------------------------------ boom gate (origin = road centre, the boom spans x)
const lampRed = new THREE.MeshBasicMaterial({ color: 0xff4a3a }), lampGreen = new THREE.MeshBasicMaterial({ color: 0x6dff8a });
export function createBoomGate() {
  const group = prop('boom-gate', (k) => {
    k.box(0.72, 0.12, 0.7, TONE.concrete, -2.5, 0, 0, { r: 0.04, open: 'y' }); k.box(0.5, 1.02, 0.5, [TONE.creamDeep, TONE.cream], -2.5, 0.1, 0, { r: 0.07, open: 'yY', fade: 0.12 });
    k.box(0.53, 0.16, 0.53, TONE.coral, -2.5, 0.42, 0, { r: 0.05, open: 'yY', fade: 0 }); k.box(0.56, 0.12, 0.56, TONE.navy, -2.5, 1.1, 0, { r: 0.045, fade: 0 }); k.cyl(0.09, 0.1, 0.05, TONE.navyDeep, -2.5, 1.21, 0, { seg: 10, r: 0 });
    k.drum(0.14, 0.12, TONE.navy, -2.3, 1.0, 0.23, { axis: 'z', seg: 12 }); k.drum(0.05, 0.03, TONE.steel, -2.3, 1.0, 0.3, { axis: 'z', seg: 8, r: 0 });
    // the rest on the other side
    k.box(0.42, 0.1, 0.42, TONE.concrete, 2.45, 0, 0.1, { r: 0.035, open: 'y' }); k.cyl(0.05, 0.05, 0.83, TONE.steelDark, 2.45, 0.08, 0.18, { seg: 7, r: 0 }); for (const s of [-1, 1]) k.box(0.07, 0.17, 0.035, TONE.steelDark, 2.45, 0.9, 0.18 + s * 0.085, { r: 0.01, open: 'y' });
    k.box(0.07, 0.04, 0.2, TONE.steelDark, 2.45, 0.88, 0.18, { r: 0, fade: 0 });
  }, (k) => { k.box(0.44, 1.06, 0.44, DARK, -2.5, 0.1, 0, { r: 0, open: 'y' }); k.box(0.06, 0.8, 0.06, DARK, 2.45, 0.08, 0.18, { r: 0, open: 'yY' }); });
  const boom = new THREE.Group(); boom.position.set(-2.3, 1.0, 0);
  boom.add(solid(shape('boom-arm', (k) => {
    const L = 4.85, n = 9; k.at(0.1, 0, 0.18, 0, () => { for (let i = 0; i < n; i++) k.lathe(i === n - 1 ? [[0.062, i * (L / n)], [0.062, L, 0.03], [0, L]] : [[0.062, i * (L / n)], [0.062, (i + 1) * (L / n)]], i % 2 ? 0xe04a40 : TONE.paint, 0, 0, 0, { seg: 8, fade: 0 }); }, 1, 0, -Math.PI / 2);
    k.box(0.42, 0.2, 0.13, TONE.iron, -0.28, -0.1, 0.18, { r: 0.035, fade: 0 });
  })));
  const lamp = new THREE.Mesh(shape('boom-lamp', (k) => k.ball(0.085, 0.085, 0.085, 0xffffff, 0, 0, 0, { detail: 0, fade: 0 })), lampRed); lamp.position.set(-2.5, 1.3, 0);
  group.add(boom, lamp);
  function setOpen(k) { const v = Math.max(0, Math.min(1, k || 0)); boom.rotation.z = v * (Math.PI / 2 - 0.06); lamp.material = v > 0.95 ? lampGreen : lampRed; }
  setOpen(0);
  return { group, setOpen };
}

// ------------------------------------------------------------------ chain barrier: striped bollards, a red and white chain
export function createChainBarrier(len = 4) {
  len = Math.max(1, len); const n = Math.max(1, Math.round(len / 2.4)), id = len.toFixed(2);
  const group = prop('chain-posts|' + id, (k) => {
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + i * (len / n); k.lathe([[0.2, 0], [0.19, 0.06, 0.02], [0.075, 0.1, 0.02]], TONE.rubber, x, 0, 0, { seg: 10 });
      for (let q = 0; q < 3; q++) k.lathe([[0.068, 0.09 + q * 0.26], [0.068, 0.35 + q * 0.26]], q % 2 ? TONE.paint : 0xe04a40, x, 0, 0, { seg: 9, fade: 0 });
      k.lathe([[0.085, 0.85], [0.085, 0.9], [0.05, 0.94], [0, 0.945]], TONE.mustard, x, 0, 0, { seg: 9, fade: 0 });
    }
  }, (k) => { for (let i = 0; i <= n; i++) k.box(0.09, 0.88, 0.09, DARK, -len / 2 + i * (len / n), 0, 0, { r: 0, open: 'y' }); });
  const links = (sag) => solid(shape(`chain|${id}|${sag}`, (k) => {
    for (let i = 0; i < n; i++) {
      const x0 = -len / 2 + i * (len / n), span = len / n - 0.13, m = Math.max(4, Math.round(span / 0.15)), y = (u) => Math.max(0.03, 0.78 - sag * 4 * u * (1 - u));
      for (let q = 0; q < m; q++) { const u = (q + 0.5) / m, a = Math.atan2(y(u + 0.5 / m) - y(u - 0.5 / m), span / m); k.box(span / m + 0.03, q % 2 ? 0.045 : 0.075, q % 2 ? 0.075 : 0.045, q % 4 < 2 ? 0xe04a40 : TONE.paint, x0 + 0.065 + u * span, y(u) - 0.02, 0, { r: 0, fade: 0, rz: a }); }
    }
  }));
  const chain = links(0.2), down = links(0.78); down.visible = false; group.add(chain, down);
  /** group.userData.setDown(true) drops the chain to the ground. */
  group.userData.setDown = (on) => { chain.visible = !on; down.visible = !!on; };
  return group;
}

// ------------------------------------------------------------------ paint on the ground: parking bay, tow drop
/** Parking bay 2.0 x 3.6 along the vehicle, nose towards +z: blue field, white line, a big P read from the camera. */
export function createParkingBay() {
  const tex = canvasTex('paint|bay', 320, 576, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = css(0x5a8fc8); roundRect(g, 4, 4, w - 8, h - 8, 34); g.fill();
    g.strokeStyle = css(TONE.paint); g.lineWidth = 15; roundRect(g, 18, 18, w - 36, h - 36, 24); g.stroke();
    g.fillStyle = css(TONE.paint); g.font = `700 270px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', w / 2 + 6, h * 0.53);
  }), group = new THREE.Group(), d = decal(tex, 2.0, 3.6, 0.022);
  d.receiveShadow = true; group.add(d); return group;
}
/** Tow drop-off ring, r 1.5. */
export function createDropRing() {
  const tex = canvasTex('paint|drop', 512, 512, (g, w) => {
    const c = w / 2, u = w / 3.2; g.clearRect(0, 0, w, w); g.lineCap = 'butt';
    g.fillStyle = 'rgba(246,196,83,.16)'; g.beginPath(); g.arc(c, c, 1.42 * u, 0, 7); g.fill();
    g.lineWidth = 0.17 * u; for (let i = 0; i < 20; i++) { g.strokeStyle = css(i % 2 ? TONE.mustard : TONE.navyDeep); g.beginPath(); g.arc(c, c, 1.5 * u, (i / 20) * 6.2832, ((i + 1) / 20) * 6.2832 + 0.004); g.stroke(); }
    g.strokeStyle = css(TONE.paint); g.lineWidth = 0.055 * u; g.beginPath(); g.arc(c, c, 1.24 * u, 0, 7); g.stroke();
    // the hook and its name
    g.strokeStyle = css(TONE.mustard); g.lineCap = 'round'; g.lineWidth = 27; g.beginPath(); g.arc(c, c - 96, 24, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(c, c - 70); g.lineTo(c, c + 4); g.arc(c - 34, c + 4, 34, 0, Math.PI * 0.92); g.stroke();
    lettering(g, 'TOW DROP', c, c + 104, { size: 62, maxW: 290, fill: TONE.paint, block: TONE.navySoft, depth: 4, shine: false });
  }), group = new THREE.Group(), d = decal(tex, 3.2, 3.2, 0.022);
  d.receiveShadow = true; group.add(d); return group;
}

// ------------------------------------------------------------------ golden wrench (collectible)
const goldMat = new THREE.MeshLambertMaterial({ color: 0xf6c94e, emissive: 0x7a5200 }), glintMat = new THREE.MeshBasicMaterial({ color: 0xfffbe6, side: THREE.DoubleSide });
export const GOLD_WRENCH = { length: 0.86, thick: 0.1 };
const star = (k) => { const q = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 0.05 : 0.3; q.push([Math.cos(a) * r, Math.sin(a) * r]); } k.extrude(q, 0.004, 0xffffff, 0, 0, 0, { bevel: 0, fade: 0, back: true }); };
/** Gold catches the light: a star for 0.6 s that always faces the camera. at(parent, x, y, z) puts it there, flash() begins one. */
export function createGlint() {
  const m = new THREE.Mesh(shape('glint', star), glintMat); m.visible = false; let t = -1;
  return {
    get on() { return t >= 0; }, flash() { if (t < 0) t = 0; },
    at(parent, x, y, z) { if (m.parent !== parent) parent.add(m); m.position.set(x, y, z); },
    update(dt, size = 1) { if (t < 0) return; t += dt / 0.6; if (t >= 1) { t = -1; m.visible = false; return; } m.visible = true; m.scale.setScalar(size * Math.sin(t * Math.PI) + 0.01); m.rotation.set(-1.03, 0, 0.5 * t); },
    dispose() { m.removeFromParent(); },
  };
}
/** It lies on its underside (y = 0, the middle at the origin), the upper jaw towards +z. Somebody left it there: it does not float and does not turn. rest(place) puts it onto a
 *  place { x, y, z, yaw, lean }: yaw = where that jaw points, lean = how far it stands up on the other end. glint(): the light catches it. */
export function createGoldenWrench() {
  const group = new THREE.Group(), { length: L, thick: T } = GOLD_WRENCH, spark = createGlint(), _v = new THREE.Vector3(); group.name = 'golden-wrench';
  const mesh = crowd(new THREE.Mesh(shape('gold-wrench', (k) => k.extrude(wrenchPts(L, 0.112), T, 0xffffff, 0, 0, 0, { bevel: 0.02, back: true, fade: 0 })), goldMat)); mesh.castShadow = true;
  const lie = new THREE.Group(); lie.rotation.x = Math.PI / 2; lie.position.y = T; lie.add(mesh); group.add(lie); group.rotation.order = 'YXZ';
  return {
    group, mesh, glint: spark.flash, get glinting() { return spark.on; },
    rest({ x, y = 0, z, yaw = 0, lean = 0 }) { group.position.set(x, y, z); group.rotation.set(-lean, yaw, 0); return this; },
    update(dt = 0.016) { if (!spark.on || !group.parent) return; _v.set(0, T, L * 0.34).applyMatrix4(group.matrix); spark.at(group.parent, _v.x, _v.y + 0.12, _v.z + 0.07); spark.update(dt); },
    dispose() { spark.dispose(); group.removeFromParent(); },
  };
}

// ------------------------------------------------------------------ tip tray, coins, safe
const anchored = (group, x, y, z) => { const a = new THREE.Object3D(); a.position.set(x, y, z); group.add(a); group.userData.anchor = a; return group; };
/** Brass tray on a small pedestal; tips pile up on group.userData.anchor (y 0.86). */
export const createTipTray = () => anchored(prop('tip-tray', (k) => {
  k.box(0.5, 0.07, 0.4, darker(W, 0.3), 0, 0, 0, { r: 0.025, open: 'y' }); k.box(0.34, 0.7, 0.26, [darker(W, 0.2), W], 0, 0.06, 0, { r: 0.035, open: 'yY', fade: 0 }); k.box(0.62, 0.06, 0.48, darker(W, 0.2), 0, 0.755, 0, { r: 0.022, fade: 0 });
  k.box(0.56, 0.03, 0.42, GOLD, 0, 0.83, 0, { r: 0, open: 'y', fade: 0 }); k.mould([[-0.28, 0.21], [0.28, 0.21], [0.28, -0.21], [-0.28, -0.21]], [[-0.012, 0, 0], [0.018, 0, 0], [0.026, 0.05, 0.01], [-0.002, 0.05, 0.01]], GOLD_L, 0, 0.828, 0, { shut: true, closed: true });
  k.lathe([[0.07, 0], [0.085, 0.03], [0.085, 0.17, 0.02], [0.06, 0.2], [0.05, 0.2], [0.05, 0.17], [0, 0.17]], 0xcfeaf2, 0.19, 0.862, -0.12, { seg: 9, fade: 0, colors: (y, r) => (r < 0.052 ? GOLD_D : y < 0.09 ? GOLD : 0xd8eef5) });
  k.at(-0.12, 0.862, -0.17, 0, () => { k.box(0.27, 0.15, 0.02, TONE.paint, 0, 0, 0, { r: 0, fade: 0 }); k.box(0.19, 0.045, 0.006, TONE.coral, 0, 0.055, 0.0135, { r: 0, open: 'z', fade: 0 }); }, 1, -0.35);
}, (k) => { k.box(0.3, 0.72, 0.22, DARK, 0, 0, 0, { r: 0, open: 'y' }); k.box(0.58, 0.04, 0.44, DARK, 0, 0.765, 0, plain); }), 0, 0.86, 0.04);
/** Little piles of gold coins, stacks like a bundle of notes (height 0.09). */
export const createCoinStack = () => solid(shape('coins', (k) => {
  for (const [x, z, h] of [[-0.09, -0.05, 0.088], [0.08, -0.06, 0.066], [0, 0.08, 0.09], [-0.125, 0.095, 0.044]]) {
    const n = Math.max(1, Math.round(h / 0.03)), p = []; for (let i = 0; i < n; i++) p.push([0.076, (i * h) / n], [0.068, ((i + 0.86) * h) / n]);
    p[p.length - 1] = [0.076, h, 0.012]; k.lathe([...p, [0, h]], GOLD, x, 0, z, { seg: 9, fade: 0, colors: (y, r) => (r < 0.07 && y < h * 0.98 && r > 0.05 ? GOLD_D : y > h * 0.97 ? GOLD_L : GOLD) });
  }
}));
/** Garage safe; the notes pile up on group.userData.anchor (y 1.14). */
export const createSafe = () => anchored(prop('safe', (k) => {
  const S = 0x44665c, D = darker(S, 0.32);
  k.box(0.9, 0.1, 0.76, TONE.iron, 0, 0, 0, { r: 0.02, open: 'y' }); k.box(0.86, 1.05, 0.72, [D, S], 0, 0.09, 0, { r: 0.06, open: 'y', fade: 0 });
  k.box(0.72, 0.84, 0.035, D, 0, 0.17, 0.362, { r: 0.012, open: 'z', fade: 0 }); k.box(0.66, 0.78, 0.04, [darker(S, 0.1), lighter(S, 0.08)], 0, 0.2, 0.386, { r: 0.018, open: 'z', fade: 0 });
  for (const y of [0.3, 0.8]) k.box(0.055, 0.15, 0.05, TONE.steel, -0.37, y, 0.385, { r: 0, fade: 0 });
  k.at(-0.06, 0.72, 0.41, 0, () => { k.drum(0.12, 0.05, 0xdfe5e8, 0, 0, 0, { axis: 'z', seg: 12, r: 0 }); k.drum(0.06, 0.05, TONE.navyDeep, 0, 0, 0.035, { axis: 'z', seg: 8, r: 0 }); k.box(0.022, 0.05, 0.012, TONE.coral, 0, 0.062, 0.027, { r: 0, open: 'z', fade: 0 }); });
  k.at(0.17, 0.45, 0.44, 0.0, () => { for (let i = 0; i < 3; i++) k.at(0, 0, 0, 0, () => { k.box(0.034, 0.26, 0.026, 0xdfe5e8, 0, -0.13, 0, { r: 0, open: 'z', fade: 0 }); for (const s of [-1, 1]) k.box(0.056, 0.056, 0.05, GOLD, 0, s * 0.13 - 0.028, 0.002, { r: 0, open: 'z', fade: 0 }); }, 1, 0, (i * Math.PI) / 3 + 0.2); k.drum(0.052, 0.05, GOLD, 0, 0, 0.012, { axis: 'z', seg: 9, r: 0.012 }); });
  k.box(0.32, 0.07, 0.014, GOLD, 0, 1.0, 0.362, { r: 0.005, open: 'z', fade: 0 });
}, (k) => k.box(0.8, 1.08, 0.66, DARK, 0, 0.02, 0, { r: 0, open: 'y' }), { h: 0.8 }), 0, 1.14, 0);

// ------------------------------------------------------------------ crew table and benches
/** Break table 1.2 x 0.7 with a bench on each long side. Seats: group.userData.seats (local, sitting, facing the table). */
export function createCrewTable() {
  const group = prop('crew-table', (k) => {
    for (let i = 0; i < 3; i++) k.box(1.22, 0.055, 0.225, i === 1 ? darker(WL, 0.07) : WL, 0, 0.715, (i - 1) * 0.243, { r: 0.018, fade: 0 });
    for (const s of [-1, 1]) {
      k.box(0.07, 0.68, 0.09, TONE.iron, s * 0.42, 0.03, 0, { r: 0, open: 'yY' }); k.box(0.07, 0.05, 1.42, TONE.iron, s * 0.42, 0, 0, { r: 0, open: 'y' });
      for (const z of [-1, 1]) k.box(0.06, 0.39, 0.06, TONE.iron, s * 0.42, 0.03, z * 0.62, { r: 0, open: 'yY' });
    }
    for (const z of [-1, 1]) k.box(1.22, 0.06, 0.3, [TONE.tealDeep, TONE.teal], 0, 0.41, z * 0.62, { r: 0.024, fade: 0 });
    // lunch: thermos, mugs, a radio, an open tin with a sandwich
    k.lathe([[0.062, 0], [0.062, 0.21, 0.015], [0.045, 0.24], [0.05, 0.3, 0.012], [0, 0.3]], TONE.coral, -0.44, 0.77, -0.14, { seg: 7, fade: 0, colors: (y) => (y > 0.235 ? 0xdfe5e8 : TONE.coral) });
    for (const [x, z, c] of [[-0.2, 0.2, TONE.paint], [0.12, -0.22, TONE.mustard], [0.42, 0.18, TONE.paint]]) { k.lathe([[0.045, 0], [0.054, 0.1], [0.04, 0.1]], c, x, 0.77, z, { seg: 7, fade: 0 }); k.lathe([[0.042, 0.095], [0, 0.095]], 0x7a4f32, x, 0.77, z, { seg: 7, fade: 0 }); }
    k.box(0.32, 0.18, 0.12, TONE.navy, 0.38, 0.77, -0.2, { r: 0.035, open: 'y', fade: 0 }); k.drum(0.055, 0.016, TONE.steel, 0.31, 0.86, -0.135, { axis: 'z', seg: 9, r: 0 }); k.box(0.1, 0.05, 0.012, TONE.mustard, 0.45, 0.85, -0.137, { r: 0, open: 'z', fade: 0 });
    k.box(0.3, 0.07, 0.2, TONE.coralDeep, 0.02, 0.77, 0.05, { r: 0.02, open: 'y', fade: 0 }); k.box(0.25, 0.012, 0.15, darker(TONE.coralDeep, 0.4), 0.02, 0.835, 0.05, { r: 0, open: 'y', fade: 0 }); k.box(0.12, 0.05, 0.1, 0xeec27c, -0.03, 0.83, 0.05, { r: 0.015, open: 'y', ry: 0.3, fade: 0 });
  }, (k) => { k.box(1.18, 0.04, 0.68, DARK, 0, 0.722, 0, plain); for (const z of [-1, 1]) k.box(1.18, 0.045, 0.26, DARK, 0, 0.417, z * 0.62, plain); });
  group.userData.seats = [{ x: -0.3, z: 0.62, yaw: Math.PI }, { x: 0.3, z: 0.62, yaw: Math.PI }, { x: -0.3, z: -0.62, yaw: 0 }, { x: 0.3, z: -0.62, yaw: 0 }];
  return group;
}

// ------------------------------------------------------------------ bus stop, faces +z = the road
const AD = [0, 0, 256, 484], RND = [256, 0, 256, 256], TT = [256, 256, 256, 184];        // cells of the one picture
const busTex = () => canvasTex('busstop', 512, 488, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(...AD); g.clip(); const sky = g.createLinearGradient(0, 0, 0, 480); sky.addColorStop(0, css(TONE.teal)); sky.addColorStop(1, css(lighter(TONE.teal, 0.3))); g.fillStyle = sky; g.fillRect(...AD);
  lettering(g, 'VISIT THE', 128, 56, { size: 44, maxW: 210, block: TONE.tealDeep, depth: 3 }); lettering(g, 'HARBOR', 128, 112, { size: 62, maxW: 216, fill: TONE.mustard, block: TONE.tealDeep, depth: 4 });
  g.fillStyle = css(TONE.mustard); g.beginPath(); g.arc(128, 268, 78, 0, 7); g.fill(); g.fillStyle = css(0x2f6f8f); g.fillRect(0, 336, 256, 150); g.fillStyle = css(0x4f9bb8); for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(i * 52 + 10, 340, 28, 0, Math.PI); g.fill(); }
  g.fillStyle = css(TONE.paint); roundRect(g, 74, 262, 104, 34, 8); g.fill(); g.fillStyle = css(TONE.coral); g.beginPath(); g.moveTo(40, 296); g.lineTo(218, 296); g.quadraticCurveTo(212, 346, 184, 346); g.lineTo(76, 346); g.quadraticCurveTo(46, 340, 40, 296); g.fill(); roundRect(g, 112, 226, 28, 38, 6); g.fill();
  lettering(g, 'ferry daily', 128, 432, { size: 42, block: TONE.navyDeep, depth: 3 }); g.restore();
  const c = (r, f) => { g.fillStyle = css(f); g.beginPath(); g.arc(384, 128, r, 0, 7); g.fill(); }; c(124, TONE.paint); c(106, TONE.teal);
  g.fillStyle = css(TONE.paint); roundRect(g, 324, 66, 120, 84, 16); g.fill(); g.fillStyle = css(TONE.navy); for (const x of [336, 388]) { roundRect(g, x, 80, 44, 32, 6); g.fill(); } c(0, 0); for (const x of [352, 416]) { g.fillStyle = css(TONE.navy); g.beginPath(); g.arc(x, 152, 15, 0, 7); g.fill(); }
  g.fillStyle = css(TONE.paint); g.font = `700 42px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BUS', 384, 196);
  g.fillStyle = css(TONE.paint); g.fillRect(...TT); g.fillStyle = css(TONE.navy); g.fillRect(256, 256, 256, 44); g.fillStyle = css(TONE.navySoft); for (let i = 0; i < 4; i++) { roundRect(g, 280, 318 + i * 30, i % 2 ? 150 : 200, 13, 6); g.fill(); }
});
let busFaces = null;
function busSigns() {
  if (!busFaces) {
    const quad = (cell, w, h, x, y, z, ry) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, (cell[0] + uv.getX(i) * cell[2]) / 512, 1 - (cell[1] + (1 - uv.getY(i)) * cell[3]) / 488); return g.rotateY(ry).translate(x, y, z); };
    const list = [quad(AD, 0.74, 1.4, 1.385, 1.05, -0.07, -Math.PI / 2), quad(AD, 0.74, 1.4, 1.515, 1.05, -0.07, Math.PI / 2), quad(RND, 0.62, 0.62, -1.85, 2.42, -0.292, 0), quad(TT, 0.46, 0.33, -1.85, 1.78, -0.298, 0)];
    const p = [], n = [], u = [], ix = []; list.forEach((g, q) => { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...g.attributes.uv.array); ix.push(...[...g.index.array].map((i) => i + q * 4)); g.dispose(); });
    busFaces = new THREE.BufferGeometry(); busFaces.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); busFaces.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); busFaces.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); busFaces.setIndex(ix);
  }
  const m = new THREE.Mesh(busFaces, busMat ??= new THREE.MeshLambertMaterial({ map: busTex(), alphaTest: 0.5 })); m.receiveShadow = true; return m;
}
let busMat = null;
const pane = (key, mat, draw) => { const m = new THREE.Mesh(shape(key, draw), mat); m.renderOrder = 3; return m; };
export function createBusStop() {
  const group = prop('bus-stop', (k) => {
    const F = TONE.navy;
    for (const x of [-1.45, 1.45]) for (const z of [-0.55, 0.4]) k.box(0.08, 2.33, 0.08, F, x, 0, z, { r: 0, open: 'yY' });
    // roof: a rounded frame with two bars, the glass in it is a pane of its own; coral edge towards the road
    k.mould([[-1.48, 0.5], [1.48, 0.5], [1.48, -0.64], [-1.48, -0.64]], [[-0.04, 0, 0], [0.06, 0, 0.02], [0.06, 0.1, 0.03], [-0.04, 0.1, 0.02]], F, 0, 2.32, 0, { shut: true, closed: true });
    for (const x of [-0.5, 0.5]) k.box(0.07, 0.08, 1.1, F, x, 2.33, -0.07, { r: 0, open: 'zZ' }); k.box(3.0, 0.11, 0.05, TONE.teal, 0, 2.3, 0.585, { r: 0.02, fade: 0 });
    for (const y of [0.1, 2.05]) k.box(2.84, 0.06, 0.06, F, 0, y, -0.55, { r: 0, open: 'xX' });
    // bench
    for (let i = 0; i < 2; i++) k.box(2.0, 0.055, 0.17, i ? WL : darker(WL, 0.07), 0, 0.45, -0.39 + i * 0.19, { r: 0.018, fade: 0 }); k.box(2.0, 0.22, 0.05, WL, 0, 0.62, -0.475, { r: 0.018, fade: 0 }); for (const x of [-0.8, 0.8]) k.box(0.07, 0.45, 0.32, TONE.iron, x, 0, -0.3, { r: 0, open: 'yY' });
    k.box(0.12, 1.6, 0.9, F, 1.45, 0.25, -0.07, { r: 0.03, open: 'y' });
    // bin and sign pole
    k.lathe([[0.16, 0], [0.18, 0.52], [0.2, 0.53], [0.2, 0.6], [0.15, 0.6], [0.14, 0.5]], TONE.teal, -1.85, 0, 0.35, { seg: 9, fade: 0.2, colors: (y) => (y > 0.525 ? TONE.navy : TONE.teal) }); k.lathe([[0.145, 0.5], [0, 0.5]], 0x1f2a33, -1.85, 0, 0.35, { seg: 9, fade: 0 }); k.cyl(0.04, 0.045, 2.5, TONE.steelDark, -1.85, 0, -0.36, { seg: 7, r: 0 });
    k.drum(0.33, 0.05, TONE.navy, -1.85, 2.42, -0.33, { axis: 'z', seg: 14, r: 0 }); k.box(0.52, 0.39, 0.04, TONE.navy, -1.85, 1.585, -0.325, { r: 0, fade: 0 });
  }, (k) => {
    for (const x of [-1.45, 1.45]) for (const z of [-0.55, 0.4]) k.box(0.06, 2.3, 0.06, DARK, x, 0, z, { r: 0, open: 'yY' }); for (const z of [-0.65, 0.51]) k.box(3.0, 0.07, 0.07, DARK, 0, 2.335, z, plain); for (const x of [-1.49, -0.5, 0.5, 1.49]) k.box(0.05, 0.05, 1.1, DARK, x, 2.345, -0.07, plain);
    k.box(1.9, 0.04, 0.3, DARK, 0, 0.455, -0.3, plain); k.box(0.08, 1.5, 0.8, DARK, 1.45, 0.3, -0.07, plain); castPole(k); k.cyl(0.16, 0.16, 0.5, DARK, -1.85, 0.02, 0.35, { seg: 7, r: 0 });
  });
  group.add(pane('bus-glass', glassMat, (k) => { k.box(2.8, 1.88, 0.02, 0xffffff, 0, 0.16, -0.55, plain); k.box(0.02, 1.88, 0.84, 0xffffff, -1.45, 0.16, -0.07, plain); }), pane('bus-roof', glassTintMat, (k) => k.box(2.86, 0.02, 1.06, 0xffffff, 0, 2.36, -0.07, plain)), busSigns());
  return group;
}
const castPole = (k) => { k.box(0.05, 2.4, 0.05, DARK, -1.85, 0, -0.36, { r: 0, open: 'yY' }); k.drum(0.3, 0.03, DARK, -1.85, 2.42, -0.33, { axis: 'z', seg: 10, r: 0 }); };
