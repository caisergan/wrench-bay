// Props of the rescue calls: warning triangle, tow zone, phone. Names and use: ../props-rescue.js.
import * as THREE from 'three';
import { glowMat } from '../voxel.js';
import { canvasTex, decal } from '../props-town.js';
import { TONE, css } from './color.js';
import { rectPts } from './outline.js';
import { lettering, roundRect } from './signs.js';
import { shape, solid } from './parts.js';

const S = 0.56, H = (S * Math.sqrt(3)) / 2, RED = 0xdb3a32;
/** Upright triangle with its centre of mass at 0, 0; q = size, dir -1 = clockwise (a hole). */
const tri = (q, r, dir = 1) => { const p = [[-q / 2, -q * 0.2887, r], [q / 2, -q * 0.2887, r], [0, q * 0.5774, r]]; return dir > 0 ? p : p.reverse(); };
/** Hollow frame with a bright reflecting band let onto its front, on two splayed feet; about 0.62 wide and 0.58 tall. */
function triangle(k) {
  k.at(0, 0.07 + H / 3 - 0.01, 0, 0, () => {
    k.extrude(tri(S + 0.13, 0.06), 0.05, RED, 0, 0, -0.025, { holes: [tri(0.29, 0.02, -1)], n: 2, bevel: 0.012, back: true, fade: 0 });
    k.extrude(tri(S + 0.02, 0.035), 0.008, 0xff8f5c, 0, 0, 0.0245, { holes: [tri(0.385, 0.02, -1)], bevel: 0, fade: 0 });
  });
  for (const s of [-1, 1]) { k.box(0.06, 0.035, 0.36, TONE.iron, s * 0.15, 0, 0, { r: 0.012, open: 'y', ry: s * 0.25 }); k.box(0.05, 0.07, 0.086, TONE.iron, s * 0.15, 0.02, 0, { r: 0, open: 'y' }); }
}
export function createWarningTriangle() {
  const group = new THREE.Group(), body = solid(shape('warn-triangle', triangle), { receive: false }); group.add(body);
  group.userData.setDown = (on) => { body.rotation.x = on ? -Math.PI / 2 + 0.06 : 0; body.position.set(0, on ? 0.03 : 0, on ? 0.02 : 0); };
  return group;
}

/** Yellow box (thick line, dashed inner line) with TOW read from the camera. Paint 20 mm up, the pulsing fill 16 mm. */
export function createTowZone(w = 4.2, d = 4.7) {
  const q = 512 / Math.max(w, d), tex = canvasTex(`paint|tow|${w.toFixed(2)}x${d.toFixed(2)}`, Math.round(w * q), Math.round(d * q), (g, W, D) => {
    g.clearRect(0, 0, W, D); g.strokeStyle = css(TONE.mustard); g.lineWidth = 0.16 * q; roundRect(g, 0.08 * q, 0.08 * q, W - 0.16 * q, D - 0.16 * q, 0.34 * q); g.stroke();
    g.lineWidth = 0.075 * q; g.setLineDash([0.42 * q, 0.26 * q]); g.lineCap = 'round'; roundRect(g, 0.42 * q, 0.42 * q, W - 0.84 * q, D - 0.84 * q, 0.24 * q); g.stroke(); g.setLineDash([]);
    lettering(g, 'TOW', W / 2, D / 2 + 0.05 * q, { size: 1.55 * q, maxW: W - 1.2 * q, fill: TONE.mustard, block: null, shine: false });
  });
  const group = new THREE.Group(), paint = decal(tex, w, d, 0.02), fillMat = new THREE.MeshBasicMaterial({ color: TONE.mustard, transparent: true, opacity: 0, depthWrite: false });
  const fill = new THREE.Mesh(shape(`tow-fill|${w.toFixed(2)}x${d.toFixed(2)}`, (k) => k.flat(rectPts(w - 0.32, d - 0.32, 0.26), 0xffffff, 0, 0, 0, { n: 3 })), fillMat);
  paint.receiveShadow = true; paint.renderOrder = 2; fill.position.y = 0.016; fill.renderOrder = 1; fill.visible = false; group.add(paint, fill);
  let active = false, t = 0;
  return {
    group,
    setActive(on) { active = !!on; fill.visible = active; if (!active) fillMat.opacity = 0; },
    update(dt) { if (!active) return; t += dt; fillMat.opacity = 0.16 + 0.14 * (0.5 + 0.5 * Math.sin(t * 4.2)); },
  };
}

/** Phone with a lit screen on its +z face, held in a character's right hand. */
export function createPhone() {
  const group = new THREE.Group();
  group.add(solid(shape('phone', (k) => { k.box(0.1, 0.18, 0.026, 0x2b3440, 0, -0.09, 0, { r: 0.011, fade: 0 }); k.drum(0.013, 0.006, TONE.steel, 0.026, 0.06, -0.014, { axis: 'z', seg: 6, r: 0 }); }), { cast: false }));
  const lit = new THREE.Mesh(shape('phone-screen', (k) => { k.extrude(rectPts(0.082, 0.146, 0.01), 0.004, 0xa9dff2, 0, 0, 0.0135, { bevel: 0, fade: 0 }); k.box(0.056, 0.022, 0.003, 0xffffff, 0, 0.03, 0.0205, { r: 0, open: 'z', fade: 0 }); k.box(0.036, 0.016, 0.003, 0x5fd38d, -0.01, -0.01, 0.0205, { r: 0, open: 'z', fade: 0 }); }), glowMat);
  group.add(lit);
  return group;
}
