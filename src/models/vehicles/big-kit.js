// What the big town vehicles share: a hull whose cabin may reach the very front (bus, cab-over truck), rounded boxes on a
// chassis, and the outlines, colours and lamps of a plain working vehicle. Types: trucks.js, bus.js.
import { role, lerp, clamp } from '../cars/kit-mesh.js';
import { Shape, emitGrid, SEAM } from '../cars/kit-body.js';
import * as F from '../cars/kit-parts.js';
export const { COL, GLASS } = F, TAIL = role(COL.tail).id;
export const skin = (t) => t.surf === 'paint' && !t.lay;

/** s.nose = [|x| of the corner on the body, on the cabin's foot]: no hood, the cabin stands on the front edge.
 *  s.oneAxle: only the front wheels stand in the hull (the rest of the truck is built on a chassis). */
export class Hull extends Shape {
  _columns() { if (this.s.oneAxle) this.arches.length = 1; super._columns(); }
  _inner(c) {
    const { s, plan } = this;
    if (!s.nose) return super._inner(c);
    const q0 = super._inner(c), cab = this.cabBase, sn = (this.sNose ??= plan.sAtX(s.nose[0])), se = cab.sAtX(s.nose[1]);
    if (c.s <= sn) c.cabS = cab.sAtX(s.nose[1] * c.x / plan.at(sn).x); else if (c.cabS < se) c.cabS = se; else return q0;
    const q = cab.at(c.cabS);
    return [Math.max(0, q.x - q.nx * 0.02), q.z - q.nz * 0.02];
  }
  buildWall(k, tag) {
    if (!this.s.oneAxle) return super.buildWall(k, tag);
    const a = this.arches;
    this.arches = [a[0], { z: this.zr + 0.1, R: 0, xi: this.half(0) - 0.08 }];
    super.buildWall(k, tag);
    this.arches = a;
    return this;
  }
}

/** Outline from above of a long body: half width h, front and rear end, how round the nose and the tail are. */
export const plan = (h, zf, zr, nose = 1, tail = 0.5) => [[0, zf], [h * 0.45, zf - 0.012 * nose], [h * 0.77, zf - 0.055 * nose], [h * 0.945, zf - 0.15 * nose], [h, zf - 0.31 * nose],
  ...[0.62, 0.45, 0.3, 0.15].map((t) => [h, lerp(zr, zf, t)]), [h, zr + 0.24 * tail], [h * 0.965, zr + 0.1 * tail], [h * 0.86, zr + 0.03 * tail], [h * 0.45, zr], [0, zr]];

const INSET = {
  side: [[0, 0.03], [0.14, 0.012], [0.42, 0.004], [0.8, 0], [1, 0.01]],
  front: [[0, 0.006], [0.22, 0], [0.25, 0.008], [0.9, 0.012], [1, 0.03]],
  rear: [[0, 0.006], [0.18, 0.004], [0.22, 0.014], [1, 0.016]],
};
/** The fields every type here has in common. */
export function base(o) {
 const s = {
  crown: 0.02, humps: [], shoulder: { side: 0.024, front: 0.045, rear: 0.02 }, inset: INSET, flare: { w: 0.1, out: 0.012 },
  rows: [[0, 0, 0], [0.16, 0.24, 0.2], [0.42, 0.42, 0.42], [0.8, 0.93, 0.95], [1, 1, 1]], archSeg: 6, lip: 0.035, rim: 'steel', sway: 0.6,
  alwaysDriven: true, door: null, shape() { return new Hull(this); },
  wall(c) { return wallTag(this, c); }, cab(c) { return cabTag(this, c); },
  ...o,
 }, { wall, cab } = s;
 s.wall = (c) => wall.call(s, c); s.cab = (c) => cab.call(s, c);      // the kit calls them bare
 return s;
}
export function wallTag(s, c) {
  const dark = { col: COL.trim, surf: 'plastic' }, ax = Math.abs(c.x);
  if (c.lip) return dark;
  if (c.zone === 'side') {
    if (c.seam && !c.arch) return { col: SEAM, surf: 'matte' };
    return c.wall === 0 && !c.arch ? dark : { col: 'paint' };
  }
  if (c.wall === 0) return dark;
  if (c.wall === 2 && c.zone === 'front') return { col: COL.dark, surf: 'plastic', depth: 0.02, step: COL.dark };
  if (c.wall === 2 && ax > s.lampX) return { col: COL.tail, surf: 'lens', depth: 0.008, step: COL.tailD };
  return { col: 'paint' };
}
/** glass: names of the cabin's columns that are windows. */
export function cabTag(s, c) {
  if (c.roof >= 0 || c.round) return { col: s.roofRole ?? 'paint' };
  const g = c.r === 1 ? [GLASS.lo, GLASS.lo, GLASS.mid, GLASS.mid] : [GLASS.mid, GLASS.mid, GLASS.hi, GLASS.hi];
  if (c.r >= 1 && c.r <= 2 && s.glass.includes(c.name)) return { col: g, surf: 'glass', depth: 0.012, step: COL.dark };
  if (c.r <= 2 && s.black?.includes(c.name)) return { col: COL.dark, surf: 'plastic' };
  return { col: s.pillarRole ?? 'paint' };
}
/** Lamps, plates, mirrors, wipers of a plain front and tail. o: { fy, fx (round lamps), ry, rx, mirror [x, y, z], ws [foot z, roof z] } */
export function fittings(k, on, s, o) {
  k.mirror(() => {
    F.roundLamp(k, on.hit('front', o.fx, o.fy), o.fr ?? 0.078, { depth: 0.024 });
    F.chip(k, on.hit('front', o.ax, o.fy), 0.048, 0.1, COL.amber, { depth: 0.012 });
    F.chip(k, on.hit('rear', o.rx, o.ry), 0.055, 0.045, COL.white, { depth: 0.012 });
    F.mirror(k, o.mirror, { col: COL.trim, size: o.mirrorSize ?? 1.3 });
  });
  F.plate(k, on.hit('front', 0, o.plateY), { ht: 0.075 });
  F.plate(k, on.hit('rear', o.plateX ?? 0, o.plateR ?? o.ry), { w: 0.26, ht: 0.075 });
}
export const litTail = (s, o) => ({
  brake: (k, on) => k.mirror(() => on.decal(k, 'rear', [[s.lampX - 0.05, o.ry - 0.2], [1, o.ry - 0.2], [1, o.ry + 0.3], [s.lampX - 0.05, o.ry + 0.3]], { col: 0xff4a3d, off: 0.006, filter: (t) => t.surf === 'lens' && t.r[0] === TAIL })),
  reverse: (k, on) => k.mirror(() => F.chip(k, on.hit('rear', o.rx, o.ry), 0.07, 0.06, 0xffffff, { depth: 0.018 })),
});

/** A box with round corners and edges standing on a chassis. rows: [[y, inset, front z shift], ...] bottom to top, the last one is the rim of
 *  the roof. stops: extra columns along the side. tag({ sx, r, x, y, z, side, front, rear }) -> colour cell or null; cap: colour of the roof. */
export function loft(k, { w, zf, zr, rf = 0.09, rr = 0.07, stops = [], rows, cap = 0.014, capCol = 'paint' }, tag) {
  const ring = (y, i, dz = 0) => {
    const p = [], H = Math.PI / 2, W = w - i, A = zf - i + dz, B = zr + i, arc = (cz, r, a0) => { for (let j = 0; j <= 2; j++) { const a = a0 + H * j / 2; p.push([W - r + Math.sin(a) * r, y, cz + Math.cos(a) * r]); } };
    p.push([0, y, A]); arc(A - rf, rf, 0);
    for (const z of stops) p.push([W, y, z]);
    arc(B + rr, rr, H); p.push([0, y, B]);
    return p;
  };
  const R = rows.map((r) => ring(...r)), P = R[0].map((_, c) => R.map((r) => r[c]));
  k.mirror((sx) => emitGrid(k, P, (c, r) => {
    const a = P[c][r], b = P[c + 1][r + 1], x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, wide = Math.abs(P[c][r][0] - P[c + 1][r][0]);
    return tag({ sx, r, c, x, y: (a[1] + b[1]) / 2, z, side: wide < 0.004, front: wide > 0.2 && c === 0, rear: wide > 0.2 && c > 1 });
  }));
  const top = R[R.length - 1], y = rows[rows.length - 1][0] + cap, sp = (p) => [0, y, clamp(p[2], zr + w * 0.6, zf - w * 0.6)];
  k.mirror(() => { for (let i = 0; i + 1 < top.length; i++) { const a = top[i], b = top[i + 1], c = sp(b), d = sp(a); if (Math.abs(c[2] - d[2]) < 1e-6) k.tri(a, b, c, capCol); else k.quad(a, b, c, d, capCol); } });
}
/** Edge rows for loft(): a round of radius e under height y. */
export const edge = (y, e) => [[y - e, 0], [y - e * 0.29, e * 0.29], [y, e]];
export { F, role, SEAM, emitGrid };
