// Main Street + corner buildings (TOWN.md section 7). Every factory builds in WORLD coordinates (reads its plot and
// positions from the config, sets group.userData.world = true); gameplay adds the group at 0,0,0.
// Same way of working as props.js / buildings-home.js: rigid parts are merged vertex-coloured meshes cached per look,
// animated parts are small separate meshes, signs are textured planes.
import * as THREE from 'three';
import { PROPERTIES, SERVICES, PROJECT, LUNCH, VISITS, TOWN, CLASSICS } from '../config.js';
import { Builder, litMat, glowMat, mesh, memo } from './voxel.js';
import {
  floorPlane, hallShell, TC, R90, PI, signTex, roofSign, face, canvasTex, css, geo, glassPane, glassMat, glassTintMat, plant, tireFlat, tireUp, mixHex,
} from './props-town.js';
import { createTurntable } from './buildings-home.js';

// ---------------------------------------------------------------- local helpers
const bakeCache = new Map();
/** Cached pair of merged geometries: lit (vertex colours) + glow (unlit). fn(b, g) fills both builders. */
function bake(key, fn) {
  return memo(bakeCache, key, () => {
    const b = new Builder(), g = new Builder();
    fn(b, g);
    return { lit: b.geos.length ? b.build() : null, glow: g.geos.length ? g.build() : null };
  });
}
/** Group with the cached lit + glow meshes. */
function baked(key, fn, { cast = true, receive = true } = {}) {
  const k = bake(key, fn);
  const grp = new THREE.Group();
  if (k.lit) grp.add(mesh(k.lit, litMat, { cast, receive }));
  if (k.glow) grp.add(mesh(k.glow, glowMat, { cast: false }));
  return grp;
}
/** Plain building factories return the Group itself (the stub shape); `.group` (self) and `.update(dt)` are also set so both
 *  `obj.group ?? obj` and `obj.update?.(dt)` work. */
function asBuilding(group, update = null) {
  group.group = group;
  if (update) { group.update = update; group.userData.u = update; }
  return group;
}
const worldGroup = () => { const g = new THREE.Group(); g.userData.world = true; return g; };
const mid = (a, b) => (a + b) / 2;
const plotOf = (p) => ({ ...p, cx: mid(p.minX, p.maxX), cz: mid(p.minZ, p.maxZ), w: p.maxX - p.minX, d: p.maxZ - p.minZ });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Corrugated sheet wall along x (z fixed). Alternating ribs give the corrugation without textures. */
function corrugX(b, x0, x1, z, y, h, c1, c2, t = 0.12, rib = 0.22) {
  b.box(x1 - x0, h, t * 0.6, mixHex(c1, 0x000000, 0.12), mid(x0, x1), y, z);
  for (let i = 0, x = x0; x < x1 - 0.01; i++, x += rib) {
    const e = Math.min(x + rib, x1);
    b.box(e - x, h, t, i % 2 ? c2 : c1, mid(x, e), y, z);
  }
}
/** Corrugated sheet wall along z (x fixed). */
function corrugZ(b, z0, z1, x, y, h, c1, c2, t = 0.12, rib = 0.22) {
  b.box(t * 0.6, h, z1 - z0, mixHex(c1, 0x000000, 0.12), x, y, mid(z0, z1));
  for (let i = 0, z = z0; z < z1 - 0.01; i++, z += rib) {
    const e = Math.min(z + rib, z1);
    b.box(t, h, e - z, i % 2 ? c2 : c1, x, y, mid(z, e));
  }
}
/** Rusty car body without wheels / glass (scrap). */
function carShell(b, x, y, z, ry, c = 0x9a5a3e, stripped = false) {
  b.push(x, y, z, ry);
  b.box(1.5, 0.5, 2.8, c, 0, 0.18, 0);
  b.box(1.36, 0.42, 1.4, mixHex(c, 0x000000, 0.12), 0, 0.68, -0.1);
  if (!stripped) b.box(1.2, 0.04, 1.1, mixHex(c, 0x000000, 0.25), 0, 1.1, -0.1);
  b.box(1.46, 0.1, 0.5, mixHex(c, 0x000000, 0.35), 0, 0.5, 0.95);
  b.pop();
}
/** Chain-link panel (transparent diamond mesh) between two points at height h. */
const chainMats = new Map();
function chainTexture() {
  return canvasTex('chainlink', 64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(205,214,220,0.95)'; g.lineWidth = 3.5;
    g.beginPath();
    for (let i = -2; i < 6; i++) { g.moveTo(i * 16, 0); g.lineTo(i * 16 + 64, 64); g.moveTo(i * 16 + 64, 0); g.lineTo(i * 16, 64); }
    g.stroke();
  }, { repeat: [1, 1] });
}
function chainPanel(len, h, x, y, z, ry = 0) {
  const key = `${len.toFixed(2)}|${h.toFixed(2)}`;
  const m = memo(chainMats, key, () => {
    const t = chainTexture().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 0.55, h / 0.55); t.needsUpdate = true;
    return new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false });
  });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(len, h), m);
  p.position.set(x, y + h / 2, z); p.rotation.y = ry; p.renderOrder = 2;
  return p;
}

// ================================================================ 1. JUNKYARD "Rust & Gold": see world/junkyard.js
export { createJunkyard } from './world/junkyard.js';

// ================================================================ shared building helpers
/** Closed building body between x0..x1, zB..zF (zF = front face, facing +z): plinth, walls, cornice, parapet roof. */
function body(b, o) {
  const { x0, x1, zB, zF, h } = o, w = x1 - x0, d = zF - zB, cx = mid(x0, x1), cz = mid(zB, zF);
  b.box(w, h, d, o.wall, cx, 0, cz);
  b.box(w + 0.1, o.baseH ?? 0.5, d + 0.1, o.base ?? TC.NAVY_D, cx, 0, cz);
  if (o.band) b.box(w + 0.06, o.band[1], d + 0.06, o.band[2], cx, o.band[0], cz);
  b.box(w + 0.4, 0.22, d + 0.4, o.roof ?? TC.STEEL_DD, cx, h, cz);                         // roof slab + overhang
  b.box(w + 0.5, 0.12, 0.14, o.trim ?? TC.CORAL, cx, h + 0.22, zF + 0.2);                  // front parapet lip
  b.box(0.14, 0.12, d + 0.4, o.trim ?? TC.CORAL, x0 - 0.2, h + 0.22, cz);
  b.box(0.14, 0.12, d + 0.4, o.trim ?? TC.CORAL, x1 + 0.2, h + 0.22, cz);
  b.box(w + 0.5, 0.12, 0.14, o.trim ?? TC.CORAL, cx, h + 0.22, zB - 0.2);
}
/** Window on the south face: frame, glowing two-tone glass, mullions, sill. */
function win(b, g, zF, x, y, w, h, frame = TC.CREAM, glass = TC.GLASS, mull = 1) {
  b.box(w + 0.2, h + 0.2, 0.1, frame, x, y - 0.1, zF + 0.05);
  g.box(w, h, 0.05, glass, x, y, zF + 0.11);
  g.box(w, h * 0.35, 0.052, mixHex(glass, 0xffffff, 0.5), x, y + h * 0.65, zF + 0.115);
  for (let i = 1; i <= mull; i++) b.box(0.06, h, 0.08, frame, x - w / 2 + i * w / (mull + 1), y, zF + 0.14);
  b.box(w + 0.34, 0.07, 0.24, frame, x, y - 0.14, zF + 0.12);
}
/** Roller shutter door on the south face; open (0..1) leaves a dark gap with a lit interior behind. */
function roller(b, g, zF, x, w, h, c = TC.STEEL, open = 0) {
  b.box(w + 0.3, h + 0.15, 0.12, TC.STEEL_DD, x, 0, zF + 0.06);
  const gap = h * open;
  g.box(w, gap + 0.01, 0.04, 0x2a3138, x, h - gap, zF + 0.12);
  const ribs = Math.floor((h - gap) / 0.18);
  for (let i = 0; i < ribs; i++) b.box(w, 0.14, 0.07, i % 2 ? c : mixHex(c, 0x000000, 0.1), x, i * 0.18, zF + 0.12);
  b.box(w + 0.1, 0.1, 0.12, TC.STEEL_DD, x, h, zF + 0.1);
}
function acUnit(b, x, y, z, c = TC.STEEL) {
  b.box(1.0, 0.55, 0.7, c, x, y, z); b.cyl(0.26, 0.26, 0.05, TC.DARK, x - 0.2, y + 0.55, z, 10); b.cyl(0.26, 0.26, 0.05, TC.DARK, x + 0.2, y + 0.55, z, 10);
}
function crate(b, x, y, z, s, c, ry = 0) {
  b.box(s, s * 0.8, s, c, x, y, z, 0, ry); b.box(s + 0.02, 0.05, s * 0.3, mixHex(c, 0x000000, 0.25), x, y + s * 0.4, z, 0, ry);
}
function pallet(b, x, z, w = 1.0, d = 1.0, ry = 0) {
  b.push(x, 0, z, ry); b.box(w, 0.08, d, TC.WOOD_L, 0, 0.12, 0); for (const px of [-1, 0, 1]) b.box(0.14, 0.12, d, TC.WOOD_D, px * (w / 2 - 0.1), 0, 0); b.pop();
}
function forklift(b, x, z, ry, c = TC.MUSTARD) {
  b.push(x, 0, z, ry);
  b.box(1.0, 0.5, 1.5, c, 0, 0.2, -0.1);                                       // body
  b.box(0.9, 0.2, 0.7, TC.DARK, 0, 0.7, -0.45);                                // seat
  for (const sx of [-1, 1]) { b.box(0.06, 1.2, 0.06, TC.STEEL_DD, sx * 0.42, 0.7, -0.05); b.box(0.06, 0.05, 0.5, TC.STEEL_DD, sx * 0.42, 1.9, -0.28); }
  b.box(1.0, 0.07, 0.6, TC.STEEL_DD, 0, 1.9, -0.28);                           // overhead guard
  b.box(0.12, 1.9, 0.12, TC.STEEL_D, -0.35, 0.1, 0.78); b.box(0.12, 1.9, 0.12, TC.STEEL_D, 0.35, 0.1, 0.78);   // mast
  for (const sx of [-1, 1]) b.box(0.1, 0.06, 0.9, TC.STEEL_DD, sx * 0.28, 0.12, 1.25);                          // forks
  for (const sx of [-1, 1]) for (const sz of [0.35, -0.55]) b.cyl(0.22, 0.22, 0.2, TC.RUBBER, sx * 0.5, 0, sz, 10, 0, 0, R90);
  b.box(0.5, 0.1, 0.1, TC.RED, 0, 0.8, -0.9);                                  // beacon
  b.pop();
}

// ================================================================ 2. DEPOT "Harbor Parts Co.": see world/depot.js
export { createDepot } from './world/depot.js';

// ================================================================ 3. DINER "The Greasy Spoon": see world/diner.js
export { createDiner } from './world/diner.js';

// ================================================================ 4. ACADEMY "Wrench Academy": see world/academy.js
export { createAcademy } from './world/academy.js';

// ================================================================ 5. SHOWROOM "Bay Classics": see world/showroom.js
export { createShowroom } from './world/showroom.js';

// ================================================================ 6. GAS STATION "Pump & Go": see world/gas.js
export { createGasStation } from './world/gas.js';

// ================================================================ 7. QUICK-FIT EXPRESS: see world/quickfit.js
export { createQuickFit } from './world/quickfit.js';

// ================================================================ 8. FERRY TERMINAL
// Plaza x 50.5..61, z 15.5..23.5. The ferry's ramp lands at x = 50.8, z 18.55..22.05 and the lane to it (z 18.4..22.2,
// x 50.5..61, with the pay pad at (56,20)) stays free; the 'ferry' parking bay is x 53.5..55.5, z 15.6..19.2.
// Everything stands in the 2.9 m strip north of that lane (z 15.7..18.2).
const FT = { x0: 57.4, x1: 60.8, zB: 15.75, zF: 18.05, h: 3.3, navy: TC.NAVY, white: 0xf4f1ea };
function clockTex() {
  return canvasTex('ferryClock', 256, 256, (g, w, h) => {
    g.fillStyle = css(TC.NAVY_D); g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.fillStyle = css(TC.CREAM_L); g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill();
    g.fillStyle = css(TC.NAVY);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.save(); g.translate(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); g.rotate(a); g.fillRect(-4, -(i % 3 ? 8 : 14), 8, i % 3 ? 16 : 28); g.restore(); }
  });
}
function boardTex() {
  return canvasTex('ferryBoard', 512, 320, (g, w, h) => {
    g.fillStyle = css(TC.NAVY); g.fillRect(0, 0, w, h);
    g.fillStyle = css(TC.MUSTARD); g.fillRect(0, 0, w, 60);
    g.fillStyle = css(TC.NAVY); g.font = '700 40px "Fredoka", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FERRY TIMES', w / 2, 32);
    g.textAlign = 'left';
    [['08:30', 'NEW HARBOR', 0x8fe8c8], ['12:00', 'NEW HARBOR', 0x8fe8c8], ['17:45', 'LAST BOAT', 0xffb08a]].forEach(([t, n, c], i) => {
      g.fillStyle = css(TC.CREAM_L); g.font = '700 44px "Fredoka", system-ui, sans-serif'; g.fillText(t, 26, 108 + i * 70);
      g.fillStyle = css(c); g.font = '600 36px "Fredoka", system-ui, sans-serif'; g.fillText(n, 200, 108 + i * 70);
    });
  });
}
function ferrySolid(b, g) {
  const { x0, x1, zB, zF, h } = FT, cx = mid(x0, x1);
  body(b, { x0, x1, zB, zF, h, wall: FT.white, base: TC.NAVY_D, baseH: 0.5, trim: FT.navy, roof: 0x8d9aa2, band: [h - 0.7, 0.35, FT.navy] });
  for (let x = x0 + 0.2; x < x1 - 0.2; x += 0.5) b.box(0.25, 0.3, 0.05, TC.CORAL, x, 1.9 - 0.0, zF + 0.03);          // nautical stripe dashes
  // ticket window with a counter, door
  win(b, g, zF, x0 + 1.1, 1.05, 1.5, 1.1, FT.navy, TC.GLASS_L, 1);
  b.box(1.9, 0.1, 0.45, TC.WOOD_L, x0 + 1.1, 0.9, zF + 0.28); b.box(1.9, 0.9, 0.4, FT.navy, x0 + 1.1, 0, zF + 0.25);
  b.box(0.95, 2.0, 0.1, FT.navy, x1 - 0.8, 0, zF + 0.06); g.box(0.5, 0.8, 0.05, TC.GLASS_L, x1 - 0.8, 0.95, zF + 0.12);
  for (let i = 0; i < 5; i++) b.box(0.4, 0.1, 0.7, i % 2 ? FT.white : TC.CORAL, x0 + 0.4 + i * 0.4, 2.35, zF + 0.4, -0.5);   // awning
  // clock tower on the roof (the clock face is a separate plane)
  b.box(1.3, 1.6, 1.3, FT.white, cx, h + 0.22, mid(zB, zF) + 0.2); b.box(1.5, 0.14, 1.5, FT.navy, cx, h + 1.82, mid(zB, zF) + 0.2);
  b.box(0.8, 0.5, 0.8, FT.navy, cx, h + 1.96, mid(zB, zF) + 0.2); b.box(0.12, 0.5, 0.12, TC.GOLD, cx, h + 2.46, mid(zB, zF) + 0.2);
  // lifebuoy rack + bollard + crates on the quay side
  b.cyl(0.3, 0.3, 0.05, TC.RED, x1 + 0.0 - 0.0, 1.2, zF + 0.04, 12, R90);
  // waiting canopy with a bench (x 55.8..57.2): posts + roof (translucent panel separately) + bench
  const cx0 = 55.7, cx1 = 57.3, cz0 = 15.8, cz1 = 17.9;
  for (const [x, z] of [[cx0 + 0.1, cz1 - 0.1], [cx1 - 0.1, cz1 - 0.1], [cx0 + 0.1, cz0 + 0.1]]) b.box(0.12, 2.5, 0.12, FT.navy, x, 0, z);
  b.box(cx1 - cx0, 0.1, cz1 - cz0, FT.navy, mid(cx0, cx1), 2.5, mid(cz0, cz1));
  b.box(1.3, 0.08, 0.42, TC.WOOD, mid(cx0, cx1), 0.45, cz0 + 0.45); b.box(1.3, 0.35, 0.06, TC.WOOD, mid(cx0, cx1), 0.55, cz0 + 0.22);
  b.box(0.08, 0.45, 0.4, TC.STEEL_DD, cx0 + 0.2, 0, cz0 + 0.45); b.box(0.08, 0.45, 0.4, TC.STEEL_DD, cx1 - 0.2, 0, cz0 + 0.45);
  // timetable board on two posts, west of the canopy (clear of the parking bay x 53.5..55.5)
  // gangway barrier posts (the swinging arm is separate)
  for (const z of [18.55, 22.1]) { b.box(0.3, 1.1, 0.3, FT.navy, 52.3, 0, z); b.box(0.34, 0.08, 0.34, TC.MUSTARD, 52.3, 1.1, z); }
  b.box(0.08, 0.7, 0.08, TC.STEEL_D, 52.3, 0.0, 22.1 + 0.2);
  // quay mooring ring + crate stack by the corner
  for (let i = 0; i < 3; i++) crate(b, 60.3, i * 0.52 * 0.8, 22.7, 0.6, [TC.MUSTARD_D, TC.CORAL, TC.TEAL][i]);
  plant(b, 57.0, 18.3, 0.8); plant(b, 60.8, 18.4, 0.8);
  void g;
}
export function createFerryTerminal() {
  const group = worldGroup();
  group.add(baked('ferry|solid', ferrySolid));
  const { x0, x1, zF, h } = FT, cx = mid(x0, x1), tz = mid(FT.zB, zF) + 0.2;
  // translucent roof of the waiting canopy
  group.add(glassPane(1.6, 0.04, 2.1, 56.5, 2.62, 16.85, glassTintMat));
  // clock face + hands (real time)
  const ck = face(clockTex(), 1.0, 1.0, { lit: false }); ck.position.set(cx, h + 0.95, tz + 0.66); group.add(ck);
  const mkHand = (len, w, c) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), new THREE.MeshBasicMaterial({ color: c })); m.position.y = len / 2 - 0.04; p.add(m); p.position.set(cx, h + 0.95, tz + 0.675); group.add(p); return p; };
  const hh = mkHand(0.24, 0.045, TC.NAVY_D), mh = mkHand(0.36, 0.03, TC.NAVY_D);
  // names / signs: roof sign facing the camera, timetable board
  const sign = face(signTex('FERRY TICKETS', { bg: TC.NAVY, fg: TC.CREAM_L, shadow: null, border: TC.MUSTARD, w: 768, h: 160, size: 0.5 }), 3.0, 0.52);
  sign.position.set(cx, 2.85, zF + 0.1); group.add(sign);
  const board = face(boardTex(), 1.5, 0.94, { lit: true }); board.position.set(53.3 - 0.0, 1.5, 16.2); group.add(board);
  group.add(mesh(bake('ferry|boardPosts', (b) => { b.box(0.08, 1.7, 0.08, TC.STEEL_DD, 52.5, 0, 16.15); b.box(0.08, 1.7, 0.08, TC.STEEL_DD, 54.1, 0, 16.15); b.box(1.8, 0.08, 0.14, TC.NAVY, 53.3, 2.0, 16.15); }).lit, litMat, { cast: true }));
  board.position.set(53.3, 1.45, 16.25);
  // gangway barrier arm: hinged at the south post, closed = lying across the lane, open = standing up
  const arm = new THREE.Group(); arm.position.set(52.3, 1.0, 22.1);
  arm.add(mesh(bake('ferry|arm', (b) => { for (let i = 0; i < 8; i++) b.box(0.1, 0.1, 0.46, i % 2 ? TC.RED : TC.WHITE, 0, 0, -0.23 - i * 0.46); b.box(0.2, 0.2, 0.2, TC.STEEL_DD, 0, -0.05, 0.0); }).lit, litMat, { cast: true }));
  group.add(arm);
  let open = 0;
  const setOpen = (k) => { open = clamp(+k || 0, 0, 1); arm.rotation.x = -open * (Math.PI / 2 - 0.05); };
  setOpen(0);
  const update = () => {
    const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, hr = (d.getHours() % 12) + m / 60;
    mh.rotation.z = -m / 60 * Math.PI * 2; hh.rotation.z = -hr / 12 * Math.PI * 2;
  };
  update();
  const g = asBuilding(group, update);
  g.setOpen = setOpen; g.userData.setOpen = setOpen;
  return g;
}

void [PROPERTIES, TOWN, PI, glassMat, plant, LUNCH];
