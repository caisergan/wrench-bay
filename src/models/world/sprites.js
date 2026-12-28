// Little pictures that always face the camera: one draw call for everything that puffs, sprays, sparkles and flutters.
// The pictures (soft-shaded balls, clouds, bubbles ...) are computed once into a small texture; no image file, no canvas.
import * as THREE from 'three';
import { rowSeen } from '../crowd.js';

const PX = 64, COLS = 4, ROWS = 2;
/** Which picture: number of its cell in the texture. */
export const CELL = { ball: 0, cloud: 1, soft: 2, foam: 3, star: 4, paper: 5, ring: 6, streak: 7 };

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LX = -0.44, LY = 0.68, LZ = 0.58;                                     // light from the upper left, like the game's sun
/** Clump of balls [x, y, r, z?]: the nearest one gives the shade, the outline is the outline of all of them. */
function clump(balls, lo, u, v, glint = 0) {
  let best = -9, shade = lo, edge = 9;
  for (const [x, y, r, z = 0] of balls) {
    const dx = (u - x) / r, dy = (v - y) / r, d = Math.hypot(dx, dy); edge = Math.min(edge, (d - 1) * r);
    const h = d < 1 ? z + r * Math.sqrt(1 - d * d) : -d; if (h < best) continue; best = h;
    const nz = Math.sqrt(Math.max(0, 1 - d * d)), l = dx * LX + dy * LY + nz * LZ; shade = lo + (1 - lo) * sm(-0.55, 0.75, l);
    if (glint && Math.hypot(dx + 0.36, dy - 0.4) < 0.24) shade = 1 + glint;
  }
  return [shade, 1 - sm(-0.035, 0.03, edge)];
}
const CLOUD = [[0, -0.08, 0.5, 0.1], [-0.42, -0.14, 0.38], [0.44, -0.1, 0.36], [-0.2, 0.36, 0.4], [0.26, 0.32, 0.36, 0.05], [0.08, -0.46, 0.36]];
const FOAM = [[-0.1, -0.05, 0.42, 0.1], [0.4, 0.05, 0.32], [-0.5, 0.12, 0.27], [0.1, 0.42, 0.3], [-0.3, 0.48, 0.2], [0.3, -0.42, 0.28], [-0.28, -0.48, 0.24], [0.62, 0.42, 0.14], [-0.68, -0.22, 0.13]];
/** cell -> (u, v in -1..1, v up) -> [shade 0..1, alpha 0..1] */
const DRAW = [
  (u, v) => clump([[0, 0, 0.88]], 0.68, u, v),
  (u, v) => clump(CLOUD, 0.7, u, v),
  (u, v) => [1, Math.max(0, 1 - Math.hypot(u, v) / 0.94) ** 1.5],
  (u, v) => clump(FOAM, 0.76, u, v, 0.05),
  (u, v) => { const a = Math.abs(u) / 0.93, b = Math.abs(v) / 0.93, s = Math.sqrt(a) + Math.sqrt(b), d = Math.hypot(u, v); return [1, Math.max(1 - sm(0.82, 1.06, s), 0.5 * (1 - sm(0, 0.42, d)))]; },
  (u, v) => { const q = Math.hypot(Math.max(0, Math.abs(u) - 0.66), Math.max(0, Math.abs(v) - 0.66)); return [0.8 + 0.2 * sm(-0.9, 0.5, v - u * 0.35), 1 - sm(0.18, 0.24, q)]; },
  (u, v) => { const d = Math.hypot(u, v); return [1, sm(0.5, 0.74, d) * (1 - sm(0.84, 0.93, d))]; },
  (u, v) => { const t = (u + 0.93) / 1.86, w = 0.34 * Math.sqrt(Math.max(0, t)); const head = Math.hypot(Math.max(0, u - 0.62) / 0.31, v / 0.34); return [1, t <= 0 ? 0 : sm(0, 0.85, t) * (1 - sm(0.6, 1, u > 0.62 ? head : Math.abs(v) / Math.max(w, 1e-3)))]; },
];
let tex = null;
function atlas() {
  if (tex) return tex;
  const W = PX * COLS, H = PX * ROWS, d = new Uint8Array(W * H * 4);
  DRAW.forEach((f, c) => {
    const x0 = (c % COLS) * PX, y0 = Math.floor(c / COLS) * PX;
    for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
      const [s, a] = f(((x + 0.5) / PX) * 2 - 1, ((y + 0.5) / PX) * 2 - 1), i = ((y0 + y) * W + x0 + x) * 4, t = Math.max(0, Math.min(1, s));
      // shadows go a little blue, never grey; the colour is also there where the picture is see-through, so edges stay clean
      d[i] = 255 * (1 - (1 - t) * 1.06); d[i + 1] = 255 * (1 - (1 - t) * 0.98); d[i + 2] = 255 * (1 - (1 - t) * 0.8); d[i + 3] = 255 * a;
    }
  });
  tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  return tex;
}
let mat = null;
function material() {
  if (mat) return mat;
  mat = new THREE.MeshBasicMaterial({ map: atlas(), transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx;\nvarying float vFade;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aFx.xy + uv * vec2(' + (1 / COLS).toFixed(4) + ', ' + (1 / ROWS).toFixed(4) + ');\nvFade = aFx.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;');
  };
  mat.customProgramCacheKey = () => 'wb-sprites';
  return mat;
}

/** A pool of up to n sprites in one mesh: put(...) them from index 0 up, then done(count). */
export class Sprites {
  constructor(n, name = 'fx') {
    const g = new THREE.PlaneGeometry(1, 1), m = this.mesh = new THREE.InstancedMesh(g, material(), n);
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aFx', this.fx);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    for (const a of [this.fx, m.instanceColor, m.instanceMatrix]) a.setUsage(THREE.DynamicDrawUsage);
    m.castShadow = m.receiveShadow = false; rowSeen(m); m.matrixAutoUpdate = false; m.renderOrder = 4; m.count = 0; m.visible = false; m.name = name;
    this.n = n;
  }
  /** matrix: a Matrix4 (the picture lies in its xy plane, 1 x 1 m); r g b linear. */
  put(i, matrix, cell, r, g, b, alpha) {
    matrix.toArray(this.mesh.instanceMatrix.array, i * 16);
    const c = this.mesh.instanceColor.array, f = this.fx.array;
    c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b;
    f[i * 4] = (cell % COLS) / COLS; f[i * 4 + 1] = Math.floor(cell / COLS) / ROWS; f[i * 4 + 2] = alpha;
  }
  done(count, looks = true) {
    const m = this.mesh; m.count = count; m.visible = count > 0;
    if (!count) return;
    m.instanceMatrix.needsUpdate = true;
    if (looks) { m.instanceColor.needsUpdate = true; this.fx.needsUpdate = true; }
  }
}
