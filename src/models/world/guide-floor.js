// What the guide (game/guide.js) lights up on the floor: the trail of chevrons, the outline of the target with its ripple, the
// pin's shadow and the free bays. One instanced draw call of quads that lie on the ground and are tested against the depth of the
// scene: people and cars stand on it. All shapes are distance functions, so nothing shimmers at any distance. Colours are the
// interface's own (no tone mapping).
//   const f = createGuideFloor();
//   f.trail(slot, way, from)           lays the chevrons of slot 0 | 1 along `way` (below), from its metre `from` on
//   f.trails[slot] = { at, end, alpha } where the player is on it, where it stops, how bright; read each frame by sync()
//   f.zone(slot, { x, y, z, w, d, r, yaw, tone } | null), f.zones[slot] = { alpha, pulse, ripple }     f.spot(slot, x, y, z, r, alpha): the shadow
//   f.bay(i, { x, z, w, d, r } | null), f.bays.alpha, f.bays.pulse
// A way: { n, x: Float32Array, z: Float32Array, s: Float32Array (metres from the start), yaw: Float32Array (never jumps by a turn), length }.
import * as THREE from 'three';

export const GAP = 0.82, CHEVRONS = 34;              // metres between two chevrons; the most one trail can have
const SLOTS = 2, BAYS = 8, FIX = SLOTS * CHEVRONS;    // instances: chevrons, then zones, shadows, bays
const N = FIX + SLOTS * 2 + BAYS;
const Y = 0.03, FADE = 0.7;

const VERT = /* glsl */`
attribute vec4 aA;      // x, y, z, kind (0 chevron, 1 zone, 2 shadow)
attribute vec4 aB;      // chevron: yaw, next x, next z, next yaw    zone: yaw, w, d, corner    shadow: 0, r
attribute vec4 aC;      // chevron: s, slot, 0, 0                    zone, shadow: alpha, pulse, ripple, tone
uniform vec4 uTrail[${SLOTS}];     // at, end, alpha, -
uniform float uFlow;
varying vec2 vP; varying vec4 vB, vC; varying float vKind, vA;
void main() {
  vKind = aA.w; vB = aB; vC = aC;
  vec3 at = aA.xyz; float yaw = aB.x; vec2 half2;
  if (aA.w < 0.5) {
    vec4 t = aC.y < 0.5 ? uTrail[0] : uTrail[1];
    at.xz = mix(at.xz, aB.yz, uFlow); yaw = mix(yaw, aB.w, uFlow);
    float s = aC.x + uFlow * ${GAP.toFixed(2)};
    float k = clamp((s - t.x) / max(1.0, min(t.y - t.x, 9.0)), 0.0, 1.0);          // faint at the feet, clear before the target
    vA = t.z * mix(0.55, 1.0, k) * smoothstep(t.x + 0.3, t.x + 0.3 + ${FADE.toFixed(1)}, s) * (1.0 - smoothstep(t.y - 0.5, t.y, s));
    half2 = vec2(0.36, 0.36) * step(0.004, vA);
  } else if (aA.w < 1.5) { vA = aC.x; half2 = (aB.yz * 0.5 + 0.75) * step(0.004, vA); }
  else { vA = aC.x; half2 = vec2(aB.y * 1.05) * step(0.004, vA); }
  vP = position.xy * half2;
  float c = cos(yaw), n = sin(yaw);
  at.x += c * vP.x + n * vP.y; at.z += -n * vP.x + c * vP.y;       // y of the quad = the way the yaw looks
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`;

const FRAG = /* glsl */`
uniform vec3 uInk[4];                         // trail, line of the zone, its glow, free bays
varying vec2 vP; varying vec4 vB, vC; varying float vKind, vA;
float box(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
const vec3 INK = vec3(0.122, 0.2, 0.251);
void main() {
  vec4 c = vec4(0.0);
  if (vKind < 0.5) {                          // a small V with round ends, tip at +y
    vec2 p = vec2(abs(vP.x), vP.y), a = vec2(0.0, 0.112), b = vec2(0.224, -0.08), e = b - a, q = p - a;
    float d = length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)) - 0.06, w = fwidth(d) * 0.7;
    c = vec4(mix(uInk[0], uInk[1], smoothstep(-w, w, d)), 1.0 - smoothstep(-w, w, d - 0.026));      // (a fine cream edge: teal alone is lost on dark asphalt)
  } else if (vKind < 1.5) {
    bool bay = vC.w > 0.5; float d = box(vP, vB.yz * 0.5, vB.w), w = fwidth(d) * 0.7, pulse = vC.y;
    vec3 line = bay ? uInk[3] : uInk[1], glow = bay ? uInk[3] : uInk[2];
    float o = max(0.0, d), i = max(0.0, -d), half1 = bay ? 0.052 : 0.03;                 // a bay's own painted line (10 cm) turns green
    c = vec4(glow, d > 0.0 ? (bay ? 0.0 : (0.42 + 0.3 * pulse) * exp(-o * o * 34.0)) : (bay ? 0.08 + 0.04 * pulse : 0.10 + 0.08 * pulse));
    float rp = vC.z;                          // the ripple: a second line runs out and fades
    if (rp > 0.0) { float e = 1.0 - (1.0 - rp) * (1.0 - rp), l = (1.0 - smoothstep(0.012, 0.012 + 0.05, abs(d - e * 0.5))) * (1.0 - rp) * 0.8; c = mix(c, vec4(glow, 1.0), l * (1.0 - c.a)); }
    c = mix(c, vec4(line, bay ? 0.92 : 1.0), 1.0 - smoothstep(-w, w, abs(d + half1) - half1));
  } else c = vec4(INK, 0.22 * (1.0 - smoothstep(0.1, 1.0, length(vP) / vB.y)));
  c.a *= vA;
  if (c.a < 0.004) discard;
  gl_FragColor = c;
}`;

const rgb = (hex) => new THREE.Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
export const FLOOR_INKS = { trail: 0x2a9d8f, line: 0xfffdf8, glow: 0x2a9d8f, bay: 0x3fbf86 };

export function createGuideFloor({ inks } = {}) {
  const k = { ...FLOOR_INKS, ...inks };
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
  const attr = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const A = attr('aA'), B = attr('aB'), C = attr('aC');
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: { uTrail: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] }, uFlow: { value: 0 }, uInk: { value: [rgb(k.trail), rgb(k.line), rgb(k.glow), rgb(k.bay)] } },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'guide-floor'; mesh.visible = false;
  for (let i = 0; i < N; i++) A.setW(i, i < FIX ? 0 : i < FIX + SLOTS || i >= FIX + SLOTS * 2 ? 1 : 2);

  const trails = Array.from({ length: SLOTS }, () => ({ at: 0, end: 0, alpha: 0 }));
  const zones = Array.from({ length: SLOTS }, () => ({ alpha: 0, pulse: 0, ripple: 0, on: false, tone: 0 }));
  const spots = Array.from({ length: SLOTS }, () => 0);
  const bays = { alpha: 0, pulse: 0, n: 0 }, bayOn = new Array(BAYS).fill(false);
  const uT = mat.uniforms.uTrail.value;
  let laid = true;

  /** Place and heading at metre s of a way: linear between its points. */
  const P = { x: 0, z: 0, yaw: 0 };
  function sample(way, s) {
    let a = 0, b = way.n - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (way.s[m] <= s) a = m; else b = m; }
    const l = way.s[b] - way.s[a] || 1, k = Math.max(0, Math.min(1, (s - way.s[a]) / l));
    P.x = way.x[a] + (way.x[b] - way.x[a]) * k; P.z = way.z[a] + (way.z[b] - way.z[a]) * k; P.yaw = way.yaw[a] + (way.yaw[b] - way.yaw[a]) * k;
    return P;
  }

  return {
    mesh, trails, zones, bays, sample,
    trail(slot, way, from = 0) {
      const first = Math.max(0, Math.floor(from / GAP));
      for (let k = 0; k < CHEVRONS; k++) {
        const i = slot * CHEVRONS + k, s = (first + k) * GAP;
        if (!way || s > way.length) { C.setXYZW(i, 1e6, slot, 0, 0); continue; }
        sample(way, s); A.setXYZ(i, P.x, Y, P.z); const yaw = P.yaw;
        sample(way, s + GAP); B.setXYZW(i, yaw, P.x, P.z, P.yaw);
        C.setXYZW(i, s, slot, 0, 0);
      }
      laid = true;
    },
    zone(slot, q) {
      const i = FIX + slot, z = zones[slot];
      z.on = !!q; z.tone = q?.tone || 0;
      if (q) { A.setXYZ(i, q.x, q.y ?? Y, q.z); B.setXYZW(i, q.yaw || 0, q.w, q.d, Math.min(q.r ?? 0.2, q.w / 2, q.d / 2)); }
    },
    spot(slot, x, y, z, r, alpha) { const i = FIX + SLOTS + slot; A.setXYZ(i, x, y + 0.012, z); B.setXYZW(i, 0, r, r, 0); spots[slot] = alpha; },
    bay(i, q) {
      if (i >= BAYS) return;
      bayOn[i] = !!q;
      if (q) { const k = FIX + SLOTS * 2 + i; A.setXYZ(k, q.x, q.y ?? Y, q.z); B.setXYZW(k, 0, q.w, q.d, q.r ?? 0.2); }
    },
    /** Once a frame. flow: metres the chevrons have moved. */
    sync(flow) {
      let any = false;
      for (let i = 0; i < SLOTS; i++) {
        const t = trails[i], z = zones[i], za = z.on ? z.alpha : 0;
        uT[i].set(t.at, t.end, t.alpha, 0);
        C.setXYZW(FIX + i, za, z.pulse, z.ripple, z.tone); C.setXYZW(FIX + SLOTS + i, spots[i], 0, 0, 0);
        if (t.alpha > 0.004 || za > 0.004 || spots[i] > 0.004) any = true;
      }
      for (let i = 0; i < BAYS; i++) { const a = bayOn[i] ? bays.alpha : 0; C.setXYZW(FIX + SLOTS * 2 + i, a, bays.pulse, 0, 1); if (a > 0.004) any = true; }
      mat.uniforms.uFlow.value = (flow / GAP) % 1;
      mesh.visible = any;
      if (any) { A.needsUpdate = B.needsUpdate = C.needsUpdate = true; if (laid) laid = false; }
    },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); },
  };
}
