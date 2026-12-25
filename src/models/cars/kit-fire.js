// Fire out of open pipes (spec.fire = { mouths, intakes, cut, stubs }, see types/hotrod.js).
//
// What burns is decided here from what the car already knows: its speed, its acceleration and whether its engine can run.
//   engine starts     a crackle over a few pipes         gas given        long flames, every pipe at its own pace
//   gas lifted fast   two or three pops                   rev()            a blip of the gas of 0.8 s
//   idling            heat shimmer in waves, now and then a tiny blue lick
//   nobody in it      after a few seconds standing the engine is off: nothing
// A car that is not finished yet (stages 1 and 2) coughs smoke instead.
//
// What it looks like is one mesh for everything, moved in the vertex shader, only drawn while there is something to see:
// two nested solid shells per flame (the outer one shows its inside, so it stands round the inner one as an orange rim from
// every side), a drop that tears off the tip, sparks, the flaps of the scoop, and the light on the car and on the ground as
// painted glow. No light source, no additive blending: it has to read on a bright floor at noon.
import * as THREE from 'three';
import { smooth } from './kit-mesh.js';
import { Sampler } from './kit-skin.js';
import { Smoke } from './kit-fx.js';

const BLIP = 0.8, RUN = 3.5;             // length of rev(); seconds the engine goes on idling with nobody at the wheel
const QUIET = 3.5;                       // metres a car must drive out of a booth, a wash or off a lift before it may burn
const HIGH = 0.3;                        // standing higher than this it is on a lift (a turntable is lower)
const K = { outer: 0, inner: 1, dropO: 2, dropI: 3, spark: 4, glow: 5, ground: 6, hole: 7, flap: 8, heat: 9 };

const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

// ---------------------------------------------------------------- shader
const VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
attribute vec3 aDir;
attribute vec4 aFx;                      // kind, pipe, along 0..1, across (angle or -1..1)
uniform vec4 uPipe[8];                   // length 0..1, blue 0..1, own clock, thickness
uniform mat4 uFloor;                     // from the floor under the car to the leaning body this mesh hangs on
uniform float uTime, uGas, uWind, uHeat;
varying vec4 vTint;
varying vec3 vAt;
varying float vKind;
float h1(float p) { return fract(sin(p * 91.3458) * 47453.5453); }

void main() {
	float kind = aFx.x, s = aFx.z, a = aFx.w;
	vec4 P = uPipe[int(aFx.y + 0.5)];
	vec3 p = position;
	float L = P.x, len = 0.62 * L, T = P.z, id = aFx.y;
	bool ground = kind > 5.5 && kind < 6.5;
	if (ground) p = aDir;                  // its corners lie outside the car; kept out of the position attribute, so the car's box stays the car's
	vKind = kind; vAt = p; vTint = vec4(0.0, 0.0, 0.0, 1.0);
	// the way of the gas: out of the pipe, then up with its own heat and back with the wind
	vec3 rise = vec3(0.0, 0.52 - 0.30 * uWind, -0.12 - 0.62 * uWind);
	vec3 side = normalize(cross(aDir, vec3(0.0, 0.0, 1.0))), over = cross(side, aDir);
	#define WAY(q) (position + aDir * len * (q) * (1.0 - 0.25 * (q)) + rise * len * (q) * (q) + (side * sin(T * 1.0 - (q) * 5.2) + over * 0.8 * sin(T * 1.37 + 1.7 - (q) * 4.4)) * 0.085 * L * (q) * (0.35 + (q)))
	if (kind < 3.5) {
		bool inner = kind == 1.0 || kind == 3.0;
		vec3 c; float r;
		float fat = 0.052 + 0.040 * L;
		if (kind < 1.5) {
			float q = inner ? s * 0.70 : s;
			c = WAY(q);
			// a drop shape: narrow in the pipe, fat in the first third, a long thin end
			r = (inner ? 0.60 : 1.0) * fat * (0.86 + 1.5 * s * (1.0 - s) * (1.0 - s) * 2.2) * pow(max(0.0, 1.0 - s), 0.62);
			r *= 1.0 + 0.16 * sin(a * 2.0 + T * 1.9 - s * 7.0) * s * 2.0;
		} else {
			// the torn-off tip: it leaves the flame, shrinks and is gone
			float f = fract(T * 0.17 + h1(id)), on = step(0.3, L) * smoothstep(0.0, 0.12, f);
			c = WAY(0.86 + 0.62 * f);
			r = (inner ? 0.5 : 1.0) * 0.052 * L * (1.0 - f) * on;
			c += normalize(aDir + rise) * (s - 0.5) * r * (inner ? 2.2 : 3.2);
			r *= s < 0.01 ? 0.0 : 1.0 - abs(s - 0.4) / 0.6;
		}
		r *= step(0.02, L);
		p = c + (side * cos(a) + over * sin(a)) * r;
		vTint = vec4(s, P.y, L, 1.0);
	} else if (kind < 4.5) {
		float n = floor(a), f = fract(uTime * (1.3 + h1(n)) + h1(n + 7.0)), v = 1.0 + h1(n + 3.0);
		vec3 dir = aDir + (vec3(h1(n + 1.0), h1(n + 2.0), h1(n + 5.0)) - 0.5) * 0.9;
		p = position + dir * f * v * 0.75 + vec3(0.0, 0.55 * f - 0.9 * f * f, -uWind * f * 0.8);
		vTint = vec4(f, 0.0, step(0.38, L) * (1.0 - f), 1.0);
	} else if (kind > 6.5 && kind < 8.5) {
		// the flaps of the scoop: aDir holds the middle, position the corner. They turn about their long axis
		float open = smoothstep(0.02, 0.5, uGas);
		vec3 d = position - aDir;
		if (kind > 7.5) d *= vec3(1.0, 1.0 - 0.86 * open, 1.0 - 0.86 * open);
		p = aDir + d * step(0.02, uGas);
	} else if (kind > 8.5) {
		p = position + vec3(0.0, 0.05 + 0.42 * s, -0.05 * s) + vec3(sin(uTime * 7.0 + id * 2.1 + s * 6.0), 0.0, cos(uTime * 6.0 + id + s * 5.0)) * 0.022 * s;
		vTint = vec4(s, 0.0, 0.0, uHeat * sin(3.1416 * s) * 0.2);
	}
	vec4 mvPosition = modelViewMatrix * (ground ? uFloor * vec4(p, 1.0) : vec4(p, 1.0));
	if (kind == 4.0) mvPosition.xy += vec2(aFx.z - 0.5, fract(a) < 0.05 ? 0.0 : fract(a) > 0.3 ? 0.5 : -0.5) * 0.06 * vTint.z;
	if (kind > 8.5) mvPosition.x += a * 0.03 * (1.0 + s);
	gl_Position = projectionMatrix * mvPosition;
	#include <fog_vertex>
}`;
const FRAG = /* glsl */`
#include <common>
#include <fog_pars_fragment>
uniform float uGas, uTime;
uniform vec3 uSrcA, uSrcB;               // the row of flames, as a line on the car's left side
varying vec4 vTint;
varying vec3 vAt;
varying float vKind;
void main() {
	vec3 c = vec3(1.0); float alpha = 1.0, s = vTint.x, blue = vTint.y;
	if (vKind < 0.5) { c = mix(mix(${lin(0xff8a12)}, ${lin(0xff5a0a)}, smoothstep(0.05, 0.5, s)), ${lin(0xe5300a)}, smoothstep(0.5, 1.0, s)); c = mix(c, ${lin(0x3b6bff)}, blue); }
	else if (vKind < 1.5) { c = mix(mix(${lin(0xfff7c8)}, ${lin(0xffe152)}, smoothstep(0.08, 0.5, s)), ${lin(0xffb01f)}, smoothstep(0.5, 1.0, s)); c = mix(c, ${lin(0xc4e6ff)}, blue); }
	else if (vKind < 2.5) c = ${lin(0xff5208)};
	else if (vKind < 3.5) c = ${lin(0xffd23c)};
	else if (vKind < 4.5) c = mix(${lin(0xffe98a)}, ${lin(0xff6a10)}, s);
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
	else { c = ${lin(0xfffaf0)}; alpha = vTint.w; }
	if (alpha < 0.004) discard;
	gl_FragColor = vec4(c, alpha);
	#include <colorspace_fragment>
	#include <fog_fragment>
}`;
/** Shared by all cars; each fills in its own numbers right before it is drawn. */
const fireMat = new THREE.ShaderMaterial({
  name: 'car-fire', vertexShader: VERT, fragmentShader: FRAG, transparent: true, fog: true, toneMapped: false,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uPipe: { value: null }, uFloor: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uGas: { value: 0 }, uWind: { value: 0 }, uHeat: { value: 0 }, uSrcA: { value: new THREE.Vector3() }, uSrcB: { value: new THREE.Vector3() } },
});
function feed() {
  const u = fireMat.uniforms, f = this.userData.fire;
  u.uPipe.value = f.pipe; u.uFloor.value.copy(f.chassis.matrix).invert(); u.uTime.value = f.t; u.uGas.value = f.glow; u.uWind.value = f.wind; u.uHeat.value = f.heat; u.uSrcA.value = f.geo.srcA; u.uSrcB.value = f.geo.srcB;
  fireMat.uniformsNeedUpdate = true;
}

// ---------------------------------------------------------------- geometry, one per type
function fireGeo(spec, tris) {
  const { mouths, intakes, cut } = spec.fire, pos = [], dir = [], fx = [], idx = [];
  const add = (p, d, ...f) => { pos.push(...p); dir.push(...d); fx.push(...f); return pos.length / 3 - 1; };
  /** A closed shell round the way of pipe i. back: only its far side is drawn. */
  const shell = (m, i, kind, S, n, back) => {
    const rows = S.map((s) => (s === S[S.length - 1] || s === -1 ? [add(m.p, m.d, kind, i, Math.max(0, s), 0)] : Array.from({ length: n }, (_, j) => add(m.p, m.d, kind, i, s, j / n * Math.PI * 2))));
    const tri = (a, b, c) => (back ? idx.push(a, b, c) : idx.push(a, c, b));
    for (let r = 0; r + 1 < rows.length; r++) { const A = rows[r], B = rows[r + 1]; for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (A.length === 1) tri(A[0], B[k], B[j]); else if (B.length === 1) tri(A[j], A[k], B[0]); else { tri(A[j], A[k], B[k]); tri(A[j], B[k], B[j]); } } }
  };
  // light first (it lies under the flames): ground on both sides, then the skin that looks at the pipes
  const [zf, zr] = [mouths[0].p[2], mouths[3].p[2]], [x0, y0] = mouths[3].p;
  for (const s of [1, -1]) { const q = [[0.05, 1.5], [1.35, 1.5], [1.35, -1.15], [0.05, -1.15]].map(([x, z]) => add([0, 0.5, 0], [s * x, 0.035, z], K.ground, 0, 0, 0)); if (s > 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  const on = new Sampler(tris, (t) => !t.lay && t.surf !== 'glass' && ['body', 'hood', 'doorL', 'doorR', 'body@3'].includes(t.part) && Math.max(...t.p.map((p) => Math.abs(p[0]))) < 0.47);
  const lay = { tri(a, b, c) { idx.push(...[a, b, c].map((p) => add(p, [0, 1, 0], K.glow, 0, 0, 0))); }, with(o, fn) { fn(this); }, flip: false };
  for (const s of ['left', 'right']) for (const poly of cut) on.decal(lay, s, poly, { off: 0.0185, face: 0.25, filter: (t) => t.surf !== 'chrome' });
  // the flaps
  for (const { p, r, tilt } of intakes) {
    const c = Math.cos(tilt), sn = Math.sin(tilt), at = (x, y, z) => [p[0] + x, p[1] + y * c + z * sn, p[2] - y * sn + z * c];
    for (const [kind, z, q] of [[K.hole, 0.0165, r * 0.99], [K.flap, 0.0215, r * 0.95]]) { const m = at(0, 0, z), n = 8, ring = Array.from({ length: n }, (_, j) => { const a = j / n * Math.PI * 2; return add(at(Math.cos(a) * q, Math.sin(a) * q, z), m, kind, 0, 0, 0); }); for (let j = 1; j + 1 < n; j++) idx.push(ring[0], ring[j], ring[j + 1]); }
  }
  mouths.forEach((m, i) => {
    shell(m, i, K.outer, [0, 0.14, 0.34, 0.6, 0.82, 1], 6, true); shell(m, i, K.inner, [0, 0.2, 0.45, 0.75, 1], 5, false);
    shell(m, i, K.dropO, [-1, 0.4, 1], 4, true); shell(m, i, K.dropI, [-1, 0.4, 1], 4, false);
  });
  for (let i = 0; i < 12; i++) { const m = mouths[(i * 3) % 8], a = i * 4, v = [[0, a], [0.5, a + 0.1], [1, a], [0.5, a + 0.6]].map(([s, e]) => add(m.p, m.d, K.spark, (i * 3) % 8, s, e)); idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  mouths.forEach((m, i) => { const v = [0, 0.5, 1].map((s) => [-1, 1].map((a) => add(m.p, m.d, K.heat, i, s, a))); for (const j of [0, 1]) idx.push(v[j][0], v[j][1], v[j + 1][1], v[j][0], v[j + 1][1], v[j + 1][0]); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aDir', new THREE.BufferAttribute(new Float32Array(dir), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(fx), 4));
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0.2), 1.7);
  return { g, srcA: new THREE.Vector3(x0 + 0.03, y0 + 0.08, zf - 0.08), srcB: new THREE.Vector3(x0 + 0.05, y0 + 0.14, zr - 0.2) };
}

// ---------------------------------------------------------------- one car
let warmed = 0;      // frames the first fire of the game has been drawn empty, so that its program is ready before the first burst
export class Fire {
  /** T: typeKit, chassis: the leaning body, what burns moves with it. */
  constructor(T, chassis) {
    this.T = T; this.chassis = chassis;
    this.t = Math.random() * 50; this.pipe = new Float32Array(32); this.mesh = null; this.smoke = null;
    this.level = new Float32Array(8); this.pop = new Float32Array(8); this.wait = new Float32Array(8); this.blue = new Float32Array(8);
    this.rate = Float32Array.from({ length: 8 }, (_, i) => 0.78 + 0.44 * ((i * 0.618) % 1));
    this.run = 0; this.blip = 0; this.k = 1; this.gas = 0; this.glow = 0; this.wind = 0; this.heat = 0; this.wave = 0; this.nextWave = 1; this.nextBlue = 2; this.quiet = 0; this.lifted = 0; this.blown = false; this.shake = 0;
    /** Told about what is heard: 'burst' (gas), 'pop'. For sounds; may stay empty. */
    this.heard = null;
  }
  get geo() { return this.T.get('fire', (on, spec) => fireGeo(spec, this.T.skin.tris)); }
  /** A blip of the gas: 0.8 s, k = how hard. */
  rev(k = 1) { this.k = Math.max(0.3, Math.min(1.3, k)); this.blip = BLIP; }
  /** n pipes pop, one after the other. */
  crackle(n, every, power) { for (let j = 0, i = Math.floor(Math.random() * 8); j < n; j++, i = (i + 3 + Math.floor(Math.random() * 3)) % 8) { this.wait[i] = 0.001 + j * every * (0.7 + Math.random() * 0.6); this.pop[i] = -power * (0.75 + Math.random() * 0.4); } }

  /**
   * v: speed, acc: how it changes (m/s2, kit-motion.js), o: { stage, height: of the car over the floor, dead: no engine or on a hook,
   * covered: foam, water, paper, seated: somebody at the wheel, shut: no door open }. Returns how much the body shakes, -1..1.
   */
  update(dt, v, acc, o) {
    const av = Math.abs(v), lift = o.height > HIGH;
    if (lift || o.covered) this.quiet = QUIET; else if (this.quiet > 0) this.quiet -= av * dt;
    const may = !o.dead && !lift && !o.covered && o.shut && o.stage > 0;
    if (!may) { this.run = 0; this.blip = 0; this.off(dt); return 0; }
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
    const goal = Math.max(drive, blip), before = this.gas;
    this.gas += (goal - this.gas) * Math.min(1, dt * (goal > this.gas ? 16 : 9));
    if (before < 0.25 && this.gas >= 0.25) { if (burns) this.heard?.('burst'); if (!burns && o.stage < 3) this.cough(4); }
    // gas lifted at speed, or after a blip: it pops once or twice
    this.lifted -= dt;
    if (blip > 0.5) this.blown = true;
    if (this.lifted <= 0 && burns && ((push < -2.4 && av > 3.4) || (this.blown && blip < 0.2))) { this.lifted = 0.9; this.crackle(2 + (Math.random() < 0.5 ? 1 : 0), 0.13, 0.85); }
    if (blip < 0.2) this.blown = false;
    this.shake = blip * (0.75 * Math.sin(this.t * 47) + 0.35);

    // every pipe for itself
    let most = 0, sum = 0;
    const P = this.pipe, idle = burns && this.gas < 0.06;
    this.nextBlue -= dt;
    if (idle && this.nextBlue <= 0) { this.nextBlue = 1.6 + Math.random() * 3.4; const i = Math.floor(Math.random() * 8); if (this.level[i] < 0.02) this.blue[i] = 1; }
    for (let i = 0; i < 8; i++) {
      const q = this.rate[i], beat = 0.8 + 0.13 * Math.sin(this.t * 17 * q + i * 2.4) + 0.12 * Math.sin(this.t * 29 * q + i * 4.1), want = burns ? this.gas * beat * (0.7 + 0.38 * ((i * 0.618 + 0.2) % 1)) : 0;
      this.level[i] += (want - this.level[i]) * Math.min(1, dt * (want > this.level[i] ? 13 + 15 * ((i * 0.73) % 1) : 7 + 7 * ((i * 0.41) % 1)));
      if (this.wait[i] > 0 && (this.wait[i] -= dt) <= 0 && this.pop[i] < 0) { this.pop[i] = -this.pop[i]; this.heard?.('pop'); }
      const pop = this.pop[i] > 0 ? (this.pop[i] = Math.max(0, this.pop[i] - dt * 2.6)) : 0;
      this.blue[i] = Math.max(0, this.blue[i] - dt * 6);
      const hot = Math.max(this.level[i], burns ? pop : 0), l = Math.max(hot, 0.24 * Math.sin(Math.min(1, this.blue[i]) * Math.PI));
      P[i * 4] = l < 0.03 ? 0 : l; P[i * 4 + 1] = hot > 0.06 ? 0 : 1; P[i * 4 + 2] += dt * (19 + 8 * q); P[i * 4 + 3] = q;
      most = Math.max(most, P[i * 4]); sum += Math.min(1, hot);
    }
    this.glow += (Math.min(1, sum / 5) - this.glow) * Math.min(1, dt * 20); if (this.glow < 0.004) this.glow = 0;
    this.wind += (Math.min(1, Math.max(0, v) / 9) - this.wind) * Math.min(1, dt * 5);
    // hot air over the pipes, in waves
    this.nextWave -= dt; this.wave = Math.max(0, this.wave - dt);
    if (idle && av < 1.5 && this.nextWave <= 0) { this.nextWave = 2.6 + Math.random() * 1.8; this.wave = 1.3; }
    this.heat = this.wave > 0 ? Math.sin(this.wave / 1.3 * Math.PI) : 0;
    this.show(most > 0 || this.glow > 0 || this.heat > 0);
    this.puffs(dt);
    return this.shake;
  }
  off(dt) {
    if (this.gas || this.glow || this.heat || this.mesh?.visible) { this.gas = this.glow = this.heat = this.wave = this.shake = 0; this.level.fill(0); this.pop.fill(0); this.wait.fill(0); this.blue.fill(0); for (let i = 0; i < 8; i++) this.pipe[i * 4] = 0; }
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
