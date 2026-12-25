// The guide's pin (game/guide.js): a plump drop, tip down, with a picture of what to do there. Both pins there can be at a time
// (one comes, one goes) are one instanced draw call of two quads. Size and offsets are screen pixels. Over a target the shader projects
// the spot itself, so the pin never lags behind the camera; at the edge of the screen it sits on the seat it is given. The shape is an exact distance function: the edge is clean at any
// size and the light on it is that of a round body (its outline from the front is the same however it is turned, only the
// round face with the picture travels: `turn`).
//   const pins = createGuidePins();  pins.list[0]: { x, y, z (the spot in the world), ox, oy (middle of the head from there, px),
//     edge (0 over the spot .. 1 on the seat), ex, ey (the seat, px), dir (where the tip points, rad, y down), r (head radius, px),
//     sx, sy (squash), turn (-1..1), alpha, icon };  pins.sync(w, h) once a frame
import * as THREE from 'three';
import { iconImage } from '../mat-face.js';

export const PIN_TIP = 1.7;             // from the middle of the head to the tip, in head radii
const COUNT = 2, CELL = 128, GRID = 4;  // the pictures: 16 cells, the one not used for longest is drawn over

/** Pictures of the game's icon family on one texture. cell(name) -> its number. */
export class IconSheet {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = CELL * GRID;
    this.c = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.NoColorSpace; this.tex.flipY = false; this.tex.premultiplyAlpha = true; this.tex.anisotropy = 4;
    this.names = new Array(GRID * GRID).fill(null); this.used = new Float64Array(GRID * GRID); this.clock = 0;
  }
  cell(name) {
    let i = this.names.indexOf(name);
    if (i < 0) {
      i = 0;
      for (let k = 1; k < this.names.length; k++) if (this.used[k] < this.used[i]) i = k;
      this.names[i] = name; this.draw(i, iconImage(name));
    }
    this.used[i] = ++this.clock;
    return i;
  }
  draw(i, img) {
    const x = (i % GRID) * CELL, y = Math.floor(i / GRID) * CELL;
    this.c.clearRect(x, y, CELL, CELL);
    if (img.complete && img.naturalWidth) { this.c.drawImage(img, x + 6, y + 6, CELL - 12, CELL - 12); this.tex.needsUpdate = true; }
    else { const name = this.names[i]; img.addEventListener('load', () => { if (this.names[i] === name) this.draw(i, img); }, { once: true }); }
  }
  dispose() { this.tex.dispose(); }
}

const VERT = /* glsl */`
attribute vec4 aSpot;    // x, y, z in the world, edge
attribute vec4 aSeat;    // head from the spot x, y; seat x, y (px)
attribute vec4 aPose;    // cos, sin of the tip's direction, squash x, y
attribute vec4 aFace;    // turn, icon + 32 * tone, r, alpha
uniform vec2 uView;
varying vec2 vP; varying vec4 vFace; varying float vAlpha, vPx; varying vec2 vUp;
void main() {
  // the quad in head radii: x across, y towards the tip
  vec2 q = vec2(position.x * 1.75, mix(-1.75, 2.55, position.y));
  vP = q; vFace = vec4(aFace.x, mod(aFace.y, 32.0), floor(aFace.y / 32.0), 0.0); vAlpha = aFace.w; vPx = 1.0 / max(1.0, aFace.z);
  vec4 c = projectionMatrix * viewMatrix * vec4(aSpot.xyz, 1.0);
  vec2 over = (c.xy / max(c.w, 0.01) * vec2(0.5, -0.5) + 0.5) * uView + aSeat.xy;
  vec2 d = aPose.xy, s = vec2(-d.y, d.x);
  vec2 px = mix(over, aSeat.zw, aSpot.w) + (s * q.x * aPose.z + d * q.y * aPose.w) * aFace.z;
  vUp = vec2(dot(vec2(0.0, -1.0), s), dot(vec2(0.0, -1.0), d));      // up on the screen, in the pin's own frame: light and picture stay upright
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`;

/** The outline: a big circle and a small one at the tip, pulled in a little between them (a drop, not a cone). */
const SHAPE = /* glsl */`
const float TIP = ${PIN_TIP.toFixed(2)}, R2 = 0.17;
float shape(vec2 p, out float lr) {
  float h = TIP - R2, b = (1.0 - R2) / h, a = sqrt(1.0 - b * b), k;
  p.x = abs(p.x);
  p.x += 0.11 * smoothstep(0.35, 0.95, p.y) * (1.0 - smoothstep(1.05, 1.7, p.y));
  k = dot(p, vec2(-b, a));
  float t = clamp((p.y + p.x * b / a) / h, 0.0, 1.0);
  lr = mix(1.0, R2, t);
  if (k < 0.0) return length(p) - 1.0;
  if (k > a * h) return length(p - vec2(0.0, h)) - R2;
  return dot(p, vec2(a, b)) - 1.0;
}`;

export const pinFrag = (shapeCode) => /* glsl */`
uniform sampler2D uIcons;
uniform vec3 uBody[2], uDeep[2];
varying vec2 vP; varying vec4 vFace; varying float vAlpha, vPx; varying vec2 vUp;
${shapeCode}
float shape(vec2 p) { float r; return shape(p, r); }
void over(inout vec4 c, vec3 col, float a) { c.rgb = mix(c.rgb, col, a); c.a = c.a + a * (1.0 - c.a); }   // c.rgb is not premultiplied while c.a = 1 inside
void main() {
  vec2 up = vUp, right = vec2(up.y, -up.x);
  float lr, d = shape(vP, lr), px = vPx, aa = 0.75 * px;
  vec3 INK = vec3(0.122, 0.2, 0.251), PAPER = vec3(1.0, 0.965, 0.902);
  const float RIM = 0.155;
  // a soft shade that lifts it off the ground behind it
  float sh = shape(vP + up * 0.16) - RIM;
  vec4 c = vec4(INK, 0.42 * (1.0 - smoothstep(-0.12, 0.42, sh)));
  // the rim: cream, with its own thin wall below (as the stickers of the interface)
  float wall = 1.0 - smoothstep(-aa, aa, shape(vP + up * 0.09) - RIM);
  float rim = 1.0 - smoothstep(-aa, aa, d - RIM);
  vec3 paperWall = vec3(0.79, 0.68, 0.49);
  c = mix(c, vec4(paperWall, 1.0), wall);
  c = mix(c, vec4(PAPER * (0.955 + 0.045 * smoothstep(-0.8, 0.8, dot(vP, up))), 1.0), rim);
  // the body: a round one, lit from the upper left
  vec2 e = vec2(0.02, 0.0), g = vec2(shape(vP + e.xy) - shape(vP - e.xy), shape(vP + e.yx) - shape(vP - e.yx));
  g /= max(1e-4, length(g));
  float out1 = clamp((lr + d) / lr, 0.0, 1.0);
  vec3 n = vec3(g * out1, 0.0); n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
  vec3 N = vec3(dot(n.xy, right), dot(n.xy, up), n.z), L = normalize(vec3(-0.5, 0.72, 0.62));
  int tone = int(vFace.z + 0.5);
  vec3 base = tone == 0 ? uBody[0] : uBody[1], deep = tone == 0 ? uDeep[0] : uDeep[1];
  float lit = dot(N, L);
  vec3 body = mix(deep, base, smoothstep(-0.35, 0.55, lit));
  body = mix(body, vec3(1.0, 0.97, 0.86), 0.55 * smoothstep(0.86, 1.0, lit));
  body += vec3(0.10, 0.05, 0.0) * smoothstep(0.5, 1.0, dot(N, normalize(vec3(0.6, -0.7, 0.2))));     // warm light from the floor
  c = mix(c, vec4(body, 1.0), 1.0 - smoothstep(-aa, aa, d));
  // the round face, let into the front: it travels when the pin turns
  float turn = vFace.x, ct = max(0.05, cos(turn * 1.5708));
  vec2 f = vec2(dot(vP, right), dot(vP, up)); f.x = (f.x - sin(turn * 1.5708) * 0.6) / ct;
  float fd = (length(f) - 0.715), ring = length(f + vec2(-0.02, 0.05)) - 0.77;
  c.rgb = mix(c.rgb, deep * 0.92, (1.0 - smoothstep(-aa, aa, ring)) * 0.75);
  vec3 plate = mix(vec3(1.0, 0.985, 0.95), vec3(0.965, 0.905, 0.80), smoothstep(0.5, -0.7, f.y));
  plate = mix(plate, plate * 0.86, smoothstep(-0.10, 0.0, fd) * smoothstep(-0.1, 0.75, f.y));
  c.rgb = mix(c.rgb, plate, 1.0 - smoothstep(-aa, aa, fd));
  // the picture
  vec2 uv = f / 0.6 * vec2(0.5, -0.5) + 0.5, q = clamp(uv, 0.0, 1.0);
  float i = floor(vFace.y + 0.5), in1 = uv == q ? 1.0 : 0.0;
  vec4 t = texture2D(uIcons, (vec2(mod(i, ${GRID}.0), floor(i / ${GRID}.0)) + q) / ${GRID}.0) * in1;
  c.rgb = c.rgb * (1.0 - t.a) + t.rgb;      // premultiplied, so no dark edge
  c.a *= vAlpha;
  if (c.a < 0.004) discard;
  gl_FragColor = c;                 // the interface's own colours: no tone mapping, so it matches the pointers at the edge
}`;

const rgb = (hex) => new THREE.Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

export function createGuidePins({ shape = SHAPE, icons = new IconSheet() } = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = COUNT;
  const attr = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const spot = attr('aSpot'), seat = attr('aSeat'), pose = attr('aPose'), face = attr('aFace');
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: pinFrag(shape), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uView: { value: new THREE.Vector2(430, 932) }, uIcons: { value: icons.tex },
      uBody: { value: [rgb(0xf6c453), rgb(0x5fd38d)] }, uDeep: { value: [rgb(0xc07f1c), rgb(0x2f8f5a)] } },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 40; mesh.visible = false; mesh.name = 'guide-pin';
  const list = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, z: 0, ox: 0, oy: 0, edge: 0, ex: 0, ey: 0, dir: Math.PI / 2, r: 19, sx: 1, sy: 1, turn: 0, alpha: 0, icon: 'flag', tone: 0 }));
  return {
    mesh, list, icons,
    /** Write the pins for this frame. w, h: the view in the same pixels as x, y. */
    sync(w, h) {
      let any = false;
      for (let i = 0; i < COUNT; i++) {
        const p = list[i], on = p.alpha > 0.004 && p.r > 0.2; any ||= on;
        spot.setXYZW(i, p.x, p.y, p.z, p.edge); seat.setXYZW(i, p.ox, p.oy, p.ex, p.ey);
        pose.setXYZW(i, Math.cos(p.dir), Math.sin(p.dir), p.sx, p.sy);
        face.setXYZW(i, p.turn, (on ? icons.cell(p.icon) : 0) + 32 * p.tone, on ? p.r : 0, on ? p.alpha : 0);
      }
      mesh.visible = any;
      if (any) { spot.needsUpdate = seat.needsUpdate = pose.needsUpdate = face.needsUpdate = true; mat.uniforms.uView.value.set(w, h); }
    },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); icons.dispose(); },
  };
}
