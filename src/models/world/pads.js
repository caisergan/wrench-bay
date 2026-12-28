// Pads and rings the player stands on: buy pad, upgrade pad, zone ring, and the slab of the floor mats (mats.js). Meaning, size
// and motion are the approved ones (docs/pad-redesign, docs/upgrade-pads, docs/pickup-redesign); only the material is the kit's.
import * as THREE from 'three';
import { PALETTE as P } from '../../config.js';
import { TONE, darker, lighter } from './color.js';
import { outline, rectPts } from './outline.js';
import { shape, solid } from './parts.js';
import { Sculpt } from './sculpt.js';

const slab = (k, s, r, h, bevel, c, y = 0) => k.extrude(rectPts(s, s, r), h, c, 0, y, 0, { flat: true, bevel, n: 3 });
/** The plate all pads share: a soft-edged tile with a lighter panel let into it. */
function plate(k, s, base, panel) {
  slab(k, s, s * 0.15, 0.05, 0.022, [darker(base, 0.25), base]);
  slab(k, s * 0.82, s * 0.1, 0.014, 0.01, panel, 0.049);
}
function unlockGeo(k) {
  plate(k, 1.6, P.padBase, lighter(P.padBase, 0.12));
  const run = [-0.54, -0.27, 0, 0.27, 0.54];
  for (const s of [-1, 1]) for (const p of run) { k.flat(rectPts(0.15, 0.052, 0.025), TONE.mustard, p, 0.0555, s * 0.712, { n: 1 }); k.flat(rectPts(0.052, 0.15, 0.025), TONE.mustard, s * 0.712, 0.0555, p, { n: 1 }); }
}
/** Buy pad, 1.6 m: setProgress(0..1) fills the panel from the near edge. */
export function createUnlockPad() {
  const group = new THREE.Group(), inner = new THREE.Group(), SPAN = 1.1;
  const fMat = new THREE.MeshLambertMaterial({ color: P.padFill, emissive: 0x6a4d10 }), fill = new THREE.Mesh(shape('pad-fill', (k) => k.extrude(rectPts(1, 1, 0.07), 1, 0xffffff, 0, -0.5, 0, { flat: true, bevel: 0, n: 2, fade: 0 })), fMat);
  group.add(inner); inner.add(solid(shape('pad-unlock', unlockGeo), { cast: false }), fill);
  fill.position.y = 0.064; fill.visible = false;
  let p = 0, t = Math.random() * 6;
  function setProgress(v) {
    p = Math.max(0, Math.min(1, v || 0)); fill.visible = p > 0.003;
    fill.scale.set(SPAN, 0.025, Math.max(0.001, SPAN * p)); fill.position.z = SPAN / 2 - (SPAN * p) / 2;
  }
  function update(dt = 0.016) {
    t += dt; const s = 1 + Math.sin(t * 2.6) * 0.025;
    inner.scale.set(s, 1, s); fMat.emissiveIntensity = 0.7 + Math.sin(t * 5) * 0.3;
  }
  setProgress(0);
  return { group, setProgress, update };
}

function upgradeGeo(k) {
  plate(k, 1.4, TONE.teal, 0x3ec4b3);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.lathe([[0.06, 0], [0.045, 0.02, 0.015], [0, 0.024]], TONE.mustard, x * 0.575, 0.048, z * 0.575, { seg: 8, fade: 0 });
}
/** Arrow pointing up the screen, lying: 0.68 wide, 0.7 long, 0.07 thick. */
const arrowGeo = (k) => k.extrude([[-0.115, -0.4, 0.04], [0.115, -0.4, 0.04], [0.115, 0.0], [0.34, 0.0, 0.05], [0, 0.31, 0.05], [-0.34, 0.0, 0.05], [-0.115, 0.0]], 0.07, [darker(TONE.cream, 0.16), TONE.cream], 0, 0, 0, { flat: true, bevel: 0.02, n: 2 });
/** Upgrade pad, 1.4 m: teal tile, the cream arrow bobs over it. */
export function createUpgradePad() {
  const group = new THREE.Group(), inner = new THREE.Group(), arrow = solid(shape('pad-arrow', arrowGeo), { receive: false });
  group.add(inner); inner.add(solid(shape('pad-upgrade', upgradeGeo), { cast: false }), arrow);
  let t = Math.random() * 6;
  function update(dt = 0.016) {
    t += dt; const s = 1 + Math.sin(t * 2.2) * 0.025;
    inner.scale.set(s, 1, s); arrow.position.y = 0.09 + (Math.sin(t * 3.4) * 0.5 + 0.5) * 0.08;
  }
  update(0);
  return { group, update };
}

const rings = new Map(), ringMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
/** Rounded square on the floor round a waiting car or a free spot: a white band between two see-through navy ones, one mesh. */
export function createZoneRing(radius = 0.9) {
  const key = radius.toFixed(2); let g = rings.get(key);
  if (!g) {
    const w = Math.max(0.07, radius * 0.13), N = new THREE.Color(0x2f4858), p = [], c = [], idx = [];
    // the same rounded square at several distances from the white band's outer edge
    const loop = (off, col, a) => { const s = radius * 2 + off * 2, q = outline(rectPts(s, s, Math.max(0.02, radius * 0.38 + off)), { n: 6 }), at = p.length / 3; for (const v of q) { p.push(v.x, v.y, 0); c.push(col.r, col.g, col.b, a); } return [at, q.length]; };
    const W = new THREE.Color(0xffffff), band = ([a, n], [b]) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(a + i, a + j, b + j, a + i, b + j, b + i); } };
    band(loop(w * 0.55, N, 0.36), loop(0, N, 0.46)); band(loop(0, W, 0.94), loop(-w, W, 0.94)); band(loop(-w, N, 0.46), loop(-w * 1.55, N, 0.36));
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(idx);
    g.computeVertexNormals(); g.computeBoundingSphere(); rings.set(key, g);
  }
  const m = new THREE.Mesh(g, ringMat);
  m.rotation.x = -Math.PI / 2; m.position.y = 0.035; m.renderOrder = 2;
  return m;
}

const slabs = new Map();
/** Rubber slab w x d of a floor mat with a soft edge; its uv spans the whole face, so the edge takes the print's border colour. */
export function matSlab(w, d, h) {
  const key = w.toFixed(2) + 'x' + d.toFixed(2); let g = slabs.get(key);
  if (!g) {
    const k = new Sculpt(); k.extrude(rectPts(w, d, Math.min(w, d) * 0.17), h, 0xffffff, 0, 0, 0, { flat: true, bevel: 0.018, n: 4 }); g = k.geometry();
    const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = 0.5 - p.getZ(i) / d; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.deleteAttribute('color'); slabs.set(key, g);
  }
  return g;
}
