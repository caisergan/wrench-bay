// Two things on the garage's back wall, beside and round its roof sign: the board that collects what the player has learnt
// about faults, and the gold frame for 40 cars by hand.
import * as THREE from 'three';
import { LAYOUT, SPECIALS } from '../../config.js';
import { Sculpt, softMat } from '../world/sculpt.js';
import { rectPts } from '../world/outline.js';
import { TONE, css, darker } from '../world/color.js';
import { drawSign } from './draw.js';

const W = LAYOUT.walls, BACK = W.minZ - W.thickness / 2;
const ROWS = ['tire', 'oil', 'battery', 'engine'];
const CELL = 0.5, BW = CELL * 4 + 0.26, BH = CELL * 4 + 0.26;

/** Row by row: a part and the signs its fault gives. Learnt ones are drawn, the others are dotted rings. set([names]). */
export function createFaultBoard() {
  const group = new THREE.Group();
  group.position.set(6.35, W.height + 0.2, BACK); group.rotation.x = -0.42;
  const k = new Sculpt();
  k.extrude(rectPts(BW + 0.2, BH + 0.2, 0.14, true), 0.1, [darker(TONE.wood, 0.1), TONE.woodLight], 0, 0, -0.06, { bevel: 0.03, n: 3, back: true });
  for (const x of [-0.8, 0.8]) k.box(0.12, 0.6, 0.1, TONE.steelDark, x, -0.42, -0.1, { r: 0.02 });
  k.build(group, softMat, { still: false });
  const P = 170, canvas = document.createElement('canvas'); canvas.width = Math.round(BW * P); canvas.height = Math.round(BH * P);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.25 }));
  face.position.set(0, BH / 2 + 0.1, 0.062); group.add(face);
  const g = canvas.getContext('2d'), signs = SPECIALS.mystery.signs, c = CELL * P, m = 0.13 * P;
  let pop = 0;
  function set(learnt) {
    g.fillStyle = css(TONE.cream); g.fillRect(0, 0, canvas.width, canvas.height);
    ROWS.forEach((part, r) => {
      const y = m + c * (r + 0.5);
      g.fillStyle = css(TONE.navy); g.beginPath(); g.roundRect ? g.roundRect(m + 3, y - c / 2 + 4, c - 8, c - 8, 16) : g.rect(m, y - c / 2, c, c); g.fill();
      drawSign(g, part, m + c * 0.5, y, c * 0.68);
      const list = [...new Set(Object.values(signs[part]))].filter((s) => s !== 'fine');
      list.forEach((s, i) => drawSign(g, learnt.includes(s) ? s : 'unknown', m + c * (i + 1.5), y, c * 0.84));
      if (r) { g.fillStyle = 'rgba(28,42,54,.12)'; g.fillRect(m, y - c / 2 - 1.5, canvas.width - 2 * m, 3); }
    });
    tex.needsUpdate = true;
  }
  set([]);
  return {
    group, set,
    /** A new drawing went up: the board gives a little jump. */
    jump() { pop = 1; },
    update(dt) { if (pop <= 0) return; pop = Math.max(0, pop - dt * 1.6); const s = 1 + 0.12 * Math.sin(pop * Math.PI * 3) * pop; group.scale.set(s, s, s); },
    dispose() { tex.dispose(); face.geometry.dispose(); face.material.dispose(); group.removeFromParent(); },
  };
}

/** Where the roof sign stands (world/garage-hall.js roofSign). */
const SIGN = { w: 7.1, h: 1.86, y: W.height + 0.42, z: BACK, tilt: -0.2 };
/** A gold frame round the garage's name, with a crown of three stars. */
export function createGoldFrame() {
  const group = new THREE.Group(); group.position.set(0, SIGN.y, SIGN.z); group.rotation.x = SIGN.tilt;
  const k = new Sculpt(), gold = [0xe0a020, 0xffd75a], w = SIGN.w + 0.5, h = SIGN.h + 0.5;
  const hole = rectPts(SIGN.w + 0.04, SIGN.h + 0.04, 0.32).reverse();
  k.at(0, SIGN.h / 2, -0.16, 0, () => k.extrude(rectPts(w, h, 0.48), 0.36, gold, 0, 0, 0, { bevel: 0.07, n: 3, back: true, holes: [hole], fade: 0 }));
  const star = (r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, q = i % 2 ? r * 0.46 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
  for (const [x, r] of [[-0.75, 0.3], [0, 0.42], [0.75, 0.3]]) k.extrude(star(r), 0.16, 0xffe27a, x, SIGN.h + 0.36 + (x ? 0 : 0.08), 0.02, { bevel: 0.03, back: true, fade: 0 });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6a4300, emissiveIntensity: 0.55 });
  k.build(group, mat, { still: false });
  return { group, dispose() { group.traverse((o) => o.geometry?.dispose()); mat.dispose(); group.removeFromParent(); } };
}
