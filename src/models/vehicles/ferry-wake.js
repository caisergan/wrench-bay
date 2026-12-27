// Foam round the ferry. Two things, both drawn by the graphics card from a few numbers a frame:
//   hull   a skirt of foam along the waterline that moves with the ship: a thin seam when it lies still, a bow wave and churned water at the stern under way
//   wake   ribbons that lie still on the water along the ship's way (game/ferry-way.js). What is behind the ship lights up and fades: it stays where the ship has been,
//          also in the bends. sail(line, s, way, power): on which ribbon, at which metre, forwards along it (1) or back (-1), how strong 0..1
import * as THREE from 'three';
import { noiseTex } from '../world/water.js';
import { WATER_Y } from '../world/terrain.js';
import { WATERLINE } from './ferry.js';

const W = 6.4, FOAM = 'vec3( 0.93, 0.99, 0.98 )';
const mat = (u, body, attr, set) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: u, side: THREE.DoubleSide,
  vertexShader: `attribute ${attr}; varying vec4 vF; varying vec2 vP; void main() { ${set} vec4 w = modelMatrix * vec4( position, 1.0 ); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec4 vF; varying vec2 vP; uniform sampler2D noise; uniform float time, power;\n${body}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
});

/** A flat band along a line { len, at(s) }: position, metres along it, metres to the side. */
function band(line, from, to) {
  const n = Math.ceil((to - from) / 1.2), p = [], f = [], ix = [];
  for (let i = 0; i <= n; i++) { const s = from + ((to - from) * i) / n, q = line.at(s), nx = Math.cos(q.dir), nz = -Math.sin(q.dir); for (const k of [-W, 0, W]) { p.push(q.x + nx * k, WATER_Y + 0.018, q.z + nz * k); f.push(s, k); } if (i) { const a = (i - 1) * 3; for (const j of [0, 1]) ix.push(a + j, a + j + 1, a + j + 4, a + j, a + j + 4, a + j + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(f, 2)); g.setIndex(ix); return g;
}
/** The skirt round the hull. outline: [[x, z] ...] from the bow along the +x side to the stern corner. */
function skirt(outline) {
  const half = outline.map(([x, z], i) => { const a = outline[Math.max(0, i - 1)], b = outline[Math.min(outline.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x, z, nx: i ? -(b[1] - a[1]) / l : 0, nz: i ? (b[0] - a[0]) / l : 1 }; }), last = half.at(-1); last.nx = 0.7; last.nz = -0.7;
  const ring = [...half, { x: 0, z: last.z, nx: 0, nz: -1 }, ...half.slice(1).reverse().map((q) => ({ ...q, x: -q.x, nx: -q.nx }))], p = [], f = [], ix = [], n = ring.length, OUT = 1.5;
  ring.forEach((q, i) => { const aft = Math.max(0, -q.nz), o = OUT + aft * 2.6; p.push(q.x - q.nx * 0.12, 0, q.z - q.nz * 0.12, q.x + q.nx * o, 0, q.z + q.nz * o); f.push(0, q.z, aft, o, o, q.z, aft, o); const a = i * 2, b = ((i + 1) % n) * 2; ix.push(a, a + 1, b + 1, a, b + 1, b); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('at', new THREE.Float32BufferAttribute(f, 4)); g.setIndex(ix); return g;
}
const NOISE = 'float a = texture2D( noise, vP * 0.21 + vec2( time * 0.05, -time * 0.035 ) ).r, b = texture2D( noise, vP.yx * 0.47 - vec2( time * 0.07, time * 0.06 ) ).r, n = a * 0.55 + b * 0.45;';

export function createFerryWake(lines, outline = WATERLINE) {
  const shared = { noise: { value: noiseTex() }, time: { value: 0 } }, own = (o) => ({ ...shared, power: { value: 0 }, ...o }), root = new THREE.Group();
  const wakeMat = (u) => mat(u, `uniform float head, way, end; void main() {
    float d = way * ( head - vF.x ) - 4.6, x = abs( vF.y ); if ( d < 0.0 || power < 0.01 ) discard; ${NOISE}
    float arm = 2.35 + d * 0.17, k = ( x - arm ) / ( 0.2 + d * 0.028 );
    float s1 = texture2D( noise, vec2( vF.x * 0.045, vF.y * 0.30 ) + vec2( 0.0, time * 0.012 ) ).r, s2 = texture2D( noise, vec2( vF.x * 0.11, vF.y * 0.62 ) - vec2( time * 0.02, 0.0 ) ).r, q = s1 * 0.6 + s2 * 0.4;      // (streaks along the way)
    float arms = exp( -k * k ) * exp( -d / 13.0 ) * ( 0.35 + 0.65 * smoothstep( 0.36, 0.66, q * 0.6 + n * 0.4 + 0.1 * exp( -d / 6.0 ) ) );
    float mid = ( 1.0 - smoothstep( 1.1 + d * 0.04, 2.1 + d * 0.06, x ) ) * exp( -d / 9.0 ) * ( 0.16 + 0.84 * smoothstep( 0.40, 0.74, q + 0.22 * exp( -d / 3.5 ) ) );
    float fade = smoothstep( 0.0, 1.2, d ) * smoothstep( 0.0, 3.5, end - vF.x ) * ( 1.0 - smoothstep( ${(W - 1.2).toFixed(1)}, ${W.toFixed(1)}, x ) );
    gl_FragColor = vec4( ${FOAM}, clamp( ( arms * 0.75 + mid * 0.62 ) * power * fade, 0.0, 0.85 ) );`, 'vec2 at', 'vF = vec4( at, 0.0, 0.0 );');
  const wakes = lines.map(({ line, from, to }) => { const u = own({ head: { value: 0 }, way: { value: 1 }, end: { value: to } }), m = new THREE.Mesh(band(line, from, to), wakeMat(u)); m.renderOrder = 1; m.visible = false; m.matrixAutoUpdate = false; m.name = 'ferry-wake'; root.add(m); return { m, u }; });
  const hu = own({ dir: { value: 0 } }), hull = new THREE.Mesh(skirt(outline), mat(hu, `uniform float dir; void main() { ${NOISE}
    float bow = smoothstep( -5.0, 5.0, vF.y * ( dir < 0.0 ? -1.0 : 1.0 ) ), wide = 0.13 + 0.1 * n + power * ( 0.24 + 0.5 * bow ), o = vF.x;
    float seam = ( 1.0 - smoothstep( wide * 0.6, wide, o ) ) * 0.85;
    float churn = vF.z * vF.z * power * ( 1.0 - smoothstep( 0.6, 3.6, o ) ) * ( 1.0 - smoothstep( 0.45, 1.0, o / vF.w ) ) * ( 0.3 + 0.7 * smoothstep( 0.36, 0.66, n + 0.08 ) );
    gl_FragColor = vec4( ${FOAM}, clamp( max( seam, churn * 0.9 ), 0.0, 0.9 ) );`, 'vec4 at', 'vF = at;'));
  hull.position.y = WATER_Y + 0.03; hull.renderOrder = 2; hull.name = 'ferry-foam';
  return { root, hull, sail(i, s, way, power, dir = way) { wakes.forEach((w, k) => { const p = k === i ? power : 0; w.u.power.value = p; w.m.visible = p > 0.01; if (k === i) { w.u.head.value = s; w.u.way.value = way; } }); hu.power.value = power; hu.dir.value = dir; }, update(time) { shared.time.value = time % 1000; }, dispose() { for (const w of wakes) w.m.geometry.dispose(); hull.geometry.dispose(); } };
}
