// The sea: one flat mesh. Its colour goes from shallow to deep, soft foam lies along everything that stands or floats in it, and slow light
// patches drift over it. All of that is drawn by the graphics card from a small picture of distances (4 m and more = open water), made once.
import * as THREE from 'three';
import { townTime } from './town-kit.js';
import { WATER_Y } from './terrain.js';

const X0 = -64, Z0 = 16.5, W = 128, D = 16, PPM = 8, FAR = 4, STEEP = 4;       // STEEP: no distance function changes faster than this many metres per metre
let noise = null;
/** Soft tiling hills, 96 x 96 (the ferry's wake uses them too). */
export function noiseTex() {
  if (noise) return noise;
  const n = 96, d = new Uint8Array(n * n * 4), w = [[1, 2, 0.4], [2, -1, 1.9], [3, 1, 4.1], [-1, 3, 2.6], [2, 3, 5.3], [4, -2, 0.9], [-3, 4, 3.3]];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; w.forEach(([a, b, p], k) => { v += Math.sin(((a * i + b * j) / n) * Math.PI * 2 + p) / (1.6 + k * 0.35); }); d.fill(Math.max(0, Math.min(255, 128 + v * 52)), (j * n + i) * 4, (j * n + i) * 4 + 4); }
  noise = new THREE.DataTexture(d, n, n); Object.assign(noise, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  return noise;
}
/** shores: functions (x, z) => distance in metres to something that stands in the water. */
let shore = null;
/** The picture of distances (tools/perf/shapes.mjs compares it). */
export const shoreData = () => shore;
function shoreTex(shores) {
  const w = W * PPM, h = D * PPM, d = new Uint8Array(w * h * 4).fill(255), B = 8, REACH = FAR + (B / PPM) * 0.71 * STEEP;
  // squares of 1 m: only what can be nearer than FAR somewhere in the square is asked for its pixels (most of the sea is open)
  for (let bj = 0; bj < h; bj += B) for (let bi = 0; bi < w; bi += B) {
    const cx = X0 + (bi + B / 2) / PPM, cz = Z0 + (bj + B / 2) / PPM, near = shores.filter((s) => s(cx, cz) < REACH); if (!near.length) continue;
    for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) { const x = X0 + (i + 0.5) / PPM, z = Z0 + (j + 0.5) / PPM; let m = FAR; for (const s of near) m = Math.min(m, s(x, z)); if (m < FAR) d.fill(Math.max(0, Math.round((m / FAR) * 255)), (j * w + i) * 4, (j * w + i) * 4 + 4); }
  }
  shore = d;
  const t = new THREE.DataTexture(d, w, h); Object.assign(t, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true });
  return t;
}
export function createWater(shores) {
  const m = new THREE.MeshLambertMaterial(), u = { townT: townTime, wNoise: { value: noiseTex() }, wShore: { value: shoreTex(shores) }, wShallow: { value: new THREE.Color(0x9be0d6) }, wMid: { value: new THREE.Color(0x58c0cb) }, wDeep: { value: new THREE.Color(0x3594b4) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSea;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSea;\nuniform float townT;\nuniform sampler2D wNoise, wShore;\nuniform vec3 wShallow, wMid, wDeep;')
      .replace('#include <map_fragment>', `
  float n1 = texture2D( wNoise, vSea * 0.085 + vec2( townT * 0.011, townT * 0.005 ) ).r, n2 = texture2D( wNoise, vSea.yx * 0.13 - vec2( townT * 0.009, townT * 0.013 ) ).r;
  float d = texture2D( wShore, ( vSea - vec2( ${X0.toFixed(1)}, ${Z0.toFixed(1)} ) ) / vec2( ${W.toFixed(1)}, ${D.toFixed(1)} ) ).r * ${FAR.toFixed(1)};
  d = mix( d, ${FAR.toFixed(1)}, smoothstep( 31.0, 33.5, vSea.y ) );      // (the picture of distances ends there: open sea, also east and west of the cliffs)
  vec3 sea = mix( wMid, wDeep, smoothstep( 1.0, 13.0, vSea.y - 17.0 + ( n1 - 0.5 ) * 3.0 ) );
  sea = mix( sea, wShallow, ( 1.0 - smoothstep( 0.1, 2.8, d ) ) * 0.62 );
  float glint = n1 * 0.55 + n2 * 0.45;
  sea *= 1.0 + 0.10 * smoothstep( 0.52, 0.66, glint ) - 0.06 * smoothstep( 0.46, 0.34, glint );
  sea = mix( sea, vec3( 0.86, 0.97, 0.97 ), 0.10 * smoothstep( 0.62, 0.72, glint ) * smoothstep( 0.6, 1.6, d ) );
  float lap = fract( townT * 0.07 + n1 * 0.5 ), ring = 0.22 + lap * 0.62;
  float foam = ( 1.0 - smoothstep( 0.10 + n2 * 0.16, 0.17 + n2 * 0.16, d ) ) * 0.92 + ( 1.0 - smoothstep( 0.03, 0.085, abs( d - ring ) ) ) * ( 1.0 - lap ) * lap * 2.2 * smoothstep( 0.35, 0.6, n2 );
  diffuseColor.rgb = mix( sea, vec3( 0.93, 0.99, 0.98 ), clamp( foam, 0.0, 0.92 ) );`);
  };
  m.customProgramCacheKey = () => 'town-sea';
  const g = new THREE.PlaneGeometry(320, 110).rotateX(-Math.PI / 2).translate(0, WATER_Y, 16.8 + 55), mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.name = 'sea';
  return mesh;
}
// distances for the shores
export const toBox = (x0, x1, z0, z1) => (x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
export const toDisc = (cx, cz, r, q = 1) => (x, z) => Math.max(0, Math.hypot(x - cx, (z - cz) / q) - r);
