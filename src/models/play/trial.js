// The time trial: an arch over one lane, a chequered line on the road, the ghost of any car, medals, the board with the best time.
import * as THREE from 'three';
import { vinylMat } from '../people/geometry.js';
import { Mesher } from '../people/mesher.js';
import { ramp } from '../people/util.js';
import { TONE, css, darker, lighter } from '../world/color.js';
import { BANDS, boardFrame, drawMedal, time } from './wheel.js';
import { lathe } from './lathe.js';

/** Where the arch stands, seen in driving direction (+z), from the middle of the lane: its one post on the pavement, the free height under it. */
export const ARCH = { post: 1.45, r: 0.24, clear: 3.36, from: -1.2, to: 1.12 };
const RED = 0xff4b3e, GREEN = 0x57e08a, OFF_LAMP = 0x3a2f35, NAVY = TONE.navy, CREAM = 0xfaf0da;

/**
 * createTrialArch(side = 1): a mast on the pavement (side 1: at local +x, the driver's left; -1: right) that bends over the lane and carries a chequered roof; no
 * second post. Origin: middle of the lane, on the road; one drives along +z. setLights(n, 'red' | 'green'): 0 to 3 lamps on the roof, seen from above.
 */
export function createTrialArch(side = 1) {
  const m = new Mesher({ skinned: false }), group = new THREE.Group(), s = side < 0 ? -1 : 1, { post: X, clear: Y, from, to } = ARCH;
  lathe(m, [[0.24, 0], [0.24, 0.09], [0.2, 0.15], [0, 0.151]], (i) => (i === 1 ? TONE.mustard : i ? NAVY : TONE.coral), { seg: 10, at: [s * X, 0, 0], hard: [1, 2] });
  m.tube([[s * X, 0.1, 0], [s * X, 1.5, 0], [s * X, 2.75, 0], [s * (X - 0.09), 3.2, 0], [s * (X - 0.36), 3.49, 0], [s * 0.6, 3.56, 0], [s * 0.55, 3.56, 0]], [0.115, 0.105, 0.1, 0.1, 0.095, 0.08, 0], (i) => (i === 1 ? TONE.coral : NAVY), 0, { seg: 9, up: [0, 0, 1], hard: [1, 2] });
  // the roof: a flat box, two rows of squares along each edge, a navy field for the lamps between them
  const x0 = Math.min(s * from, s * to), x1 = Math.max(s * from, s * to), n = 14, zs = [-0.56, -0.38, -0.2, 0.2, 0.38, 0.56], top = Y + 0.17, row = (y, z, e = 0) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + (i === 0 ? e : i === n ? -e : 0), y, z]);
  m.grid(zs.map((z) => row(top, z)), { col: (i, j) => (i === 2 ? NAVY : (i + j + (i > 2 ? 1 : 0)) % 2 ? CREAM : 0x26323d), inside: [0, 0, 0] });
  const rim = (y, g) => [[x0 - g, y, -0.56 - g], [x1 + g, y, -0.56 - g], [x1 + g, y, 0.56 + g], [x0 - g, y, 0.56 + g]]; m.grid([rim(top, 0), rim(top - 0.008, 0.035), rim(Y + 0.02, 0.035), rim(Y, 0.01)], { wrap: true, col: TONE.coral, hard: [1, 2], inside: [0, Y + 0.09, 0] }); m.grid([[rim(Y, 0.01)[0], rim(Y, 0.01)[1]], [rim(Y, 0.01)[3], rim(Y, 0.01)[2]]], { col: darker(NAVY, 0.2), inside: [0, Y + 1, 0] });
  const mesh = new THREE.Mesh(m.build(), vinylMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = 'trial-arch'; group.add(mesh);
  const l = new Mesher({ skinned: false }), at = [-0.62, 0, 0.62].map((x) => x - s * 0.04); at.forEach((x) => lathe(l, [[0.155, 0], [0.15, 0.03], [0.1, 0.075], [0, 0.092]], 0xffffff, { seg: 10, at: [x, top - 0.004, 0], shadow: false })); const lamps = new THREE.Mesh(l.build(), new THREE.MeshBasicMaterial({ vertexColors: true })), col = lamps.geometry.attributes.color, per = col.count / 3, c = new THREE.Color(); lamps.name = 'lamps'; group.add(lamps);
  const setLights = (k = 0, tone = 'red') => { for (let i = 0; i < 3; i++) { c.set(i < k ? (tone === 'green' ? GREEN : RED) : OFF_LAMP); for (let v = i * per; v < (i + 1) * per; v++) col.setXYZ(v, c.r, c.g, c.b); } col.needsUpdate = true; }; setLights(0);
  return { group, setLights, solid: { x: s * X, z: 0, r: ARCH.r }, dispose() { mesh.geometry.dispose(); lamps.geometry.dispose(); lamps.material.dispose(); group.removeFromParent(); } };
}

/** The line across the lane, w metres wide (2 rows of squares), a decal 3.6 cm above the road; one drives along +z over it. */
export function createStartLine(w = 1.7, d = 0.5) {
  const cv = document.createElement('canvas'), n = Math.round(w / (d / 2)), q = 32; cv.width = n * q; cv.height = 2 * q; const g = cv.getContext('2d'); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#fbf6ea' : '#26323d'; g.fillRect(i * q, j * q, q, q); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false })); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.036; mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.name = 'start-line';
  const group = new THREE.Group(); group.add(mesh); return { group, dispose() { t.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); group.removeFromParent(); } };
}

// ---- the ghost
const ghosts = new Map(), _m = new THREE.Matrix4(), _n = new THREE.Matrix3();
/** Everything one sees of a parked car, wheels too, as one geometry in the car's own space: position, normal, and how light it was (glass and tyres stay darker). */
function wholeCar(car) {
  const key = [car.look.type, car.look.vip ? 1 : 0, car.look.service ?? ''].join('|'), hit = ghosts.get(key); if (hit) return hit;
  car.group.updateMatrixWorld(true); const inv = car.group.matrixWorld.clone().invert(), pos = [], nor = [], tone = [], ix = [], v = new THREE.Vector3(); let base = 0;
  car.group.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.transparent || !o.geometry.attributes.normal) return; const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color; _m.multiplyMatrices(inv, o.matrixWorld); _n.getNormalMatrix(_m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(_m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(_n).normalize(); nor.push(v.x, v.y, v.z); tone.push(c ? c.getX(i) * 0.3 + c.getY(i) * 0.6 + c.getZ(i) * 0.1 : 0.5); }
    const flip = _m.determinant() < 0, N = g.index ? g.index.count : p.count, at = (k) => base + (g.index ? g.index.getX(k) : k); for (let k = 0; k < N; k += 3) ix.push(at(k), at(k + (flip ? 2 : 1)), at(k + (flip ? 1 : 2))); base += p.count;
  });
  // paint is whatever most of the car wears: tones are measured against it, so a navy car gives as bright a ghost as a white one
  const sorted = [...tone].sort((a, b) => a - b), paint = Math.max(0.02, sorted[Math.floor(sorted.length * 0.6)]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tone.map((x) => Math.min(1, x / paint)), 1)); g.setIndex(ix); g.computeBoundingSphere(); ghosts.set(key, g); return g;
}
/**
 * createGhostCar(car, { color, opacity }): the shape of that car (any of createCar) in one see-through colour. Two draw calls: the first writes only its
 * depth, the second paints the nearest skin once, so neither its inside nor its far side shows and nothing flickers whichever way it turns. No shadow.
 * Move `group` like a car's group. setFade(0..1): fades out (gone at 0), for the moment it ends. giveWay(car.group), every frame: it thins out and vanishes where the
 * two would stand in each other (at the start they do), so call it with the player's car; same parent.
 */
export function createGhostCar(car, { color = 0x5fdcf5, opacity = 0.7 } = {}) {
  const geo = wholeCar(car), group = new THREE.Group(), first = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  const skin = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tint: { value: new THREE.Color(color) }, deep: { value: new THREE.Color(darker(color, 0.55)) }, fade: { value: opacity } },
    vertexShader: 'attribute float tone;\nvarying vec3 vN, vV;\nvarying float vT, vUp;\nvoid main() {\n  vec4 mv = modelViewMatrix * vec4( position, 1.0 );\n  vN = normalMatrix * normal; vV = - mv.xyz; vT = tone; vUp = normalize( mat3( modelMatrix ) * normal ).y;\n  gl_Position = projectionMatrix * mv;\n}',
    fragmentShader: 'uniform vec3 tint, deep;\nuniform float fade;\nvarying vec3 vN, vV;\nvarying float vT, vUp;\nvoid main() {\n  float rim = pow( 1.0 - abs( dot( normalize( vN ), normalize( vV ) ) ), 2.0 ), t = smoothstep( 0.05, 0.75, vT );\n  vec3 c = mix( deep, tint, t ) * ( 0.72 + 0.34 * vUp ) + vec3( 0.75, 0.95, 1.0 ) * rim * 0.55;\n  gl_FragColor = vec4( c, clamp( fade * ( 0.86 + 0.5 * rim ), 0.0, 1.0 ) );\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}' });
  const a = new THREE.Mesh(geo, first), b = new THREE.Mesh(geo, skin); a.renderOrder = 20; b.renderOrder = 21; a.name = 'ghost-depth'; b.name = 'ghost'; group.add(a, b);
  let fade = 1, room = 1; const show = () => { const k = Math.min(1, fade) * room; group.visible = k > 0.01; skin.uniforms.fade.value = opacity * k; };
  return { group, mesh: b, setFade(k) { fade = k; show(); }, giveWay(o) { room = ramp(Math.hypot(o.position.x - group.position.x, o.position.z - group.position.z), 1.5, 3.1); show(); }, setColor(hex) { skin.uniforms.tint.value.set(hex); skin.uniforms.deep.value.set(darker(hex, 0.55)); }, dispose() { first.dispose(); skin.dispose(); group.removeFromParent(); } };
}

// ---- medals
const medals = new Map(), RIBBON = { bronze: [TONE.teal, CREAM], silver: [NAVY, CREAM], gold: [TONE.coral, CREAM] };
/** A medal on its ribbon, 40 cm across so it reads from above; hangs from the origin (-y), looks to +z, both sides the same. For sockets.handR of 'holdUp', a wall, a neck. */
export function createMedal(band = 'gold') {
  let geo = medals.get(band); if (!geo) {
    const m = new Mesher({ skinned: false }), G = BANDS[band], cy = -0.52, [A, C] = RIBBON[band]; lathe(m, [[0, -0.028], [0.15, -0.028], [0.17, -0.034], [0.2, -0.018], [0.2, 0.018], [0.17, 0.034], [0.15, 0.028], [0, 0.028]], (i) => (i === 0 || i === 6 ? lighter(G, 0.32) : i === 3 ? darker(G, 0.28) : G), { seg: 14, axis: 'z', at: [0, cy, 0], hard: [1, 2, 3, 4, 5, 6] });
    for (const s of [1, -1]) { const star = (r, z) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.46 : r; return [Math.cos(a) * q, cy + Math.sin(a) * q, s * z]; }); m.grid([star(0.125, 0.024), star(0.12, 0.034), star(0, 0.046)], { wrap: true, col: darker(G, 0.12), inside: [0, cy, 0], shadow: false }); }
    for (const s of [1, -1]) { const x = s * 0.085, w = 0.052, z = s * 0.007, bar = (k, y, e) => [[x * k - w * e, y, z + 0.006], [x * k + w * e, y, z + 0.006], [x * k + w * e, y, z - 0.006], [x * k - w * e, y, z - 0.006]]; m.grid([bar(1.4, 0, 1), bar(0.22, -0.32, 1)], { wrap: true, col: A, inside: [x * 0.8, -0.16, z] }); m.grid([bar(1.4, 0.0, 0.3), bar(0.22, -0.3205, 0.3)].map((r) => r.map(([a, b, q], i) => [a, b, q + (i < 2 ? 0.0045 : -0.0045)])), { wrap: true, col: C, inside: [x * 0.8, -0.16, z], shadow: false }); }
    medals.set(band, (geo = m.build()));
  }
  const mesh = new THREE.Mesh(geo, vinylMat); mesh.castShadow = true; mesh.name = 'medal-' + band; return mesh;
}

// ---- the board
const BW = 2.3, BH = 1.24;
/**
 * The board at the start, 2.5 x 1.46 m, same hand as the pit's stopwatch: a chequered band, the best time big beside a cup, the running or last lap small beside a
 * ghost, three medals with the times they ask for. setBest(s | null), setNow(s | null), setMedal(band | null), setTargets({ bronze, silver, gold }), flash(), update(dt).
 */
export function createTrialBoard() {
  const { group, canvas, tex, face } = boardFrame(BW, BH), W = canvas.width, H = canvas.height, g = canvas.getContext('2d'), INK = '#14242f', OFF = '#1d3340'; let best = null, now = null, medal = null, goals = {}, hop = 0, key = '', drawn = 0;
  const cup = (x, y, k) => { g.fillStyle = g.strokeStyle = css(TONE.mustard); g.beginPath(); g.moveTo(x - 18 * k, y - 26 * k); g.lineTo(x + 18 * k, y - 26 * k); g.quadraticCurveTo(x + 18 * k, y + 2 * k, x + 4 * k, y + 8 * k); g.lineTo(x + 4 * k, y + 17 * k); g.lineTo(x + 14 * k, y + 25 * k); g.lineTo(x - 14 * k, y + 25 * k); g.lineTo(x - 4 * k, y + 17 * k); g.lineTo(x - 4 * k, y + 8 * k); g.quadraticCurveTo(x - 18 * k, y + 2 * k, x - 18 * k, y - 26 * k); g.fill(); g.lineWidth = 5 * k; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 19 * k, y - 13 * k, 9 * k, 0, 7); g.stroke(); } };
  const ghost = (x, y, k) => { g.fillStyle = '#7fe3f5'; g.beginPath(); g.moveTo(x - 34 * k, y + 8 * k); g.lineTo(x - 32 * k, y - 4 * k); g.lineTo(x - 16 * k, y - 7 * k); g.lineTo(x - 7 * k, y - 19 * k); g.lineTo(x + 12 * k, y - 19 * k); g.lineTo(x + 21 * k, y - 6 * k); g.lineTo(x + 33 * k, y - 2 * k); g.lineTo(x + 34 * k, y + 8 * k); g.closePath(); g.fill(); for (const s of [-19, 19]) { g.fillStyle = INK; g.beginPath(); g.arc(x + s * k, y + 9 * k, 10 * k, 0, 7); g.fill(); g.fillStyle = '#7fe3f5'; g.beginPath(); g.arc(x + s * k, y + 9 * k, 6 * k, 0, 7); g.fill(); } };
  function draw() {
    const v = (s) => (s == null ? '-' : Math.round(s * 10)), n = [v(best), v(now), medal, v(goals.bronze), v(goals.silver), v(goals.gold), hop > 0 ? Math.floor(hop * 8) % 2 : 0].join('|'); if (n === key) return; key = n; drawn++; g.fillStyle = INK; g.fillRect(0, 0, W, H);
    const q = H * 0.075, m = Math.ceil(W / q); for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? css(CREAM) : INK; g.fillRect(i * q, j * q, q + 1, q + 1); } g.fillStyle = css(TONE.coral); g.fillRect(0, 2 * q, W, 7);
    const blink = hop > 0 && Math.floor(hop * 8) % 2, lit = medal ? css(lighter(BANDS[medal], 0.12)) : '#ffe27a'; cup(W * 0.095, H * 0.445, 1.35); time(g, best, W * 0.625, H * 0.245, H * 0.205, H * 0.4, blink ? OFF : lit, OFF); ghost(W * 0.11, H * 0.84, 1.1); time(g, now, W * 0.625, H * 0.735, H * 0.12, H * 0.2, '#bdeff8', OFF);
    g.fillStyle = 'rgba(255,246,230,.14)'; g.fillRect(W * 0.665, H * 0.23, 3, H * 0.7); ['gold', 'silver', 'bronze'].forEach((b, i) => { const y = H * (0.345 + i * 0.235); drawMedal(g, W * 0.735, y + H * 0.025, H * (medal === b ? 0.078 : 0.066), b, medal === b); time(g, goals[b], W * 0.965, y - H * 0.06, H * 0.075, H * 0.125, medal === b ? css(lighter(BANDS[b], 0.2)) : '#fff6e6', OFF); }); tex.needsUpdate = true;
  }
  draw();
  return {
    group, face, setBest(s) { best = s; draw(); }, setNow(s) { now = s; draw(); }, setMedal(b) { medal = BANDS[b] ? b : null; draw(); }, setTargets(t) { goals = { ...t }; draw(); }, /** A new best time: the board hops, its digits blink. */ flash() { hop = 1; }, get draws() { return drawn; },
    update(dt) { if (hop <= 0) return; hop = Math.max(0, hop - dt / 1.1); const s = 1 + 0.07 * Math.sin(hop * Math.PI * 4) * hop; group.scale.set(s, s, 1); draw(); }, dispose() { tex.dispose(); face.geometry.dispose(); face.material.dispose(); group.removeFromParent(); },
  };
}
