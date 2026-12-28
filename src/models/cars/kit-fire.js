// Fire out of open pipes (spec.fire = { mouths, intakes, cut, stubs }, see types/hotrod.js).
//
// What burns is decided here from what the car already knows: its speed, its acceleration and whether its engine can run.
//   engine starts     a crackle over a few pipes         gas given        long flames, every pipe at its own pace
//   gas lifted fast   two or three pops                   rev()            a blip of the gas of 0.8 s
//   idling            heat shimmer in waves, now and then a tiny blue lick
//   nobody in it      after a few seconds standing the engine is off: nothing
// A car that is not finished yet (stages 1 and 2) coughs smoke instead.
//
// What it looks like is one mesh for everything, moved in the vertex shader, only drawn while there is something to see. A flame is
// a band along the way of the gas that always shows its broad side to the camera; its shape is drawn in the fragment shader: a
// tongue with an S-curve, two smaller ones that peel off its sides, climb, tear off at the top and die as a drop. The same
// shape cut at three depths gives three shells: red-orange rim, orange body, pale yellow heart. Flames are drawn from far to
// near (feed), so the rim of the near one always parts it from the one behind. Besides: puffs of a pop, sparks, the flaps of the
// scoop, and light painted on the car, on the ground beside the pipes and in front of the lamps. No light source, no additive
// blending: it has to read on a bright floor at noon.
import * as THREE from 'three';
import { smooth } from './kit-mesh.js';
import { Sampler } from './kit-skin.js';
import { Smoke } from './kit-fx.js';

const BLIP = 0.8, RUN = 3.5;             // length of rev(); seconds the engine goes on idling with nobody at the wheel
const QUIET = 3.5;                       // metres a car must drive out of a booth, a wash or off a lift before it may burn
const HIGH = 0.3;                        // standing higher than this it is on a lift (a turntable is lower)
const K = { flame: 0, puff: 1, spark: 4, glow: 5, ground: 6, hole: 7, flap: 8, heat: 9, beam: 10, lens: 11 };
const LONG = 0.72;                       // metres of a flame at level 1

const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// ---------------------------------------------------------------- shader
const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
attribute vec3 aDir;
attribute vec4 aFx;                      // kind, slot (0 = the farthest pipe .. 7), along 0..1, across (angle or -1..1)
uniform vec4 uMouth[8], uDir[8];         // by slot: middle of the pipe's mouth and its number; where the gas goes
uniform vec4 uPipe[8];                   // by slot: length 0..1, blue 0..1, own clock, puff 1..0
uniform mat4 uFloor;                     // from the floor under the car to the leaning body this mesh hangs on
uniform vec3 uEye;                       // the camera, seen from this mesh
uniform float uTime, uGas, uWind, uHeat;
varying vec4 vTint;
varying vec3 vAt;
varying vec4 vF;                         // flame: along (1 = its tip), across in metres, length in metres, level
varying float vKind;
float h1(float p) { return fract(sin(p * 91.3458) * 47453.5453); }

void main() {
	float kind = aFx.x, s = aFx.z, a = aFx.w;
	int slot = int(aFx.y + 0.5);
	vec4 P = uPipe[slot];
	vec3 p = position, m = uMouth[slot].xyz, d = uDir[slot].xyz;
	float L = P.x, id = uMouth[slot].w;
	bool ground = kind == 6.0 || kind == 10.0;
	if (ground) p = aDir;                  // its corners lie outside the car; kept out of the position attribute, so the car's box stays the car's
	vKind = kind; vAt = p; vTint = vec4(0.0, 0.0, 0.0, 1.0); vF = vec4(0.0);
	vec2 card = vec2(0.0);
	if (kind == 0.0) {
		// the way of the gas: out of the pipe, then up with its own heat and back with the wind; no two pipes of a side lean alike
		float len = ${LONG} * L, row = mod(id, 4.0) / 3.0, out1 = sign(m.x), odd = mod(id, 2.0);
		vec3 far = d * 0.62 + vec3(out1 * (0.03 + 0.20 * odd), 0.46 - 0.30 * uWind, 0.36 - 0.64 * row - 0.58 * uWind);
		vec3 look = normalize(uEye - m);
		// seen from its end a flame would be a dot: then it leans further out from the car
		float dot1 = smoothstep(0.66, 0.95, abs(dot(normalize(far), look)));
		far.x += out1 * 0.62 * dot1;
		vec3 c2 = far * len, c1 = mix(d * len * 0.42, c2 * 0.4, dot1), side = normalize(cross(far, look));
		float u = -0.05 + 1.33 * s, q = min(u, 1.0), wide = 0.10 + 0.16 * L;
		p = m + 2.0 * (1.0 - q) * q * c1 + q * q * c2 + (u - q) * 2.0 * (c2 - c1) + side * a * wide;
		p *= step(0.02, L);
		vF = vec4(u, a * wide, length(c2), L);
		vTint = vec4(P.z, P.y, id, 1.0);
	} else if (kind == 1.0) {
		// the puff a pop leaves behind: it rolls up, swells and is eaten away
		float f = 1.0 - P.w, on = step(0.001, P.w);
		p = m + d * (0.10 + 0.20 * f) + vec3(0.0, 0.30 * f, (-0.10 - 0.5 * uWind) * f);
		card = vec2(s, a) * (0.075 + 0.085 * sqrt(f)) * on;
		vF = vec4(s, a, f, id); vTint = vec4(0.0);
	} else if (kind == 4.0) {
		float n = floor(a), f = fract(uTime * (1.3 + h1(n)) + h1(n + 7.0)), v = 1.0 + h1(n + 3.0), z = fract(a);
		vec3 dir = d + (vec3(h1(n + 1.0), h1(n + 2.0), h1(n + 5.0)) - 0.5) * 0.9;
		p = m + dir * (0.25 + f * v * 0.6) + vec3(0.0, 0.55 * f - 0.9 * f * f, -uWind * f * 0.8);
		vTint = vec4(f, 0.0, step(0.38, L) * (1.0 - f), 1.0);
		card = vec2(s - 0.5, z < 0.05 ? 0.0 : z > 0.3 ? 0.5 : -0.5) * 0.05 * vTint.z;
	} else if (kind == 7.0 || kind == 8.0) {
		// the flaps of the scoop: aDir holds the middle, position the corner. They turn about their long axis
		float open = smoothstep(0.02, 0.5, uGas);
		vec3 e = position - aDir;
		if (kind == 8.0) e *= vec3(1.0, 1.0 - 0.86 * open, 1.0 - 0.86 * open);
		p = aDir + e * step(0.02, uGas);
	} else if (kind == 9.0) {
		float i = aFx.y;
		p = position + vec3(0.0, 0.05 + 0.42 * s, -0.05 * s) + vec3(sin(uTime * 7.0 + i * 2.1 + s * 6.0), 0.0, cos(uTime * 6.0 + i + s * 5.0)) * 0.022 * s;
		vTint = vec4(s, 0.0, 0.0, uHeat * sin(3.1416 * s) * 0.2);
		card = vec2(a * 0.03 * (1.0 + s), 0.0);
	} else if (kind == 11.0) {
		card = vec2(s, a) * 0.2; vF = vec4(s, a, 0.0, 0.0);
	}
	vec4 mvPosition = modelViewMatrix * (ground ? uFloor * vec4(p, 1.0) : vec4(p, 1.0));
	mvPosition.xy += card;
	gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}`;
const FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uGas, uTime, uLamp;
uniform vec3 uSrcA, uSrcB, uBeam;        // the row of flames, as a line on the car's left side; its left lamp
varying vec4 vTint;
varying vec3 vAt;
varying vec4 vF;
varying float vKind;
float both(float a, float b, float r) { float h = max(r - abs(a - b), 0.0) / r; return max(a, b) + h * h * r * 0.25; }

void main() {
	vec3 c = vec3(1.0); float alpha = 1.0;
	if (vKind < 0.5) {
		// how deep inside the flame this point is, in metres
		float u = vF.x, len = max(vF.z, 0.02), L = vF.w, T = vTint.x, id = vTint.z, seed = id * 1.7;
		float px = fwidth(vF.y) + 1e-5, R = 0.040 + 0.034 * L + 0.5 * min(px, 0.02), up = max(u, 0.0);      // a little fatter from afar: the rim takes its share
		float v = vF.y - len * up * (0.095 * sin(5.2 * up - T + seed) + 0.022 * sin(10.5 * up - 1.7 * T + seed * 2.0));
		float end = 0.90 + 0.08 * sin(T * 0.83 + seed), x = up / end;
		float k = R * (0.70 + 3.0 * up) * pow(max(1.0 - x, 0.0), 1.15) - abs(v) - max(u - end, 0.0) * len;
		for (int j = 0; j < 2; j++) {
			// a tongue that peels off one side, climbs, tears off and dies as a drop
			float g = T * 0.125 + float(j) * 0.5 + seed * 0.37, f = fract(g), way = float(j) * 2.0 - 1.0;
			float at = mix(0.16, 0.92, f * (0.55 + 0.45 * f)), l = mix(0.58, 0.36, f) * (1.0 - 0.85 * smoothstep(0.66, 1.0, f)), t = (u - at) / l, tc = clamp(t, 0.0, 1.0);
			float mid = way * R * (0.36 + 0.46 * f + (1.0 - 0.55 * f) * tc * tc * (1.5 - tc));
			float w = R * 0.68 * smoothstep(0.0, 0.22, f) * (1.0 - smoothstep(0.78, 1.0, f)) * 2.75 * sqrt(tc) * pow(1.0 - tc, 1.25);
			k = both(k, w - 0.005 * smoothstep(0.5, 0.8, f) - abs(v - mid) - max(max(-t, t - 1.0), 0.0) * l * len, 0.016);
		}
		k -= 0.003;                          // no hair at the tips
		float soft = max(fwidth(k), 1e-5), rim = max(0.0125, 1.2 * px);
		alpha = clamp(k / soft + 0.5, 0.0, 1.0);
		float body = clamp((k - rim) / soft + 0.5, 0.0, 1.0), heart = clamp((k - rim - R * (0.05 + 0.74 * up)) / soft + 0.5, 0.0, 1.0);
		vec3 red = mix(${lin(0xdf3a08)}, ${lin(0xbf1f06)}, smoothstep(0.1, 0.8, u));
		vec3 orange = mix(${lin(0xffb42c)}, ${lin(0xff7d10)}, smoothstep(0.1, 0.75, u));
		vec3 pale = mix(${lin(0xfff8cf)}, ${lin(0xffd23e)}, smoothstep(0.1, 0.62, u));
		c = mix(red, mix(orange, pale, heart), body);
		vec3 cold = mix(${lin(0x2f5cf0)}, mix(${lin(0x5b8dff)}, ${lin(0xd5ecff)}, heart), body);
		c = mix(c, cold, vTint.y);
	}
	else if (vKind < 1.5) {
		// four round lobes, light from above, eaten from below
		vec2 q = vF.xy * 1.15; float f = vF.z, k = 0.60 - length(q);
		for (int j = 0; j < 4; j++) { float g = float(j) * 1.571 + vF.w * 0.9 + f * 0.9; k = max(k, 0.42 - length(q - vec2(cos(g), sin(g)) * 0.40)); }
		k -= smoothstep(0.45, 1.0, f) * 0.62;
		float soft = max(fwidth(k), 1e-5);
		alpha = clamp(k / soft + 0.5, 0.0, 1.0);
		c = mix(${lin(0x8d8078)}, ${lin(0xd9cec2)}, smoothstep(-0.55, 0.35, q.y + 0.35 * k));
		c = mix(${lin(0xff8a1e)}, c, smoothstep(0.02, 0.3, f));
	}
	else if (vKind < 4.5) c = mix(${lin(0xffe98a)}, ${lin(0xff6a10)}, vTint.x);
	else if (vKind < 6.5) {
		// painted light: how near the row of flames is
		vec3 q = vec3(abs(vAt.x), vAt.yz), ab = uSrcB - uSrcA;
		bool ground = vKind > 5.5;
		if (ground) q.y = uSrcA.y - 0.02;
		q -= uSrcA; float t = clamp(dot(q, ab) / dot(ab, ab), 0.0, 1.0), d = length((q - ab * t) * (ground ? vec3(1.0, 1.0, 0.8) : vec3(1.0)));
		c = mix(${lin(0xff6a10)}, ${lin(0xffa02e)}, 0.35 + 0.4 * uGas);
		alpha = uGas * (ground ? 0.6 : 0.7) * pow(1.0 - smoothstep(0.0, ground ? 0.72 : 0.46, d), 1.5) * (0.9 + 0.1 * sin(uTime * 31.0));
	}
	else if (vKind < 7.5) c = ${lin(0x16110f)};
	else if (vKind < 8.5) c = ${lin(0xe9a93a)};
	else if (vKind < 9.5) { c = ${lin(0xfffaf0)}; alpha = vTint.w; }
	else if (vKind < 10.5) {
		// what the two lamps throw on the ground
		float far = vAt.z - uBeam.z, k = 0.0;
		for (int j = 0; j < 2; j++) { float e = abs(vAt.x - (j == 0 ? uBeam.x : -uBeam.x) * (1.0 + 0.16 * far)) / (0.16 + 0.30 * max(far, 0.0)); k = k + (1.0 - k) * (1.0 - smoothstep(0.25, 1.0, e)); }
		c = mix(${lin(0xfff0b4)}, ${lin(0xffd873)}, smoothstep(0.2, 2.2, far));
		alpha = uLamp * 0.62 * k * smoothstep(0.02, 0.42, far) * pow(1.0 - smoothstep(0.3, 2.35, far), 1.2);
	}
	else {
		float r = length(vF.xy);
		c = ${lin(0xfff6d2)}; alpha = uLamp * (0.55 * pow(max(1.0 - r, 0.0), 1.6) + 0.5 * (1.0 - smoothstep(0.34, 0.5, r)));
	}
	if (alpha < 0.004) discard;
	gl_FragColor = vec4(c, alpha);
	#include <colorspace_fragment>
	#include <fog_fragment>
}`;
/** Shared by all cars; each fills in its own numbers right before it is drawn. */
const list = (n) => Array.from({ length: n }, () => new THREE.Vector4());
const fireMat = new THREE.ShaderMaterial({
  name: 'car-fire', vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, toneMapped: false,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uPipe: { value: list(8) }, uMouth: { value: list(8) }, uDir: { value: list(8) }, uFloor: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uTime: { value: 0 }, uGas: { value: 0 }, uWind: { value: 0 }, uHeat: { value: 0 }, uLamp: { value: 0 }, uSrcA: { value: null }, uSrcB: { value: null }, uBeam: { value: null } },
});
const _inv = new THREE.Matrix4(), order = new Uint8Array(8), depth = new Float32Array(8);
function feed(renderer, scene, camera) {
  const u = fireMat.uniforms, f = this.userData.fire, { mouths } = f.T.spec.fire, eye = u.uEye.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(_inv.copy(this.matrixWorld).invert());
  // from the farthest pipe to the nearest
  for (let i = 0; i < 8; i++) { const { p, d } = mouths[i], x = p[0] + d[0] * 0.3 - eye.x, y = p[1] + d[1] * 0.3 - eye.y, z = p[2] + d[2] * 0.3 - eye.z, q = x * x + y * y + z * z; let j = i; for (; j > 0 && depth[j - 1] < q; j--) { depth[j] = depth[j - 1]; order[j] = order[j - 1]; } depth[j] = q; order[j] = i; }
  for (let j = 0; j < 8; j++) { const i = order[j], { p, d } = mouths[i]; u.uMouth.value[j].set(p[0], p[1], p[2], i); u.uDir.value[j].set(d[0], d[1], d[2], 0); u.uPipe.value[j].fromArray(f.pipe, i * 4); }
  u.uFloor.value.copy(f.chassis.matrix).invert(); u.uTime.value = f.t; u.uGas.value = f.glow; u.uWind.value = f.wind; u.uHeat.value = f.heat; u.uLamp.value = f.lamp; u.uSrcA.value = f.geo.srcA; u.uSrcB.value = f.geo.srcB; u.uBeam.value = f.geo.beam;
  fireMat.uniformsNeedUpdate = true;
}

// ---------------------------------------------------------------- geometry, one per type
function fireGeo(spec, tris) {
  const { mouths, intakes, cut, lamp } = spec.fire, pos = [], dir = [], fx = [], idx = [];
  const add = (p, d, ...f) => { pos.push(...p); dir.push(...d); fx.push(...f); return pos.length / 3 - 1; };
  // light first (it lies under the flames): ground on both sides, then the skin that looks at the pipes
  const [zf, zr] = [mouths[0].p[2], mouths[3].p[2]], [x0, y0] = mouths[3].p;
  for (const s of [1, -1]) { const q = [[0.05, 1.5], [1.35, 1.5], [1.35, -1.15], [0.05, -1.15]].map(([x, z]) => add([0, 0.5, 0], [s * x, 0.035, z], K.ground, 0, 0, 0)); if (s > 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  { const [z0, z1] = [lamp[2] + 0.02, lamp[2] + 2.4], q = [[-1.5, z0], [1.5, z0], [1.5, z1], [-1.5, z1]].map(([x, z]) => add([0, 0.5, 0], [x, 0.035, z], K.beam, 0, 0, 0)); idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  const on = new Sampler(tris, (t) => !t.lay && t.surf !== 'glass' && ['body', 'hood', 'doorL', 'doorR', 'body@3'].includes(t.part) && Math.max(...t.p.map((p) => Math.abs(p[0]))) < 0.47);
  const lay = { tri(a, b, c) { idx.push(...[a, b, c].map((p) => add(p, [0, 1, 0], K.glow, 0, 0, 0))); }, with(o, fn) { fn(this); }, flip: false };
  for (const s of ['left', 'right']) for (const poly of cut) on.decal(lay, s, poly, { off: 0.0185, face: 0.25, filter: (t) => t.surf !== 'chrome' });
  // the flaps
  for (const { p, r, tilt } of intakes) {
    const c = Math.cos(tilt), sn = Math.sin(tilt), at = (x, y, z) => [p[0] + x, p[1] + y * c + z * sn, p[2] - y * sn + z * c];
    for (const [kind, z, q] of [[K.hole, 0.0165, r * 0.99], [K.flap, 0.0215, r * 0.95]]) { const m = at(0, 0, z), n = 8, ring = Array.from({ length: n }, (_, j) => { const a = j / n * Math.PI * 2; return add(at(Math.cos(a) * q, Math.sin(a) * q, z), m, kind, 0, 0, 0); }); for (let j = 1; j + 1 < n; j++) idx.push(ring[0], ring[j], ring[j + 1]); }
  }
  for (const s of [1, -1]) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => add([s * lamp[0], lamp[1], lamp[2] + 0.1], [0, 1, 0], K.lens, 0, x, y)); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  // by slot, not by pipe: which pipe a slot stands for is decided before every picture (feed)
  const ROWS = 11;
  for (let i = 0; i < 8; i++) { const v = Array.from({ length: ROWS }, (_, j) => [-1, 1].map((a) => add(mouths[i].p, [0, 1, 0], K.flame, i, j / (ROWS - 1), a))); for (let j = 0; j + 1 < ROWS; j++) idx.push(v[j][0], v[j][1], v[j + 1][1], v[j][0], v[j + 1][1], v[j + 1][0]); }
  for (let i = 0; i < 8; i++) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => add(mouths[i].p, [0, 1, 0], K.puff, i, x, y)); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  for (let i = 0; i < 12; i++) { const j = (i * 3) % 8, a = i * 4, v = [[0, a], [0.5, a + 0.1], [1, a], [0.5, a + 0.6]].map(([s, e]) => add(mouths[j].p, [0, 1, 0], K.spark, j, s, e)); idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  mouths.forEach((m, i) => { const v = [0, 0.5, 1].map((s) => [-1, 1].map((a) => add(m.p, m.d, K.heat, i, s, a))); for (const j of [0, 1]) idx.push(v[j][0], v[j][1], v[j + 1][1], v[j][0], v[j + 1][1], v[j + 1][0]); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aDir', new THREE.BufferAttribute(new Float32Array(dir), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(fx), 4));
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0.2), 1.7);
  return { g, srcA: new THREE.Vector3(x0 + 0.03, y0 + 0.08, zf - 0.08), srcB: new THREE.Vector3(x0 + 0.05, y0 + 0.14, zr - 0.2), beam: new THREE.Vector3(...lamp) };
}

// ---------------------------------------------------------------- one car
let warmed = 0;      // frames the first fire of the game has been drawn empty, so that its program is ready before the first burst
export class Fire {
  /** T: typeKit, chassis: the leaning body, what burns moves with it. */
  constructor(T, chassis) {
    this.T = T; this.chassis = chassis;
    this.t = Math.random() * 50; this.pipe = new Float32Array(32); this.mesh = null; this.smoke = null;
    this.level = new Float32Array(8); this.pop = new Float32Array(8); this.wait = new Float32Array(8); this.blue = new Float32Array(8);
    this.puff = new Float32Array(8); this.smoky = new Uint8Array(8); this.lamp = 0; this.first = false;
    this.rate = Float32Array.from({ length: 8 }, (_, i) => 0.78 + 0.44 * ((i * 0.618) % 1));
    // the pipes of a side: longer towards the back, the two sides not alike; a blip reaches each a little later than the one before
    this.size = Float32Array.from([0.70, 0.90, 0.80, 1.04, 0.78, 0.68, 0.95, 1.0]); this.late = Float32Array.from([0.10, 0.16, 0.13, 0.19, 0.12, 0.09, 0.18, 0.15]);
    this.run = 0; this.blip = 0; this.k = 1; this.gas = 0; this.glow = 0; this.wind = 0; this.heat = 0; this.wave = 0; this.nextWave = 1; this.nextBlue = 2; this.quiet = 0; this.lifted = 0; this.blown = false; this.shake = 0;
    /** Told about what is heard: 'burst' (gas), 'pop'. For sounds; may stay empty. */
    this.heard = null;
  }
  get geo() { return this.T.get('fire', (on, spec) => fireGeo(spec, this.T.skin.tris)); }
  /** A blip of the gas: 0.8 s, k = how hard. */
  rev(k = 1) { this.k = Math.max(0.3, Math.min(1.3, k)); this.blip = BLIP; this.first = true; }
  /** n pipes pop, one after the other. puff: each leaves a small round cloud. */
  crackle(n, every, power, puff = false) { for (let j = 0, i = Math.floor(Math.random() * 8); j < n; j++, i = (i + 3 + Math.floor(Math.random() * 3)) % 8) { this.wait[i] = 0.001 + j * every * (0.7 + Math.random() * 0.6); this.pop[i] = -power * (0.75 + Math.random() * 0.4); this.smoky[i] = puff ? 1 : 0; } }

  /**
   * v: speed, acc: how it changes (m/s2, kit-motion.js), o: { stage, height: of the car over the floor, dead: no engine or on a hook,
   * covered: foam, water, paper, seated: somebody at the wheel, shut: no door open }. Returns how much the body shakes, -1..1.
   */
  update(dt, v, acc, o) {
    const av = Math.abs(v), lift = o.height > HIGH;
    if (lift || o.covered) this.quiet = QUIET; else if (this.quiet > 0) this.quiet -= av * dt;
    const may = !o.dead && !lift && !o.covered && o.shut && o.stage > 0;
    if (!may) { this.run = 0; this.blip = 0; this.first = false; this.off(dt); return 0; }
    // is the engine running?
    const was = this.run > 0;
    if (av > 0.15 || o.seated || this.blip > 0) this.run = RUN; else if (this.run > 0) this.run -= dt;
    const on = this.run > 0, burns = o.stage === 3 && this.quiet <= 0;
    if (o.stage === 3) this.ready();
    if (!on && !was) { this.off(dt); return 0; }
    this.t += dt;
    if (on && !was && this.blip <= 0) { if (burns) this.crackle(4, 0.13, 0.42); else if (o.stage < 3 && this.quiet <= 0) this.cough(3); }
    // the gas: from the push the car feels, or from rev()
    const push = acc * Math.sign(v || 1), drive = av > 0.3 ? smooth(1.4, 6, push) : 0, x = 1 - this.blip / BLIP;
    const blip = this.blip > 0 ? this.k * smooth(0, 0.12, x) * (1 - smooth(0.62, 1, x)) : 0;
    this.blip = Math.max(0, this.blip - dt);
    // a blip starts with a quick lick on two pipes, one on each side
    if (this.first) { this.first = false; if (burns) for (const i of [Math.floor(Math.random() * 4), 4 + Math.floor(Math.random() * 4)]) { this.pop[i] = 0.42 + Math.random() * 0.1; this.wait[i] = 0; this.smoky[i] = 0; } }
    const goal = Math.max(drive, blip), before = this.gas;
    this.gas += (goal - this.gas) * Math.min(1, dt * (goal > this.gas ? 16 : 9));
    if (before < 0.25 && this.gas >= 0.25) { if (burns) this.heard?.('burst'); if (!burns && o.stage < 3) this.cough(4); }
    // gas lifted at speed, or after a blip: it pops once or twice
    this.lifted -= dt;
    if (blip > 0.5) this.blown = true;
    if (this.lifted <= 0 && burns && ((push < -2.4 && av > 3.4) || (this.blown && blip < 0.2))) { this.lifted = 0.9; this.crackle(this.blown ? 2 : 2 + (Math.random() < 0.5 ? 1 : 0), 0.15, 0.7, true); }
    if (blip < 0.2) this.blown = false;
    this.shake = blip * (0.75 * Math.sin(this.t * 47) + 0.35);

    // every pipe for itself
    let most = 0, sum = 0;
    const P = this.pipe, idle = burns && this.gas < 0.06;
    this.nextBlue -= dt;
    if (idle && this.nextBlue <= 0) { this.nextBlue = 1.6 + Math.random() * 3.4; const i = Math.floor(Math.random() * 8); if (this.level[i] < 0.02) this.blue[i] = 1; }
    for (let i = 0; i < 8; i++) {
      const q = this.rate[i], beat = 0.8 + 0.13 * Math.sin(this.t * 17 * q + i * 2.4) + 0.12 * Math.sin(this.t * 29 * q + i * 4.1), want = burns && !(blip > drive && x < this.late[i]) ? this.gas * beat * this.size[i] : 0;
      this.level[i] += (want - this.level[i]) * Math.min(1, dt * (want > this.level[i] ? 13 + 15 * ((i * 0.73) % 1) : 7 + 7 * ((i * 0.41) % 1)));
      if (this.wait[i] > 0 && (this.wait[i] -= dt) <= 0 && this.pop[i] < 0) { this.pop[i] = -this.pop[i]; this.heard?.('pop'); if (this.smoky[i] && burns) this.puff[i] = 1; }
      const pop = this.pop[i] > 0 ? (this.pop[i] = Math.max(0, this.pop[i] - dt * 2.6)) : 0;
      this.blue[i] = Math.max(0, this.blue[i] - dt * 6);
      const hot = Math.max(this.level[i], burns ? pop : 0), l = Math.max(hot, 0.24 * Math.sin(Math.min(1, this.blue[i]) * Math.PI));
      P[i * 4] = l < 0.03 ? 0 : l; P[i * 4 + 1] = hot > 0.06 ? 0 : 1; P[i * 4 + 2] += dt * (11 + 5 * q); this.puff[i] = Math.max(0, this.puff[i] - dt * 1.7); P[i * 4 + 3] = this.puff[i];
      most = Math.max(most, P[i * 4], this.puff[i]); sum += Math.min(1, hot);
    }
    this.glow += (Math.min(1, sum / 5) - this.glow) * Math.min(1, dt * 20); if (this.glow < 0.004) this.glow = 0;
    this.lamp += ((this.glow > 0.12 ? 1 : 0) - this.lamp) * Math.min(1, dt * (this.glow > 0.12 ? 14 : 3.5)); if (this.lamp < 0.01) this.lamp = 0;      // the lamps shine up with the dynamo
    this.wind += (Math.min(1, Math.max(0, v) / 9) - this.wind) * Math.min(1, dt * 5);
    // hot air over the pipes, in waves
    this.nextWave -= dt; this.wave = Math.max(0, this.wave - dt);
    if (idle && av < 1.5 && this.nextWave <= 0) { this.nextWave = 2.6 + Math.random() * 1.8; this.wave = 1.3; }
    this.heat = this.wave > 0 ? Math.sin(this.wave / 1.3 * Math.PI) : 0;
    this.show(most > 0 || this.glow > 0 || this.lamp > 0 || this.heat > 0);
    this.puffs(dt);
    return this.shake;
  }
  off(dt) {
    if (this.gas || this.glow || this.heat || this.mesh?.visible) { this.gas = this.glow = this.heat = this.wave = this.shake = this.lamp = 0; this.puff.fill(0); this.level.fill(0); this.pop.fill(0); this.wait.fill(0); this.blue.fill(0); for (let i = 0; i < 8; i++) this.pipe[i * 4] = this.pipe[i * 4 + 3] = 0; }
    this.show(false); this.puffs(dt);
  }
  show(on) {
    if (!on && this.mesh && warmed > 0 && warmed < 4) { warmed++; return; }
    if (on && !this.mesh) this.ready();
    if (this.mesh) this.mesh.visible = on;
  }
  /** Made as soon as the car is a show car, not at its first burst. */
  ready() {
    if (this.mesh) return;
    const m = this.mesh = new THREE.Mesh(this.geo.g, fireMat); m.userData.fire = this; m.userData.gpuShape = true; m.onBeforeRender = feed; m.name = 'car-fire'; m.castShadow = m.receiveShadow = false; m.renderOrder = 1; this.chassis.add(m);
    m.visible = !warmed; if (!warmed) warmed = 1;
  }

  // ---- smoke out of the short pipes of a car that is not finished
  cough(n) {
    if (!this.smoke) { this.smoke = new Smoke(8); this.smoke.p = Array.from({ length: 8 }, () => ({ age: 1, m: 0, s: 1 })); this.chassis.add(this.smoke.mesh); this.smoke.mesh.visible = false; }
    for (let j = 0; j < n; j++) { const p = this.smoke.p.find((q) => q.age >= 1); if (!p) return; p.age = -j * 0.09; p.m = Math.floor(Math.random() * 8); p.s = 0.8 + Math.random() * 0.5; }
    this.smoke.mesh.visible = true;
  }
  puffs(dt) {
    if (!this.smoke?.mesh.visible) return;
    let alive = false;
    this.smoke.p.forEach((p, i) => {
      p.age += dt * 1.5; const a = Math.min(1, p.age), m = this.T.spec.fire.stubs[p.m]; if (a < 1) alive = true;
      this.smoke.put(i, Math.min(1, 0.35 + Math.max(0, a) * 0.65), m.p[0] + m.d[0] * a * 0.35, m.p[1] + a * 0.5, m.p[2] - a * 0.45, a > 0 && a < 1 ? (0.1 + a * 0.2) * p.s * (a > 0.7 ? (1 - a) / 0.3 : 1) : 0, a * 3 + i);
    });
    this.smoke.done(); if (!alive) this.smoke.mesh.visible = false;
  }
}
