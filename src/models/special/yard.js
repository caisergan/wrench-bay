// Props of the salvage yard and the project car: the star and the name board of a stand, the painted place on the lot, the bars of
// the polish and the sale sign. The tarp over a wreck is in tarp.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { crowd } from '../crowd.js';
import { TONE, css } from '../world/color.js';
import { drawSign, INK } from './draw.js';

const FONT = '"Fredoka", "Arial Rounded MT Bold", system-ui, sans-serif';
function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { c, g: c.getContext('2d'), tex, w, h };
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

const AT = new THREE.Vector3(0, 0.66, 0), LEAN = -0.45, faceGeo = new THREE.PlaneGeometry(2.1, 0.84).translate(0, 0, 0.03);
let frameGeo = null, wood = null;
/** Everything wooden of a stand's board in one shape, without the front: the name is a face of its own there. */
function boardFrame() {
  const box = new THREE.BoxGeometry(2.1, 0.84, 0.06), ix = [...box.index.array]; ix.splice(24, 6); box.setIndex(ix); box.clearGroups();
  const parts = [box.rotateX(LEAN).translate(AT.x, AT.y, AT.z), ...[-1, 1].map((s) => { const p = new THREE.BoxGeometry(0.08, 0.6, 0.08).translate(s * 0.6, 0.3, -0.1); p.clearGroups(); return p; })];
  return mergeGeometries(parts);
}
/** Board at a stand: "?" and a gold star while the car is under its tarp, then its name. setName(text | null), setStar(bool). */
export function createStandBoard() {
  const group = new THREE.Group(), { g, tex, w, h } = canvas(400, 160);
  const frame = crowd(new THREE.Mesh(frameGeo ??= boardFrame(), wood ??= new THREE.MeshLambertMaterial({ color: TONE.woodDark }))); frame.castShadow = true;
  const face = new THREE.Mesh(faceGeo, new THREE.MeshLambertMaterial({ map: tex })); face.position.copy(AT); face.rotation.x = LEAN;
  group.add(frame, face);
  let name, star;
  function draw() {
    g.fillStyle = css(TONE.navy); g.fillRect(0, 0, w, h);
    g.lineWidth = 7; g.strokeStyle = css(TONE.mustard); rr(g, 8, 8, w - 16, h - 16, 16); g.stroke();
    const x0 = star ? 138 : 24;
    if (star) drawSign(g, 'star', 78, h / 2 + 4, 118);
    g.fillStyle = css(TONE.cream); g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 78; do { g.font = `700 ${size}px ${FONT}`; size -= 3; } while (g.measureText(name || '?').width > w - x0 - 28 && size > 20);
    g.fillText(name || '?', (x0 + w - 24) / 2, h / 2 + 4);
    tex.needsUpdate = true;
  }
  return {
    group,
    set(n, s) { if (n === name && s === star) return; name = n; star = s; draw(); },
    dispose() { group.removeFromParent(); tex.dispose(); face.material.dispose(); },
  };
}

/** The marked place on the lot: a gold frame with a spanner and a star, lit up (glow 0..1) while it is the next step. */
export function createProjectPlace(w, d) {
  const P = 96, group = new THREE.Group();
  const face = (lit) => {
    const { g, tex, w: W, h: H } = canvas(Math.round(w * P), Math.round(d * P)), pad = 12;
    g.lineWidth = lit ? 16 : 10; g.strokeStyle = css(TONE.mustard, lit ? 1 : 0.95); g.fillStyle = css(TONE.mustard, lit ? 0.4 : 0.16);
    rr(g, pad, pad, W - 2 * pad, H - 2 * pad, 26); g.fill(); g.stroke();
    if (!lit) { g.globalAlpha = 0.9; drawSign(g, 'star', W / 2, H / 2, P * 0.8); g.globalAlpha = 1; g.fillStyle = INK; }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lit ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }) : new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = lit ? 0.026 : 0.022; m.renderOrder = lit ? 2 : 1; m.receiveShadow = !lit; group.add(m);
    return { m, tex };
  };
  const base = face(false), glow = face(true);
  return {
    group,
    set(k) { glow.m.visible = k > 0.01; glow.m.material.opacity = k; },
    dispose() { group.removeFromParent(); for (const f of [base, glow]) { f.tex.dispose(); f.m.geometry.dispose(); f.m.material.dispose(); } },
  };
}

/** Four bars on the floor round a car that is polished by hand: [front, left (+x), back, right (-x)], each fills up with gold. */
export function createPolishBars(width, length) {
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const off = new THREE.MeshBasicMaterial({ color: 0x24384a, transparent: true, opacity: 0.32, depthWrite: false });
  const bars = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, z]) => {
    const long = (x ? length : width) * 0.86, g = new THREE.Group();
    g.position.set(x * (width / 2 + 0.3), 0.034, z * (length / 2 + 0.3)); g.rotation.y = x ? Math.PI / 2 : 0;
    const a = new THREE.Mesh(geo, off); a.scale.set(long + 0.1, 1, 0.26); a.renderOrder = 2;
    const mat = new THREE.MeshBasicMaterial({ color: TONE.mustard, transparent: true, depthWrite: false }), b = new THREE.Mesh(geo, mat); b.position.y = 0.004; b.renderOrder = 3;
    g.add(a, b); group.add(g);
    return { b, mat, long };
  });
  return {
    group,
    /** k 0..1 done; on = the player works on this side now (it breathes). */
    set(i, k, on, t) { const e = bars[i]; e.b.visible = k > 0.02; e.b.scale.set(Math.max(0.01, e.long * k), 1, 0.17 + (on ? 0.04 * Math.sin(t * 9) : 0)); e.mat.color.set(k >= 1 ? 0xffe08a : TONE.mustard); },
    dispose() { group.removeFromParent(); geo.dispose(); off.dispose(); for (const e of bars) e.mat.dispose(); },
  };
}

/** Sign in front of a turntable: it turns over between "MY CAR" and "FOR SALE $...". fill 0..1 = somebody stands at it. */
export function createSaleSign() {
  const group = new THREE.Group(), flip = new THREE.Group(), post = new THREE.MeshLambertMaterial({ color: TONE.steelDark ?? 0x4a555e });
  const face = () => { const k = canvas(320, 176), m = new THREE.MeshLambertMaterial({ map: k.tex }); return { ...k, m }; };
  const mine = face(), sale = face();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.74, 0.05), [post, post, post, post, mine.m, sale.m]);
  plate.castShadow = true; flip.add(plate); flip.position.set(0, 0.62, 0);
  const tilt = new THREE.Group(); tilt.rotation.x = -0.5; tilt.position.y = 0.14; tilt.add(flip); group.add(tilt);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.06), post); p.position.set(s * 0.72, 0.35, -0.08); p.castShadow = true; group.add(p); }
  const paint = (f, bg, a, b) => {
    const { g, w, h } = f;
    g.fillStyle = css(bg); g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (b) {                                               // coral head, the price dark on cream: readable from the game's camera
      g.fillStyle = css(TONE.cream); rr(g, 9, 62, w - 18, h - 71, 14); g.fill();
      g.font = `700 44px ${FONT}`; g.fillText(a, w / 2, 35);
      let size = 96; do { g.font = `700 ${size}px ${FONT}`; size -= 3; } while (g.measureText(b).width > w - 40 && size > 30);
      g.fillStyle = css(TONE.navy); g.fillText(b, w / 2, 119);
    } else { g.lineWidth = 9; g.strokeStyle = css(TONE.cream); rr(g, 9, 9, w - 18, h - 18, 18); g.stroke(); g.fillStyle = css(TONE.cream); g.font = `700 72px ${FONT}`; g.fillText(a, w / 2, h / 2 + 3); }
    f.tex.needsUpdate = true;
  };
  paint(mine, TONE.navy, 'MY CAR'); let price = null, want = 0, cur = 0;
  return {
    group,
    set(on, text, dt) {
      if (text !== price) { price = text; paint(sale, TONE.coral, 'FOR SALE', text); }
      want = on ? Math.PI : 0; cur += (want - cur) * Math.min(1, dt * 7); flip.rotation.x = cur; flip.rotation.z = 0;
      sale.tex.center?.set(0.5, 0.5); sale.tex.rotation = Math.PI;      // it turns over its long edge
    },
    dispose() { group.removeFromParent(); mine.tex.dispose(); sale.tex.dispose(); post.dispose(); },
  };
}
