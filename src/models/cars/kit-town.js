// The town states drawn on a car's own skin: road dirt, water, dull or mirror finish, the spreading new paint, stripes,
// masked trim, rust. One more shared material (`townMat`) that works them all out per pixel from the place on the car, so
// they follow every curve, cost no triangles and no draw call, and cannot flicker: there is no second layer.
//
// A car wears townMat only while it has such a state, else the plain carMat. What differs per car (how dirty, which paint)
// lives in its Town object; `feed` hands it to the shader right before each of its meshes is drawn (three's
// uniformsNeedUpdate), so there is one material and one program for all cars. The first car of a game is drawn once with
// it (warm), so the program is compiled while the game loads and not when the first dirty car drives in.
import * as THREE from 'three';
import { SKY } from './kit-mat.js';
import { mulberry32 } from '../voxel.js';

/** What a mesh is: the skin, a wheel, the paint damage lying on the skin, masking paper, foam. */
export const KIND = { skin: 0, wheel: 1, damage: 2, paper: 3, foam: 4 };
const NOWHERE = 9;        // sweep position in front of every car: nothing is new paint yet (the nose, z = +1.4, comes first)

/** One car's values. */
export class Town {
  constructor(s) {
    this.dims = new THREE.Vector4(s.ax, s.axR, s.rf ?? s.r, s.r);
    this.body = new THREE.Vector4(s.sill, s.yb, s.top, s.L / 2);
    const w = s.cabin.cols[0], b = s.stripeAt ?? [0.06, 0.17];
    this.lines = new THREE.Vector4(b[0], b[1], w.base[1], s.cabin.cols[1].base[0]);   // stripe from, to (|x|); foot of the windshield: z, half width
    this.dirt = 0; this.mask = 0; this.wear = 0;
    this.water = new THREE.Vector2(0, 0);                    // how wet, seconds since it got wet
    this.paint = new THREE.Color(); this.sweep = NOWHERE;     // new paint in front of this z
    this.stripe = new THREE.Color(); this.striped = 0;
    this.deep = s.deep ?? (s.restore ? 1 : 0);               // polished paint of a classic or a club car is deeper
    this.gloss = new THREE.Vector4(0.5, 0.5, 0.5, 0.5);
    this.foam = new THREE.Vector4(0, 0, 0, 0);               // amount, rinsing 0/1, tri-colour 0/1, slide
  }
  /** Does the skin need the town material? */
  get skin() { const g = this.gloss; return this.dirt > 0 || this.water.x > 0 || this.mask > 0 || this.wear > 0 || this.striped > 0 || this.sweep < NOWHERE || g.x !== 0.5 || g.y !== 0.5 || g.z !== 0.5 || g.w !== 0.5; }
  /** ... and the wheels? */
  get wheels() { return this.dirt > 0 || this.water.x > 0 || this.wear > 0; }
}
Town.NOWHERE = NOWHERE;

/** 128 x 128 random numbers for noise(): x = a layer, y = the layer above it (the same numbers, shifted), z and w spare. */
function noiseMap() {
  const N = 128, rnd = mulberry32(5), a = Float32Array.from({ length: N * N * 3 }, rnd), d = new Uint16Array(N * N * 4), half = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, up = ((y + 17) % N) * N + (x + 37) % N;
    d.set([half(a[i]), half(a[up]), half(a[N * N + i]), half(a[N * N * 2 + i])], i * 4);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const lin = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
export const PAPER = 0xe9dcb8, TAPE = 0x3f86cf;

const VERT_HEAD = /* glsl */`
#include <common>
attribute vec4 aSurf;
attribute vec4 aFoam;       // foam only: the way back under the skin, and when this spot gets covered
uniform float uKind;
uniform vec4 uFoam;
uniform vec4 uBody;
varying vec4 vSurf;
varying vec3 vCar;
varying vec3 vCarN;
`;
// Foam: every point swells out of the skin and sinks back under it. It comes on from the nose to the tail; rinsed, the
// roof clears first and what is left slides down the flanks. Under the skin it cannot be seen, so its edge is a soft
// rounded line where the suds meet the paint.
const VERT_FOAM = /* glsl */`
#include <begin_vertex>
	vSurf = aSurf; vCar = position; vCarN = normal;
	if (uKind > 3.5) {
		float high = clamp((position.y - uBody.x) / (uBody.z - uBody.x), 0.0, 1.0);
		float late = uFoam.y > 0.5 ? high * 0.42 + aFoam.w * 0.18 : (0.5 - position.z / (2.0 * uBody.w)) * 0.45 + aFoam.w * 0.15;
		float c = smoothstep(late, late + 0.4, uFoam.x);
		transformed -= aFoam.xyz * (1.0 - c);
		float side = 1.0 - smoothstep(0.3, 0.8, normal.y);
		transformed.y -= min(uFoam.w * side * (0.6 + 0.8 * aFoam.w), max(0.0, transformed.y - uBody.x - 0.03));
	}
`;

const FRAG_HEAD = /* glsl */`
#include <common>
uniform float uKind, uDirt, uMask, uWear, uSweep, uStriped, uDeep;
uniform vec4 uTurn;      // the car's own x and z axes in the world: (x.x, x.z, z.x, z.z)
uniform vec2 uWater;
uniform vec3 uPaint, uStripe;
uniform vec4 uDims, uBody, uLines, uGloss, uFoam;
varying vec3 vCar;
varying vec3 vCarN;
${SKY}
uniform sampler2D uNoise;   // see noiseMap()
float hash3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float hash1(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
const mat3 TURN = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);      // so no blot follows the car's axes
// smooth noise 0..1 in space with one texture read: the texture filter blends x and y, its second channel is the next layer
float noise(vec3 p) {
	p = TURN * p + 40.0; vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
	vec2 n = texture2D(uNoise, (i.xy + vec2(37.0, 17.0) * i.z + f.xy + 0.5) / 128.0).xy;
	return mix(n.x, n.y, f.z);
}
// 0 in the crease between two bubbles .. 1 on top of one
float bubbles(vec3 p) {
	p = TURN * p + 40.0;
	vec3 i = floor(p - 0.5); float near = 9.0;
	for (int k = 0; k < 8; k++) {
		vec3 c = i + vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
		vec3 d = c + 0.2 + texture2D(uNoise, (c.xy + vec2(37.0, 17.0) * c.z + 0.5) / 128.0).xzw * 0.6 - p;
		near = min(near, dot(d, d));
	}
	return clamp(1.0 - near * 1.5, 0.0, 1.0);
}
// spray thrown back by a wheel: 1 just behind it, fading out towards the tail
float spray(float z, float r) { return smoothstep(r * 0.55, r, z) * (1.0 - smoothstep(r + 0.12, r + 0.7, z)); }
`;

// Colour and finish of one pixel. S starts as the surface of the skin (clear coat, mirror, glow, paint share).
const FRAG_COLOR = /* glsl */`
#include <color_fragment>
	vec4 S = vSurf;
	float shine = 0.0;                      // extra reflection on top of the normal finish
	float relief = 0.0;                     // height in metres of creases, bubbles and drops on the surface
	vec3 N = normalize(vCarN);
	bool wheel = uKind > 0.5 && uKind < 1.5, damage = uKind > 1.5 && uKind < 2.5, paper = uKind > 2.5 && uKind < 3.5, foam = uKind > 3.5;
	float up = smoothstep(0.45, 0.9, N.y);
	bool painted = !wheel && S.w > 0.2, second = !wheel && S.w > 0.12 && S.w < 0.2;      // second: a roof or panel in another paint
	float own = second ? 1.0 : S.w;
	bool inside = S.w > 0.02 && S.w < 0.045, glass = S.x > 0.88 && S.w < 0.01;

	if (!foam && uWear > 0.0) {             // a wreck (1) or a half-restored car (0.5): sun-bleached, primer patches, rust
		float big = noise(vCar * 3.1 + 3.0), mid = noise(vCar * 9.0), fine = noise(vCar * 21.0);
		float low = wheel ? 0.55 : 1.0 - smoothstep(uBody.x, uBody.y + 0.1, vCar.y);
		float eat = big * 0.5 + mid * 0.35 + fine * 0.15 + low * 0.2 * uWear;
		vec3 rust = mix(${lin(0x5c2a16)}, ${lin(0xb0602f)}, clamp(mid * 0.6 + fine * 0.6 - 0.1, 0.0, 1.0));
		if (painted || second || S.y > 0.2) {
			float grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grey * 0.8 + 0.1), 0.42 * uWear);
			float primer = smoothstep(0.60, 0.62, noise(vCar * vec3(3.4, 5.0, 2.8) + 9.0) + (fine - 0.5) * 0.08) * step(S.y, 0.2);
			diffuseColor.rgb = mix(diffuseColor.rgb, ${lin(0x9ba1a6)} * mix(1.0, own, 0.6), primer * 0.95);
			float line = mix(0.84, 0.56, uWear), r = smoothstep(line, line + 0.09, eat);
			diffuseColor.rgb = mix(diffuseColor.rgb, rust * mix(0.6, 1.0, own), r);
			S.x *= 1.0 - max(r, max(primer * 0.8, 0.5 * uWear)); S.y *= 1.0 - max(r, 0.6 * uWear);
		} else if (glass) { diffuseColor.rgb = mix(diffuseColor.rgb, ${lin(0x8d8a7a)}, uWear * (0.25 + 0.4 * mid)); S.x *= 1.0 - 0.6 * uWear; }
	}

	// the new paint, from the nose to the line uSweep; its edge is a soft spray edge, the freshest strip is still wet
	float ahead = vCar.z - uSweep;
	float fresh = 0.0;
	if (ahead > -0.2 && !wheel && !foam) {
		ahead += (noise(vCar * 8.0) - 0.5) * 0.12;
		fresh = smoothstep(-0.06, 0.07, ahead);
		if (painted || damage) { diffuseColor.rgb = mix(diffuseColor.rgb, uPaint * (damage ? 1.0 : S.w), fresh); S.x = mix(S.x, 0.59, fresh); shine += 0.5 * fresh * (1.0 - smoothstep(0.1, 0.5, ahead)); }
	}
	// racing stripes along the whole car; a stripe the type has from the factory takes the colour too
	if (uStriped > 0.5 && uKind < 0.5) {
		float x = abs(vCar.x), w = max(fwidth(x), 0.0015);
		float band = smoothstep(uLines.x - w, uLines.x + w, x) * (1.0 - smoothstep(uLines.y - w, uLines.y + w, x));
		if (painted || second) diffuseColor.rgb = mix(diffuseColor.rgb, uStripe * own, band);
		else if (S.w > 0.05) diffuseColor.rgb = uStripe;
	}
	// masking: whatever is not painted is wrapped, chrome in blue tape, the rest in paper (the big sheets are real geometry)
	bool wrapped = paper || (uMask > 0.5 && uKind < 0.5 && !painted && !inside && (S.w < 0.05 || second));
	if (wrapped) {
		if (!paper) diffuseColor.rgb = S.y > 0.2 ? ${lin(TAPE)} : ${lin(PAPER)};
		float a = noise(vCar * 11.0), b = noise(vCar * 11.0 + 23.0);
		float crease = abs(a - 0.5) + abs(b - 0.5);
		diffuseColor.rgb *= 0.86 + 0.2 * smoothstep(0.0, 0.3, crease);
		relief = min(crease, 0.35) * 0.05;
		diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, fresh * (0.25 + 0.3 * a));       // overspray
		S = vec4(0.0);
	}

	if (!wrapped && !foam && !wheel) {      // finish of each side: front, +x, back, -x; the tops belong to the nearest side
		vec2 q = vec2(vCar.x / 0.7, vCar.z / uBody.w);
		vec4 side = vec4(max(N.z, 0.0), max(N.x, 0.0), max(-N.z, 0.0), max(-N.x, 0.0)) * (1.0 - up)
			+ vec4(max(q.y, 0.0), max(q.x, 0.0), max(-q.y, 0.0), max(-q.x, 0.0)) * up + 0.001;
		side *= side;
		float g = dot(side, uGloss) / dot(side, vec4(1.0)) - 0.5;
		if (g < -0.01) {
			float d = -2.0 * g, veil = d * (0.75 + 0.5 * noise(vCar * 6.0));
			float grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
			diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grey) * 0.75 + vec3(0.17, 0.165, 0.155), 0.42 * veil);
			S.x *= 1.0 - 0.95 * d; S.y *= 1.0 - 0.65 * d;
		} else if (g > 0.01) {
			shine += 2.0 * g;
			if (uDeep > 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))), diffuseColor.rgb, 1.32 - 0.4 * diffuseColor.r)) * 1.05, 2.0 * g * S.w);      // a club car: richer, never darker
			else diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * 1.3, (0.3 + 0.55 * uDeep) * g * S.w);     // deeper colour; a classic's many coats (uDeep) keep theirs under the reflections
		}
	}

	if (uDirt > 0.0 && !foam && !wrapped) {
		float D = uDirt, r1 = noise(vCar * 7.0 + 2.0), r2 = noise(vCar * 19.0), n = r1 * 0.65 + r2 * 0.35;
		float mud, dust, film = 0.06 + 0.1 * D;
		if (wheel) { mud = clamp(D * (0.25 + 1.1 * n), 0.0, 0.92); dust = 0.3 * D; }
		else {
			// how high the road film reaches: up behind the wheels and on the tail, a little on the nose
			float H = uBody.x + mix(-0.02, 0.2, D);
			H += spray(uDims.x - vCar.z, uDims.z) * (0.08 + 0.26 * D) + spray(uDims.y - vCar.z, uDims.w) * (0.08 + 0.26 * D);
			float thrown = max(spray(uDims.x - vCar.z, uDims.z), spray(uDims.y - vCar.z, uDims.w));
			float end = vCar.z / uBody.w;            // by place, not by normal: no hard line at a corner
			H += smoothstep(0.84, 0.97, -end) * (0.08 + 0.3 * D) + smoothstep(0.84, 0.97, end) * (0.02 + 0.05 * D);
			float over = vCar.y - H;
			mud = (1.0 - smoothstep(-0.12, 0.2, over + (n - 0.5) * 0.36)) * (0.55 + 0.4 * D);
			float line = 0.74 - 0.05 * D - 0.1 * thrown;
			float splash = smoothstep(line, line + 0.05, noise(vCar * 15.0 + 7.0) * 0.8 + r2 * 0.2) * (1.0 - smoothstep(0.02, 0.26, over));
			mud = max(mud, splash * 0.85 * (1.0 - up)) * (1.0 - 0.75 * up);
			dust = up * smoothstep(0.05, 0.95, D) * (0.1 + 0.62 * smoothstep(0.44, 0.7, n));   // patches: an even coat would only make the car pale
			if (glass) {                         // the wipers kept two fans of the windshield clear
				dust = max(dust * 1.1, 0.42 * smoothstep(0.3, 1.0, D) * n);
				float arm = uLines.w * 0.98;
				vec2 at = vec2(vCar.x, (uLines.z - vCar.z) * 1.35);
				float fan = min(length(at - vec2(-0.62 * arm, -0.02)), length(at - vec2(0.24 * arm, -0.02)));
				float clear = (1.0 - smoothstep(arm * 0.84, arm * 0.89, fan)) * smoothstep(0.25, 0.4, N.z);
				dust *= 1.0 - 0.95 * clear; film *= 1.0 - clear;
			}
		}
		if (inside) { mud = 0.0; dust = 0.0; film *= 0.5; }
		diffuseColor.rgb = mix(diffuseColor.rgb, ${lin(0xa07f52)}, max(dust, film));
		diffuseColor.rgb = mix(diffuseColor.rgb, mix(${lin(0x5d4530)}, ${lin(0x94764f)}, r2 * 0.7 + 0.3 * r1), mud);
		float keep = 1.0 - clamp(mud * 1.05 + dust + film, 0.0, 1.0);
		S.xyz *= keep; shine *= keep;
	}

	if (uWater.x > 0.0 && !foam && !inside) {          // a film of water, beads on the tops, drops running down the sides
		float W = uWater.x, drop = 0.0;
		if (!wheel) {
			vec2 c = vCar.xz / 0.12, id = floor(c);
			float h = hash3(vec3(id, 3.0)), h2 = hash3(vec3(id, 8.0));
			vec2 d = c - id - 0.5 - (vec2(h, h2) - 0.5) * 0.5;
			float bead = (1.0 - smoothstep(0.17, 0.3, length(d) / (0.6 + 0.5 * h2))) * step(0.45, h) * up;
			float u = (abs(N.x) > abs(N.z) ? vCar.z : vCar.x) / 0.085, k = floor(u), q = hash1(k + 11.0);
			float run = fract(vCar.y * 1.25 + uWater.y * (0.35 + 0.5 * q) + q * 9.0), w = abs(u - k - 0.5 - (q - 0.5) * 0.4);
			float tail = 1.0 - smoothstep(0.0, 0.4, run);
			float line = (1.0 - smoothstep(0.1 + 0.14 * tail, 0.2 + 0.14 * tail, w)) * smoothstep(0.0, 0.03, run) * tail * step(0.3, q) * (1.0 - up);
			drop = max(bead, line) * smoothstep(0.0, 0.35, W);
			relief += drop * 0.006;
		}
		diffuseColor.rgb *= 1.0 - 0.16 * W * (1.0 - S.y);
		diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.7 + vec3(0.24, 0.29, 0.34), drop * 0.5);
		S.x = mix(S.x, max(S.x, wheel ? 0.16 : 0.8), W); shine += (wheel ? 0.1 : 0.5) * W + 0.7 * drop;
	}

	if (foam) {
		// bubbles pressed together: round tops, creases between them, some big, some small
		float a = bubbles(vCar * 11.0), b = bubbles(vCar * 23.0 + 9.0), c = noise(vCar * 5.0 + 60.0);
		relief = 0.001 + a * 0.024 + b * 0.007;
		diffuseColor.rgb = mix(${lin(0xaecbe0)}, vec3(1.0), clamp(0.15 + 0.7 * a + 0.2 * b + 0.25 * c, 0.0, 1.0)) * vColor.rgb;
		if (uFoam.z > 0.5) {                // wax foam: soft clouds of pink, blue and yellow in the white
			float p1 = smoothstep(0.50, 0.68, noise(vCar * 3.4 + 6.0)), p2 = smoothstep(0.50, 0.68, noise(vCar * 3.4 + 47.0)), p3 = smoothstep(0.52, 0.70, noise(vCar * 3.4 + 83.0));
			vec3 tint = mix(mix(mix(vec3(1.0), ${lin(0xffe066)}, 0.85 * p3), ${lin(0x7cc6ff)}, 0.85 * p2), ${lin(0xff86b8)}, 0.85 * p1);
			diffuseColor.rgb *= tint;
		}
		S = vec4(0.0);
	}
`;
const FRAG_NORMAL = /* glsl */`
#include <normal_fragment_maps>
	relief *= 1.0 - 0.75 * smoothstep(0.012, 0.035, length(fwidth(vCar)));      // from afar bubbles and creases are smaller than a pixel: no shimmer
	{	// bend the normal along the slope of the relief
		vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
		float det = dot(px, r1) * faceDirection;
		vec3 grad = sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2);
		if (relief > 0.0) normal = normalize(abs(det) * normal - grad);
	}
`;
const FRAG_ENV = /* glsl */`
	if (foam) outgoingLight = mix(outgoingLight, diffuseColor.rgb, 0.28);      // light scatters inside the suds
	{
		vec3 V = normalize(vViewPosition);
		float nv = clamp(dot(normal, V), 0.0, 1.0);
		vec3 R = inverseTransformDirection(reflect(-V, normal), viewMatrix), sky = carSky(R);
		float f = 1.0 - nv; f = f * f * f;
		float gain = S.x * (0.038 + 0.42 * f) + shine * S.x * (0.13 + 0.50 * f);
		vec3 coat = sky * gain;
		if (uDeep > 1.5) {      // club lacquer: no veil over dark paint, but crisp light boxes and a bright line where the horizon runs along the body
			// A flat hood or roof has one normal, so a light box far away would lie on all of it and bleach it. There the boxes hang low over the car (1.3 m): a soft
			// band that glides across as the turntable turns, weaker and in the colour of the paint.
			float level = smoothstep(0.80, 0.97, inverseTransformDirection(normal, viewMatrix).y) * min(1.0, shine * 2.5);
			vec3 at = vec3(vCar.x * uTurn.x + vCar.z * uTurn.z, 0.0, vCar.x * uTurn.y + vCar.z * uTurn.w), deep = carSky(normalize(R + at * (level / 1.3)));
			vec3 tint = mix(vec3(1.0), diffuseColor.rgb / max(0.05, max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))), 0.55 * level);
			float line = smoothstep(-0.03, 0.02, R.y) * (1.0 - smoothstep(0.05, 0.20, R.y));
			coat = min(deep, vec3(3.6 - 2.0 * level)) * S.x * (0.038 + 0.42 * f + shine * (0.022 + 0.38 * f)) + shine * S.x * (0.35 * (1.0 - 0.6 * level) * max(deep - vec3(1.0), vec3(0.0)) * tint + vec3(0.20, 0.19, 0.17) * line);
		}
		outgoingLight = outgoingLight * (1.0 - 0.10 * S.x) + coat;
		outgoingLight = mix(outgoingLight, min(sky, vec3(1.7)) * (diffuseColor.rgb * 0.85 + 0.12), min(1.0, S.y * (1.0 + 0.2 * shine)));
		outgoingLight = mix(outgoingLight, diffuseColor.rgb, S.z);
	}
`;

const lambert = THREE.ShaderLib.lambert;
const U = { uKind: 0, uDirt: 0, uMask: 0, uWear: 0, uSweep: NOWHERE, uStriped: 0, uDeep: 0, uWater: null, uPaint: null, uStripe: null, uDims: null, uBody: null, uLines: null, uGloss: null, uFoam: null, uTurn: new THREE.Vector4(1, 0, 0, 1) };
export const townMat = new THREE.ShaderMaterial({
  name: 'car-town',
  uniforms: { ...THREE.UniformsUtils.clone(lambert.uniforms), ...Object.fromEntries(Object.entries(U).map(([k, value]) => [k, { value }])), uNoise: { value: noiseMap() } },
  vertexShader: lambert.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', VERT_FOAM),
  fragmentShader: lambert.fragmentShader
    .replace('#include <common>', FRAG_HEAD)
    .replace('#include <color_fragment>', FRAG_COLOR)
    .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
    .replace('#include <envmap_fragment>', FRAG_ENV),
  lights: true, fog: true, vertexColors: true,
});

/** The same for a car's wheels in one draw call (models/crowd.js). */
townMat.userData.row = () => { const m = townMat.clone(); m.uniforms.uNoise = townMat.uniforms.uNoise; m.userData = {}; return m; };

export const warm = { done: false };
function feed(renderer, scene, camera, geometry, m) {
  if (!m.uniforms?.uKind) return;
  const u = m.uniforms, { town: t, kind } = this.userData;
  u.uKind.value = kind;
  u.uDirt.value = t.dirt; u.uMask.value = t.mask; u.uWear.value = t.wear; u.uSweep.value = t.sweep; u.uStriped.value = t.striped; u.uDeep.value = t.deep;
  const e = this.matrixWorld.elements; u.uTurn.value.set(e[0], e[2], e[8], e[10]);
  u.uWater.value = t.water; u.uPaint.value = t.paint; u.uStripe.value = t.stripe;
  u.uDims.value = t.dims; u.uBody.value = t.body; u.uLines.value = t.lines; u.uGloss.value = t.gloss; u.uFoam.value = t.foam;
  m.uniformsNeedUpdate = true;
  warm.done = true;
}
/** Let a mesh wear townMat: it needs to know its car's values and what it is. */
export function dress(mesh, town, kind) { mesh.userData.town = town; mesh.userData.kind = kind; mesh.onBeforeRender = feed; return mesh; }
