// Props of the salvage yard and the project car: the tarp over a wreck, the star and the name board of a stand, the painted
// place on the lot. Nothing here knows what a classic looks like: the tarp is draped over whatever model it gets.
import * as THREE from 'three';
import { TONE, css, darker, lighter, mix } from '../world/color.js';
import { drawSign, INK } from './draw.js';

const FONT = '"Fredoka", "Arial Rounded MT Bold", system-ui, sans-serif';
function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { c, g: c.getContext('2d'), tex, w, h };
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };

/** Highest point of `obj` over a grid (local space, obj at the origin, yaw 0): the shape a cloth falls over. */
function heights(obj, hw, hl, nx, nz) {
  const H = new Float32Array((nx + 1) * (nz + 1)), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], m = new THREE.Matrix4(), inv = new THREE.Matrix4();
  obj.updateWorldMatrix(true, true); inv.copy(obj.matrixWorld).invert();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    for (let p = o; p && p !== obj; p = p.parent) if (!p.visible) return;
    const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count;
    m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i + 2 < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(m);
      const y = Math.max(v[0].y, v[1].y, v[2].y);
      if (!(y < 3)) continue;
      const a = Math.min(v[0].x, v[1].x, v[2].x), b = Math.max(v[0].x, v[1].x, v[2].x), c = Math.min(v[0].z, v[1].z, v[2].z), d = Math.max(v[0].z, v[1].z, v[2].z);
      const i0 = Math.max(0, Math.floor((a + hw) / (2 * hw) * nx)), i1 = Math.min(nx, Math.ceil((b + hw) / (2 * hw) * nx));
      const j0 = Math.max(0, Math.floor((c + hl) / (2 * hl) * nz)), j1 = Math.min(nz, Math.ceil((d + hl) / (2 * hl) * nz));
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const e = j * (nx + 1) + q; if (y > H[e]) H[e] = y; }
    }
  });
  return H;
}

/**
 * A tarp over a car model (model.group anywhere, model.dims). Returns { group, fly(k), dispose() }: the group stands where the car
 * stands; fly(0..1) pulls it off: up, over the nose and down on the ground behind the stand, away from the
 * player at the pad, where it goes flat.
 */
export function createTarp(model, color = TONE.teal) {
  const D = model.dims, hw = D.width / 2 + 0.3, hl = D.length / 2 + 0.34, nx = 14, nz = 24;
  const src = model.group, keep = [src.position.clone(), src.rotation.y, src.parent];
  src.position.set(0, 0, 0); src.rotation.y = 0;
  let H = heights(src, hw, hl, nx, nz);
  src.position.copy(keep[0]); src.rotation.y = keep[1];
  const at = (A, i, j) => A[Math.min(nz, Math.max(0, j)) * (nx + 1) + Math.min(nx, Math.max(0, i))];
  // cloth hangs: it only falls so steeply, then it is smoothed twice
  for (let pass = 0; pass < 6; pass++) for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const e = j * (nx + 1) + i;
    H[e] = Math.max(H[e], at(H, i - 1, j) - 0.3, at(H, i + 1, j) - 0.3, at(H, i, j - 1) - 0.26, at(H, i, j + 1) - 0.26);
  }
  for (let pass = 0; pass < 2; pass++) { const N = H.slice(); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) N[j * (nx + 1) + i] = Math.max(H[j * (nx + 1) + i] * 0.96, (at(H, i, j) * 4 + at(H, i - 1, j) + at(H, i + 1, j) + at(H, i, j - 1) + at(H, i, j + 1)) / 8); H = N; }
  const geo = new THREE.PlaneGeometry(2 * hw, 2 * hl, nx, nz); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color(), lo = darker(color, 0.34), hi = lighter(color, 0.3), top = Math.max(...H);
  for (let k = 0; k < P.count; k++) {
    const i = Math.round((P.getX(k) + hw) / (2 * hw) * nx), j = Math.round((P.getZ(k) + hl) / (2 * hl) * nz);
    const edge = i === 0 || i === nx || j === 0 || j === nz, fold = Math.sin(i * 2.1 + j * 1.7) * 0.5 + Math.sin(j * 2.9) * 0.5;
    const h = at(H, i, j), k0 = Math.min(1, Math.max(0, h / Math.max(0.5, top)));        // lighter the higher: hood, cabin and boot read from above
    P.setY(k, edge ? 0.03 : Math.max(0.05, at(H, i, j) + 0.05 + fold * 0.012));
    if (!edge && at(H, i, j) < 0.6) { P.setX(k, P.getX(k) * (1 + fold * 0.03)); P.setZ(k, P.getZ(k) * (1 + fold * 0.02)); }
    c.set(edge ? lo : mix(lo, hi, k0 * k0 * 0.95 + (fold > 0.6 ? 0.12 : 0))); c.toArray(col, k * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group(); group.add(mesh);
  const rest = P.array.slice();
  return {
    group, top,
    /** 0 = lies over the car, 1 = gone. A wave runs through the cloth from tail to nose, it lifts, sails over the nose and drops. */
    fly(k) {
      for (let q = 0; q < P.count; q++) {
        const x = rest[q * 3], y = rest[q * 3 + 1], z = rest[q * 3 + 2], u = (z + hl) / (2 * hl);     // 0 at the tail
        const t = Math.min(1, Math.max(0, k * 1.9 - u * 0.75)), e = t * t * (3 - 2 * t);
        P.setXYZ(q, x * (1 - 0.35 * e) + Math.sin(z * 3 + k * 14) * 0.1 * e, y * (1 - e) + e * (1.5 * Math.sin(Math.min(1, k * 1.25) * Math.PI) + 0.06 + y * 0.25) + Math.sin(u * 9 - k * 16) * 0.16 * e * (1 - k), z + e * (hl * 1.9 + 0.7 * k));
      }
      P.needsUpdate = true; geo.computeVertexNormals();
      const s = k > 0.82 ? Math.max(0.001, 1 - (k - 0.82) / 0.18) : 1;
      mesh.scale.set(1, s, 1); mesh.visible = k < 0.995;
    },
    dispose() { group.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

/** Board at a stand: "?" and a gold star while the car is under its tarp, then its name. setName(text | null), setStar(bool). */
export function createStandBoard() {
  const group = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: TONE.woodDark });
  const { g, tex, w, h } = canvas(400, 160);
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.84, 0.06), [wood, wood, wood, wood, new THREE.MeshLambertMaterial({ map: tex }), wood]);
  board.position.set(0, 0.66, 0); board.rotation.x = -0.45; board.castShadow = true; group.add(board);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.08), wood); p.position.set(s * 0.6, 0.3, -0.1); p.castShadow = true; group.add(p); }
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
    dispose() { group.removeFromParent(); tex.dispose(); wood.dispose(); },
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
    g.fillStyle = css(bg); g.fillRect(0, 0, w, h); g.lineWidth = 9; g.strokeStyle = css(TONE.cream); rr(g, 9, 9, w - 18, h - 18, 18); g.stroke();
    g.fillStyle = css(TONE.cream); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${b ? 50 : 62}px ${FONT}`; g.fillText(a, w / 2, b ? 58 : h / 2 + 3);
    if (b) { g.font = `700 64px ${FONT}`; g.fillStyle = css(TONE.mustard); g.fillText(b, w / 2, 122); }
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
