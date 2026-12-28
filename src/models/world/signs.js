// Drawn faces: one canvas for many signs, posters, clocks and ground lettering, so all of them cost one or two draw calls.
//   const sheet = new SignSheet(1024, 1024);
//   sheet.cell('open', 256, 128, (g, w, h) => { ... canvas 2D, origin top left ... });
//   sheet.face('open', 1.2, 0.6, matrixOrSculpt, x, y, z);   // upright, centre at x, y, z, facing +z of the frame
//   sheet.floor('name', 3, 0.75, x, y, z, ry);               // painted on the ground (keeps the canvas transparent)
//   sheet.build(parent);
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { css, darker, TONE } from './color.js';

export const FONT = '"Fredoka", "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
const PAD = 4;

export class SignSheet {
  constructor(w = 1024, h = 1024) {
    this.canvas = document.createElement('canvas'); this.canvas.width = w; this.canvas.height = h;
    this.g = this.canvas.getContext('2d'); this.w = w; this.h = h;
    this.cells = new Map(); this.rows = []; this.up = []; this.low = [];      // rows: { x (next free), y, h }
  }
  /** Reserve w x h pixels and draw into them (clipped). A cell goes into the first row that has room for it. */
  cell(name, w, h, draw) {
    if (this.cells.has(name)) return this;
    let row = this.rows.find((r, i) => r.x + w <= this.w && (h <= r.h || (i === this.rows.length - 1 && r.y + h <= this.h)));
    if (!row) { const last = this.rows[this.rows.length - 1]; this.rows.push(row = { x: 0, y: last ? last.y + last.h + PAD : 0, h: 0 }); }
    if (row.y + h > this.h || w > this.w) throw new Error(`SignSheet is full at "${name}"`);
    const { g } = this, { x, y } = row;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore();
    this.cells.set(name, [x, y, w, h]); row.x += w + PAD; row.h = Math.max(row.h, h);
    return this;
  }
  _quad(name, w, h, bright) {
    const c = this.cells.get(name), geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (c[0] + uv.getX(i) * c[2]) / this.w, 1 - (c[1] + (1 - uv.getY(i)) * c[3]) / this.h);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(bright), 3));
    return geo;
  }
  /** Upright face in the current frame of a Sculpt (or a Matrix4). bright > 1 lifts it out of the shade. */
  face(name, w, h, frame, x = 0, y = 0, z = 0, { bright = 1, rz = 0 } = {}) {
    const g = this._quad(name, w, h, bright);
    if (rz) g.rotateZ(rz);
    this.up.push(g.translate(x, y, z).applyMatrix4(frame.mat ?? frame));
    return this;
  }
  /** Lying on the ground at height y, readable from the camera (its bottom towards +z), turned by ry. */
  floor(name, w, h, x, y, z, ry = 0) { this.low.push(this._quad(name, w, h, 1).rotateX(-Math.PI / 2).rotateY(ry).translate(x, y, z)); return this; }
  build(parent) {
    const tex = new THREE.CanvasTexture(this.canvas);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const add = (list, opts, order) => {
      if (!list.length) return;
      const m = new THREE.Mesh(mergeGeometries(list, false), new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, ...opts }));
      m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = order; parent.add(m);
      for (const g of list) g.dispose();
    };
    add(this.up, { alphaTest: 0.5 }, 0);                       // cells left transparent are cut out: round signs
    add(this.low, { transparent: true, depthWrite: false }, 1);
    this.up = []; this.low = [];
    return tex;
  }
}

// ------------------------------------------------------------------ lettering and small drawings
export function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
/** Biggest font size (up to `size`) at which the text fits into maxW. */
export function fitFont(g, text, size, maxW, weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`;
  const w = g.measureText(text).width;
  if (w > maxW) { size = Math.floor((size * maxW) / w); g.font = `${weight} ${size}px ${FONT}`; }
  return size;
}
/** Sign-painter letters: a block shadow drawn in steps, an outline, the face with a lighter upper half. */
export function lettering(g, text, x, y, { size = 80, maxW = 1e4, fill = TONE.cream, block = TONE.coral, depth = 8, line = null, lineW = 6, shine = true, align = 'center', dx = 0.7, dy = 1, spacing = 0 } = {}) {
  g.save();
  if (spacing && 'letterSpacing' in g) g.letterSpacing = spacing + 'px';
  size = fitFont(g, text, size, maxW);
  g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (line !== null) { g.strokeStyle = css(line); g.lineWidth = lineW * 2; for (let i = depth; i >= 0; i--) g.strokeText(text, x + i * dx, y + i * dy); }
  if (block !== null) { g.fillStyle = css(darker(block, 0.12)); for (let i = depth; i > 0; i--) { if (i === Math.ceil(depth / 2)) g.fillStyle = css(block); g.fillText(text, x + i * dx, y + i * dy); } }
  g.fillStyle = css(fill); g.fillText(text, x, y);
  if (shine) { g.beginPath(); g.rect(x - 5000, y - size, 10000, size * 0.98); g.clip(); g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.fillText(text, x, y); }
  g.restore();
  return size;
}
/** Spanner drawn in a box: centre, length, angle. */
export function drawWrench(g, x, y, len, a, fill, cut = null) {
  const w = len * 0.13, r = len * 0.17;
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = css(fill);
  roundRect(g, -w / 2, -len / 2 + r, w, len - r * 2, w * 0.3); g.fill();
  for (const s of [-1, 1]) {
    g.save(); g.scale(1, s); g.translate(0, len / 2 - r); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    if (cut !== null) { g.fillStyle = css(cut); g.beginPath(); g.moveTo(-r * 0.42, r * 1.2); g.lineTo(-r * 0.42, r * 0.1); g.quadraticCurveTo(0, -r * 0.4, r * 0.42, r * 0.1); g.lineTo(r * 0.42, r * 1.2); g.fill(); }
    g.restore();
  }
  g.restore();
}
export function drawTyre(g, x, y, r, { rubber = 0x2b2f36, rim = TONE.steel, hub = 0x2b2f36, spokes = 5 } = {}) {
  const c = (q, f) => { g.fillStyle = css(f); g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  c(r, rubber); c(r * 0.93, darker(0x565d68, 0)); c(r * 0.8, rubber); c(r * 0.6, rim); c(r * 0.5, darker(rim, 0.3));
  g.strokeStyle = css(rim); g.lineWidth = r * 0.15; g.lineCap = 'round';
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); g.stroke(); }
  c(r * 0.17, hub);
}
export function drawDrop(g, x, y, s, fill, shine = null) {
  g.fillStyle = css(fill); g.beginPath(); g.moveTo(x, y - s); g.bezierCurveTo(x + s * 0.18, y - s * 0.5, x + s * 0.62, y - s * 0.12, x + s * 0.62, y + s * 0.32);
  g.arc(x, y + s * 0.32, s * 0.62, 0, Math.PI); g.bezierCurveTo(x - s * 0.62, y - s * 0.12, x - s * 0.18, y - s * 0.5, x, y - s); g.fill();
  if (shine !== null) { g.strokeStyle = css(shine); g.lineWidth = s * 0.12; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + s * 0.32, s * 0.4, Math.PI * 0.62, Math.PI * 0.95); g.stroke(); }
}
