// The pit stop: a wheel off the car, the stopwatch on the wall, the mat that says "now".
import * as THREE from 'three';
import { wheelGeo } from '../cars/kit-wheel.js';
import { carMat } from '../cars/kit-mat.js';
import { Sculpt, softMat } from '../world/sculpt.js';
import { rectPts } from '../world/outline.js';
import { TONE, css, darker, lighter } from '../world/color.js';
import { FONT } from '../world/signs.js';
import { WHEEL_AT } from '../people/grips.js';
export { WHEEL_AT };
export { WHEEL_REACH } from '../people/shots-play.js';

const PLAIN = { r: 0.3, w: 0.22, rim: 'steel', hub: 0xc9d1d7, side: 1, white: false };
/**
 * A loose wheel: the very wheel of a car (createLooseWheel(car, i)) or any (createLooseWheel({ r, w, rim, hub })). opts.worn: bald, as it came off.
 *   group             its middle is the origin, its axle local z, its face towards -z: on a carry anchor it is where the hands of grip 'wheel' are (`carry(anchor)`)
 *   stand(x, z, yaw)  upright on the ground, rolling direction = yaw            roll(metres)  turns it (the caller moves the group)
 *   lean(x, z, yaw, tilt)  its foot at x, z, leaning back against something behind it, face to yaw          lie(x, y, z)  flat, face up, y = what it lies on
 */
export function createLooseWheel(from = PLAIN, i = 0, { worn = false } = {}) {
  const L = from?.wheelLook ? from.wheelLook(i) : { ...PLAIN, ...from }, group = new THREE.Group(), hold = new THREE.Group(), mesh = new THREE.Mesh();
  const set = (w) => { mesh.geometry = wheelGeo(L.r, L.w, L.rim, L.hub, L.side, { worn: w, white: L.white }); };
  set(worn); mesh.material = carMat; mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'loose-wheel';
  hold.rotation.y = (L.side * Math.PI) / 2; hold.add(mesh); group.add(hold); group.name = 'wheel';
  return {
    group, mesh, r: L.r, w: L.w, look: L, setWorn: set,
    carry(anchor) { anchor.add(group); group.position.set(...WHEEL_AT); group.rotation.set(0, 0, 0); },
    stand(x, z, yaw = 0, y = 0) { group.position.set(x, y + L.r, z); group.rotation.set(0, yaw - Math.PI / 2, 0); },
    roll(d) { mesh.rotation.x += (d / L.r) * L.side; },
    lean(x, z, yaw = 0, tilt = 0.28, y = 0) { const c = Math.cos(tilt), s = Math.sin(tilt), up = L.r * c + (L.w / 2) * s, back = L.r * s; group.rotation.set(tilt, yaw + Math.PI, 0, 'YXZ'); group.position.set(x - Math.sin(yaw) * back, y + up, z - Math.cos(yaw) * back); },
    lie(x, y, z, turn = 0) { group.rotation.set(Math.PI / 2, 0, turn, 'XYZ'); group.position.set(x, y + L.w / 2, z); },
    dispose() { group.removeFromParent(); },
  };
}

// ---- the stopwatch board
export const BANDS = { bronze: 0xd08a55, silver: 0xd3dce2, gold: 0xffcb3a };
const BW = 2.3, BH = 0.98, PX = 224, SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
/** One seven-segment digit, w x h, slanted like on a real clock. Segments that are off stay faintly visible. */
function digit(g, ch, x, y, w, h, on, off) {
  const t = w * 0.21, q = t * 0.5, m = h / 2, bar = (a, b, l, up) => { g.beginPath(); if (up) { g.moveTo(a, b); g.lineTo(a + q, b + q); g.lineTo(a + q, b + l - q); g.lineTo(a, b + l); g.lineTo(a - q, b + l - q); g.lineTo(a - q, b + q); } else { g.moveTo(a, b); g.lineTo(a + q, b - q); g.lineTo(a + l - q, b - q); g.lineTo(a + l, b); g.lineTo(a + l - q, b + q); g.lineTo(a + q, b + q); } g.fill(); };
  const e = t * 0.14, S = { a: [q, q, w - t], b: [w - q, q, m - q, 1], c: [w - q, m, m - q, 1], d: [q, h - q, w - t], e: [q, m, m - q, 1], f: [q, q, m - q, 1], g: [q, m, w - t] }, lit = SEG[ch] ?? '';
  g.save(); g.translate(x, y); g.transform(1, 0, -0.09, 1, h * 0.045, 0);
  for (const pass of [0, 1]) for (const k in S) { const [a, b, l, up] = S[k], is = lit.includes(k); if (is !== !!pass) continue; g.fillStyle = is ? on : off; if (up) bar(a, b + e, l - 2 * e, 1); else bar(a + e, b, l - 2 * e, 0); }
  g.restore();
}
/** "12.3" right-aligned at x (up to 99.9), digits w x h. */
export function time(g, s, x, y, w, h, on, off) {
  const v = s == null ? null : Math.min(999, Math.round(Math.max(0, s) * 10)), txt = v == null ? ' --' : String(v).padStart(3, ' ').replace(/^( ?)( )(\d)$/, '$10$3'), gap = w * 0.24, dot = w * 0.3;
  [0, 1, 2].forEach((i) => digit(g, txt[i] ?? ' ', x - (3 - i) * w - (2 - i) * gap - (i < 2 ? dot : 0), y, w, h, on, off));
  g.fillStyle = v == null ? off : on; g.beginPath(); g.arc(x - w - gap / 2 - dot / 2 - w * 0.02, y + h - w * 0.11, w * 0.13, 0, 7); g.fill();
}
/** A medal with its ribbon, r = its half width; on = lit. */
export function drawMedal(g, x, y, r, name, on) {
  const INK = '#14242f', c = BANDS[name];
  g.fillStyle = on ? css(c) : css(darker(c, 0.72)); g.beginPath(); g.moveTo(x - r * 0.75, y - r * 1.75); g.lineTo(x - r * 0.1, y - r * 1.75); g.lineTo(x + r * 0.45, y - r * 0.6); g.lineTo(x - r * 0.25, y - r * 0.6); g.fill(); g.beginPath(); g.moveTo(x + r * 0.75, y - r * 1.75); g.lineTo(x + r * 0.1, y - r * 1.75); g.lineTo(x - r * 0.45, y - r * 0.6); g.lineTo(x + r * 0.25, y - r * 0.6); g.fill();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = on ? '#fffdf8' : INK; g.stroke();
  g.fillStyle = on ? css(lighter(c, 0.45)) : css(darker(c, 0.6)); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.27 : r * 0.6; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill();
}
/** Navy frame, thin cream wall, one canvas inside (w x h m): the look all score boards share. Its foot is on y = 0, its back on z = -0.1. */
export function boardFrame(w, h) {
  const group = new THREE.Group(), k = new Sculpt(), canvas = document.createElement('canvas'), r0 = 0.12; canvas.width = Math.round(w * PX); canvas.height = Math.round(h * PX);
  k.extrude(rectPts(w + 0.2, h + 0.2, 0.2, true), 0.12, TONE.navy, 0, 0, -0.1, { bevel: 0.03, n: 3, back: true, fade: 0 }); k.extrude(rectPts(w + 0.12, h + 0.12, 0.17, true), 0.03, TONE.cream, 0, 0.04, 0.012, { bevel: 0.01, n: 3, fade: 0 });
  k.build(group, softMat, { still: false });
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.ShapeGeometry(roundShape(w, h, r0), 4), new THREE.MeshBasicMaterial({ map: tex })); const uv = face.geometry.attributes.uv, ps = face.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / w + 0.5, ps.getY(i) / h + 0.5);
  face.position.set(0, h / 2 + 0.1, 0.048); group.add(face);
  return { group, canvas, tex, face };
}
/**
 * Big stopwatch for the wall, 2.5 x 1.2 m with its frame; origin = the middle of its lower edge, looking to +z (tilt it towards the camera).
 *   setTime(seconds | null)    big, one decimal; drawn anew only when a digit changes, so at most ten times a second
 *   setRecord(seconds | null)  small, beside the cup          setBand('bronze' | 'silver' | 'gold' | null)   which medal is lit
 *   flash()                    a new record: the frame hops and the digits blink for a second (update(dt))
 */
export function createStopwatchBoard() {
  const { group, canvas, tex, face } = boardFrame(BW, BH), W = canvas.width, H = canvas.height;
  const g = canvas.getContext('2d'), INK = '#14242f', OFF = '#1d3340';
  let t = null, rec = null, band = null, key = '', hop = 0, drawn = 0;
  function draw() {
    const v = (s) => (s == null ? '-' : Math.round(s * 10)), n = `${v(t)}|${v(rec)}|${band}|${hop > 0 ? Math.floor(hop * 8) % 2 : 0}`; if (n === key) return; key = n; drawn++;
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    const lit = band ? css(lighter(BANDS[band], 0.12)) : '#ffe27a', blink = hop > 0 && Math.floor(hop * 8) % 2;
    time(g, t, W * 0.575, H * 0.14, H * 0.345, H * 0.72, blink ? OFF : lit, OFF);
    // right: the record beside a cup, three medals under it
    const x = W * 0.612, c = css(TONE.mustard); g.fillStyle = 'rgba(255,246,230,.14)'; g.fillRect(x - 4, H * 0.12, 3, H * 0.76);
    g.fillStyle = c; g.beginPath(); g.moveTo(x + 14, H * 0.17); g.lineTo(x + 50, H * 0.17); g.quadraticCurveTo(x + 50, H * 0.31, x + 36, H * 0.34); g.lineTo(x + 36, H * 0.385); g.lineTo(x + 46, H * 0.42); g.lineTo(x + 18, H * 0.42); g.lineTo(x + 28, H * 0.385); g.lineTo(x + 28, H * 0.34); g.quadraticCurveTo(x + 14, H * 0.31, x + 14, H * 0.17); g.fill();
    g.lineWidth = 5; g.strokeStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + 32 + s * 19, H * 0.23, 9, 0, 7); g.stroke(); }
    time(g, rec, W * 0.968, H * 0.15, H * 0.122, H * 0.27, '#fff6e6', OFF);
    ['bronze', 'silver', 'gold'].forEach((b, i) => drawMedal(g, x + W * (0.072 + i * 0.118), H * 0.745, H * (band === b ? 0.13 : 0.105), b, band === b));
    tex.needsUpdate = true;
  }
  draw();
  return {
    group, face, setTime(s) { t = s; draw(); }, setRecord(s) { rec = s; draw(); }, setBand(b) { band = BANDS[b] ? b : null; draw(); }, flash() { hop = 1; }, get draws() { return drawn; },
    update(dt) { if (hop <= 0) return; hop = Math.max(0, hop - dt / 1.1); const s = 1 + 0.07 * Math.sin(hop * Math.PI * 4) * hop; group.scale.set(s, s, 1); draw(); },
    dispose() { tex.dispose(); face.geometry.dispose(); face.material.dispose(); group.removeFromParent(); },
  };
}
function roundShape(w, h, r) { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; }

// ---- the chequered mat
/** A rubber mat with a chequered rim and a wheel in the middle, lying on the ground (y 0.03 to 0.05). setGlow(0..1): its rim lights up softly, somebody may step on it. */
export function createPitMat(size = 1.35) {
  const P = 150, S = Math.round(size * P), group = new THREE.Group(), n = 8, q = S / n;
  const sheet = (draw) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.beginPath(); g.roundRect(3, 3, S - 6, S - 6, 22); g.save(); g.clip(); draw(g); g.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const cell = (g, a, b) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i && j && i < n - 1 && j < n - 1) continue; g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * q, j * q, q + 1, q + 1); } };
  const base = sheet((g) => {
    g.fillStyle = css(TONE.navyDeep); g.fillRect(0, 0, S, S); cell(g, css(TONE.cream), css(TONE.navyDeep));
    const c = S / 2; for (const [r, f] of [[0.29, css(TONE.cream)], [0.265, '#20262d'], [0.165, css(TONE.mustard)], [0.05, css(TONE.navyDeep)]]) { g.fillStyle = f; g.beginPath(); g.arc(c, c, S * r, 0, 7); g.fill(); }
    g.fillStyle = css(TONE.navyDeep); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5; g.beginPath(); g.arc(c + Math.cos(a) * S * 0.107, c + Math.sin(a) * S * 0.107, S * 0.026, 0, 7); g.fill(); }
  });
  const light = sheet((g) => { cell(g, '#ffffff', 'rgba(255,206,74,0.85)'); });
  const plane = new THREE.PlaneGeometry(size, size), mat = (o) => ({ transparent: true, depthWrite: false, ...o });
  const a = new THREE.Mesh(plane, new THREE.MeshLambertMaterial(mat({ map: base }))), b = new THREE.Mesh(plane, new THREE.MeshBasicMaterial(mat({ map: light })));
  for (const [m, y, o] of [[a, 0.036, 1], [b, 0.046, 2]]) { m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = o; group.add(m); } a.receiveShadow = true; b.visible = false;
  return { group, size, setGlow(k) { b.visible = k > 0.01; b.material.opacity = Math.min(1, k); }, dispose() { plane.dispose(); for (const m of [a, b]) { m.material.map.dispose(); m.material.dispose(); } group.removeFromParent(); } };
}
