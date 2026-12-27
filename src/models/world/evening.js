// The end of a day over the town, for the ferry's voyage (game/ferry-voyage.js): the sky, and every light that goes on. Two meshes:
//   sky      drawn behind everything: from the horizon (always the colour of the haze, so that hills melt into it) up to the zenith, thin clouds, the sun's glow, stars
//   lights   one row of quads, added onto the picture: a lamp's halo, warm light on a floor, its streak on the water. Each has its second at which it goes on
// createEvening() -> { group, set({ low, mid, high, glow, stars, clouds }), clear(), lamp(x, y, z, r, colour, at, k), pool(x, z, w, d, colour, at, k), streak(x, z, w, len, colour, at, k), done(), time(t), dim(k), dispose() }
// townLamps(scene) -> { lamps: [[x, y, z]], windows: [[x, y, z]] }: where the town's lamps and the houses' windows are, read out of what is built.
import * as THREE from 'three';
import { noiseTex } from './water.js';
import { WATER_Y } from './terrain.js';
import { CELL_PX, cellOf } from './town-kit.js';

const MAX = 460, HALO = 0, ROOM = 0.25, POOL = 1, STREAK = 2;

const SKY_V = 'varying vec3 vDir; uniform mat4 back, turn; void main() { vec4 p = back * vec4( position.xy, 1.0, 1.0 ); vDir = ( turn * vec4( p.xyz / p.w, 0.0 ) ).xyz; gl_Position = vec4( position.xy, 1.0, 1.0 ); }';
const SKY_F = `varying vec3 vDir; uniform vec3 low, mid, high, sun; uniform vec2 sunAt; uniform float stars, clouds, time; uniform sampler2D noise;
float h2( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
void main() {
  vec3 d = normalize( vDir ); float e = max( d.y, 0.0 );
  vec3 c = mix( low, mid, smoothstep( 0.03, 0.26, e ) ); c = mix( c, high, smoothstep( 0.18, 0.75, e ) );
  float az = atan( d.x, -d.z ), s = length( vec2( ( az - sunAt.x ) * 0.8, ( d.y - sunAt.y ) * 1.9 ) );
  c += sun * ( 0.55 * exp( -s * 3.2 ) + 0.75 * exp( -s * 11.0 ) );
  vec2 q = vec2( az * 1.15, e * 3.4 + 0.12 * sin( az * 3.0 ) );      // (long thin bands, lit from below by the sun)
  float n = texture2D( noise, q * vec2( 0.32, 0.95 ) + vec2( time * 0.0016, 0.0 ) ).r * 0.62 + texture2D( noise, q * vec2( 0.9, 2.9 ) - vec2( time * 0.0025, 0.13 ) ).r * 0.38;
  float cl = smoothstep( 0.52, 0.72, n ) * smoothstep( 0.05, 0.16, e ) * ( 1.0 - smoothstep( 0.42, 0.8, e ) ) * clouds;
  c = mix( c, mix( low, vec3( 1.0 ), 0.22 ) + sun * 0.5 * exp( -s * 1.6 ), cl * 0.55 );
  vec2 g = vec2( az * 46.0, d.y * 52.0 ), id = floor( g ), f = fract( g ) - 0.5; float r = h2( id );
  c += vec3( 0.85, 0.9, 1.0 ) * step( 0.93, r ) * ( 1.0 - smoothstep( 0.03, 0.16, length( f - ( vec2( h2( id + 7.0 ), h2( id + 3.0 ) ) - 0.5 ) * 0.6 ) ) ) * stars * smoothstep( 0.12, 0.4, e ) * ( 0.5 + 0.5 * sin( time * 2.0 + r * 90.0 ) * 0.5 + 0.25 );
  gl_FragColor = vec4( c, 1.0 );
  #include <colorspace_fragment>
}`;
const LAMP_V = `attribute vec3 at; attribute vec4 how; attribute vec4 tint; varying vec2 vQ; varying vec4 vC; varying vec3 vK; uniform float time, dim; uniform vec2 haze;
void main() {
  vQ = position.xy; vC = tint; float on = time - how.w; vK = vec3( how.z, on, at.x * 0.37 + at.z );
  vec4 v; if ( how.z < 0.5 ) { v = viewMatrix * vec4( at, 1.0 ); v.xy += position.xy * how.xy; v.z += how.z > 0.1 ? 2.2 : min( how.x * 0.5, 1.2 ); }
  else if ( how.z < 1.5 ) v = viewMatrix * vec4( at.x + position.x * how.x, at.y, at.z + position.y * how.y, 1.0 );
  else { vec2 d = normalize( cameraPosition.xz - at.xz ), s = vec2( -d.y, d.x ), p = at.xz + d * ( position.y * 0.5 + 0.5 ) * how.y + s * position.x * how.x; v = viewMatrix * vec4( p.x, at.y, p.y, 1.0 ); }
  float far = length( v.xyz ); vC.a *= dim * ( on < 0.0 ? 0.0 : min( 1.0, on * 5.0 ) * ( 1.0 + 1.1 * exp( -on * 3.2 ) ) ) * ( 1.0 - smoothstep( haze.x, haze.y, far ) );
  gl_Position = vC.a < 0.002 ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * v;
}`;
const LAMP_F = `varying vec2 vQ; varying vec4 vC; varying vec3 vK; uniform float time; uniform sampler2D noise;
void main() {
  float a, cover = 0.0; if ( vK.x < 0.5 ) { float r = dot( vQ, vQ ); if ( r > 1.0 ) discard; a = vK.x > 0.1 ? exp( -r * 3.4 ) * 0.62 * ( 1.0 - r ) : ( exp( -r * 7.0 ) * 0.36 + exp( -r * 110.0 ) * 1.1 ) * ( 1.0 - r ); }      // (a room full of light has no lamp in its middle)
  else if ( vK.x < 1.5 ) { vec2 q = abs( vQ ); a = ( 1.0 - smoothstep( 0.35, 1.0, q.x ) ) * ( 1.0 - smoothstep( 0.3, 1.0, q.y ) ) * 0.62; }
  else { float y = vQ.y * 0.5 + 0.5, n = texture2D( noise, vec2( vK.z * 0.13 + vQ.x * 0.06, y * 1.5 - time * 0.07 ) ).r, w = texture2D( noise, vec2( vK.z * 0.31, y * 0.9 + time * 0.045 ) ).r - 0.5;
    a = exp( -pow( ( vQ.x + w * 0.9 ) * 1.9, 2.0 ) ) * smoothstep( 0.0, 0.05, y ) * pow( 1.0 - y, 1.3 ) * ( 0.42 + 0.7 * smoothstep( 0.40, 0.66, n ) ); cover = 0.85; }      // (a reflection stands in the place of the dark water, or warm light would turn white on it)
  gl_FragColor = vec4( vC.rgb * a * vC.a, min( 1.0, a * vC.a * cover ) );
}`;

export function createEvening() {
  const group = new THREE.Group(), noise = { value: noiseTex() }, time = { value: 0 }; group.name = 'evening';
  const su = { low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, high: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sunAt: { value: new THREE.Vector2(-1.05, 0.05) }, stars: { value: 0 }, clouds: { value: 0 }, time, noise, back: { value: new THREE.Matrix4() }, turn: { value: new THREE.Matrix4() } };
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const sky = new THREE.Mesh(tri, new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: su, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); sky.frustumCulled = false; sky.renderOrder = -1000; sky.name = 'evening-sky';
  sky.onBeforeRender = (r, s, cam) => { su.back.value.copy(cam.projectionMatrixInverse); su.turn.value.copy(cam.matrixWorld); }; sky.raycast = () => {};
  const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3), how = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('at', at); g.setAttribute('how', how); g.setAttribute('tint', tint); g.instanceCount = 0;
  const lu = { time, noise, dim: { value: 1 }, haze: { value: new THREE.Vector2(90, 240) } }, lights = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: LAMP_V, fragmentShader: LAMP_F, uniforms: lu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  lights.frustumCulled = false; lights.renderOrder = 5; lights.name = 'evening-lights'; lights.raycast = () => {}; group.add(sky, lights);
  const c = new THREE.Color(); let n = 0;
  const put = (x, y, z, w, h, kind, colour, t, k) => { if (n >= MAX) return -1; at.setXYZ(n, x, y, z); how.setXYZW(n, w, h, kind, t); c.set(colour).convertLinearToSRGB(); tint.setXYZW(n, c.r, c.g, c.b, k); return n++; };
  return {
    group, get count() { return n; },
    /** Colours of the sky (THREE.Color each) and how much of stars and clouds. */
    set({ low, mid, high, glow, stars = 0, clouds = 0 }) { su.low.value.copy(low); su.mid.value.copy(mid); su.high.value.copy(high); su.sun.value.copy(glow); su.stars.value = stars; su.clouds.value = clouds; },
    sunAt(az, up) { su.sunAt.value.set(az, up); },
    clear() { n = 0; g.instanceCount = 0; },
    lamp: (x, y, z, r, colour, t, k = 1) => put(x, y, z, r, r, HALO, colour, t, k),
    room: (x, y, z, w, h, colour, t, k = 1) => put(x, y, z, w, h, ROOM, colour, t, k),
    pool: (x, z, w, d, colour, t, k = 1, y = 0.07) => put(x, y, z, w, d, POOL, colour, t, k),
    streak: (x, z, w, len, colour, t, k = 1) => put(x, WATER_Y + 0.05, z, w, len, STREAK, colour, t, k),
    /** One lamp somewhere else (a lamp on the ship). */
    move(i, x, y, z) { at.setXYZ(i, x, y, z); at.needsUpdate = true; },
    done() { g.instanceCount = n; at.needsUpdate = how.needsUpdate = tint.needsUpdate = true; },
    time(t) { time.value = t; }, dim(k, near = 90, far = 240) { lu.dim.value = k; lu.haze.value.set(near, far); },
    dispose() { group.removeFromParent(); tri.dispose(); g.dispose(); sky.material.dispose(); lights.material.dispose(); },
  };
}

let found = null, job = null;
/**
 * The static town is built once: read once. Lamps: whatever shines by itself (layer 0), one point per lamp; windows: the drawn faces of the houses behind Main Street and on the hill.
 * room: how many corners this call may look at (25 ms for all of them): null until it is through, call it again. Without: all that is left, at once.
 */
export function townLamps(scene, room = Infinity) {
  if (found) return found;
  if (!job) { const list = []; scene.traverse((o) => { const t = o.isMesh && o.geometry.attributes.tex; if (t && o.geometry.attributes.position?.count === t.count) list.push(o); }); job = { list, m: 0, i: 0, lamps: [], windows: [], cells: ['house:win', 'house:lit'].map(cellOf).filter(Boolean) }; if (room < Infinity) return null; }
  const { list, lamps, windows, cells } = job, v = new THREE.Vector3();
  for (; job.m < list.length; job.m++, job.i = 0) {
    const o = list[job.m], t = o.geometry.attributes.tex, p = o.geometry.attributes.position; o.updateWorldMatrix(true, false);
    for (let i = job.i; i < t.count; i++) {
      if (--room < 0) { job.i = i; return null; }
      const l = t.getZ(i);
      if (l < 0.5) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y < 1.6) continue; let q = null; for (const e of lamps) if (Math.abs(e[0] - v.x) < 0.7 && Math.abs(e[2] - v.z) < 0.7 && Math.abs(e[1] - v.y) < 0.9) { q = e; break; } if (!q) lamps.push(q = [v.x, v.y, v.z, 1]); else { q[3]++; q[0] += (v.x - q[0]) / q[3]; q[1] += (v.y - q[1]) / q[3]; q[2] += (v.z - q[2]) / q[3]; } }
      else for (const [x, y, w, h, layer] of cells) if (l === layer) { const a = t.getX(i) * CELL_PX, b = t.getY(i) * CELL_PX; if (a < x - 1 || a > x + w + 1 || b < y - 1 || b > y + h + 1 || i + 3 >= t.count) continue; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { v.fromBufferAttribute(p, i + k).applyMatrix4(o.matrixWorld); X += v.x / 4; Y += v.y / 4; Z += v.z / 4; } windows.push([X, Y, Z]); i += 3; break; }
    }
  }
  job = null; return (found = { lamps, windows });
}
