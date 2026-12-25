// What the special jobs paint on the floor: the boss spot, the check spots round a car with a mystery fault and the big ring
// that runs out round the lift of an express job. All lie flat: y 0.02 to 0.04, above the painted floors, below nothing.
import * as THREE from 'three';
import { TONE, css } from '../world/color.js';
import { drawSign, INK } from './draw.js';

function face(w, d, ppm) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * ppm); canvas.height = Math.round(d * ppm);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { canvas, g: canvas.getContext('2d'), tex };
}
function decal(w, d, tex, y, order, lit = true) {
  const mat = new (lit ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial)({ map: tex, transparent: true, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = order; m.receiveShadow = lit;
  return m;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

/** Boss spot: a painted bay with a star. glow 0..1 lights its frame up (a car is waiting there), fill 0..1 = getting in. */
export function createBossSpot(w, d) {
  const P = 110, group = new THREE.Group();
  const base = face(w, d, P), W = base.canvas.width, H = base.canvas.height, g = base.g;
  g.fillStyle = css(TONE.coral, 0.2); rr(g, 14, 14, W - 28, H - 28, 34); g.fill();
  g.lineWidth = 12; g.strokeStyle = css(TONE.coral, 0.95); g.setLineDash([46, 26]); g.lineCap = 'butt'; rr(g, 14, 14, W - 28, H - 28, 34); g.stroke(); g.setLineDash([]);
  g.globalAlpha = 0.95; drawSign(g, 'star', W / 2, H / 2, P * 1.05); g.globalAlpha = 1;
  const paint = decal(w, d, base.tex, 0.021, 1);
  const lit = face(w, d, 60), G = lit.g, a = lit.canvas.width, b = lit.canvas.height;
  for (const [c, l] of [['rgba(47,72,88,.55)', 17], ['#ffffff', 9]]) { G.lineWidth = l; G.strokeStyle = c; rr(G, 10, 10, a - 20, b - 20, 20); G.stroke(); }
  const frame = decal(w, d, lit.tex, 0.03, 2, false);
  frame.visible = false;
  group.add(paint, frame);
  return {
    group,
    set(glow, fill = 0) {
      frame.visible = glow > 0.01;
      frame.material.opacity = glow;
      frame.material.color.setHex(fill > 0 ? 0x8ff0b8 : 0xffffff);
      const s = 1 + 0.07 * fill; frame.scale.set(s, s, 1);
    },
    dispose() { for (const m of [paint, frame]) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } group.removeFromParent(); },
  };
}

/** Check spot: a round plate with a magnifying glass; standing on it fills its rim, afterwards it shows what was seen there. */
export function createCheckSpot(r = 0.5) {
  const f = face(r * 2, r * 2, 150), g = f.g, S = f.canvas.width, group = new THREE.Group();
  const m = decal(r * 2, r * 2, f.tex, 0.036, 3, false);
  group.add(m);
  let key = '';
  return {
    group,
    /** prog 0..1 while standing on it; sign = name of what was seen (null = not looked yet). */
    set(prog = 0, sign = null) {
      const k = Math.round(prog * 30) + '|' + sign;
      if (k === key) return;
      key = k;
      g.clearRect(0, 0, S, S);
      const c = S / 2, R = S * 0.44;
      g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fillStyle = sign ? css(TONE.cream) : css(TONE.navy); g.fill();
      g.lineWidth = S * 0.055; g.strokeStyle = sign ? INK : css(TONE.cream); g.stroke();
      if (prog > 0 && !sign) { g.lineWidth = S * 0.085; g.lineCap = 'round'; g.strokeStyle = css(TONE.mustard); g.beginPath(); g.arc(c, c, R, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); g.stroke(); }
      drawSign(g, sign || 'look', c, c, S * (sign ? 0.62 : 0.56));
      f.tex.needsUpdate = true;
    },
    /** 0..1 pulse: "not looked here yet". */
    pulse(k) { const s = 1 + 0.07 * k; m.scale.set(s, s, 1); },
    dispose() { m.geometry.dispose(); m.material.dispose(); f.tex.dispose(); group.removeFromParent(); },
  };
}

const GOOD = new THREE.Color(0x4fd08a), MID = new THREE.Color(TONE.mustard), LOW = new THREE.Color(0xff5a45);
/**
 * The time of an express job: a broad band round the whole bay (half sizes hx, hz, corner r) that runs out clockwise from
 * the top of the screen. set(left 0..1); under a quarter it turns red and beats.
 */
export function createTimeRing(hx, hz, r = 0.8, width = 0.3) {
  const N = 220, pts = [];
  const len = 4 * (hx - r) + 4 * (hz - r) + Math.PI * 2 * r;
  for (let i = 0; i <= N; i++) {                                // walk the rounded rectangle, starting at (0, -hz), clockwise seen from above
    let s = (i / N) * len, x, z, nx, nz;
    const legs = [[hx - r, 0], [r, 1], [2 * (hz - r), 0], [r, 1], [2 * (hx - r), 0], [r, 1], [2 * (hz - r), 0], [r, 1], [hx - r, 0]];
    let px = 0, pz = -hz, a = 0;                                 // heading a: 0 = +x, turning towards +z
    for (const [v, corner] of legs) {
      const L = corner ? (Math.PI / 2) * v : v, u = Math.min(s, L), last = s <= L + 1e-9;
      if (corner) {
        const cx = px - Math.sin(a) * v, cz = pz + Math.cos(a) * v, t = a + u / v;
        x = cx + Math.sin(t) * v; z = cz - Math.cos(t) * v; nx = Math.sin(t); nz = -Math.cos(t);
        px = cx + Math.sin(a + Math.PI / 2) * v; pz = cz - Math.cos(a + Math.PI / 2) * v;
        if (!last) a += Math.PI / 2;
      } else { x = px + Math.cos(a) * u; z = pz + Math.sin(a) * u; nx = Math.sin(a); nz = -Math.cos(a); px = x; pz = z; }
      if (last) break;
      s -= L;
    }
    pts.push([x, z, nx, nz]);
  }
  const band = (w, y) => {
    const p = [], idx = [];
    for (const [x, z, nx, nz] of pts) p.push(x + nx * w / 2, y, z + nz * w / 2, x - nx * w / 2, y, z - nz * w / 2);
    for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
  };
  const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const track = new THREE.Mesh(band(width + 0.1, 0.024), mat(0x22384a, 0.72)), run = new THREE.Mesh(band(width, 0.028), mat(0xffffff, 1));
  track.renderOrder = 1; run.renderOrder = 2;
  const group = new THREE.Group(); group.add(track, run);
  let left = 1, t = 0;
  return {
    group,
    set(k) {
      left = Math.max(0, Math.min(1, k));
      // it runs out from its start: what is left is the last part of the way round
      const from = Math.round((1 - left) * N);
      run.geometry.setDrawRange(from * 6, (N - from) * 6);
      if (left > 0.5) run.material.color.copy(MID).lerp(GOOD, Math.min(1, (left - 0.5) / 0.15)); else run.material.color.copy(LOW).lerp(MID, Math.max(0, Math.min(1, (left - 0.25) / 0.12)));
    },
    update(dt) { t += dt; run.material.opacity = left < 0.25 ? 0.72 + 0.28 * Math.cos(t * 11) : 1; },
    dispose() { for (const m of [track, run]) { m.geometry.dispose(); m.material.dispose(); } group.removeFromParent(); },
  };
}
