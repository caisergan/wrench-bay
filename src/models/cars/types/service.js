// The four service cars of the express job: an ambulance (van), a fire chief's truck (pickup), a police car (sedan) and a
// race car (sports). Each is its normal type in a livery of its own, with invented signs only: no text, no real emblem.
// Three of them carry a light bar: setBeacon(on) makes its two halves flash in turn (build.js, spec.beacon).
import * as F from '../kit-parts.js';
import van from './van.js';
import pickup from './pickup.js';
import sedan from './sedan.js';
import { sports } from './sports.js';
const { COL } = F, bar = (y, z, w, left, right) => ({ y, z, w, left, right });

const WHITE = 0xf5f3ee, NAVY = 0x27477f, BLUE = 0x2f6fe0, RED = 0xd8392f, BLUE_ON = 0x7db4ff, RED_ON = 0xff7a68;
const skin = (t) => !t.lay && (t.surf === 'paint' || t.surf === 'satin');

/** Take away what build() or details() made inside a box [x0, x1, y0, y1, z0, z1]: a normal fitting the livery replaces. */
const drop = (k, from, [x0, x1, y0, y1, z0, z1]) => {
  const inBox = (p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && p[2] >= z0 && p[2] <= z1;
  k.tris = k.tris.filter((t, i) => i < from || !t.p.every(inBox));
};
/** Run the details of the normal type; what lies in `out` (boxes) is left out. */
function base(spec, self, k, shape, on, out = []) {
  const from = k.tris.length;
  spec.details.call(self, k, shape, on);
  for (const b of out) drop(k, from, b);
}
const ring = (u, v, r, n = 9) => Array.from({ length: n }, (_, i) => [u + Math.cos(i / n * Math.PI * 2) * r, v + Math.sin(i / n * Math.PI * 2) * r]);

// ---------------------------------------------------------------- ambulance: white, a red band, a big heart on roof and sides
function heart(k, on, dir, u, v, s, o) {
  const cut = (poly) => on.decal(k, dir, poly.map(([a, b]) => [u + a * s, v + b * s]), { col: RED, off: 0.005, filter: skin, ...o });
  // left and right half share the middle line, so nothing lies on top of itself
  for (const f of [1, -1]) cut([[0, -0.52], [f * 0.42, -0.08], [f * 0.52, 0.12], [f * 0.5, 0.3], [f * 0.38, 0.42], [f * 0.22, 0.43], [f * 0.08, 0.34], [0, 0.22]]);
}
export const ambulance = {
  ...van, id: 'van-ambulance', color: WHITE,
  palette: (look) => ({ paint: look.color, roof: WHITE, wing: COL.trim }), damage: { ...van.damage, lift: 0.005 },
  beacon: bar(1.515, 0.2, 0.86, [BLUE, BLUE_ON], [BLUE, BLUE_ON]),
  foamOn: [[0.48, 0.09, 0.31, 0.11]],
  details(k, shape, on) {
    base(van, this, k, shape, on);
    for (const dir of ['left', 'right']) {
      on.ribbon(k, dir, [[0.53, 0.545], [-0.495, 0.545]], 0.1, { col: RED, off: 0.005, filter: skin });
      on.ribbon(k, dir, [[-1.27, 0.8], [-0.1, 0.8]], 0.045, { col: RED, off: 0.005, filter: skin });
      heart(k, on, dir, -0.82, 1.12, 0.34);
    }
    heart(k, on, 'top', 0, -0.52, 0.66, { min: 1.4, col: RED });
    F.lightBar(k, this.beacon);
  },
  roofLoad() {},      // no rack: the roof carries the heart
};

// ---------------------------------------------------------------- fire chief: red, a cream band, painted arches, his kit in the bed
export const chief = {
  ...pickup, id: 'pickup-chief', color: 0xd3352c,
  palette: (look) => ({ paint: look.color, wing: 0xf5f3ee, paint2: WHITE }),
  beacon: bar(1.472, 0.1, 0.8, [RED, RED_ON], [BLUE, BLUE_ON]),
  foamOn: [[0.45, -0.01, 0.21, 0.11]],
  cab(c) { const t = pickup.cab.call(this, c); return t.col === 'paint' && (c.roof >= 0 || c.round) ? { ...t, col: 'paint2' } : t; },
  damage: { ...pickup.damage, roofCol: 'paint2', lift: 0.002 },
  details(k, shape, on) {
    const top = shape.roof(0, 0.12);
    base(pickup, this, k, shape, on, [[-0.5, 0.5, top - 0.03, 2, 0.05, 0.2], [0.55, 0.8, 0.28, 0.375, -0.45, 0.47], [-0.8, -0.55, 0.28, 0.375, -0.45, 0.47]]);      // no amber bar, no step bars
    for (const dir of ['left', 'right']) on.ribbon(k, dir, [[0.47, 0.6], [-0.44, 0.6]], 0.075, { col: 0xf6dc8a, off: 0.005, filter: skin });
    F.lightBar(k, this.beacon);
    // in the bed: a steel locker and a coiled hose
    k.with({ surf: 'satin' }, () => k.box(1.12, 0.2, 0.18, 0xb4bcc2, 0, this.trunk.bed + 0.112, -0.45));
    k.with({ surf: 'matte' }, () => k.lathe([[0.21, 0], [0.21, 0.12], [0.08, 0.12], [0.07, 0.02]], 0xe0c27a, 0, this.trunk.bed + 0.014, -0.86, 'y', 10));
  },
};

// ---------------------------------------------------------------- police: navy with white doors and roof, a golden shield
export const police = {
  ...sedan, id: 'sedan-police', color: NAVY,
  palette: (look) => ({ paint: look.color, paint2: WHITE }),
  beacon: bar(1.215, -0.16, 0.8, [RED, RED_ON], [BLUE, BLUE_ON]),
  foamOn: [[0.45, -0.27, -0.05, 0.11]],
  wall(c) {
    const t = sedan.wall.call(this, c);
    return t.col === 'paint' && c.zone === 'side' && !c.arch && c.wall >= 0 && c.z < 0.4 && c.z > -0.5 ? { ...t, col: 'paint2' } : t;
  },
  cab(c) { const t = sedan.cab.call(this, c); return t.col === 'paint' && (c.roof >= 0 || c.round || c.r === 3) ? { ...t, col: 'paint2' } : t; },
  damage: { ...sedan.damage, roofCol: 'paint2', lift: 0.005 },
  details(k, shape, on) {
    base(sedan, this, k, shape, on);
    for (const dir of ['left', 'right']) on.decal(k, dir, [[0.14, 0.31], [0.225, 0.365], [0.225, 0.52], [0.14, 0.55], [0.055, 0.52], [0.055, 0.365]], { col: 0xe9b63c, off: 0.0085, filter: skin });
    F.lightBar(k, this.beacon);
  },
};

// ---------------------------------------------------------------- race car: blue, yellow stripes, a number on doors, hood and roof
/** The 7. u, v: centre; ux, uy: which way "right" and "up" of the figure point in the plane of `dir`. */
function seven(k, on, dir, u, v, s, [ax, ay], [bx, by], o) {
  const at = (a, b) => [u + (a * ax + b * bx) * s, v + (a * ay + b * by) * s];
  for (const q of [[[-0.3, 0.26], [0.3, 0.26], [0.3, 0.42], [-0.3, 0.42]], [[-0.14, -0.42], [0.04, -0.42], [0.3, 0.26], [0.12, 0.26]]]) on.decal(k, dir, q.map((p) => at(...p)), { col: 0x20252b, off: 0.0125, filter: skin, ...o });
}
export const race = {
  ...sports, id: 'sports-race', damage: { ...sports.damage, lift: 0.009 }, color: 0x2b78d8, hub: 0xf0c23c,
  palette: (look) => ({ paint: look.color, stripe: 0xffd23f, wing: 0x23272d }),
  details(k, shape, on) {
    base(sports, this, k, shape, on, [[-0.2, 0.2, 0.28, 0.42, -1.5, -1.3], [-0.5, 0.5, 0.5, 1.1, 0.13, 0.42], [-0.06, 0.06, 0.3, 0.37, 1.3, 1.4], [0.6, 0.75, 0.42, 0.5, -0.35, -0.16], [-0.75, -0.6, 0.42, 0.5, -0.35, -0.16], [-0.45, 0.45, 0.22, 0.25, 1.2, 1.4]]);      // no plate, wipers, badge, handles, grille bar
    F.skyBands(k, on, 0.32, -0.15, 0.34);
    const spot = (dir, u, v, r, right, up, o) => { on.decal(k, dir, ring(u, v, r), { col: WHITE, off: 0.0085, filter: skin, ...o }); seven(k, on, dir, u, v, r * 1.5, right, up, o); };
    spot('left', 0.02, 0.385, 0.108, [-1, 0], [0, 1]); spot('right', 0.02, 0.385, 0.108, [1, 0], [0, 1]);
    spot('top', 0, 0.735, 0.15, [1, 0], [0, -1], { max: 0.75 }); spot('top', 0, -0.3, 0.17, [1, 0], [0, -1], { min: 0.9 });
  },
};

export const SERVICE = { ambulance: ['van', ambulance], chief: ['pickup', chief], police: ['sedan', police], race: ['sports', race] };
