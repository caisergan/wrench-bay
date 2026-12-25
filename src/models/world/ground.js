// Ground. Two ways to make it, both calm and at real scale:
//  1. `floorSheet`: ONE painted canvas for a whole floor (hall, forecourt, plaza): slabs, soft wear, baked shade along the
//     walls, lines and lettering in one texture and one draw call. Nothing can flicker, everything is anti-aliased.
//     Its context works in world metres: x right, z down the screen.
//  2. `groundMat(kind)`: a tiling material for long surfaces (streets, lawns). It takes its texture position from the world,
//     so build the area with a Sculpt (`sheet` with nx / nz, or `flat`) and let shade.js (`drift`, `corner`, `contact`)
//     vary the tone: neighbouring pieces join without a seam and the repeat is not visible.
import * as THREE from 'three';
import { mulberry32 } from '../voxel.js';
import { css, mix, darker, lighter, TONE } from './color.js';
import { FONT, roundRect } from './signs.js';

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** Fine even grain, used by every ground: a 256 px tile. */
let grainTile = null;
function grain() {
  if (grainTile) return grainTile;
  const c = canvas(256, 256), g = c.getContext('2d'), rnd = mulberry32(77);
  for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(40,36,30,0.42)'; const s = rnd() < 0.85 ? 1 : 2; g.fillRect((rnd() * 256) | 0, (rnd() * 256) | 0, s, s); }
  return (grainTile = c);
}

// ------------------------------------------------------------------ painter: everything in metres
export class Painter {
  constructor(g, x0, z0, ppm, w, h) { Object.assign(this, { g, x0, z0, ppm, w, h }); g.setTransform(ppm, 0, 0, ppm, -x0 * ppm, -z0 * ppm); }
  fill(x0, x1, z0, z1, c, a = 1) { this.g.fillStyle = css(c, a); this.g.fillRect(x0, z0, x1 - x0, z1 - z0); }
  rr(x0, x1, z0, z1, r, c, a = 1) { this.g.fillStyle = css(c, a); roundRect(this.g, x0, z0, x1 - x0, z1 - z0, r); this.g.fill(); }
  /** Rounded frame line, `w` wide, centred on the given rectangle. */
  frame(x0, x1, z0, z1, r, w, c, a = 1, dash = null) { const g = this.g; g.save(); g.strokeStyle = css(c, a); g.lineWidth = w; if (dash) { g.setLineDash(dash); g.lineCap = 'round'; } roundRect(g, x0, z0, x1 - x0, z1 - z0, r); g.stroke(); g.restore(); }
  line(pts, w, c, a = 1, { dash = null, cap = 'round' } = {}) { const g = this.g; g.save(); g.strokeStyle = css(c, a); g.lineWidth = w; g.lineCap = cap; g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); g.restore(); }
  poly(pts, c, a = 1) { const g = this.g; g.fillStyle = css(c, a); g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); g.fill(); }
  /** Even grain over everything drawn so far. */
  grain(a = 0.08, scale = 1) { const g = this.g; g.save(); g.setTransform(scale, 0, 0, scale, 0, 0); g.globalAlpha = a; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, this.w / scale, this.h / scale); g.restore(); }
  /** Soft round spot: c may be lighter (light pool) or darker (what stands there). */
  spot(x, z, rx, rz, c, a) { const g = this.g; g.save(); g.translate(x, z); g.scale(1, rz / rx); const f = g.createRadialGradient(0, 0, 0, 0, 0, rx); f.addColorStop(0, css(c, a)); f.addColorStop(0.45, css(c, a * 0.62)); f.addColorStop(0.75, css(c, a * 0.2)); f.addColorStop(1, css(c, 0)); g.fillStyle = f; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }
  /** Shade along an edge: side 'n' 's' 'w' 'e' of the rectangle, reaching r metres in. */
  edge(side, x0, x1, z0, z1, r, a, c = 0x1c2a36) {
    const g = this.g, v = side === 'n' || side === 's', at = { n: z0, s: z1, w: x0, e: x1 }[side], to = { n: z0 + r, s: z1 - r, w: x0 + r, e: x1 - r }[side];
    const f = v ? g.createLinearGradient(0, at, 0, to) : g.createLinearGradient(at, 0, to, 0);
    f.addColorStop(0, css(c, a)); f.addColorStop(0.35, css(c, a * 0.45)); f.addColorStop(0.7, css(c, a * 0.12)); f.addColorStop(1, css(c, 0));
    g.fillStyle = f; if (v) g.fillRect(x0, Math.min(at, to), x1 - x0, r); else g.fillRect(Math.min(at, to), z0, r, z1 - z0);
  }
  /** Poured slabs w x d with soft joints; every slab its own quiet tone. */
  slabs(x0, x1, z0, z1, w, d, c, { vary = 0.35, joint = 0.035, jointA = 0.34, seed = 5, cloud = 0.05 } = {}) {
    const rnd = mulberry32(seed), g = this.g, a = darker(c, 0.1), b = lighter(c, 0.3);
    g.save(); g.beginPath(); g.rect(x0, z0, x1 - x0, z1 - z0); g.clip();
    this.fill(x0, x1, z0, z1, c);
    for (let x = x0; x < x1 - 0.01; x += w) for (let z = z0; z < z1 - 0.01; z += d) {
      this.fill(x, x + w, z, z + d, rnd() < 0.5 ? a : b, rnd() * vary);
      for (let i = 0; i < 2; i++) this.spot(x + rnd() * w, z + rnd() * d, 0.5 + rnd() * w * 0.5, 0.5 + rnd() * d * 0.4, rnd() < 0.5 ? darker(c, 0.5) : 0xffffff, cloud);
    }
    const j = (px, pz, jw, jd) => { this.fill(px, px + jw, pz, pz + jd, darker(c, 0.6), jointA); };
    for (let x = x0 + w; x < x1 - 0.01; x += w) { j(x - joint / 2, z0, joint, z1 - z0); this.fill(x + joint / 2, x + joint, z0, z1, 0xffffff, 0.22); }
    for (let z = z0 + d; z < z1 - 0.01; z += d) { j(x0, z - joint / 2, x1 - x0, joint); this.fill(x0, x1, z + joint / 2, z + joint, 0xffffff, 0.22); }
    g.restore();
  }
  /** Large pavers in running bond. */
  pavers(x0, x1, z0, z1, w, d, c, { vary = 0.4, gap = 0.035, bond = 0.5, seed = 6 } = {}) {
    const rnd = mulberry32(seed), g = this.g, a = darker(c, 0.16), b = lighter(c, 0.35);
    g.save(); g.beginPath(); g.rect(x0, z0, x1 - x0, z1 - z0); g.clip(); this.fill(x0, x1, z0, z1, darker(c, 0.26));
    let r = 0;
    for (let z = z0; z < z1; z += d, r++) for (let x = x0 - (r % 2) * bond * w; x < x1; x += w) this.rr(x + gap / 2, x + w - gap / 2, z + gap / 2, z + d - gap / 2, 0.03, mix(c, rnd() < 0.5 ? a : b, rnd() * vary * 2));
    g.restore();
  }
  /** Timber deck: boards along x. */
  boards(x0, x1, z0, z1, d, c, { vary = 0.5, gap = 0.03, len = 2.4, seed = 8 } = {}) {
    const rnd = mulberry32(seed), g = this.g;
    g.save(); g.beginPath(); g.rect(x0, z0, x1 - x0, z1 - z0); g.clip(); this.fill(x0, x1, z0, z1, darker(c, 0.55));
    for (let z = z0; z < z1 - 0.01; z += d) {
      for (let x = x0 - rnd() * len; x < x1; x += len) {
        const t = mix(c, rnd() < 0.5 ? darker(c, 0.3) : lighter(c, 0.25), rnd() * vary);
        this.rr(x + 0.012, x + len - 0.012, z + gap / 2, z + d - gap / 2, 0.02, t); this.fill(x + 0.02, x + len - 0.02, z + gap / 2, z + gap / 2 + 0.03, 0xffffff, 0.13);
        for (let i = 0; i < 2; i++) this.fill(x + rnd() * len, x + rnd() * len, z + d * (0.3 + rnd() * 0.5), z + d * (0.3 + rnd() * 0.5) + 0.015, darker(c, 0.5), 0.16);
      }
    }
    g.restore();
  }
  /** Diagonal warning stripes. */
  hazard(x0, x1, z0, z1, { step = 0.7, c1 = TONE.mustard, c2 = 0x2b3640, skew = null } = {}) {
    const g = this.g, s = skew ?? z1 - z0;
    g.save(); g.beginPath(); g.rect(x0, z0, x1 - x0, z1 - z0); g.clip(); this.fill(x0, x1, z0, z1, c1);
    for (let x = x0 - s - step; x < x1 + step; x += step) this.poly([[x, z1], [x + step / 2, z1], [x + step / 2 + s, z0], [x + s, z0]], c2);
    g.restore();
  }
  /** Road arrow: tip towards dir ('+x' '-x' '+z' '-z'), centred on x, z. */
  arrow(x, z, dir, len, c, a = 1, { shaft = 0.2, head = 0.56 } = {}) {
    const [dx, dz] = { '+x': [1, 0], '-x': [-1, 0], '+z': [0, 1], '-z': [0, -1] }[dir], g = this.g, h = Math.min(len * 0.5, head * 0.8);
    const at = (u, v) => [x + dx * u - dz * v, z + dz * u + dx * v];
    g.save(); g.lineJoin = 'round'; g.lineWidth = 0.05; g.strokeStyle = g.fillStyle = css(c); g.globalAlpha = a; g.beginPath();
    [[-len / 2, -shaft / 2], [len / 2 - h, -shaft / 2], [len / 2 - h, -head / 2], [len / 2, 0], [len / 2 - h, head / 2], [len / 2 - h, shaft / 2], [-len / 2, shaft / 2]].forEach((q, i) => { const p = at(...q); if (i) g.lineTo(...p); else g.moveTo(...p); });
    g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  text(str, x, z, size, c, a = 1, { ry = 0, weight = 700, spacing = 0 } = {}) {
    const g = this.g; g.save(); g.translate(x, z); g.rotate(-ry); g.scale(size / 100, size / 100); g.font = `${weight} 100px ${FONT}`; if (spacing && 'letterSpacing' in g) g.letterSpacing = spacing + 'px';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = css(c, a); g.fillText(str, 0, 6); g.restore();
  }
  /** Faint curved tyre track. pts in metres; two wheels, `gauge` apart. */
  track(pts, { gauge = 1.15, w = 0.17, a = 0.05, c = 0x2b2f36 } = {}) {
    for (const s of [-1, 1]) this.line(pts.map(([x, z], i) => { const p = pts[Math.max(0, i - 1)], n = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1; return [x - ((n[1] - p[1]) / l) * s * gauge * 0.5, z + ((n[0] - p[0]) / l) * s * gauge * 0.5]; }), w, c, a, { cap: 'round' });
  }
}

/**
 * One painted floor over x0..x1 / z0..z1 at height y. draw(p, rnd) gets a Painter. ppm = pixels per metre (90 is sharp at the
 * game camera on a 2x screen). `parts` = [[x0, x1, z0, z1], ...]: only these rectangles of the sheet become floor (they must not
 * overlap). Returns the mesh (receives shadows).
 */
export function floorSheet({ x0, x1, z0, z1, y = 0, ppm = 90, max = 2048, parts = null }, draw) {
  const w = x1 - x0, d = z1 - z0, k = Math.min(ppm, 80, max / w, max / d), c = canvas(Math.round(w * k), Math.round(d * k)), g = c.getContext('2d');
  draw(new Painter(g, x0, z0, k, c.width, c.height), mulberry32(12));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, geo = parts ? new THREE.BufferGeometry() : new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  if (parts) {
    const p = [], n = [], u = [], i = [];
    parts.forEach(([a, b, e, f], q) => { for (const [x, z] of [[a, f], [b, f], [b, e], [a, e]]) { p.push(x - cx, 0, z - cz); n.push(0, 1, 0); u.push((x - x0) / w, 1 - (z - z0) / d); } i.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3); });
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); geo.setIndex(i);
  }
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex }));
  m.position.set(cx, y, cz); m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false;
  return m;
}

// ------------------------------------------------------------------ tiling kinds
/** kind -> metres per tile and how it is drawn (a Painter over size x size metres; joints fall on the tile border). */
const KINDS = {
  concrete: [8, (p) => { p.slabs(0, 8, 0, 8, 2, 2, 0xd3cec2, { vary: 0.16, seed: 41 }); border(p, 8, 0xd3cec2, 0.035); p.grain(0.07); }],
  asphalt: [6, (p) => { p.fill(0, 6, 0, 6, 0x5d626e); p.grain(0.12); }],
  paving: [4.8, (p) => { p.pavers(0, 4.8, 0, 4.8, 0.8, 0.6, 0xe0d5bf, { vary: 0.22, seed: 43, bond: 0 }); p.grain(0.05); }],
  timber: [4.8, (p) => { p.boards(0, 4.8, 0, 4.8, 0.3, TONE.woodLight, { len: 4.8, vary: 0.4, seed: 44 }); }],
  lawn: [6, (p) => { p.fill(0, 6, 0, 6, 0x7cc07c); for (let i = 0; i < 3; i++) p.fill(0, 6, i * 2, i * 2 + 1, 0x74b975); p.grain(0.12); }],
};
function border(p, s, c, j) { p.fill(0, j / 2, 0, s, darker(c, 0.6), 0.34); p.fill(s - j / 2, s, 0, s, darker(c, 0.6), 0.34); p.fill(0, s, 0, j / 2, darker(c, 0.6), 0.34); p.fill(0, s, s - j / 2, s, darker(c, 0.6), 0.34); }
const mats = new Map();
/** Shared tiling material. The texture position comes from the world, so the geometry needs no uv. */
export function groundMat(kind) {
  let m = mats.get(kind);
  if (m) return m;
  const [size, draw] = KINDS[kind], px = 512, c = canvas(px, px);
  draw(new Painter(c.getContext('2d'), 0, 0, px / size, px, px));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  m = new THREE.MeshLambertMaterial({ map: t, vertexColors: true });
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n  vMapUv = ( modelMatrix * vec4( position, 1.0 ) ).xz * vec2( ${(1 / size).toFixed(5)}, ${(-1 / size).toFixed(5)} );`); };
  m.customProgramCacheKey = () => 'world-ground|' + size;
  mats.set(kind, m);
  return m;
}
export const GROUND_KINDS = Object.keys(KINDS);
