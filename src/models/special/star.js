// The star customers (game/special-star.js): twelve invented celebrities with a look and a car of their own, their signed photos, the board on
// the lounge's back wall that collects them, and the small golden star on the garage's roof sign for all twelve.
import * as THREE from 'three';
import { LOUNGE, LAYOUT } from '../../config.js';
import { Sculpt, softMat } from '../world/sculpt.js';
import { rectPts } from '../world/outline.js';
import { TONE, css, darker } from '../world/color.js';

const WHITE = 0xffffff, NIGHT = 0x1d2126, GOLD = 0xe8b923, SHADE = 0x15181c;
const star = (id, name, back, car, look) => ({ id, name, back, car: { type: car[0], color: car[1], vip: false }, look: { role: 'vip', sunglasses: SHADE, shoe: NIGHT, longSleeves: true, ...look } });
/** back: the colour behind them on their photo. Everybody has sunglasses and a scarf, and one thing you know them by from far above. */
export const STARS = [
  star('ruby', 'Ruby Volt', 0xf4a582, ['classic', 0x9c2f3a], { skin: 0xf6d3b3, hair: 0xd8452f, hairStyle: 'long', outfit: 'dress', outfitColor: 0x7a1f3b, shirt: WHITE, pants: NIGHT, scarf: WHITE }),
  star('duke', 'Duke Marlow', 0x8fd1b0, ['limo', 0x24282e], { skin: 0x8d5a3b, hair: NIGHT, hairStyle: 'short', hat: 'fedora', hatColor: 0xf2e8d5, hatBadge: 0x1d6f5e, outfit: 'suit', outfitColor: 0x1d6f5e, shirt: WHITE, pants: 0x174f44, scarf: GOLD, beard: NIGHT, beardStyle: 'stache' }),
  star('nova', 'Nova Sky', 0x5aa9e6, ['supercar', 0xe9e4d8], { skin: 0x6b4228, hair: 0xf2f0ea, hairStyle: 'curly', outfit: 'jacket', outfitColor: 0x5a3fa0, shirt: 0xf6c453, pants: 0x2b2f36, scarf: 0xf07aa8 }),
  star('rex', 'Rex Thunder', 0xf6c453, ['supercar', 0xd8452f], { skin: 0xedb98a, hair: 0xf0c65a, hairStyle: 'spiky', outfit: 'jacket', outfitColor: NIGHT, shirt: WHITE, pants: 0x34557a, scarf: 0xe5484d }),
  star('stella', 'Stella Rosé', 0x9b8fd4, ['classic', 0xf2c3cf], { skin: 0xedb98a, hair: 0xf3d98a, hairStyle: 'bob', hat: 'sun', hatColor: 0xfff6e6, hatBadge: 0xe07a9a, outfit: 'dress', outfitColor: 0xe07a9a, shirt: WHITE, pants: 0xedb98a, scarf: 0xfff6e6 }),
  star('max', 'Max Grand', 0xee8c3a, ['gsuv', 0x2e4a3c], { skin: 0xb97a4f, hair: 0x2b2118, hairStyle: 'bald', outfit: 'suit', outfitColor: 0xede4cf, shirt: NIGHT, pants: 0xd8cdb2, scarf: 0x9a2f3a, beard: 0x2b2118, beardStyle: 'full' }),
  star('lola', 'Lola Tempo', 0x2a9d8f, ['limo', 0xf4f1ea], { skin: 0xd99a6c, hair: 0x2b2118, hairStyle: 'bun', outfit: 'suit', outfitColor: 0xf0c12f, shirt: WHITE, pants: 0xc99a1e, scarf: 0x2a9d8f, lash: true }),
  star('finn', 'Finn Frost', 0x3b82c4, ['gsuv', 0xdfe6ea], { skin: 0xf6d3b3, hair: 0xb5482f, hairStyle: 'short', hat: 'beanie', hatColor: 0xf26b5b, outfit: 'hoodie', outfitColor: 0xbfe3f0, shirt: WHITE, pants: 0x34557a, scarf: 0x3b82c4, beard: 0xb5482f, beardStyle: 'full' }),
  star('ivy', 'Ivy Moon', 0x34557a, ['supercar', 0x2a7f74], { skin: 0xf6d3b3, hair: 0x4a86c8, hairStyle: 'pony', outfit: 'jacket', outfitColor: 0xf2f0ea, shirt: 0x2b2f36, pants: 0x2b2f36, scarf: 0x9bcf3a }),
  star('otto', 'Otto Velvet', 0xc98a5e, ['classic', 0x4a2a6a], { skin: 0xedb98a, hair: 0xd8d8d8, hairStyle: 'part', outfit: 'suit', outfitColor: 0x5b2f7a, shirt: WHITE, pants: 0x3f2158, scarf: 0xf2e8d5, beard: 0xd8d8d8, beardStyle: 'goatee' }),
  star('kiki', 'Kiki Blaze', 0xf2e8d5, ['gsuv', 0xe0a526], { skin: 0x8d5a3b, hair: 0xe5484d, hairStyle: 'curly', outfit: 'dress', outfitColor: 0xee8c3a, shirt: WHITE, pants: 0x8d5a3b, scarf: 0xf6c453, lash: true }),
  star('ace', 'Ace Comet', 0xe07a9a, ['limo', 0x2f4f86], { skin: 0xd99a6c, hair: 0x2b2118, hairStyle: 'part', hat: 'beret', hatColor: 0x9a2f3a, outfit: 'jacket', outfitColor: 0x3a6ea5, shirt: 0xf2e8d5, pants: 0x2b2f36, scarf: 0xe5484d }),
];

// ------------------------------------------------------------------ the photos
const PW = 0.5, PH = 0.62, PX = 200;                          // metres; pixels a metre
const hx = (c) => css(c);
/** A bust in flat shapes in a square of 100 x 124: hair behind, scarf, face, sunglasses, hair or hat in front, a signature across the corner. */
export function drawPhoto(g, s, x, y, w) {
  const l = s.look, k = w / 100, disc = (a, b, r, r2 = r) => { g.beginPath(); g.ellipse(a, b, r, r2, 0, 0, Math.PI * 2); g.fill(); }, rr = (a, b, c, d, r) => { g.beginPath(); g.roundRect(a, b, c, d, r); g.fill(); };
  const soft = ['long', 'bob'].includes(l.hairStyle), curly = l.hairStyle === 'curly', hat = l.hat || 'none';
  g.save(); g.translate(x, y); g.scale(k, k);
  g.fillStyle = '#fffdf8'; rr(0, 0, 100, 124, 5);
  g.beginPath(); g.rect(6, 6, 88, 98); g.clip();
  g.fillStyle = hx(s.back); g.fillRect(6, 6, 88, 98);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(6, 60); g.lineTo(60, 6); g.lineTo(94, 6); g.lineTo(6, 94); g.fill();
  g.fillStyle = hx(l.hair);
  if (soft) rr(24, 26, 52, l.hairStyle === 'long' ? 62 : 42, 20); if (curly) for (let i = 0; i < 9; i++) { const a = Math.PI * (0.92 + i * 0.145); disc(50 + Math.cos(a) * 24, 44 + Math.sin(a) * 23, 11); }
  if (l.hairStyle === 'bun') disc(50, 15, 11); if (l.hairStyle === 'pony') { disc(76, 40, 9, 16); }
  g.fillStyle = hx(l.outfitColor); rr(14, 82, 72, 40, 20);                                           // shoulders
  g.fillStyle = hx(l.skin); rr(41, 62, 18, 20, 8); disc(50, 46, 21, 24);                               // neck, face
  if (l.beard != null) { g.fillStyle = hx(l.beard); if (l.beardStyle === 'full') { g.beginPath(); g.ellipse(50, 52, 21, 20, 0, 0, Math.PI); g.fill(); g.fillStyle = hx(l.skin); disc(50, 53, 14, 6); g.fillStyle = hx(l.beard); } else if (l.beardStyle === 'goatee') disc(50, 68, 7, 6); rr(40, 57, 20, 5, 2.5); }
  g.strokeStyle = l.beard != null && l.beardStyle === 'full' ? '#fff' : '#7a3b34'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(50, 55, 9, 0.35, Math.PI - 0.35); g.stroke();
  g.fillStyle = hx(l.scarf); rr(33, 74, 34, 14, 7); g.save(); g.translate(60, 84); g.rotate(-0.16); rr(-5, 0, 12, 26, 3); g.restore();
  g.fillStyle = hx(l.hair);                                                                           // hair in front
  if (l.hairStyle === 'spiky') { g.beginPath(); g.moveTo(28, 40); for (const [a, b] of [[25, 20], [36, 26], [40, 11], [50, 22], [61, 10], [64, 25], [76, 20], [72, 40]]) g.lineTo(a, b); g.fill(); }
  else if (l.hairStyle !== 'bald') { g.beginPath(); g.ellipse(50, 37, 23, 17, 0, Math.PI, 0); g.quadraticCurveTo(62, 31, 50, 32); g.quadraticCurveTo(36, 32, 27, 41); g.fill(); }
  if (hat !== 'none') {
    g.fillStyle = hx(l.hatColor);
    if (hat === 'beanie') { rr(27, 14, 46, 24, 18); g.fillStyle = 'rgba(0,0,0,.16)'; rr(26, 30, 48, 8, 4); }
    else if (hat === 'beret') { g.save(); g.translate(48, 22); g.rotate(-0.2); disc(0, 0, 29, 12); g.restore(); }
    else { rr(32, 8, 36, 24, 9); disc(50, 31, hat === 'sun' ? 41 : 34, 6.5); g.fillStyle = hx(l.hatBadge); rr(32, 22, 36, 6, 2); }
  }
  g.fillStyle = '#15181c'; rr(31, 40, 17, 12, 5); rr(52, 40, 17, 12, 5); g.fillRect(46, 42.5, 8, 3);    // sunglasses
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(34, 42.5, 6, 2.4); g.fillRect(55, 42.5, 6, 2.4);
  g.restore();
  g.save(); g.translate(x, y); g.scale(k, k);                                                          // the signature: every one its own
  let n = 0; for (const c of s.id) n = (n * 31 + c.charCodeAt(0)) % 997;
  g.strokeStyle = '#27435a'; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(26, 113);
  for (let i = 0; i < 6; i++) { n = (n * 57 + 13) % 997; const u = 31 + i * 9; g.bezierCurveTo(u, 100 + (n % 8), u + 3, 122 - (n % 5), u + 7, 109 + (n % 6)); }
  g.quadraticCurveTo(80, 121, 34, 119); g.stroke();
  g.restore();
}
/** One photo in the air: a small print with a white rim that always faces up the camera's way. */
export function createPhoto(id) {
  const s = STARS.find((q) => q.id === id), c = document.createElement('canvas'); c.width = 200; c.height = 248;
  drawPhoto(c.getContext('2d'), s, 0, 0, 200);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, toneMapped: false })); m.name = 'signed-photo';
  return { group: m, dispose() { tex.dispose(); m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } };
}

const COLS = 6, ROWS = 2, GAP = 0.06, BW = COLS * PW + (COLS + 1) * GAP, BH = ROWS * PH + (ROWS + 1) * GAP;
/** The collection on the lounge's back wall, right of its sign: twelve places, empty ones are pale. set([ids]). */
export function createPhotoWall() {
  const W = LOUNGE.walls, group = new THREE.Group(); group.name = 'photo-wall';
  group.position.set(21.62, W.height + 0.18, W.minZ - W.thickness / 2); group.rotation.x = -0.42;
  const k = new Sculpt();
  k.extrude(rectPts(BW + 0.12, BH + 0.12, 0.1, true), 0.08, [darker(TONE.wood, 0.1), TONE.woodLight], 0, 0, -0.05, { bevel: 0.025, n: 3, back: true });
  for (const x of [-1.2, 1.2]) k.box(0.1, 0.5, 0.08, TONE.steelDark, x, -0.36, -0.08, { r: 0.02 });
  k.build(group, softMat, { still: false });
  const canvas = document.createElement('canvas'); canvas.width = Math.round(BW * PX); canvas.height = Math.round(BH * PX);
  const g = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.25 }));
  face.position.set(0, BH / 2 + 0.06, 0.052); group.add(face);
  let pop = 0;
  function set(ids) {
    g.fillStyle = css(TONE.navy); g.fillRect(0, 0, canvas.width, canvas.height);
    STARS.forEach((s, i) => {
      const x = (GAP + (i % COLS) * (PW + GAP)) * PX, y = (GAP + Math.floor(i / COLS) * (PH + GAP)) * PX, w = PW * PX, h = PH * PX;
      if (ids.includes(s.id)) { drawPhoto(g, s, x, y, w); return; }
      g.fillStyle = 'rgba(255,253,248,.13)'; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill();
    });
    tex.needsUpdate = true;
  }
  set([]);
  return {
    group, set, jump() { pop = 1; },
    update(dt) { if (pop <= 0) return; pop = Math.max(0, pop - dt * 1.6); const s = 1 + 0.12 * Math.sin(pop * Math.PI * 3) * pop; group.scale.set(s, s, s); },
    dispose() { tex.dispose(); face.geometry.dispose(); face.material.dispose(); group.removeFromParent(); },
  };
}

/** All twelve: a small golden star on the upper left corner of the garage's roof sign (world/garage-hall.js roofSign). */
export function createSignStar() {
  const W = LAYOUT.walls, group = new THREE.Group(); group.position.set(-3.5, W.height + 0.42, W.minZ - W.thickness / 2); group.rotation.x = -0.2; group.name = 'sign-star';
  const k = new Sculpt(), pts = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + 0.2 + (i / 10) * Math.PI * 2, q = i % 2 ? 0.27 : 0.56; return [Math.cos(a) * q, Math.sin(a) * q]; });
  k.extrude(pts, 0.18, [0xe0a020, 0xffdf6b], 0, 1.72, 0.2, { bevel: 0.05, back: true, fade: 0 });
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6a4300, emissiveIntensity: 0.55 });
  k.build(group, mat, { still: false });
  return { group, dispose() { group.traverse((o) => o.geometry?.dispose()); mat.dispose(); group.removeFromParent(); } };
}
