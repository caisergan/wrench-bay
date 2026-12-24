// The one material of every new car part: vertex colours lit like the rest of the game (Lambert, same lights, shadows and
// fog) plus a cheap reflection. What a vertex reflects comes from its `aSurf` attribute (kit-mesh.js SURF):
//   x clear coat  the painted sky is added on top, stronger at grazing angles (paint, glass, a little on rubber)
//   y mirror      the surface shows the sky instead of its own colour (chrome)
//   z glow        lit from inside (lamps)
// The sky is a few lines of maths instead of a texture: blue above, a warm horizon, dark ground, and long soft light
// boxes like in a photo studio. They stay fixed in the world, so highlights glide over a car when it turns. No texture
// read, no per-car uniform, one shader program for all cars.
import * as THREE from 'three';

export const SKY = /* glsl */`
varying vec4 vSurf;
vec3 carSky(vec3 r) {
	vec3 c = mix(vec3(0.20, 0.20, 0.21), vec3(0.98, 0.93, 0.86), smoothstep(-0.30, 0.06, r.y));
	c = mix(c, vec3(0.42, 0.62, 0.86), smoothstep(0.05, 0.60, r.y));
	c = mix(c, vec3(0.30, 0.50, 0.80), smoothstep(0.60, 1.0, r.y));
	// two long light boxes across the sky (along world x), one high behind the car, one lower in front
	float a = atan(r.z, max(r.y, 0.001));
	float side = 1.0 - smoothstep(0.55, 0.92, abs(r.x));
	c += vec3(3.0, 2.9, 2.75) * side * (smoothstep(-1.06, -0.84, a) - smoothstep(-0.70, -0.46, a)) * step(0.0, r.y);
	c += vec3(1.5, 1.5, 1.5) * side * (smoothstep(0.24, 0.40, a) - smoothstep(0.56, 0.76, a)) * step(0.0, r.y);
	return c;
}
`;

function patch(m) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aSurf;\nvarying vec4 vSurf;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n\tvSurf = aSurf;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SKY)
      .replace('#include <envmap_fragment>', /* glsl */`
	{
		vec3 V = normalize(vViewPosition);
		float nv = clamp(dot(normal, V), 0.0, 1.0);
		vec3 R = inverseTransformDirection(reflect(-V, normal), viewMatrix);
		vec3 sky = carSky(R);
		float f = 1.0 - nv; f = f * f * f;
		// the sky itself stays faint (a veil over the whole body would wash the paint out), the light boxes do the shining
		outgoingLight = outgoingLight * (1.0 - 0.10 * vSurf.x) + sky * vSurf.x * (0.038 + 0.42 * f);
		outgoingLight = mix(outgoingLight, min(sky, vec3(1.7)) * (diffuseColor.rgb * 0.85 + 0.12), vSurf.y);
		outgoingLight = mix(outgoingLight, diffuseColor.rgb, vSurf.z);
	}`);
  };
  m.customProgramCacheKey = () => 'car-gloss';
  return m;
}

/** Everything on a new car: body, glass, chrome, wheels, damage. */
export const carMat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }));
/** The same, see-through: windshields of open cars, dust and water films. */
export const carFilmMat = (opacity) => patch(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false }));
/** Lamps that are switched on, flashes: unlit, from the vertex colour. */
export const lampMat = new THREE.MeshBasicMaterial({ vertexColors: true });
