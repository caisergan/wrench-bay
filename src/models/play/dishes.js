// What the diner serves: burger, pie, milkshake, each full or eaten, and the tray that carries up to eight of them. Told apart from the high camera by
// outline alone: the burger is a round dome in a basket whose paper sticks out at four corners, the pie a wedge that points at you, the shake tall with a straw.
// Colours apart as well: golden, berry violet, pink. A dish is one mesh, origin at the middle of its foot, at most DISH.r from the axis.
import * as THREE from 'three';
import { shape, solid } from '../world/parts.js';
import { rectPts } from '../world/outline.js';
import { TONE, darker, lighter } from '../world/color.js';

export const DISHES = ['burger', 'pie', 'shake'];
/** r: room a dish needs round its axis; h: how tall it is (for hops and bubbles). */
export const DISH = { r: 0.17, h: { burger: 0.23, pie: 0.17, shake: 0.45 } };
const BUN = 0xe39b3c, BERRY = 0x5a48a8, PINK = 0xf58fae, CREAM = 0xfff6e6, CRUST = 0xdc9a4c, GLASS = 0xc4dfe6;

// ---- burger
/** Coral basket, oval, with its paper: crumpled = after the meal. */
function basket(k, crumpled) {
  k.lathe([[0.112, 0], [0.152, 0.058], [0.128, 0.05]], [darker(TONE.coral, 0.2), TONE.coral], 0, 0, 0, { seg: 10, squash: 0.88, fade: 0 });
  const a = crumpled ? 0.168 : 0.19, b = crumpled ? 0.07 : 0.105;                                   // a square of paper whose corners look over the rim
  k.begin(0, 0, 0, null, CREAM, 1, 0);
  const n = 8, rim = Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, r = i % 2 ? b : a * (crumpled && i % 4 ? 0.8 : 1); return k.vert(Math.sin(t) * r, i % 2 ? 0.052 : 0.078, Math.cos(t) * r * 0.9, Math.sin(t) * 0.35, 0.9, Math.cos(t) * 0.35); });
  const mid = k.vert(0, 0.022, 0, 0, 1, 0); for (let i = 0; i < n; i++) k.tri(mid, rim[i], rim[(i + 1) % n]);
}
const fry = (k, x, z, h, ry, lean, c = 0xf6c445) => k.box(0.026, h, 0.026, [darker(c, 0.1), c], x, 0.04, z, { ry, rx: lean, r: 0, open: 'y', fade: 0 });
function burger(k) {
  basket(k, false);
  k.at(0.012, 0.034, 0.012, 0, () => {
    k.lathe([[0.088, 0], [0.098, 0.035]], BUN, 0, 0, 0, { seg: 9, fade: 0.2 });
    k.lathe([[0.104, 0.03], [0.106, 0.07]], 0x6b3d26, 0, 0, 0, { seg: 9, fade: 0 });
    k.box(0.172, 0.01, 0.172, 0xffc22e, 0, 0.07, 0, { ry: 0.6, r: 0, fade: 0 });
    k.lathe([[0.104, 0.078], [0.122, 0.088], [0.1, 0.1]], 0x74b84c, 0, 0, 0, { seg: 9, turn: 0.3, fade: 0 });
    k.lathe([[0.098, 0.096], [0.111, 0.118], [0.082, 0.165], [0, 0.182]], [BUN, lighter(BUN, 0.16)], 0, 0, 0, { seg: 9, fade: 0 });
    for (const [x, z] of [[-0.03, 0.045], [0.036, 0.03], [0.004, -0.02], [-0.045, -0.012], [0.045, -0.034]]) { const d = Math.hypot(x, z); k.flat(rectPts(0.024, 0.016), 0xfff0cc, x, 0.187 - d * d * 4, z, { rx: z * 9, rz: -x * 9, n: 1 }); }
  });
  for (const [x, z, h, r, l] of [[-0.122, 0.03, 0.12, 0.3, -0.1], [-0.116, -0.012, 0.145, 0.9, -0.16], [-0.104, -0.052, 0.12, 0.2, -0.3]]) fry(k, x, z, h, r, l);
}
function burgerDone(k) {
  basket(k, true);
  k.ball(0.052, 0.034, 0.045, CREAM, 0.03, 0.055, -0.02, { detail: 0, fade: 0.25, ry: 0.5 });                    // the paper napkin, crumpled
  for (const [x, z, c] of [[-0.06, 0.03, BUN], [-0.03, 0.062, 0x74b84c], [0.055, 0.05, BUN]]) k.box(0.03, 0.018, 0.026, c, x, 0.045, z, { r: 0, open: 'y', ry: x * 20, fade: 0 });
  fry(k, -0.085, -0.03, 0.07, 0.4, 1.2);
}

// ---- pie
function plate(k) { k.lathe([[0.085, 0], [0.164, 0.026], [0.156, 0.034], [0.108, 0.018], [0, 0.018]], CREAM, 0, 0, 0, { seg: 12, fade: 0, colors: (y, r) => (r > 0.15 ? 0x8fd0c0 : r > 0.12 ? 0xffffff : CREAM) }); }
const WEDGE = [[0, -0.148, 0.02], [0.126, 0.088], [0, 0.118], [-0.126, 0.088]];                              // seen from above, tip towards the camera
function pie(k) {
  plate(k);
  const inner = [[0, -0.138], [0.108, 0.07], [0, 0.092], [-0.108, 0.07]];
  k.extrude(WEDGE, 0.022, CRUST, 0, 0.02, 0, { flat: true, bevel: 0, fade: 0 });
  k.extrude(inner, 0.062, [darker(BERRY, 0.25), BERRY], 0, 0.036, 0, { flat: true, bevel: 0.012, fade: 0 });
  k.tube([[-0.122, 0.076, -0.082], [0, 0.086, -0.116], [0.122, 0.076, -0.082]], 0.031, [CRUST, lighter(CRUST, 0.16)], 0, 0, 0, { sides: 5, bend: 0.08, bendN: 2 });
  // lattice
  for (const [x, z, l, r] of [[-0.018, 0.0, 0.17, 0.48], [0.018, 0.0, 0.17, -0.48], [0, -0.036, 0.15, 0]]) k.box(r ? 0.024 : l, 0.012, r ? l : 0.024, lighter(CRUST, 0.22), x, r ? 0.098 : 0.102, z - 0.012, { ry: r, r: 0, open: 'y', fade: 0 });
  k.ball(0.044, 0.034, 0.044, 0xffffff, 0, 0.126, -0.052, { detail: 1, cut: -0.2, fade: 0.2 });
}
function pieDone(k) {
  plate(k);
  k.flat([[-0.05, 0.02, 0.02], [0.0, 0.052, 0.02], [0.05, 0.012, 0.02], [0.03, -0.045, 0.02], [-0.03, -0.04, 0.02]], lighter(BERRY, 0.2), -0.01, 0.0225, 0, { n: 1 });
  for (const [x, z] of [[-0.066, -0.03], [0.034, -0.068], [0.07, 0.03]]) k.box(0.026, 0.016, 0.022, CRUST, x, 0.019, z, { r: 0, open: 'y', ry: x * 30, fade: 0 });
  k.at(0.05, 0.045, 0.02, -0.75, () => {                                                                        // fork: handle, neck, three tines
    k.box(0.024, 0.01, 0.14, 0xb9c4cb, 0, 0, 0.075, { r: 0, open: 'y', fade: 0 }); k.box(0.058, 0.01, 0.026, 0xb9c4cb, 0, 0, -0.008, { r: 0, open: 'y', fade: 0 });
    for (const x of [-0.0225, 0, 0.0225]) k.box(0.013, 0.01, 0.055, 0xb9c4cb, x, 0, -0.0485, { r: 0, open: 'yZ', fade: 0 });
  }, 1, -0.06);
}

// ---- milkshake
const straw = (k, x, y, z, l, rz, rx) => k.at(x, y, z, 0, () => { for (let i = 0; i < 3; i++) k.lathe([[0.0155, (i * l) / 3], [0.0155, ((i + 1) * l) / 3]], i % 2 ? 0xffffff : TONE.coral, 0, 0, 0, { seg: 4, fade: 0 }); k.flat(rectPts(0.018, 0.018), 0x8e2f2a, 0, l, 0, { n: 1 }); }, 1, rx, rz);
const foot = (k) => k.lathe([[0.084, 0], [0.078, 0.016], [0.034, 0.05]], GLASS, 0, 0, 0, { seg: 9, fade: 0 });
function shake(k) {
  foot(k);
  k.lathe([[0.034, 0.048], [0.06, 0.085], [0.088, 0.275]], [darker(PINK, 0.12), PINK], 0, 0, 0, { seg: 9, fade: 0 });
  k.lathe([[0.088, 0.275], [0.095, 0.3], [0.078, 0.296]], lighter(GLASS, 0.5), 0, 0, 0, { seg: 9, fade: 0 });
  k.lathe([[0.08, 0.29], [0.078, 0.322], [0.046, 0.352], [0, 0.372]], 0xffffff, 0, 0, 0, { seg: 8, fade: 0, colors: (y) => (y < 0.33 ? 0xffb3c8 : 0xffffff) });
  k.ball(0.03, 0.03, 0.03, 0xe0313f, -0.012, 0.386, 0.012, { detail: 0, fade: 0.2 });
  straw(k, 0.036, 0.29, -0.01, 0.17, -0.42, -0.1);
}
function shakeDone(k) {
  foot(k);
  k.lathe([[0.034, 0.048], [0.06, 0.085, 0.02], [0.088, 0.3], [0.08, 0.3], [0.05, 0.1], [0, 0.092]], GLASS, 0, 0, 0, { seg: 10, fade: 0, colors: (y, r) => (r < 0.055 && y > 0.088 ? PINK : y > 0.29 ? 0xf2fafc : r > 0.07 ? GLASS : lighter(PINK, 0.45)) });
  straw(k, 0.0, 0.1, 0.0, 0.27, 0.3, 0.12);
}
const FULL = { burger, pie, shake }, DONE = { burger: burgerDone, pie: pieDone, shake: shakeDone };
const geo = (kind, eaten) => shape(`dish|${kind}|${eaten ? 1 : 0}`, (eaten ? DONE : FULL)[kind]);

/** One dish: 'burger' | 'pie' | 'shake'. A mesh with `kind` and `setEaten(on)`: empty basket with crumbs, plate with a fork, empty glass. */
export function createDish(kind, { eaten = false } = {}) {
  const k = FULL[kind] ? kind : 'burger', m = solid(geo(k, eaten));
  m.kind = k; m.eaten = eaten; m.name = 'dish-' + k;
  m.setEaten = (on = true) => { m.eaten = !!on; m.geometry = geo(k, on); };
  return m;
}

// ---- the tray
const PITCH = 0.335, ROW = 0.3, DEPTH = 0.68, FLOOR = 0.018;
/** Middle of the tray ahead of the carry anchor: the hands are under it, its near rim leans against the belly. */
export const TRAY_Z = 0.1;
const width = (cols) => cols * PITCH + 0.05;
const trayGeo = (cols) => shape('tray|' + cols, (k) => {
  const w = width(cols), out = (d, r) => rectPts(w - d, DEPTH - d, r);
  k.extrude(out(0.02, 0.13), FLOOR, 0x2f6d6c, 0, 0, 0, { flat: true, bevel: 0, n: 2, back: true, fade: 0 });
  k.extrude(out(0, 0.14), 0.046, [TONE.creamDeep, CREAM], 0, -0.004, 0, { flat: true, bevel: 0.01, n: 2, fade: 0, holes: [out(0.07, 0.105).reverse()] });
});
/** Where dish i of n stands on the tray: x, z from its middle. Two rows, the odd one out in front, each row centred. */
export function traySlot(i, n, out = { x: 0, z: 0 }) {
  if (n <= 2) { out.x = (i - (n - 1) / 2) * PITCH; out.z = 0; return out; }
  const front = Math.ceil(n / 2), back = n - front, f = i % 2 === 0, j = i >> 1;
  out.x = (j - ((f ? front : back) - 1) / 2) * PITCH; out.z = (f ? 0.5 : -0.5) * ROW;
  return out;
}
const _s = { x: 0, z: 0 };
/**
 * Serving tray for both hands: `setCarrying(true, { grip: 'tray' })` and `ch.carryAnchor.add(tray.group)`.
 *   slots[0..7]   Object3Ds: put dish i on slots[i] (at 0, 0, 0)
 *   arrange(n)    n dishes on it: the slots glide to their places, the tray is as long as it has to be (3 lengths; it only
 *                 grows until arrange(0) sends it back to the short one). now = true: without gliding
 *   update(dt)
 */
export function createServingTray() {
  const group = new THREE.Group(), board = solid(trayGeo(2)), slots = [], goal = [];
  board.position.z = TRAY_Z; group.add(board); group.name = 'tray';
  for (let i = 0; i < 8; i++) { const o = new THREE.Object3D(); o.position.set(0, FLOOR, 0); board.add(o); slots.push(o); goal.push({ x: 0, z: 0 }); }
  let cols = 2, pop = 0, count = 0;
  function arrange(n, now = false) {
    n = Math.max(0, Math.min(8, n | 0));
    const want = n === 0 ? 2 : Math.max(cols, Math.ceil(n / 2), 2);
    if (want !== cols) { cols = want; board.geometry = trayGeo(cols); pop = now ? 0 : 1; }
    for (let i = 0; i < 8; i++) { traySlot(Math.min(i, Math.max(0, n - 1)), Math.max(1, n), goal[i]); if (now || i >= n || i >= count) { slots[i].position.x = goal[i].x; slots[i].position.z = goal[i].z; } }
    count = n;
  }
  function update(dt) {
    const k = 1 - Math.exp(-14 * dt);
    for (let i = 0; i < count; i++) { const p = slots[i].position; p.x += (goal[i].x - p.x) * k; p.z += (goal[i].z - p.z) * k; }
    if (pop > 0) { pop = Math.max(0, pop - dt / 0.22); const s = 1 - 0.14 * Math.sin(pop * Math.PI); board.scale.set(s, 1, 1); }
  }
  arrange(0, true);
  return { group, board, slots, arrange, update, get count() { return count; }, get width() { return width(cols); }, depth: DEPTH };
}

// ---- a table to serve at
/** The top of a diner table (setActivity / play heights) and how far from its middle a guest's seat is. */
export const TABLE = { top: 0.68, r: 0.44, seat: 0.8 };
/** Round diner table with `seats` stools (0.44 m, the height people sit at), no parasol: the dishes on it are for the camera. seatAt(i) -> { x, z, yaw } in its own frame, dishAt(i) in front of it. */
export function createDinerTable(color = TONE.coral, seats = 2) {
  const c = color, g = new THREE.Group(), at = (i, r) => { const a = Math.PI / 2 + (i / seats) * Math.PI * 2; return { x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: a + Math.PI }; };
  g.add(solid(shape(`diner-table|${c}|${seats}`, (k) => {
    k.lathe([[0.24, 0], [0.22, 0.035], [0.045, 0.06], [0.045, 0.6]], 0xc3ccd2, 0, 0, 0, { seg: 9, fade: 0.2 }); k.lathe([[0.4, 0.62], [TABLE.r, 0.635], [TABLE.r, 0.672]], 0xdfe6ea, 0, 0, 0, { seg: 16, fade: 0 }); k.lathe([[TABLE.r, 0.672], [TABLE.r - 0.04, TABLE.top]], 0xdfe6ea, 0, 0, 0, { seg: 16, fade: 0 }); k.lathe([[TABLE.r - 0.04, TABLE.top], [0, TABLE.top]], 0x86cdb8, 0, 0, 0, { seg: 16, fade: 0 });
    for (let i = 0; i < seats; i++) { const q = at(i, TABLE.seat); k.lathe([[0.15, 0], [0.13, 0.03], [0.04, 0.05], [0.04, 0.34]], 0xc3ccd2, q.x, 0, q.z, { seg: 7, fade: 0.2 }); k.lathe([[0.17, 0.35], [0.185, 0.38], [0.175, 0.43], [0, 0.44]], [darker(c, 0.15), c], q.x, 0, q.z, { seg: 10, fade: 0 }); }
  })));
  g.top = TABLE.top; g.seatAt = (i) => at(i, TABLE.seat); g.dishAt = (i) => ({ ...at(i, 0.2), y: TABLE.top }); g.name = 'diner-table'; return g;
}
