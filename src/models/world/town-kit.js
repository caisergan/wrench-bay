// The static town in one material: streets, lots, harbour, terrain, plants and street furniture all end up in two meshes per
// square (what casts a shadow, what does not), so a view of the town costs a handful of draw calls.
//   const { S, N } = townLayers();                       // S casts shadows (squares of 30 m), N does not (20 m); both are TownSculpts
//   N.area(x0, x1, z0, z1, y, 0xffffff, { kind: 'asphalt' });     // ground with a texture at real scale, cut along the squares
//   N.kind('brick', () => N.box(...));                   // any shape with a texture (its position comes from the world)
//   N.glow(() => N.ball(...));                           // unlit, for lamps
//   N.face('name', w, h, x, y, z);                       // a drawn sign (cells: `sheet.cell(name, w, h, draw)`)
//   buildLayers(root, layers);                           // meshes + texture, once everything is drawn
// How it works: one texture array (512 x 512 a layer); every vertex carries u, v and its layer. Layer 0 = glows, 1 = plain colour.
import * as THREE from 'three';
import { mulberry32 } from '../voxel.js';
import { Sculpt } from './sculpt.js';
import { css, darker, lighter, mix, TONE } from './color.js';
import { outline } from './outline.js';
import { Painter } from './ground.js';

export const CHUNK = 20, SHADOW_CHUNK = 30;
const PX = 512, GLOW = 0, PLAIN = 1;

// ------------------------------------------------------------------ ground kinds: metres per tile, how it is drawn
// White-ish pictures: the colour comes from the vertices, so one kind serves many tones. Joints fall on the tile border.
const W = 0xffffff, J = 0x4a4f58;
/** Blocks of w x d in a tile of s metres, every second row shifted by half. Quiet tones, soft round corners. */
function blocks(p, s, w, d, { gap = 0.03, bond = 0.5, vary = 0.1, r = 0.02, joint = 0.62, seed = 3, warm = 0.35 } = {}) {
  const rnd = mulberry32(seed), nx = Math.round(s / w), nz = Math.round(s / d);
  p.fill(0, s, 0, s, darker(W, joint));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const v = rnd() * vary, c = mix(darker(W, v), rnd() < 0.5 ? 0xffe9cf : 0xe4ecf2, rnd() * warm * vary * 3), x = (i + (j % 2) * bond) * w, z = j * d;
    for (const o of x + w > s + 1e-6 ? [0, -s] : [0]) p.rr(x + o + gap / 2, x + o + w - gap / 2, z + gap / 2, z + d - gap / 2, r, c);
  }
}
const cloud = (p, s, n, a, seed) => { const rnd = mulberry32(seed); for (let i = 0; i < n; i++) { const x = rnd() * s, z = rnd() * s, r = s * (0.1 + rnd() * 0.16), c = rnd() < 0.5 ? 0x000000 : W; for (const ox of [-s, 0, s]) for (const oz of [-s, 0, s]) p.spot(x + ox, z + oz, r, r, c, a); } };
/** Short soft strokes, for grass and gravel. */
const flecks = (p, s, n, len, w, cols, a, seed) => { const rnd = mulberry32(seed); for (let i = 0; i < n; i++) { const x = rnd() * s, z = rnd() * s, t = (rnd() - 0.5) * 1.2, l = len * (0.6 + rnd() * 0.7), c = cols[(rnd() * cols.length) | 0]; for (const ox of [0, x > s - len ? -s : 0]) for (const oz of [0, z > s - len ? -s : 0]) { if ((ox || oz) || true) p.line([[x + ox, z + oz], [x + ox + Math.sin(t) * l, z + oz + Math.cos(t) * l]], w, c, a); } } };
export const KINDS = {
  asphalt: [6, (p) => { p.fill(0, 6, 0, 6, 0xf6f6f6); cloud(p, 6, 7, 0.03, 4); p.grain(0.16); }],
  concrete: [8, (p) => { const rnd = mulberry32(41); p.fill(0, 8, 0, 8, 0xf8f8f8); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p.fill(i * 2, i * 2 + 2, j * 2, j * 2 + 2, rnd() < 0.5 ? 0x000000 : W, rnd() * 0.05); cloud(p, 8, 9, 0.03, 5); for (let i = 0; i <= 4; i++) { p.fill(i * 2 - 0.02, i * 2 + 0.02, 0, 8, J, 0.3); p.fill(0, 8, i * 2 - 0.02, i * 2 + 0.02, J, 0.3); } p.grain(0.07); }],
  slabs: [4.8, (p) => { blocks(p, 4.8, 0.6, 0.6, { gap: 0.032, bond: 0, vary: 0.07, joint: 0.27, seed: 11 }); p.grain(0.06); }],            // pavements
  paving: [4.8, (p) => { blocks(p, 4.8, 0.8, 0.6, { gap: 0.034, vary: 0.08, joint: 0.27, seed: 12 }); p.grain(0.05); }],                       // forecourts and squares
  setts: [3, (p) => { blocks(p, 3, 0.375, 0.25, { gap: 0.036, vary: 0.11, r: 0.05, joint: 0.27, seed: 13, warm: 0.5 }); p.grain(0.07); }],      // lanes and driveways: small stone blocks
  lawn: [6, (p) => { p.fill(0, 6, 0, 6, 0xf4f4f4); cloud(p, 6, 10, 0.06, 7); flecks(p, 6, 900, 0.1, 0.03, [0xffffd0, 0xd4e6c4], 0.5, 8); p.grain(0.05); }],
  gravel: [4, (p) => { p.fill(0, 4, 0, 4, 0xeeeeee); const rnd = mulberry32(17); for (let i = 0; i < 2600; i++) { const x = rnd() * 4, z = rnd() * 4, r = 0.016 + rnd() * 0.022, c = [W, 0xd9d2c6, 0xc6c0b6, 0xf7efdf][(rnd() * 4) | 0]; p.g.globalAlpha = 0.75; p.g.fillStyle = css(c); p.g.beginPath(); p.g.ellipse(x, z, r, r * 0.8, rnd() * 3, 0, 7); p.g.fill(); } p.g.globalAlpha = 1; cloud(p, 4, 6, 0.04, 9); }],
  timber: [4.8, (p) => { const rnd = mulberry32(44); p.fill(0, 4.8, 0, 4.8, 0x7a7f86); for (let j = 0; j < 16; j++) { const z = j * 0.3, c = darker(W, rnd() * 0.16), q = 2.4 * ((j * 7) % 3) / 3; for (const x of [q - 2.4, q, q + 2.4]) { p.rr(x + 0.014, x + 2.386, z + 0.018, z + 0.282, 0.02, c); for (let i = 0; i < 2; i++) { const a = x + rnd() * 1.2, u = z + 0.06 + rnd() * 0.17; p.fill(a, a + 1.1, u, u + 0.014, 0x000000, 0.07); } } } p.grain(0.04); }],
  brick: [2.4, (p) => { blocks(p, 2.4, 0.3, 0.12, { gap: 0.022, vary: 0.2, r: 0.006, joint: 0.18, seed: 15, warm: 0.4 }); p.grain(0.05); }],
  stone: [4.8, (p) => { blocks(p, 4.8, 0.96, 0.48, { gap: 0.04, vary: 0.2, r: 0.04, joint: 0.5, seed: 16, warm: 0.4 }); cloud(p, 4.8, 8, 0.06, 3); p.grain(0.07); }],    // quay and retaining walls
  tactile: [1.2, (p) => { p.fill(0, 1.2, 0, 1.2, 0xeeeeee); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { p.g.fillStyle = css(0x6f7277, 0.4); p.g.beginPath(); p.g.arc(0.06 + i * 0.1, 0.06 + j * 0.1, 0.03, 0, 7); p.g.fill(); p.g.fillStyle = css(W); p.g.beginPath(); p.g.arc(0.05 + i * 0.1, 0.05 + j * 0.1, 0.028, 0, 7); p.g.fill(); } }],
};
const names = Object.keys(KINDS), layerOf = new Map(names.map((n, i) => [n, i + 2]));

// ------------------------------------------------------------------ the texture: kinds first, then the drawn signs
let data = null, tex = null;
const townMap = { value: null }, sheets = [];           // sheets: { layer, canvas, g, rows }
const cells = new Map();
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = PX; return c; };
const grab = (g, layer) => { const d = g.getImageData?.(0, 0, PX, PX)?.data; if (d && d.length <= PX * PX * 4) data.set(d, layer * PX * PX * 4); };
/** Drawn faces shared by the whole town. A cell keeps its place for good; w and h in pixels, at most 512. */
export const sheet = {
  cell(name, w, h, draw) {
    if (cells.has(name)) return this;
    for (let i = 0; ; i++) {
      const s = sheets[i] ?? (sheets[i] = { layer: 2 + names.length + i, canvas: null, rows: [], shut: false });
      if (s.shut) continue;
      s.canvas ??= canvas(); s.g ??= s.canvas.getContext('2d', { willReadFrequently: true });
      let row = s.rows.find((r, n) => r.x + w <= PX && (h <= r.h || (n === s.rows.length - 1 && r.y + h <= PX)));
      if (!row) { const l = s.rows[s.rows.length - 1], y = l ? l.y + l.h + 4 : 0; if (y + h > PX) continue; s.rows.push(row = { x: 0, y, h: 0 }); }
      const g = s.g; g.save(); g.beginPath(); g.rect(row.x, row.y, w, h); g.clip(); g.translate(row.x, row.y); draw(g, w, h); g.restore();
      cells.set(name, [row.x, row.y, w, h, s.layer]); row.x += w + 4; row.h = Math.max(row.h, h);
      return this;
    }
  },
  has: (name) => cells.has(name),
};
/** Where in the town's texture a drawn face lies: [x, y, w, h (pixels), layer]; evening.js finds the houses' windows by it. */
export const cellOf = (name) => cells.get(name) ?? null, CELL_PX = PX;
/** Puts everything drawn so far on the graphics card. buildLayers does it; call it yourself after late cells. */
export function refreshTown() {
  const depth = 2 + names.length + sheets.length;
  if (!data) {
    data = new Uint8Array(PX * PX * 4 * depth); data.fill(255, 0, PX * PX * 8);
    const c = canvas(), g = c.getContext('2d', { willReadFrequently: true });
    for (const n of names) { const [size, draw] = KINDS[n]; g.setTransform(1, 0, 0, 1, 0, 0); draw(new Painter(g, 0, 0, PX / size, PX, PX)); grab(g, layerOf.get(n)); }
  } else if (data.length < PX * PX * 4 * depth) { const d = new Uint8Array(PX * PX * 4 * depth); d.set(data); data = d; tex?.dispose(); tex = null; }
  for (const s of sheets) if (s.canvas) { grab(s.g, s.layer); s.canvas.width = s.canvas.height = 1; s.canvas = s.g = null; s.shut = true; }     // the pixels live in `data` now
  if (!tex) {
    tex = new THREE.DataArrayTexture(data, PX, PX, depth);
    Object.assign(tex, { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8 });
    townMap.value = tex;
  }
  tex.needsUpdate = true;
}

/** Seconds, for whatever moves on the graphics card (boats, flags). environment.js counts it. */
export const townTime = { value: 0 };
const SWAY = `#include <begin_vertex>
  { vec3 d = transformed - vec3( sway.x, -0.4, sway.y );
    if ( sway.w > 0.0 ) { float r = sin( townT * 0.8 + sway.z * 1.7 ) * sway.w * 0.55; transformed += vec3( - d.y * r, sin( townT * 1.1 + sway.z ) * sway.w + d.x * r, 0.0 ); }
    else if ( sway.w < 0.0 ) { float a = - sin( townT * 1.3 + sway.z ) * sway.w, c = cos( a ), s = sin( a ); transformed.xz = sway.xy + vec2( d.x * c + d.z * s, d.z * c - d.x * s ); } }`;
function townMaterial(sway) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => { compile(sh); if (sway) { sh.uniforms.townT = townTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sway;\nuniform float townT;').replace('#include <begin_vertex>', SWAY); } };
  m.customProgramCacheKey = () => (sway ? 'town-sway' : 'town');
  return m;
}
const compile = (sh) => {
  sh.uniforms.townMap = townMap;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tex;\nvarying vec2 vTown;\nflat varying float vLayer;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvTown = tex.xy; vLayer = tex.z;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray townMap;\nvarying vec2 vTown;\nflat varying float vLayer;')
    .replace('#include <map_fragment>', 'diffuseColor.rgb *= texture( townMap, vec3( vTown, vLayer ) ).rgb;')
    .replace('#include <opaque_fragment>', 'if ( vLayer < 0.5 ) outgoingLight = diffuseColor.rgb;\n#include <opaque_fragment>');
};
/** The one material of the static town, and the same for what bobs on the water or turns in the wind (SwaySculpt). */
export const townMat = townMaterial(false), swayMat = townMaterial(true);

// ------------------------------------------------------------------ the builder
export class TownSculpt extends Sculpt {
  constructor(o = {}) { super({ chunk: CHUNK, ...o }); this.layer = PLAIN; this.size = 1; this.ox = this.oz = 0; this.uv = null; }
  /** Draw fn() with a texture. ox, oz move its joints (metres). */
  kind(name, fn, { ox = 0, oz = 0, k = 1 } = {}) {
    const old = [this.layer, this.size, this.ox, this.oz];
    if (name) { this.layer = layerOf.get(name); this.size = KINDS[name][0] * k; this.ox = ox; this.oz = oz; } else this.layer = PLAIN;
    fn(this); [this.layer, this.size, this.ox, this.oz] = old;
    return this;
  }
  glow(fn) { const l = this.layer; this.layer = GLOW; fn(this); this.layer = l; return this; }
  vert(x, y, z, nx, ny, nz) {
    const i = super.vert(x, y, z, nx, ny, nz), b = this.b, t = (b.t ??= []);
    if (this.uv) t.push(this.uv[0], this.uv[1], this.uv[2]);
    else if (this.layer < 2) t.push(0, 0, this.layer);
    else {
      const p = b.p, n = b.n, q = i * 3, ax = Math.abs(n[q]), ay = Math.abs(n[q + 1]), az = Math.abs(n[q + 2]), s = this.size;
      if (ay >= ax && ay >= az) t.push((p[q] - this.ox) / s, (p[q + 2] - this.oz) / s, this.layer);
      else if (az >= ax) t.push((p[q] - this.ox) / s, -(p[q + 1] - this.oz) / s, this.layer); else t.push((p[q + 2] - this.ox) / s, -(p[q + 1] - this.oz) / s, this.layer);
    }
    return i;
  }
  copy(w, nx, ny, nz) { const t = this.b.t; t.push(t[w], t[w + 1], t[w + 2]); return super.copy(w, nx, ny, nz); }
  geometries() {
    const ts = [...this.buckets.values()].filter((b) => b.i.length).map((b) => b.t), gs = super.geometries();
    gs.forEach((g, i) => g.setAttribute('tex', new THREE.BufferAttribute(new Float32Array(ts[i]), 3)));
    return gs;
  }

  /** Tubes are often given in world coordinates: move their origin to the first point, so that they land in the right square. */
  tube(path, r, c, x = 0, y = 0, z = 0, o = {}) { const p = path[0]; return super.tube(path.map((q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2], ...q.slice(3)]), r, c, x + p[0], y + p[1], z + p[2], o); }

  // ---------------------------------------------------------------- flat things
  /** Ground from x0..x1, z0..z1 at height y (a number or (x, z) => height), cut along the squares and into cells of about `step` metres so that shades and tone(x, z) can draw on it. */
  area(x0, x1, z0, z1, y, c, { kind = null, step = 4, tone = null, ox = 0, oz = 0, xs = null, zs = null } = {}) {
    const cuts = (a, b, own) => {
      const set = [a, b, ...(own ?? [])];
      for (let v = Math.ceil(a / CHUNK) * CHUNK; v < b; v += CHUNK) set.push(v);
      set.sort((p, q) => p - q);
      const out = [];
      for (let i = 0; i < set.length - 1; i++) { const l = set[i + 1] - set[i]; if (l < 1e-6) continue; const n = Math.max(1, Math.round(l / step)); for (let k = 0; k < n; k++) out.push(set[i] + (l * k) / n); }
      out.push(b);
      return out;
    };
    const X = cuts(x0, x1, xs), Z = cuts(z0, z1, zs), H = typeof y === 'function' ? y : () => y, q = (v, a, b) => Math.floor((a + b) / 2 / CHUNK);
    this.kind(kind, () => {
      for (let i = 0; i < X.length - 1;) {
        let i1 = i + 1; while (i1 < X.length - 1 && q(0, X[i1], X[i1 + 1]) === q(0, X[i], X[i + 1])) i1++;
        for (let j = 0; j < Z.length - 1;) {
          let j1 = j + 1; while (j1 < Z.length - 1 && q(0, Z[j1], Z[j1 + 1]) === q(0, Z[j], Z[j + 1])) j1++;
          const mx = (X[i] + X[i1]) / 2, mz = (Z[j] + Z[j1]) / 2;
          this.begin(mx, 0, mz, null, c, 1, 0);
          let prev = null;
          for (let b = j1; b >= j; b--) {
            const row = [];
            for (let a = i; a <= i1; a++) row.push(this.toned(tone ? tone(X[a], Z[b]) : 1, X[a] - mx, H(X[a], Z[b]), Z[b] - mz, 0, 1, 0));
            if (prev) this.strip(prev, row);
            prev = row;
          }
          j = j1;
        }
        i = i1;
      }
    }, { ox, oz });
    return this;
  }
  /** Painted line on the ground, w wide, through [[x, z, radius?], ...]; closed = a frame; dash = [on, off] in metres (straight lines). */
  line(pts, w, c, y, { r = 0, n = 3, closed = false, dash = null } = {}) {
    if (dash) {
      const [a, b] = pts, l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = dash[0] + dash[1], m = Math.max(1, Math.round((l + dash[1]) / p)), q = (l + dash[1]) / m, at = (t) => [a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l];
      for (let i = 0; i < m; i++) this.line([at(i * q), at(i * q + q - dash[1])], w, c, y);
      return this;
    }
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, mz = pts.reduce((s, p) => s + p[1], 0) / pts.length, ring = outline(pts.map((p) => [p[0] - mx, -(p[1] - mz), p[2] ?? r]), { closed, n });
    // points in one place (sharp corners) become one mitred point
    const o = []; for (const q of ring) { const l = o[o.length - 1]; if (l && Math.hypot(l.x - q.x, l.y - q.y) < 1e-6) { const k = 1 + l.nx * q.nx + l.ny * q.ny; l.nx = (l.nx + q.nx) / k; l.ny = (l.ny + q.ny) / k; } else o.push({ ...q }); }
    this.begin(mx, y, mz, null, c, 1, 0);
    const side = (s) => o.map((q) => this.vert(q.x + q.nx * s, 0, -(q.y + q.ny * s), 0, 1, 0));
    this.strip(side(w / 2), side(-w / 2), closed);
    return this;
  }
  /** Rounded frame. */
  frame(x0, x1, z0, z1, r, w, c, y) { return this.line([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], w, c, y, { r, closed: true }); }
  /** Rounded sheet (floor paint). */
  patch(x0, x1, z0, z1, r, c, y) { const w = (x1 - x0) / 2, d = (z1 - z0) / 2; return this.flat([[-w, d], [w, d], [w, -d], [-w, -d]], c, (x0 + x1) / 2, y, (z0 + z1) / 2, { r }); }
  /** Capitals painted with a round brush, `size` tall, centred at x, z, readable from the camera (ry turns them). Only the letters in GLYPHS. */
  letters(text, x, z, size, c, y, { ry = 0, w = 0.15, gap = 0.22 } = {}) {
    const g = [...text].map((ch) => GLYPHS[ch]), full = g.reduce((s, q) => s + q[0] + gap, -gap), sn = Math.sin(ry), cs = Math.cos(ry);
    let at = -full / 2;
    for (const [wide, ...strokes] of g) {
      strokes.forEach((s, i) => this.line(s.map(([u, v, r]) => { const a = (at + u) * size, b = (v - 0.5) * size; return [x + a * cs + b * sn, z - a * sn + b * cs, (r ?? 0) * size]; }), w * size, c, y + i * 0.0012, { n: 3 }));
      at += wide + gap;
    }
    return this;
  }
  /** Drawn face (a cell of `sheet`), upright, centre at x, y, z, facing +z of the frame. */
  face(name, w, h, x, y, z, { bright = 1, ry = 0, c = 0xffffff, flat = false } = {}) {
    const q = cells.get(name), e = 0.5;
    this.begin(x, y, z, { ry, rx: flat ? -Math.PI / 2 : 0 }, c, 1, 0);
    const at = (u, v) => { this.uv = [(q[0] + e + u * (q[2] - 2 * e)) / PX, (q[1] + e + v * (q[3] - 2 * e)) / PX, q[4]]; return this.toned(bright, (u - 0.5) * w, (0.5 - v) * h, 0, 0, 0, 1); };
    this.quad(at(0, 1), at(1, 1), at(1, 0), at(0, 0)); this.uv = null;
    return this;
  }
}
/** Things that bob (amp > 0, metres) or turn about an upright axis (amp < 0, radians) round a point: set `move` = [x, z, phase, amp, share(x, z)] before drawing. */
export class SwaySculpt extends TownSculpt {
  constructor(o) { super(o); this.move = [0, 0, 0, 0]; }
  vert(...a) { const i = super.vert(...a), b = this.b, [x, z, p, amp, share] = this.move; (b.w ??= []).push(x, z, p, share ? amp * share(b.p[i * 3], b.p[i * 3 + 2]) : amp); return i; }
  copy(w, ...a) { const s = this.b.w, k = (w / 3) * 4; s.push(s[k], s[k + 1], s[k + 2], s[k + 3]); return super.copy(w, ...a); }
  geometries() { const ws = [...this.buckets.values()].filter((b) => b.i.length).map((b) => b.w), gs = super.geometries(); gs.forEach((g, i) => { g.setAttribute('sway', new THREE.BufferAttribute(new Float32Array(ws[i]), 4)); g.boundingSphere.radius += 0.3; }); return gs; }
}
/** [width, stroke, stroke ...], a stroke = [[x, y (down), corner radius]...], one unit tall. */
const GLYPHS = {
  B: [0.56, [[0.08, 0.08], [0.48, 0.08, 0.2], [0.48, 0.48, 0.2], [0.08, 0.48]], [[0.3, 0.48], [0.5, 0.48, 0.2], [0.5, 0.92, 0.2], [0.08, 0.92]], [[0.08, 0], [0.08, 1]]],
  U: [0.56, [[0.08, 0], [0.08, 0.92, 0.22], [0.48, 0.92, 0.22], [0.48, 0]]],
  S: [0.54, [[0.5, 0.18], [0.46, 0.08, 0.14], [0.06, 0.08, 0.2], [0.06, 0.48, 0.2], [0.48, 0.5, 0.2], [0.48, 0.92, 0.2], [0.08, 0.92, 0.14], [0.03, 0.8]]],
  P: [0.56, [[0.08, 1], [0.08, 0.08], [0.5, 0.08, 0.22], [0.5, 0.56, 0.22], [0.12, 0.56]]],
  T: [0.6, [[0, 0.08], [0.6, 0.08]], [[0.3, 0.1], [0.3, 1]]],
  O: [0.6, [[0.3, 0.08], [0.52, 0.08, 0.22], [0.52, 0.92, 0.22], [0.08, 0.92, 0.22], [0.08, 0.08, 0.22], [0.3, 0.08]]],
  L: [0.48, [[0.08, 0], [0.08, 0.92], [0.48, 0.92]]],
  ' ': [0.3],
};

export const townLayers = (shades = []) => ({ S: new TownSculpt({ shades, chunk: SHADOW_CHUNK }), N: new TownSculpt({ shades }) });
/** Both layers into `parent` (two meshes a square). Returns how many meshes. */
export function buildLayers(parent, { S, N }) {
  refreshTown();
  return S.build(parent, townMat, { cast: true }) + N.build(parent, townMat, { cast: false });
}
/** Points along a rounded corner path [[x, z, radius?], ...]: [{ x, z, nx, nz }], n = to the right of the way (+z when going +x). */
export function wayPoints(pts, { n = 5, closed = false } = {}) {
  const o = [];
  for (const q of outline(pts.map((p) => [p[0], -p[1], p[2] ?? 0]), { closed, n })) { const l = o[o.length - 1]; if (!l || Math.hypot(l.x - q.x, l.z + q.y) > 1e-6) o.push({ x: q.x, z: -q.y, nx: q.nx, nz: -q.ny }); }
  return o;
}
