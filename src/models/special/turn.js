// The ring of a perfect turn (game/turn.js): it stands round the player while they work and faces the camera. A slim band with one navy
// hairline that fills clockwise from the top behind a small round head, and a golden stretch of the same width: brighter than the empty band,
// closed by round navy ends, so shape and brightness tell it from the rest, not only its colour. Up to three small stars below it: perfect
// turns in a row. One quad; every edge is an exact distance in screen pixels (as the guide's pin), so lines keep their weight.
import * as THREE from 'three';

const R = 1.0;                         // metres
const VERT = /* glsl */`
uniform vec2 uView; uniform float uSize;
varying vec2 vP; varying float vR;
void main() {
  vec4 c = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vR = ${R.toFixed(2)} * projectionMatrix[1][1] * uView.y * 0.5 / max(c.w, 0.01) * uSize;      // the ring in pixels
  vP = position.xy * (vR + 28.0);
  gl_Position = vec4(c.xy / max(c.w, 0.01) + vP / uView * 2.0, 0.0, 1.0);
}`;
/** Sizes in pixels at 430 x 932. */
const FRAG = /* glsl */`
uniform float uRun, uHot, uShow, uLost, uStars, uWide; uniform vec2 uZone; uniform vec3 uGold;
varying vec2 vP; varying float vR;
#define GOLD uGold
#define W uWide
const vec3 INK = vec3(0.122, 0.2, 0.251), NAVY = vec3(0.184, 0.282, 0.345), CREAM = vec3(1.0, 0.992, 0.973), 
  GLOW = vec3(1.0, 0.95, 0.68), GREY = vec3(0.6, 0.655, 0.69);
const float TAU = 6.2831853, LINE = 1.15;             // half the band, the hairline
float px;
float on(float d) { return 1.0 - smoothstep(-0.6 * px, 0.6 * px, d); }
void lay(inout vec4 c, vec3 col, float a) { float k = a + c.a * (1.0 - a); c.rgb = k > 0.0 ? (col * a + c.rgb * c.a * (1.0 - a)) / k : col; c.a = k; }
vec2 at(float k) { return vec2(sin(k * TAU), cos(k * TAU)); }  // k 0..1 clockwise from the top
/** Distance to the middle line of the stretch a..b (shares of the way round), ends included. */
float arc(vec2 p, float a, float b) {
  float m = (a + b) * 0.5 * TAU, h = max(0.0, (b - a) * 0.5 * TAU), s = sin(m), c = cos(m);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c); p.x = abs(p.x);
  return atan(p.x, p.y) < h ? abs(length(p) - vR) : length(p - vR * vec2(sin(h), cos(h)));
}
float star(vec2 p, float r) {                                  // five points, exact (after Inigo Quilez)
  const vec2 k1 = vec2(0.809017, -0.587785), k2 = vec2(-0.809017, -0.587785);
  p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r;
  vec2 ba = 0.5 * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
void main() {
  vec2 p = vP; px = max(1e-3, length(vec2(length(dFdx(vP)), length(dFdy(vP)))) * 0.7071);
  vec4 c = vec4(INK, 0.0);
  float d = abs(length(p) - vR), cap = W / (vR * TAU);
  lay(c, INK, 0.2 * (1.0 - smoothstep(W, W + 4.5, d)));        // it lifts off the floor, no frame
  lay(c, NAVY, on(d - W - LINE)); lay(c, vec3(0.42, 0.51, 0.565), on(d - W));
  if (uRun > 0.0) lay(c, CREAM, on(arc(p, 0.0, uRun) - W));
  float z = arc(p, uZone.x + cap, uZone.y - cap);
  lay(c, GLOW, uHot * 0.75 * (1.0 - smoothstep(W, W + 9.0, z)));
  lay(c, NAVY, on(z - W - LINE)); lay(c, mix(mix(GOLD, GLOW, uHot * 0.3), GREY, uLost), on(z - W));
  float h = length(p - at(uRun) * vR), r = 4.7 + 1.5 * uHot;
  lay(c, NAVY, on(h - r - LINE)); lay(c, CREAM, on(h - r));
  for (int i = 0; i < 3; i++) if (float(i) < uStars) {
    float s = star(p - vec2((float(i) - (uStars - 1.0) * 0.5) * 13.5, -vR - 14.0), 5.6);
    lay(c, NAVY, on(s - LINE - 0.5)); lay(c, vec3(1.0, 0.745, 0.13), on(s - 0.5));
  }
  c.a *= uShow;
  if (c.a < 0.004) discard;
  gl_FragColor = c;                                            // the interface's own colours, no tone mapping
}`;

/** The same ring for something else (the pump's counter, gas.js): size = radius in metres at 1, tone = colour of the stretch, wide = half the band in pixels. */
export function createTurnRing({ size = 1, tone = 0xffbe21, wide = 2.7 } = {}) {
  const u = { uWide: { value: wide }, uGold: { value: new THREE.Vector3((tone >> 16) / 255, ((tone >> 8) & 255) / 255, (tone & 255) / 255) }, uView: { value: new THREE.Vector2(430, 932) }, uSize: { value: 1 }, uRun: { value: 0 }, uHot: { value: 0 }, uShow: { value: 0 }, uLost: { value: 0 }, uStars: { value: 0 }, uZone: { value: new THREE.Vector2(0.6, 0.74) } };
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const group = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  group.visible = false; group.frustumCulled = false; group.renderOrder = 60; group.name = 'turn-ring';
  let show = 0, want = 0, burst = -1, t = 0, hot = 0, isHot = false;
  return {
    group,
    /** zone = { from, to, lost } (0..1 of the way round), row = perfect turns so far. */
    open(zone, row) { want = 1; burst = -1; u.uZone.value.set(zone.from, zone.to); u.uStars.value = Math.min(3, row); },
    set(k, zone) {
      u.uRun.value = k = Math.max(0, Math.min(1, k));
      isHot = !zone.lost && k >= zone.from && k <= zone.to; u.uLost.value = zone.lost ? 1 : 0;
    },
    close() { want = 0; },
    /** It worked: the ring jumps outwards and is gone. */
    burst() { burst = 0; want = 0; },
    get busy() { return show > 0 || want > 0 || burst >= 0; },
    /** w, h: the view in CSS pixels. */
    update(dt, w, h) {
      t += dt;
      show += Math.max(-dt / 0.12, Math.min(dt / 0.14, want - show));
      if (burst >= 0) { burst += dt / 0.32; if (burst >= 1) burst = -1; }
      const b = burst >= 0 ? burst : 0, vis = burst >= 0 ? 1 - b * b : show;
      group.visible = vis > 0.01;
      if (!group.visible) return;
      hot += ((isHot && want ? 1 : 0) - hot) * Math.min(1, dt * 24);
      u.uHot.value = burst >= 0 ? 1 : hot * (0.8 + 0.2 * Math.sin(t * 30));
      u.uSize.value = size * (0.86 + 0.14 * (burst >= 0 ? 1 : show)) * (1 + 0.5 * (1 - (1 - b) ** 3));
      u.uShow.value = vis; u.uView.value.set(w, h);
    },
    dispose() { group.geometry.dispose(); mat.dispose(); group.removeFromParent(); },
  };
}
