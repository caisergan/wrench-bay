// Wheels: a round-shouldered tyre and a rim in one of several designs, one merged mesh per wheel. The outer face looks
// along +x on the car's left side and along -x on the right (side = 1 | -1). A flat wheel is split: the rim keeps
// spinning, the tyre is its own mesh whose vertices are squashed against the floor (squashTyre).
import * as THREE from 'three';
import { Kit, role, lerp } from './kit-mesh.js';
import { mulberry32 } from '../voxel.js';

export const RUBBER = 0x24272c;
const TREAD_L = 0x2f333a, WALL = 0x2b2f35;
const WORN = 0x5b5751, WORN_L = 0x6d6860, CORD = 0xc3c8cc, RUST = 0x9a6a44, CRACK = 0x26282c;
const HUB = role('hub'), HUB_D = role('hub', 0.62), HUB_DD = role('hub', 0.4);
export const SPARE_K = 0.8;          // radius of the space-saver spare relative to a normal wheel
export const FLAT_DROP = 0.33;       // a flat tyre's rim sinks this much of the radius towards the floor
const FLAT_BULGE = 0.4;              // its sidewalls bulge out up to this much of the tyre width (the outer one never past x = 0.747) ...
const FLAT_SPREAD = 0.16;            // ... and the squashed tread spreads along the floor by up to this much
const SEG = 16;

const cache = new Map();
const memo = (k, fn) => { let v = cache.get(k); if (!v) cache.set(k, v = fn()); return v; };

// Rubber: from the inner bead over the tread to the outer bead at 0.66 r. Every second pair of tread blocks is a shade
// lighter, so a rolling wheel reads as rolling without any fine lines.
function tyre(k, r, w, { worn = false, white = false, seg = SEG } = {}) {
  const rb = r * 0.66, h = w / 2;
  const prof = [[rb, -h * 0.9], [r * 0.93, -h], [r, -h * 0.68], [r, h * 0.68], [r * 0.93, h * 0.98], [rb, h * 0.94]];
  const c = worn ? WORN : RUBBER, side = worn ? WORN : WALL;
  k.with({ surf: worn ? 'matte' : 'rubber' }, () => k.lathe(prof, c, 0, 0, 0, 'x', seg, {
    colAt: (i, j) => (j === 2 ? (worn ? WORN_L : i % 2 ? TREAD_L : RUBBER) : j === 3 || j === 1 ? (worn ? WORN : i % 2 ? RUBBER : TREAD_L) : j === 4 && white ? 0xf1ece0 : side),
  }));
  if (!worn) return;
  // bald: the steel belt shows through in places, the sidewall is crazed with cracks
  const on = (a, rr, x) => [x, Math.cos(a) * rr, Math.sin(a) * rr], rnd = mulberry32(Math.round(r * 1000 + w * 100));
  const patch = (a0, a1, x0, x1, lift, col) => {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const p = lerp(a0, a1, i / n), q = lerp(a0, a1, (i + 1) / n), R = r + lift;
      k.quad(on(p, R, x0), on(q, R, x0), on(q, R, x1), on(p, R, x1), col);
    }
  };
  k.with({ surf: 'matte' }, () => {
    for (const [a, l] of [[1.5, 0.5], [3.7, 0.36], [5.3, 0.42]]) {
      patch(a - l / 2, a + l / 2, -h * 0.5, h * 0.5, 0.006, CORD);
      patch(a - l / 4, a + l / 5, -h * 0.14, h * 0.24, 0.011, RUST);
    }
    for (let i = 0; i < 9; i++) {
      const a = (i + rnd() * 0.7) * Math.PI * 2 / 9, r0 = r * (0.7 + rnd() * 0.06), r1 = r0 + r * (0.08 + rnd() * 0.08), b = a + (rnd() - 0.5) * 0.24, t = 0.035;
      k.quad(on(a - t, r0, h + 0.005), on(a + t, r0, h + 0.005), on(b + t * 0.4, r1, h + 0.005), on(b - t * 0.4, r1, h + 0.005), CRACK);
    }
  });
}

// ---- rim designs: everything inside the bead. x = depth along the axle (h = outer face)
function spokes(k, r, h, n, { w0, w1, r0 = 0.12, r1 = 0.63, x0 = 0.66, x1 = 0.9, back = 0.2, off = 0, col = HUB, side = HUB_D }) {
  for (let i = 0; i < n; i++) {
    const a = off + i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const at = (rr, ww, x) => [h * x, c * r * rr - s * r * ww, s * r * rr + c * r * ww];
    const A = at(r0, -w0, x0), B = at(r0, w0, x0), C = at(r1, w1, x1), D = at(r1, -w1, x1);
    k.quad(D, C, B, A, col);
    k.quad(at(r0, -w0, back), at(r1, -w1, back), D, A, side);
    k.quad(at(r1, w1, back), at(r0, w0, back), B, C, side);
  }
}
const RIMS = {
  // ten slim spokes in five pairs
  twin(k, r, h) {
    dish(k, r, h, HUB_DD, 0.12);
    for (const o of [-0.17, 0.17]) spokes(k, r, h, 5, { w0: 0.045, w1: 0.05, off: o, x0: 0.7, x1: 0.88 });
    cap(k, r, h, 0.17, 0.78, HUB, 'satin');
  },
  // five broad spokes
  five(k, r, h) {
    dish(k, r, h, 0x1d2126, 0.12);
    spokes(k, r, h, 5, { w0: 0.1, w1: 0.13, x0: 0.72, x1: 0.88 });
    cap(k, r, h, 0.17, 0.8, HUB_D, 'satin');
  },
  // pressed steel wheel with a chrome cap
  steel(k, r, h) {
    k.lathe([[r * 0.6, h * 0.86], [r * 0.52, h * 0.55], [r * 0.4, h * 0.5], [r * 0.3, h * 0.72]], HUB, 0, 0, 0, 'x', SEG);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a), p = (rr, ww) => [h * 0.53 + 0.006, c * r * rr - s * r * ww, s * r * rr + c * r * ww];
      k.with({ surf: 'matte' }, () => k.quad(p(0.42, -0.06), p(0.42, 0.06), p(0.52, 0.07), p(0.52, -0.07), 0x1c1f24));
    }
    cap(k, r, h, 0.31, 0.92, 0xd9dee2, 'chrome');
  },
  // the same steel wheel without its cap: hub and five nuts
  bare(k, r, h) {
    k.lathe([[r * 0.6, h * 0.86], [r * 0.52, h * 0.55], [r * 0.4, h * 0.5], [r * 0.3, h * 0.66], [0, h * 0.66]], HUB, 0, 0, 0, 'x', SEG);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a), p = (rr, ww, x = h * 0.53 + 0.006) => [x, c * r * rr - s * r * ww, s * r * rr + c * r * ww], N = h * 0.66 + 0.01;
      k.with({ surf: 'matte' }, () => { k.quad(p(0.42, -0.06), p(0.42, 0.06), p(0.52, 0.07), p(0.52, -0.07), 0x1c1f24); k.quad(p(0.17, -0.04, N), p(0.17, 0.04, N), p(0.25, 0.04, N), p(0.25, -0.04, N), HUB_DD); });
    }
    k.lathe([[r * 0.12, h * 0.6], [r * 0.1, h * 0.86], [0, h * 0.86]], HUB_D, 0, 0, 0, 'x', 7);
  },
  // hubcap with whitewall: use with white = true
  disc(k, r, h) {
    k.lathe([[r * 0.6, h * 0.86], [r * 0.5, h * 0.74], [r * 0.28, h * 0.84]], HUB, 0, 0, 0, 'x', SEG);
    cap(k, r, h, 0.29, 0.96, 0xd9dee2, 'chrome');
  },
  wire(k, r, h) {
    dish(k, r, h, 0x2a2e34, 0.1);
    for (const o of [0, 0.2]) spokes(k, r, h, 8, { w0: 0.03, w1: 0.02, off: o, x0: 0.9, x1: o ? 0.55 : 0.82, side: HUB_DD });
    cap(k, r, h, 0.14, 1.08, 0xd9dee2, 'chrome');
  },
};
// the club's wheels
/** A spoke that leans: from (radius r0, angle a0, half width w0) to (r1, a1, w1), all in parts of r. */
function arm(k, r, h, a0, r0, w0, a1, r1, w1, { x0 = 0.7, x1 = 0.9, back = 0.2, col = HUB, side = HUB_D } = {}) {
  const at = (a, rr, ww, x) => { const c = Math.cos(a), s = Math.sin(a); return [h * x, c * r * rr - s * r * ww, s * r * rr + c * r * ww]; };
  const A = at(a0, r0, -w0, x0), B = at(a0, r0, w0, x0), C = at(a1, r1, w1, x1), D = at(a1, r1, -w1, x1);
  k.quad(D, C, B, A, col);
  k.quad(at(a0, r0, -w0, back), at(a1, r1, -w1, back), D, A, side); k.quad(at(a1, r1, w1, back), at(a0, r0, w0, back), B, C, side);
}
const turns = (n, fn) => { for (let i = 0; i < n; i++) fn(i / n * Math.PI * 2, i); };
Object.assign(RIMS, {
  // five forged spokes that split into a Y, a coloured brake behind them
  forged(k, r, h) {
    dish(k, r, h, 0x14171b, 0.1);
    turns(5, (a) => { arm(k, r, h, a, 0.1, 0.075, a, 0.36, 0.07, { x0: 0.62, x1: 0.78 }); for (const d of [-1, 1]) arm(k, r, h, a + d * 0.06, 0.33, 0.04, a + d * 0.3, 0.63, 0.036, { x0: 0.76, x1: 0.93 }); });
    cap(k, r, h, 0.13, 0.74, HUB_DD, 'satin');
  },
  // a polished disc with a ring of slots round a big cap
  turbine(k, r, h) {
    dish(k, r, h, 0x1d2126, 0.3);
    k.with({ surf: 'chrome' }, () => { turns(10, (a) => arm(k, r, h, a, 0.36, 0.08, a + 0.12, 0.62, 0.13, { x0: 0.8, x1: 0.9, back: 0.35 })); k.lathe([[r * 0.38, h * 0.76], [r * 0.3, h * 0.92]], HUB, 0, 0, 0, 'x', SEG); });
    cap(k, r, h, 0.3, 0.98, 0xe6eaee, 'chrome'); cap(k, r, h, 0.13, 1.03, HUB_D, 'satin');
  },
  // seven broad polished spokes with dark flanks
  grand(k, r, h) {
    dish(k, r, h, 0x14171b, 0.1);
    k.with({ surf: 'chrome' }, () => turns(7, (a) => arm(k, r, h, a, 0.12, 0.05, a, 0.635, 0.105, { x0: 0.8, x1: 0.94, side: 0x2a2e34 })));
    cap(k, r, h, 0.2, 0.92, 0xe6eaee, 'chrome');
  },
});
// the hot rod's: a wide polished lip, five fat coloured spokes, a chrome cap that stands out
RIMS.rod = (k, r, h) => {
  dish(k, r, h, 0x1d2126, 0.12);
  spokes(k, r, h, 5, { w0: 0.11, w1: 0.15, x0: 0.74, x1: 0.84, r1: 0.55 });
  k.with({ surf: 'chrome' }, () => k.lathe([[r * 0.2, h * 0.66], [r * 0.19, h * 0.92], [r * 0.1, h * 1.02], [0, h * 1.04]], LIP, 0, 0, 0, 'x', 9));
};
const LIP = 0xe2e6ea;
const DEEP = new Set(['twin', 'five', 'wire', 'forged', 'turbine', 'grand', 'rod']);      // rims with a barrel to look into
function dish(k, r, h, col, x) {   // the dark bottom of the rim with the brake disc in it
  k.lathe([[r * 0.6, h * x], [r * 0.46, h * x]], col, 0, 0, 0, 'x', SEG);
  k.with({ surf: 'satin' }, () => k.lathe([[r * 0.46, h * (x + 0.05)], [0, h * (x + 0.05)]], 0x8b929a, 0, 0, 0, 'x', 10));
}
function cap(k, r, h, rr, x, col, surf) {
  k.with({ surf }, () => k.lathe([[r * rr, h * (x - 0.3)], [r * rr * 0.85, h * x], [0, h * x]], col, 0, 0, 0, 'x', 8));
}
function rim(k, r, w, style) {
  const h = w / 2, x = DEEP.has(style) ? 0.12 : 0.86;
  // the lip and the barrel behind it
  if (style === 'rod') { k.with({ surf: 'chrome' }, () => k.lathe([[r * 0.665, h * 0.95], [r * 0.64, h * 1.0], [r * 0.55, h * 0.82], [r * 0.55, h * x]], LIP, 0, 0, 0, 'x', SEG)); k.with({ surf: 'satin' }, () => RIMS.rod(k, r, h)); return; }
  k.with({ surf: 'chrome' }, () => k.lathe([[r * 0.665, h * 0.95], [r * 0.6, h * 0.99]], HUB, 0, 0, 0, 'x', SEG));
  if (x < 0.5) k.with({ surf: 'satin' }, () => k.lathe([[r * 0.6, h * 0.99], [r * 0.6, h * x]], HUB_D, 0, 0, 0, 'x', SEG));
  k.with({ surf: 'satin' }, () => (RIMS[style] ?? RIMS.five)(k, r, h));
}

function skin(key, side, fn) {
  return memo(`${key}|${side}`, () => { const k = new Kit(); k.flip = side < 0; k.part = 'body'; fn(k); return k.finish({ crease: 40 }); });
}
/** A whole wheel. style: a RIMS key; hub: rim colour. */
export function wheelGeo(r, w, style, hub, side, { worn = false, white = false } = {}) {
  return skin(`wheel|${r}|${w}|${style}|${worn}|${white}`, side, (k) => { tyre(k, r, w, { worn, white }); rim(k, r, w, style); }).geometry({ hub }, ['body']);
}
export function rimGeo(r, w, style, hub, side) {
  return skin(`rim|${r}|${w}|${style}`, side, (k) => rim(k, r, w, style)).geometry({ hub }, ['body']);
}
/** What is left on the car when a wheel is off: brake disc with its caliper, the hub and five studs; same place and axis as the wheel. */
export function hubGeo(r, w, side) {
  return skin(`bare-hub|${r}|${w}`, side, (k) => {
    const h = w / 2, d = r * 0.6;
    k.with({ surf: 'satin' }, () => { k.lathe([[d * 0.4, -h * 0.75], [d, -h * 0.75], [d, -h * 0.35], [d * 0.5, -h * 0.35]], 0x9aa3ab, 0, 0, 0, 'x', 14); k.lathe([[d * 0.52, -h * 0.35], [d * 0.5, h * 0.12], [d * 0.24, h * 0.14], [d * 0.22, h * 0.42], [0, h * 0.42]], 0x59636d, 0, 0, 0, 'x', 9); });
    k.with({ surf: 'chrome' }, () => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; k.lathe([[r * 0.042, h * 0.12], [r * 0.042, h * 0.62], [0, h * 0.62]], 0xe2e6ea, 0, Math.cos(a) * d * 0.37, Math.sin(a) * d * 0.37, 'x', 4); } });
    k.with({ surf: 'satin' }, () => k.box(w * 0.44, d * 0.62, d * 0.42, 0xd8483c, -h * 0.55, d * 0.72, 0));
  }).geometry({}, ['body']);
}
/** The rubber of a flat wheel, finer than a round one; clone it per wheel, squashTyre rewrites its vertices. */
export function flatTyreGeo(r, w, side, white, own = null) {
  return skin(`flat|${r}|${w}|${white}|${own?.rim}`, side, (k) => {
    if (own) rim(k, r, w, own.rim);
    const h = w / 2, rb = r * 0.6, seg = 26;
    const prof = [[rb, -h], [r * 0.76, -h], [r * 0.9, -h], [r, -h * 0.7], [r, 0], [r, h * 0.7], [r * 0.95, h * 0.95], [r * 0.86, h], [r * 0.73, h], [rb, h * 0.94]];
    k.with({ surf: 'rubber' }, () => k.lathe(prof, RUBBER, 0, 0, 0, 'x', seg, { colAt: (i, j) => (j === 3 || j === 4 ? (i % 2 ? TREAD_L : RUBBER) : j === 7 && white ? 0xf1ece0 : j > 5 ? WALL : RUBBER) }));
  }).geometry({ hub: own?.hub ?? 0 }, ['body']);
}

/** Squash a flat tyre against the floor: along every spoke that would reach below the floor the rubber between the bead
 *  and the tread is compressed so the tread just meets it, and the squeezed outer sidewall bulges out. Worked out in the
 *  wheel's upright frame after turning the rest shape by the spin, so the flat patch stays down while it rolls.
 *  tilt: how far the car is pitched up on a tow hook; the patch still lies on the road. */
export function squashTyre(w, d, tilt = 0) {
  const { rest, g } = w.flat, arr = g.attributes.position.array;
  const a = w.spin.rotation.x + tilt, c = Math.cos(a), sn = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt);
  const r = w.r, rb = r * 0.6, hc = r * (1 - FLAT_DROP * d), bulge = Math.min(FLAT_BULGE * w.wr, 0.747 - Math.abs(w.x) - w.wr / 2);
  for (let i = 0; i < arr.length; i += 3) {
    const x = rest[i], ry = rest[i + 1], rz = rest[i + 2];
    let y = ry * c - rz * sn, z = ry * sn + rz * c, nx = x;
    const rho = Math.hypot(y, z);
    if (y < 0 && rho > rb) {
      const reach = hc * rho / -y;
      if (reach < r) {
        const k = (Math.max(reach, rb + 0.003) - rb) / (r - rb), f = (rb + (rho - rb) * k) / rho;
        const out = (1 - k) * Math.min(1, (rho - rb) / (r - rb));
        y *= f; z *= f * (1 + FLAT_SPREAD * out);
        if (Math.sign(x) === w.sx) nx = x + Math.sign(x) * bulge * out;
      }
    }
    arr[i] = nx; arr[i + 1] = y * ct + z * st; arr[i + 2] = z * ct - y * st;
  }
  g.attributes.position.needsUpdate = true;
}
/** A flat tyre mesh's own geometry + the rest shape squashTyre starts from. own { rim, hub }: with its rim in it, one draw
 *  call instead of two (a wreck has four; its plain steel rims look the same all round, so their light may stay put). */
export function ownFlat(r, w, side, white, own = null) {
  const g = flatTyreGeo(r, w, side, white, own).clone();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), r * 1.4);
  return { g, rest: g.attributes.position.array.slice(), d: -1, a: 0 };
}
