// The guide's pin (game/guide.js): a picture of what to do there, with a tip that points at the spot. It belongs to the family of the
// job bubbles: flat faces, a fine line, a thin tan wall below, a big picture. Both pins there can be at a time (one comes, one goes) are
// one instanced draw call of two quads. Sizes are screen pixels. Over a target the shader projects the spot itself, so the pin never
// lags behind the camera; at the edge of the screen it sits on the seat it is given. All outlines are exact distance functions in
// those pixels, so lines keep their weight and edges are clean at 1x, 2x and 3x.
//   const pins = createGuidePins();  pins.list[0]: { x, y, z (the spot in the world), ox, oy (middle of the head from there, px),
//     edge (0 over the spot .. 1 on the seat), ex, ey (the seat, px), dir (where the tip points, rad, y down), r (scale, 1 = as drawn),
//     sx, sy (squash), out (px the detached tip is ahead), alpha, icon };  pins.sync(w, h) once a frame
import * as THREE from 'three';
import { ICON } from '../../ui/icons.js';

export const PIN_TIP = 27;              // pixels from the middle of the head to the tip
/** The look the game uses. B, C and D are only on the lab board. */
export const LOOK = 'A';
const COUNT = 2, CELL = 128, GRID = 4;  // the pictures: 16 cells, the one not used for longest is drawn over

const loaded = new Map();
/** Load pictures ahead: one that is used for the first time would come a moment after its pin. */
export function warmPictures(names) { for (const n of names) if (!loaded.has(n)) loaded.set(n, picture(n)); }
/** An icon as an image. One-colour signs (the arrow) are teal here: they lie on cream. */
function picture(name) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent((ICON[name] || ICON.flag).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}" `).replace(/var\(--ico,[^)]*\)/g, '#248c80').replace(/var\(--c,([^)]*)\)/g, '$1'));
  return img;
}
const BOX = 128, REACH_PX = 59.5, OPTICAL = 94;      // of the 64 pixels from the middle of a cell to its side; the size every picture seems to have
const probe = () => { const c = document.createElement('canvas'); c.width = c.height = BOX; return c.getContext('2d', { willReadFrequently: true }); };
let eye = null;
/** Where the drawing lies in its field and how large it looks: { x, y (its middle), k (scale to the common size) }. */
function measure(img) {
  eye ||= probe(); eye.clearRect(0, 0, BOX, BOX); eye.drawImage(img, 0, 0, BOX, BOX);
  const d = eye.getImageData(0, 0, BOX, BOX).data; let x0 = BOX, x1 = 0, y0 = BOX, y1 = 0, n = 0;
  for (let y = 0; y < BOX; y++) for (let x = 0; x < BOX; x++) if (d[(y * BOX + x) * 4 + 3] > 90) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!n) return { x: BOX / 2, y: BOX / 2, k: 1 };
  const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2; let far = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (d[(y * BOX + x) * 4 + 3] > 90) far = Math.max(far, Math.hypot(x + 0.5 - cx, y + 0.5 - cy));
  const looks = (Math.sqrt(n) + (x1 - x0 + y1 - y0 + 2) / 2) / 2;      // between how much there is of it and how far it spreads
  return { x: cx, y: cy, k: Math.min(OPTICAL / looks, REACH_PX / far, 1.12) };
}
/** Pictures of the game's icon family on one texture. cell(name) -> its number. */
export class IconSheet {
  /** cut: each picture as a sticker, with a cream outline, its wall and a soft shadow. */
  constructor(cut = false) {
    this.cut = cut;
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
      this.names[i] = name; warmPictures([name]); this.draw(i, loaded.get(name));
    }
    this.used[i] = ++this.clock;
    return i;
  }
  draw(i, img) {
    const x = (i % GRID) * CELL, y = Math.floor(i / GRID) * CELL;
    this.c.clearRect(x, y, CELL, CELL);
    if (img.complete && img.naturalWidth) { if (this.cut) this.sticker(img, x, y); else { const m = measure(img), w = CELL * m.k, u = CELL / BOX; this.c.drawImage(img, x + CELL / 2 - m.x * u * m.k, y + CELL / 2 - m.y * u * m.k, w, w); } this.tex.needsUpdate = true; }
    else { const name = this.names[i]; img.addEventListener('load', () => { if (this.names[i] === name) this.draw(i, img); }, { once: true }); }
  }
  sticker(img, x, y) {
    const t = document.createElement('canvas'), o = document.createElement('canvas'), m = 11, S = CELL - m * 2, w = 7.4; t.width = t.height = o.width = o.height = CELL;
    const a = t.getContext('2d'), b = o.getContext('2d');
    for (let i = 0; i < 48; i++) a.drawImage(img, m + Math.cos((i / 48) * 6.2832) * w, m + Math.sin((i / 48) * 6.2832) * w, S, S);
    a.globalCompositeOperation = 'source-in'; a.fillStyle = '#dcc59b'; a.fillRect(0, 0, CELL, CELL);
    b.shadowColor = 'rgba(31,51,64,.5)'; b.shadowBlur = 11; b.shadowOffsetY = 5; b.drawImage(t, 0, 4.5); b.shadowColor = 'transparent';
    a.fillStyle = '#fffdf8'; a.fillRect(0, 0, CELL, CELL); b.drawImage(t, 0, -1); b.drawImage(img, m, m - 1, S, S);
    this.c.drawImage(o, x, y);
  }
  dispose() { this.tex.dispose(); }
}

const VERT = /* glsl */`
attribute vec4 aSpot;    // x, y, z in the world, edge
attribute vec4 aSeat;    // head from the spot x, y; seat x, y (px)
attribute vec4 aPose;    // cos, sin of the tip's direction, squash x, y
attribute vec4 aFace;    // the tip's own way out (px), icon, scale, alpha
uniform vec2 uView;
varying vec2 vP, vUp; varying vec4 vFace; varying float vAlpha;
void main() {
  // the quad in the pin's own pixels: x across, y towards the tip
  vec2 q = vec2(position.x * 25.0, mix(-25.0, 47.0, position.y));
  vP = q; vFace = aFace; vAlpha = aFace.w;
  vec4 c = projectionMatrix * viewMatrix * vec4(aSpot.xyz, 1.0);
  vec2 over = (c.xy / max(c.w, 0.01) * vec2(0.5, -0.5) + 0.5) * uView + aSeat.xy;
  vec2 d = aPose.xy, s = vec2(-d.y, d.x);
  vec2 px = mix(over, aSeat.zw, aSpot.w) + (s * q.x * aPose.z + d * q.y * aPose.w) * aFace.z;
  vUp = vec2(dot(vec2(0.0, -1.0), s), dot(vec2(0.0, -1.0), d));      // up on the screen, in the pin's own frame: light and picture stay upright
  gl_Position = vec4(px.x / uView.x * 2.0 - 1.0, 1.0 - px.y / uView.y * 2.0, 0.0, 1.0);
}`;

/** One look: its sizes in pixels at 430 x 932, and how it is painted. */
const PAINT = /* glsl */`
const vec3 INK = vec3(0.122, 0.2, 0.251), NAVY = vec3(0.184, 0.282, 0.345), CREAM = vec3(1.0, 0.992, 0.973), PAPER = vec3(1.0, 0.965, 0.902),
  TAN = vec3(0.863, 0.773, 0.608), GOLD = vec3(0.965, 0.769, 0.325), GOLD_D = vec3(0.725, 0.494, 0.106);
float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
/** A drop: head of radius r round 0, tip of radius w at (0, t), and between them flanks that are arcs of radius q curving in. Exact. */
float drop(vec2 p, float r, float t, float w, float q) {
  p.x = abs(p.x);
  float a = r + q, b = q + w, y = (a * a - b * b + t * t) / (2.0 * t); vec2 c = vec2(sqrt(max(0.0, a * a - y * y)), y), e = p - c;
  if (cross2(-c, e) < 0.0 && cross2(e, vec2(0.0, t) - c) < 0.0) return q - length(e);
  return min(length(p) - r, length(p - vec2(0.0, t)) - w);
}
/** The small tip by itself: a rounded triangle, w wide, from y0 down to y1. */
float tip(vec2 p, float y0, float y1, float w, float r) {
  p.x = abs(p.x); vec2 a = vec2(w * 0.5 - r, y0 + r), b = vec2(0.0, y1 - r * 1.25), e = b - a, d = p - a;
  float s = length(d - e * clamp(dot(d, e) / dot(e, e), 0.0, 1.0)), top = abs(p.y - a.y) + (p.x > a.x ? 1e3 : 0.0);
  bool in1 = p.y > a.y && cross2(e, d) > 0.0;
  return (in1 ? -min(s, top) : min(s, top)) - r;
}
float px;                                                     // one device pixel in the pin's own
float on(float d) { return 1.0 - smoothstep(-0.6 * px, 0.6 * px, d); }
void lay(inout vec4 c, vec3 col, float a) { float k = a + c.a * (1.0 - a); c.rgb = k > 0.0 ? (col * a + c.rgb * c.a * (1.0 - a)) / k : col; c.a = k; }`;

const LOOKS = {
  // A: slim navy drop, a cream face that nearly fills the head (the one the game uses)
  A: { size: 28.7, code: /* glsl */`
    #define S(q) drop(q, 16.4, 25.0, 0.8, 25.0)
    float d = S(p); vec2 low = p + up * 1.9 * (1.0 - smoothstep(8.0, 21.0, p.y));      // the wall runs out towards the tip
    lay(c, INK, 0.24 * (1.0 - smoothstep(-3.0, 5.5, length(p + up * 3.0) - 16.6)));    // the head lies over the floor; nothing dark under the tip
    lay(c, TAN, on(S(low) - 1.2)); lay(c, PAPER, on(d - 1.2)); lay(c, NAVY, on(d)); lay(c, CREAM, on(length(p) - 14.35));` },
  // B: cream drop, one fine line, a mustard point
  B: { size: 30, code: /* glsl */`
    #define S(q) drop(q, 16.2, 28.6, 0.5, 18.0)
    vec2 low = p + up * 2.0 * (1.0 - smoothstep(9.0, 21.0, p.y));
    float d = S(p), all = min(d, S(low));
    lay(c, INK, 0.30 * (1.0 - smoothstep(-3.0, 6.0, S(p + up * 3.4))));
    lay(c, NAVY, on(all - 1.15)); lay(c, TAN, on(all)); lay(c, CREAM, on(d));
    lay(c, GOLD, on(max(d, 20.0 - length(p))));` },
  // C: token and tip
  C: { size: 28.7, code: /* glsl */`
    float r = length(p), t = tip(p - vec2(0.0, vFace.x), 20.6, 28.6, 11.0, 1.7), tw = tip(p + up * 1.4 - vec2(0.0, vFace.x), 20.6, 28.6, 11.0, 1.7);
    lay(c, INK, 0.30 * (1.0 - smoothstep(-3.0, 6.0, min(length(p + up * 3.4) - 17.0, tip(p + up * 2.6 - vec2(0.0, vFace.x), 20.6, 28.6, 11.0, 1.7)))));
    lay(c, GOLD_D, on(tw)); lay(c, GOLD, on(t));
    lay(c, TAN, on(length(p + up * 2.1) - 17.0)); lay(c, CREAM, on(r - 17.0)); lay(c, NAVY, on(abs(r - 15.0) - 0.62));` },
  // D: the picture itself, die-cut (outline, wall and shadow are baked into its cell)
  D: { size: 43, cut: true, code: /* glsl */`
    float t = tip(p - vec2(0.0, vFace.x), 21.0, 28.8, 10.5, 1.7), tw = tip(p + up * 1.4 - vec2(0.0, vFace.x), 21.0, 28.8, 10.5, 1.7);
    lay(c, INK, 0.30 * (1.0 - smoothstep(-2.0, 5.0, tip(p + up * 2.6 - vec2(0.0, vFace.x), 21.0, 28.8, 10.5, 1.7))));
    lay(c, GOLD_D, on(tw)); lay(c, GOLD, on(t));` },
};

const frag = (look) => /* glsl */`
uniform sampler2D uIcons;
varying vec2 vP, vUp; varying vec4 vFace; varying float vAlpha;
${PAINT}
void main() {
  vec2 p = vP, up = vUp, right = vec2(up.y, -up.x);
  px = max(1e-3, length(vec2(length(dFdx(vP)), length(dFdy(vP)))) * 0.7071);
  vec4 c = vec4(INK, 0.0);
  ${look.code}
  vec2 uv = vec2(dot(p, right), -dot(p, up)) / ${look.size.toFixed(1)} + 0.5, q = clamp(uv, 0.0, 1.0);
  float i = floor(vFace.y + 0.5), in1 = uv == q ? 1.0 : 0.0;
  vec4 pic = texture2D(uIcons, (vec2(mod(i, ${GRID}.0), floor(i / ${GRID}.0)) + q) / ${GRID}.0) * in1;
  if (pic.a > 0.002) lay(c, pic.rgb / pic.a, pic.a);
  c.a *= vAlpha;
  if (c.a < 0.004) discard;
  gl_FragColor = c;                 // the interface's own colours: no tone mapping, so it matches the pointers at the edge
}`;

export function createGuidePins({ look = LOOK, count = COUNT, icons = new IconSheet(LOOKS[look].cut) } = {}) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = count;
  const attr = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
  const spot = attr('aSpot'), seat = attr('aSeat'), pose = attr('aPose'), face = attr('aFace');
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: frag(LOOKS[look]), transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { uView: { value: new THREE.Vector2(430, 932) }, uIcons: { value: icons.tex } },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 40; mesh.visible = false; mesh.name = 'guide-pin';
  const list = Array.from({ length: count }, () => ({ x: 0, y: 0, z: 0, ox: 0, oy: 0, edge: 0, ex: 0, ey: 0, dir: Math.PI / 2, r: 1, sx: 1, sy: 1, out: 0, alpha: 0, icon: 'flag' }));
  return {
    mesh, list, icons,
    /** Write the pins for this frame. w, h: the view in the same pixels as x, y. */
    sync(w, h) {
      let any = false;
      for (let i = 0; i < count; i++) {
        const p = list[i], on = p.alpha > 0.004 && p.r > 0.02; any ||= on;
        spot.setXYZW(i, p.x, p.y, p.z, p.edge); seat.setXYZW(i, p.ox, p.oy, p.ex, p.ey);
        pose.setXYZW(i, Math.cos(p.dir), Math.sin(p.dir), p.sx, p.sy);
        face.setXYZW(i, p.out, on ? icons.cell(p.icon) : 0, on ? p.r : 0, on ? p.alpha : 0);
      }
      mesh.visible = any;
      if (any) { spot.needsUpdate = seat.needsUpdate = pose.needsUpdate = face.needsUpdate = true; mat.uniforms.uView.value.set(w, h); }
    },
    dispose() { mesh.removeFromParent(); g.dispose(); mat.dispose(); icons.dispose(); },
  };
}
