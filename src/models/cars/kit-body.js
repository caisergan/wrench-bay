// Car bodies as smooth surfaces. A type describes its shape with a handful of curves (see types/sedan.js); this file turns
// them into the panels: side walls with wheel arches and flares, shoulders, hood, deck, cabin with glass, wheel wells.
//
//   plan     outline from above at the widest height, front centre -> rear centre (Outline)
//   lid      height of the hood / deck over the ground on the centre line, along z; falls towards the sides (crown) and
//            swells over the wheels (humps)
//   inset    how far the wall leans in at each height (tuck under the doors, tumblehome), blended front / side / rear
//   cabin    outline at the belt line and at the roof edge, column by column (pillars, windows), plus the roof curve
//
// The wall is one grid: columns run round the car, rows run from the sill up over the shoulder to the edge of the hood,
// the cabin or the trunk. Each cell gets a tag from the type: which colour, which part (door ...), how deep it sits
// (lamps and glass are recessed; the step around them is built by itself).
import { Kit, role, lerp, lerp3, clamp, smooth } from './kit-mesh.js';
import { curve, Outline } from './kit-curve.js';

export const TREAD = 0.0135;      // tread blocks stand this far proud of the tyre radius
export const ARCH_GAP = 0.04;     // air between the tread and the arch (the springs use most of it, see kit-motion.js)
export const WELL = 0x15181c;
export const SEAM = role('paint', 0.34);
const LIP = 0.045;                // the arch / sill edge turns in this far

const add = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k];
const mid = (...ps) => { const o = [0, 0, 0]; for (const p of ps) for (let i = 0; i < 3; i++) o[i] += p[i] / ps.length; return o; };
const crossN = (u, v) => { const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1; return [c[0] / l, c[1] / l, c[2] / l]; };
const subv = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/**
 * Emit a grid of points P[c][r] (columns to the rear, rows up: outside is on the +x side). tag(c, r) says what a cell is:
 * null = hole, else { col, surf, part, depth (sunk by this much), step (colour of the edge around it), n4 }.
 * Cells of the left door are also collected (kit.doorCells): buildDoorInside makes both doors' insides from them.
 */
export function emitGrid(kit, P, tag) {
  const C = P.length, R = P[0].length;
  const N = P.map((col, c) => col.map((p, r) => crossN(subv(P[Math.min(C - 1, c + 1)][r], P[Math.max(0, c - 1)][r]), subv(P[c][Math.min(R - 1, r + 1)], P[c][Math.max(0, r - 1)]))));
  // on the centre line the normal has no sideways part, or the two halves of a sunken pane would part there by a hair
  for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) { const n = N[c][r]; if (P[c][r][0] < 1e-6 && Math.abs(n[0]) < 0.6) { const l = Math.hypot(n[1], n[2]) || 1; N[c][r] = [0, n[1] / l, n[2] / l]; } }
  const T = [];
  for (let c = 0; c + 1 < C; c++) { T[c] = []; for (let r = 0; r + 1 < R; r++) T[c][r] = tag(c, r) || null; }
  const off = (c, r, d) => (d ? add(P[c][r], N[c][r], -d) : P[c][r]);
  for (let c = 0; c + 1 < C; c++) for (let r = 0; r + 1 < R; r++) {
    const t = T[c][r];
    if (!t) continue;
    const d = t.depth || 0, q = [off(c, r, d), off(c + 1, r, d), off(c + 1, r + 1, d), off(c, r + 1, d)];
    kit.with({ part: t.part ?? kit.part, surf: t.surf ?? kit.surf, sg: t.sg ?? kit.sg }, () => kit.quad(...q, t.col));
    if (!kit.flip && t.part && t.part.startsWith('door')) (kit.doorCells ??= []).push({ q, n: [N[c][r], N[c + 1][r], N[c + 1][r + 1], N[c][r + 1]], glass: t.surf === 'glass' });
  }
  // steps between cells of different depth
  const step = (a, b, c0, r0, c1, r1, ca, cb) => {
    const da = a?.depth || 0, db = b?.depth || 0;
    if (!a || !b || Math.abs(da - db) < 1e-6) return;
    const deep = da > db ? a : b, lo = Math.min(da, db), hi = Math.max(da, db);
    let q = [off(c0, r0, lo), off(c1, r1, lo), off(c1, r1, hi), off(c0, r0, hi)];
    const n = crossN(subv(q[1], q[0]), subv(q[3], q[0])), w = subv(da > db ? ca : cb, da > db ? cb : ca);
    if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0) q = [q[3], q[2], q[1], q[0]];
    kit.with({ part: deep.part ?? kit.part, surf: 'plastic' }, () => kit.quad(...q, deep.step ?? 0x1b1f24));
  };
  const centre = (c, r) => mid(P[c][r], P[c + 1][r], P[c + 1][r + 1], P[c][r + 1]);
  for (let c = 0; c + 1 < C; c++) for (let r = 0; r + 1 < R; r++) {
    if (c + 2 < C) step(T[c][r], T[c + 1][r], c + 1, r, c + 1, r + 1, centre(c, r), centre(c + 1, r));
    if (r + 2 < R) step(T[c][r], T[c][r + 1], c, r + 1, c + 1, r + 1, centre(c, r), centre(c, r + 1));
  }
  return N;
}

/** The surfaces of a body, worked out from its spec; build*() below turn them into triangles. */
export class Shape {
  constructor(s) {
    this.s = s;
    this.plan = new Outline(s.plan);
    this.zf = s.plan[0][1]; this.zr = s.plan[s.plan.length - 1][1];
    const lidC = curve(s.lid), crown = Array.isArray(s.crown) ? curve(s.crown) : () => s.crown ?? 0.02;
    const humps = s.humps ?? [];
    const half = curve([[this.zr - 0.01, this.plan.xAtZ(this.zr + 0.16)], ...[0.16, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4].map((d) => this.zr + d)
      .filter((z) => z < this.zf - 0.2).map((z) => [z, this.plan.xAtZ(z)]), [this.zf + 0.01, this.plan.xAtZ(this.zf - 0.16)]]);
    this.half = half;
    /** Height of the lower body's top surface over the ground. */
    this.lid = (x, z) => {
      const u = Math.min(1.1, Math.abs(x) / half(z));
      let y = lidC(z) - crown(z) * u * u;
      for (const h of humps) {
        const dz = Math.abs(z - h.z) / h.w;
        if (dz < 1) y += h.h * (1 - dz * dz) ** 2 * smooth(h.from ?? 0.5, h.to ?? 0.92, u);
      }
      return s.lidExtra ? y + s.lidExtra(x, z, u) : y;
    };
    const ins = (l) => curve(l), I = { side: ins(s.inset.side), front: ins(s.inset.front ?? s.inset.side), rear: ins(s.inset.rear ?? s.inset.side) };
    this.inset = (h, wf, wr) => I.side(h) * (1 - wf - wr) + I.front(h) * wf + I.rear(h) * wr;
    // openWheels: a narrow body between free-standing wheels has no arches at all
    this.arches = s.openWheels ? [] : [[s.ax, s.rf ?? s.r, s.wellF, (s.wxf ?? s.wx) - (s.wrf ?? s.wr) / 2], [s.axR, s.r, s.wellR, s.wx - s.wr / 2]].map(([z, r, xi, xm], i) => ({ xm: xm - 0.02, z, cy: r, R: r + TREAD + ARCH_GAP, xi, front: i === 0 }));
    this._columns();
    if (s.cabin) this._cabin();
  }

  _blend(o, wf, wr) { return typeof o === 'number' ? o : o.side * (1 - wf - wr) + (o.front ?? o.side) * wf + (o.rear ?? o.side) * wr; }

  /** Outward push of the wheel arch flares at height y, z. */
  _flare(z, y, nx) {
    const f = this.s.flare;
    if (!f) return 0;
    let o = 0;
    for (const a of this.arches) {
      const d = Math.max(0, Math.hypot(z - a.z, Math.max(0, y - a.cy)) - a.R);
      if (d < f.w) o = Math.max(o, f.out * (1 - d / f.w) ** 2);
    }
    return o * smooth(0.5, 0.9, nx);
  }

  _columns() {
    const { s, plan } = this, st = [];
    for (const x of s.front) st.push({ s: plan.sAtX(x), keep: true });
    for (const x of s.rear) st.push({ s: plan.sAtX(x, true), keep: true });
    for (const z of s.side) st.push({ s: plan.sAtZ(z), keep: true });
    for (const d of s.seams ?? []) for (const k of [1, -1]) st.push({ s: plan.sAtZ(d.z + k * 0.0075), keep: true, seam: k > 0 ? d.name : null });
    for (const a of this.arches) {
      const n = s.archSeg ?? 9;
      st.push({ s: plan.sAtZ(a.z + a.R + 0.008), arch: a, keep: true }, { s: plan.sAtZ(a.z - a.R - 0.008), arch: a, keep: true });
      for (let i = 0; i <= n; i++) {
        const t = 0.26 + (Math.PI - 0.52) * i / n;
        st.push({ s: plan.sAtZ(a.z + a.R * Math.cos(t)), arch: a, bottom: a.cy + a.R * Math.sin(t), keep: true });
      }
    }
    st.sort((p, q) => p.s - q.s);
    // stops inside an arch give way to the arch's own columns, and near-doubles are dropped
    const cols = [];
    for (const c of st) {
      if (!c.arch && this.arches.some((a) => { const z = plan.at(c.s).z; return Math.abs(z - a.z) < a.R + 0.004 && plan.at(c.s).x > 0.4; })) continue;
      const l = cols[cols.length - 1];
      if (l && (c.s - l.s) * plan.total < 0.004) { if (c.arch && !l.arch) cols[cols.length - 1] = c; else if (c.seam && !l.seam) l.seam = c.seam; continue; }
      cols.push(c);
    }
    const f = s.rows;
    for (const c of cols) {
      const p = plan.at(c.s);
      Object.assign(c, p);
      c.wf = smooth(0.3, 0.85, p.nz); c.wr = smooth(0.3, 0.85, -p.nz);
      const base = this._blend(s.y0, c.wf, c.wr), rho = this._blend(s.shoulder, c.wf, c.wr);
      const iTop = this.inset(1, c.wf, c.wr), e = iTop + rho;
      const ex = Math.max(0, p.x - p.nx * e), ez = p.z - p.nz * e, yt = this.lid(ex, ez) - rho;
      c.base = base; c.top = yt;
      const at = (y) => {
        const i = this.inset(clamp((y - base) / (yt - base)), c.wf, c.wr) - this._flare(p.z, y, p.nx);
        return [Math.max(0, p.x - p.nx * i), y, p.z - p.nz * i];
      };
      c.at = at;
      const y0 = c.bottom ?? base, o = at(y0);
      // the lip: arches turn in straight towards the wheel (at a rounded corner the normal would point into the tyre)
      const pts = [c.arch ? [o[0] - (s.lip ?? LIP), y0, o[2]] : [Math.max(0, o[0] - p.nx * (s.lipIn ?? LIP)), y0 + 0.004, o[2] - p.nz * (s.lipIn ?? LIP)]];
      for (const fr of f) pts.push(at(lerp(y0, yt, Array.isArray(fr) ? fr[0] * (1 - c.wf - c.wr) + fr[1] * c.wf + fr[2] * c.wr : fr)));
      for (const a of [Math.PI / 4, Math.PI / 2]) {
        const i = iTop + rho * (1 - Math.cos(a));
        pts.push([Math.max(0, p.x - p.nx * i), yt + rho * Math.sin(a), p.z - p.nz * i]);
      }
      const E = pts[pts.length - 1], I = this._inner(c);
      c.inner = I;
      for (const t of s.ring ?? [0.5, 1]) { const x = lerp(E[0], I[0], t), z = lerp(E[2], I[1], t); pts.push([x, this.lid(x, z), z]); }
      c.pts = pts;
    }
    this.cols = cols;
    this.nWall = f.length;            // grid rows: 0 = lip, 1 .. nWall = wall, then two of the shoulder round, then the ring
  }

  /** Edges of a panel on the lid (hood, trunk): half width at z, front / rear edge at x. */
  static panel(h) {
    const hw = (z) => lerp(h.w0, h.w1, clamp((z - h.z0) / (h.z1 - h.z0)));
    return { hw, z0: (x) => h.z0 + (h.bow0 ?? 0) * (1 - (x / h.w0) ** 2), z1: (x) => h.z1 + (h.bow1 ?? 0) * (1 - (x / h.w1) ** 2) };
  }

  /** Where the wall grid ends for a column: the edge of the hood, the cabin or the trunk. */
  _inner(c) {
    const { s, plan } = this, H = s.hood, T = s.trunk;
    const cab = (this.cabBase ??= new Outline(s.cabin.cols.map((k) => k.base)));
    if (H) {
      const P = (this.hoodP ??= Shape.panel(H)), sc = (this.sHood ??= plan.sAtX(H.corner ?? H.w1)), s0 = (this.sCowl ??= plan.sAtZ(H.z0));
      if (c.s <= sc) { const x = H.w1 * c.x / plan.at(sc).x; return [x, P.z1(x)]; }
      if (c.s <= s0 + 1e-6) { const z = lerp(H.z1, H.z0, (c.s - sc) / (s0 - sc)); return [P.hw(z), z]; }
    }
    if (T) {   // T.z0 = rear edge, T.z1 = front edge (towards the window)
      const P = (this.trunkP ??= Shape.panel(T)), sc = (this.sTrunk ??= plan.sAtX(T.corner ?? T.w0, true)), s1 = (this.sDeck ??= plan.sAtZ(T.z1));
      if (c.s >= sc) { const x = T.w0 * c.x / plan.at(sc).x; return [x, P.z0(x)]; }
      if (c.s >= s1 - 1e-6) { const z = lerp(T.z1, T.z0, (c.s - s1) / (sc - s1)); return [P.hw(z), z]; }
    }
    // beside the cabin: a little inside its foot, so the cabin wall stands on the ring without a slit
    const sf = H ? this._sOf(cab, s.cabin.cols[1].base) : 0, tail = !T && s.tail;
    // a cabin that reaches the tail (hatchback, van): behind the corner the columns run along its rear face.
    // tail: [|x| of the corner on the body, on the foot of the cabin]
    const s2 = tail ? (this.sTail ??= plan.sAtX(tail[0], true)) : 2;
    if (c.s >= s2) c.cabS = cab.sAtX(tail[1] * c.x / plan.at(s2).x, true);
    else c.cabS = clamp(cab.sAtZ(clamp(c.z, cab.tab[cab.tab.length - 1][1], cab.tab[0][1])), sf, tail ? cab.sAtX(tail[1], true) : 1);
    const q = cab.at(c.cabS);
    return [Math.max(0, q.x - q.nx * 0.02), q.z - q.nz * 0.02];
  }

  _cabin() {
    const K = this.s.cabin, roofC = curve(K.roof), rc = K.crown ?? 0.04, rho = K.round ?? 0.045;
    const topO = new Outline(K.cols.map((k) => k.top)), baseO = this.cabBase ?? new Outline(K.cols.map((k) => k.base));
    this.roof = (x, z) => roofC(z) - rc * (x / topO.xMax) ** 2;
    const cols = [], ks = K.cols;
    const sb = ks.map((k) => this._sOf(baseO, k.base)), st = ks.map((k) => this._sOf(topO, k.top));
    for (let i = 0; i < ks.length; i++) {
      const n = i + 1 < ks.length ? ks[i].n ?? 1 : 1;
      for (let j = 0; j < n; j++) {
        const t = j / n, nx = Math.min(i + 1, ks.length - 1);
        cols.push({ name: ks[i].name, i, j, b: baseO.at(lerp(sb[i], sb[nx], t)), t: topO.at(lerp(st[i], st[nx], t)) });
      }
    }
    const [zs0, zs1] = K.spine;
    for (const c of cols) {
      const yb = this.lid(c.b.x, c.b.z) - 0.014, e = [c.t.x - c.t.nx * rho, c.t.z - c.t.nz * rho], ye = this.roof(e[0], e[1]) - rho;
      c.pts = K.rows.map((t) => {
        const u = Math.sin(Math.PI * t) * (K.bulge ?? 0.02), x = lerp(c.b.x, c.t.x, t), z = lerp(c.b.z, c.t.z, t);
        const nx = lerp(c.b.nx, c.t.nx, t), nz = lerp(c.b.nz, c.t.nz, t);
        return [Math.max(0, x + nx * u), lerp(yb, ye, t), z + nz * u];
      });
      for (const a of [Math.PI / 4, Math.PI / 2]) c.pts.push([Math.max(0, c.t.x - c.t.nx * rho * (1 - Math.cos(a))), ye + rho * Math.sin(a), c.t.z - c.t.nz * rho * (1 - Math.cos(a))]);
      const sp = clamp(lerp(e[1], (zs0 + zs1) / 2, 0.25), zs1, zs0);
      for (const t of K.roofRows ?? [0.5, 1]) { const x = e[0] * (1 - t), z = lerp(e[1], sp, t); c.pts.push([x, this.roof(x, z), z]); }
    }
    this.cabCols = cols;
    this.cabTop = topO;
    this.nCab = K.rows.length;
  }
  _sOf(o, p) {
    let best = 0, bd = Infinity;
    o.tab.forEach((q, i) => { const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd) { bd = d; best = i; } });
    return o.len[best] / o.total;
  }

  // -------------------------------------------------------------- triangles
  /** The lower body. tag(cell) -> see emitGrid; cell: { c, r, x, y, z, s, zone, seam, arch, wall (row inside the wall), h }. */
  buildWall(kit, tag) {
    const P = this.cols.map((c) => c.pts), nW = this.nWall;
    kit.mirror((sx) => emitGrid(kit, P, (c, r) => {
      const a = this.cols[c], b = this.cols[c + 1], q = mid(P[c][r], P[c + 1][r], P[c + 1][r + 1], P[c][r + 1]);
      const nz = (a.nz + b.nz) / 2, zone = nz > 0.6 ? 'front' : nz < -0.6 ? 'rear' : 'side';
      const arch = a.arch && a.arch === b.arch ? a.arch : null;
      return tag({ c, r, sx, x: q[0], y: q[1], z: q[2], s: (a.s + b.s) / 2, zone, seam: a.seam, arch, lip: r === 0, wall: r >= 1 && r < nW ? r - 1 : -1, round: r >= nW && r < nW + 2, ring: r >= nW + 2 ? r - nW - 2 : -1 });
    }));
    // wheel wells: a dark tunnel from the arch lip to the inner wall, and that wall
    kit.with({ surf: 'matte', part: 'body' }, () => kit.mirror(() => {
      for (let c = 0; c + 1 < this.cols.length; c++) {
        const a = this.cols[c], b = this.cols[c + 1];
        if (!a.arch || a.arch !== b.arch) continue;
        const p = a.pts[0], q = b.pts[0], xi = a.arch.xi, xm = a.arch.xm;
        // under a hood that is lower than the wheels the tunnel's roof slopes down towards the middle of the car
        const cap = (o) => Math.min(o[1], this.lid(xi, o[2]) - 0.05), yp = cap(p), yq = cap(q);
        if (yp < p[1] || yq < q[1]) {
          kit.quad([xm, p[1], p[2]], [xm, q[1], q[2]], q, p, WELL);
          kit.quad([xi, yp, p[2]], [xi, yq, q[2]], [xm, q[1], q[2]], [xm, p[1], p[2]], WELL);
        } else kit.quad([xi, p[1], p[2]], [xi, q[1], q[2]], q, p, WELL);
        kit.quad([xi, a.base, p[2]], [xi, b.base, q[2]], [xi, yq, q[2]], [xi, yp, p[2]], WELL);
      }
    }));
    if (!this.arches.length) {      // floor of a narrow body: its own outline
      const y = this._blend(this.s.y0, 0, 0) + 0.004, L = this.cols.map((c) => [Math.max(0, c.pts[0][0] - 0.004), c.pts[0][2]]);
      kit.with({ surf: 'matte', part: 'body' }, () => { for (let i = 0; i + 1 < L.length; i++) if (L[i][1] - L[i + 1][1] > 1e-4) kit.quad([L[i][0], y, L[i][1]], [-L[i][0], y, L[i][1]], [-L[i + 1][0], y, L[i + 1][1]], [L[i + 1][0], y, L[i + 1][1]], WELL); });
      return this;
    }
    // floor pan
    const [F, B] = this.arches, y = this._blend(this.s.y0, 0, 0) + 0.004, X = this.half(0) - 0.08;
    const zone = (z0, z1, x0, x1) => kit.quad([x0, y, z0], [-x0, y, z0], [-x1, y, z1], [x1, y, z1], WELL);
    kit.with({ surf: 'matte', part: 'body' }, () => {
      zone(Math.max(this.zf - 0.1, F.z + F.R + 0.02), F.z + F.R, X * 0.8, X); zone(F.z + F.R, F.z - F.R, F.xi, F.xi); zone(F.z - F.R, B.z + B.R, X, X);
      zone(B.z + B.R, B.z - B.R, B.xi, B.xi); zone(B.z - B.R, this.s.floorTail ? B.z - B.R - 0.02 : this.zr + 0.1, X, X * 0.8);      // floorTail: a big rear wheel close to the tail
    });
    return this;
  }

  /**
   * A panel lying in the lid (hood, trunk): nx x nz cells, a dark gap around it, thickness at its edge.
   * tag(cell { x, z, u, v }) -> { col, surf }, or null: a hole in the panel (an engine stands in it).
   */
  buildPanel(kit, h, { part = 'body', nx = 6, nz = 5, gap = 0.013, tag, thick = 0.02 }) {
    const P = Shape.panel(h), G = [];
    for (let j = 0; j <= nz; j++) {
      G[j] = [];
      for (let i = 0; i <= nx; i++) {
        const a = i / nx * 2 - 1, v = j / nz;
        const xe = a * lerp(h.w0, h.w1, v), z = lerp(P.z0(a * h.w0) + gap, P.z1(a * h.w1) - gap, v), x = a * (P.hw(z) - gap);
        G[j][i] = [x, this.lid(x, z), z];
      }
    }
    kit.with({ part }, () => {
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const q = [G[j][i], G[j + 1][i], G[j + 1][i + 1], G[j][i + 1]], m = mid(...q);
        const t = tag ? tag({ x: m[0], y: m[1], z: m[2], u: (i + 0.5) / nx * 2 - 1, v: (j + 0.5) / nz }) : { col: 'paint' };
        if (!t) { (h.holes ??= new Set()).add(j * 100 + i); continue; }
        kit.with({ surf: t.surf ?? 'paint' }, () => kit.quad(...q, t.col));
      }
      const edge = [], low = (p) => [p[0], p[1] - thick, p[2]];
      for (let i = 0; i <= nx; i++) edge.push(G[nz][i]);
      for (let j = nz - 1; j >= 0; j--) edge.push(G[j][nx]);
      for (let i = nx - 1; i >= 0; i--) edge.push(G[0][i]);
      for (let j = 1; j <= nz; j++) edge.push(G[j][0]);
      for (let i = 0; i + 1 < edge.length; i++) kit.quad(low(edge[i]), low(edge[i + 1]), edge[i + 1], edge[i], h.edge ?? 'paint');
    });
    h.grid = G;
    // the gap: a dark gutter hanging from the body's edge, its floor under the panel's rim
    const M = Math.max(4, nx / 2), O = [];
    for (let i = 0; i <= M; i++) { const x = h.w1 * i / M; O.push([x, P.z1(x)]); }
    for (let j = 1; j <= nz; j++) { const z = lerp(h.z1, h.z0, j / nz); O.push([P.hw(z), z]); }
    for (let i = M - 1; i >= 0; i--) { const x = h.w0 * i / M; O.push([x, P.z0(x)]); }
    kit.with({ surf: 'matte', part: 'body' }, () => kit.mirror(() => {
      for (let i = 0; i + 1 < O.length; i++) {
        const pt = ([x, z], k, dy) => { const X = x * (1 - k), Z = lerp(z, (h.z0 + h.z1) / 2, k * 0.6); return [X, this.lid(x, z) - dy, Z]; }, gd = h.gutter ?? 0.03;
        const a = O[i], b = O[i + 1];
        kit.quad(pt(a, 0, 0.001), pt(b, 0, 0.001), pt(b, 0, gd), pt(a, 0, gd), WELL);
        kit.quad(pt(a, 0, gd), pt(b, 0, gd), pt(b, 0.07, gd), pt(a, 0.07, gd), WELL);
      }
    }));
    return this;
  }

  /**
   * An open load bed in the lid instead of a boot lid. Its outline is spec.trunk (z0 rear, z1 front edge, w0 / w1 half
   * widths) with trunk.bed = height of the floor. Walls, ribbed floor and the boxes over the wheels.
   */
  buildBed(kit, { wall = role('paint', 0.72), liner = 0x3b4148, rib = 0x4d545c, floor = 0x434950, ribs = [0, 0.22, 0.44], ribW = 0.07 } = {}) {
    const T = this.s.trunk, y0 = T.bed, P = (this.trunkP ??= Shape.panel(T)), a = this.arches[1], IN = 0.012, CUT = 0.05;
    const x1 = a.xi - 0.022, top = a.cy + a.R + 0.022, zb = [a.z - a.R - 0.03, a.z + a.R + 0.03];      // box over the wheel
    const mid0 = (y) => Math.max(top > y0 ? top + 0.02 : 0, lerp(y0, y, 0.55));
    kit.with({ part: 'body', surf: 'plastic' }, () => kit.mirror(() => {
      const O = [];      // the opening's edge from the front centre round the side to the rear centre
      for (let i = 0; i <= 3; i++) { const x = T.w1 * i / 3; O.push([x, P.z1(x)]); }
      const box = top > y0, side = [lerp(T.z1, zb[1], 0.5), ...(box ? [zb[1], zb[1] - CUT, zb[0] + CUT, zb[0]] : [a.z]), lerp(zb[0], T.z0, 0.5), T.z0];
      for (const z of side) O.push([P.hw(z), z]);
      for (let i = 2; i >= 0; i--) { const x = T.w0 * i / 3; O.push([x, P.z0(x)]); }
      const edge = (z) => (z > zb[1] - 0.001 || z < zb[0] + 0.001 ? y0 : top - 0.004);      // down to the floor where the box begins, its ends are slanted
      const at = ([x, z], y) => [Math.max(0, x - (y < y0 + 0.01 ? IN : 0)), y, z];
      for (let i = 0; i + 1 < O.length; i++) {
        const p = O[i], q = O[i + 1], yp = this.lid(...p), yq = this.lid(...q), mp = mid0(yp), mq = mid0(yq);
        kit.with({ surf: 'paint' }, () => kit.quad([p[0], yp, p[1]], [q[0], yq, q[1]], [q[0], mq, q[1]], [p[0], mp, p[1]], wall));
        const over = box && p[1] < zb[1] + 0.001 && q[1] > zb[0] - 0.001 && p[0] > x1;      // over the wheel the wall ends on its box
        if (over) kit.quad([p[0], mp, p[1]], [q[0], mq, q[1]], [q[0], edge(q[1]), q[1]], [p[0], edge(p[1]), p[1]], liner);
        else kit.quad([p[0], mp, p[1]], [q[0], mq, q[1]], at(q, y0), at(p, y0), liner);
      }
      for (const [f, b, x] of box ? [[T.z1, zb[1], T.w1], [zb[1], zb[0], x1], [zb[0], T.z0, T.w0]] : [[T.z1, T.z0, T.w1]]) kit.quad([x, y0, f], [x, y0, b], [0, y0, b], [0, y0, f], floor);
      for (const x of ribs) {
        const l = Math.max(0, x - ribW / 2), h = x + ribW / 2, y = y0 + 0.012, [f, b] = [T.z1 - 0.03, T.z0 + 0.03];
        const f2 = h > x1 ? zb[1] + 0.02 : f;
        for (const [za, zc] of h > x1 ? [[f, f2]] : [[f, b]]) {
          kit.quad([h, y, za], [h, y, zc], [l, y, zc], [l, y, za], rib);
          kit.quad([h, y0, za], [h, y0, zc], [h, y, zc], [h, y, za], liner); if (l) kit.quad([l, y, za], [l, y, zc], [l, y0, zc], [l, y0, za], liner);
        }
      }
      if (top > y0) {
        const X = T.w1 + 0.01, c = CUT, q = (...v) => kit.quad(...v, liner), [r, f] = zb;
        const L = [[x1, y0], [x1, top - c], [x1 + c, top], [X, top]];      // inner side, cut edge, top
        for (let i = 0; i < 3; i++) q([L[i][0], L[i][1], r + c * (i > 0)], [L[i][0], L[i][1], f - c * (i > 0)], [L[i + 1][0], L[i + 1][1], f - c], [L[i + 1][0], L[i + 1][1], r + c]);
        for (const [z, d] of [[f, -1], [r, 1]]) {
          const v = [[X, y0, z], [x1, y0, z], [x1, top - c, z + d * c], [X, top - c, z + d * c * 0.6]], e = [[X, top - c, z + d * c * 0.6], [x1, top - c, z + d * c], [x1 + c, top, z + d * c], [X, top, z + d * c]];
          if (d < 0) { v.reverse(); e.reverse(); }
          q(...v); q(...e);
        }
      }
    }));
    return this;
  }

  /** A strip across the car between two edges A(a), B(a) -> [x, z], a in -1..1; A is the front one. */
  buildStrip(kit, A, B, { nx = 6, col = 'paint', surf = 'paint', part = 'body', dy = 0 } = {}) {
    kit.with({ part, surf }, () => {
      for (let i = 0; i < nx; i++) {
        const f = (F, k) => { const [x, z] = F(k / nx * 2 - 1); return [x, this.lid(x, z) + dy, z]; };
        kit.quad(f(B, i), f(A, i), f(A, i + 1), f(B, i + 1), col);
      }
    });
    return this;
  }
  /** Everything between the hood and the windshield (dark, the wipers live there) and behind the rear window. */
  buildCowl(kit, { col = 0x1d2126, rearCol = 'paint' } = {}) {
    const H = this.s.hood, T = this.s.trunk, cab = this.cabBase, side = (a) => (a < 0 ? -1 : 1);
    if (H) {
      const sf = this.cols.find((c) => c.cabS !== undefined).cabS;   // where the body's own edge reaches the cabin
      this.buildStrip(kit, (a) => [a * H.w0, this.hoodP.z0(a * H.w0)], (a) => { const q = cab.at(Math.abs(a) * sf); return [side(a) * Math.max(0, q.x - q.nx * 0.02), q.z - q.nz * 0.02]; }, { nx: 8, col, surf: 'plastic', dy: -0.006 });
    }
    if (T) {
      const sr = this.cols.filter((c) => c.cabS !== undefined).pop().cabS;
      this.buildStrip(kit, (a) => { const q = cab.at(1 - Math.abs(a) * (1 - sr)); return [side(a) * Math.max(0, q.x - q.nx * 0.02), q.z - q.nz * 0.02]; }, (a) => [a * T.w1, this.trunkP.z1(a * T.w1)], { nx: 8, col: rearCol });
    }
    return this;
  }

  /** The cabin. tag(cell) -> see emitGrid; cell: { name (column group it belongs to), i, j, r, x, y, z, roof }. */
  buildCabin(kit, tag) {
    const cols = this.cabCols, P = cols.map((c) => c.pts), nW = this.nCab;
    kit.mirror((sx) => emitGrid(kit, P, (c, r) => {
      const q = mid(P[c][r], P[c + 1][r], P[c + 1][r + 1], P[c][r + 1]);
      return tag({ c, r, sx, name: cols[c].name, i: cols[c].i, j: cols[c].j, x: q[0], y: q[1], z: q[2], roof: r >= nW + 1 ? r - nW - 1 : -1, round: r >= nW - 1 && r < nW + 1 });
    }));
    return this;
  }

  /** The low-poly solid drawn into the shadow map: hull, cabin and wheels, 2-3 cm inside the real surface. */
  shadowKit({ hull = 9, wheels = true } = {}) {
    const k = new Kit(), s = this.s, pick = (l, n) => Array.from({ length: n }, (_, i) => l[Math.round(i * (l.length - 1) / (n - 1))]);
    const solid = (rows) => {   // rows: rings of half outlines, bottom to top, closed left-right and capped
      k.mirror(() => { for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < rows[r].length; c++) k.quad(rows[r][c], rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c], 0); });
      const m = (p) => [-p[0], p[1], p[2]], T = rows[rows.length - 1], B = rows[0];
      for (let c = 0; c + 1 < T.length; c++) { k.quad(T[c], T[c + 1], m(T[c + 1]), m(T[c]), 0); k.quad(m(B[c]), m(B[c + 1]), B[c + 1], B[c], 0); }
    };
    const cols = pick(this.cols, hull), pull = (c, y, d) => { const p = c.at(y); return [Math.max(0, p[0] - c.nx * d), y, p[2] - c.nz * d]; };
    const low = this.arches.length ? Math.max(...this.arches.map((a) => a.cy)) : this._blend(s.y0, 0, 0) + 0.06;
    if (s.trunk?.bed) {      // open bed: the cab's hull, a floor behind it and thin walls, so the sun falls into the bed
      const T = s.trunk, zc = T.z1 + 0.02, yb = T.bed - 0.02, lo = Math.min(low, yb - 0.1), half = (y, list, end) => { const l = list.map((c) => pull(c, y(c), 0.045)); return end ? [...l, [0, l[l.length - 1][1], zc]] : [[0, l[0][1], zc], ...l]; };
      const F = pick(this.cols.filter((c) => c.z > zc), 7), B = pick(this.cols.filter((c) => c.z <= zc), 6), top = (c) => c.top - 0.03;
      solid([half(() => lo, F, true), half(top, F, true)]); solid([half(() => lo, B, false), half(() => yb, B, false)]);
      const yr = this.lid(T.w0, (T.z0 + T.z1) / 2) - 0.03, h = yr - yb + 0.02, out = this.half((T.z0 + T.z1) / 2) - 0.06, w = Math.max(0.02, out - T.w0);
      k.mirror(() => k.box(w, h, zc - this.zr - 0.05, 0, T.w0 + w / 2 + 0.005, yr - h / 2, (zc + this.zr + 0.05) / 2));
      k.box(out * 2, h, 0.03, 0, 0, yr - h / 2, (T.z0 + this.zr) / 2);
    } else if (s.open) {      // open car: hull before and behind the cockpit, its floor and thin doors, so the sun falls in
      const K = s.cabin.cols, zA = K[0].base[1], zB = K[K.length - 1].base[1], X = Math.min(...[zA, zB, 0].map((z) => this.half(z))), y = s.inside.floor - 0.01, t = 0.09, top = this.lid(X - 0.1, (zA + zB) / 2) - 0.03;
      const half = (h, list, end) => { const l = list.map((c) => pull(c, h(c), 0.045)); return end ? [...l, [0, l[l.length - 1][1], zA]] : [[0, l[0][1], zB], ...l]; };
      const F = pick(this.cols.filter((c) => c.z > zA), 7), B = pick(this.cols.filter((c) => c.z < zB), 7), up = (c) => c.top - 0.03;
      for (const [l, end] of [[F, true], [B, false]]) solid([half(() => low, l, end), half((c) => Math.max(low + 0.02, up(c)), l, end)]);
      k.box(X * 2 - 0.1, 0.04, zA - zB, 0, 0, y, (zA + zB) / 2);
      k.mirror(() => k.box(t, top - y, zA - zB + 0.04, 0, X - 0.045 - t / 2, (top + y) / 2, (zA + zB) / 2));
      const [sx, sy, sz] = s.inside.seat; k.mirror(() => k.box(0.3, 0.36, 0.08, 0, sx, sy + 0.18, sz - 0.22));
    } else solid([cols.map((c) => pull(c, low, 0.03)), cols.map((c) => pull(c, Math.max(low + 0.02, c.top - 0.03), 0.045))]);
    if (this.cabCols && !s.open) {
      const cc = [0, ...this.cabCols.map((c, i) => (c.j === 0 && i ? i : 0)).filter(Boolean)].map((i) => this.cabCols[i]), n = this.nCab - 1;
      const inn = (p, c, dy) => [Math.max(0, p[0] - c.t.nx * 0.03), p[1] + dy, p[2] - c.t.nz * 0.03];
      solid([cc.map((c) => inn(c.pts[0], c, -0.05)), cc.map((c) => inn(c.pts[n], c, 0.012))]);
    }
    s.shadow?.(k, this);      // what the type adds to the body itself (a living box)
    if (wheels) for (const sx of [1, -1]) for (const [z, r, w, x] of [[s.ax, s.rf ?? s.r, s.wrf ?? s.wr, s.wxf ?? s.wx], [s.axR, s.r, s.wr, s.wx]]) k.cyl(r - 0.012, r - 0.012, w - 0.03, 0, sx * x, r, z, 'x', 10);
    return k;
  }

  /** The inside of a door: its cells pushed inwards, plus the edges all round. Parts doorL / doorR get `X` parts that are
   *  only drawn while the door is open; the body gets the matching frame (frameL / frameR). */
  buildDoorInside(kit, { trim = 0x3a3f47, card = 0x8a5a3c, thick = 0.05 } = {}) {
    const cells = kit.doorCells ?? [];
    const key = (p) => p.map((v) => Math.round(v * 2000)).join();
    const edges = new Map();
    for (const c of cells) for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, k = [key(c.q[i]), key(c.q[j])].sort().join('|');
      if (k.split('|')[0] === k.split('|')[1]) continue;
      if (edges.has(k)) edges.set(k, null); else edges.set(k, [c.q[i], c.q[j], c.n[i], c.n[j]]);
    }
    const doorP = (sx) => (sx > 0 ? 'doorLX' : 'doorRX'), frameP = (sx) => (sx > 0 ? 'frameL' : 'frameR');
    kit.mirror((sx) => {
      kit.with({ part: doorP(sx), surf: 'plastic' }, () => {
        for (const c of cells) {
          const t = c.glass ? 0.012 : thick, q = c.q.map((p, i) => add(p, c.n[i], -t));
          kit.quad(q[3], q[2], q[1], q[0], c.glass ? 0x4b6673 : mid(...c.q)[1] > (this.s.belt ?? 1) ? trim : card);
        }
        for (const e of edges.values()) if (e) kit.quad(e[0], add(e[0], e[2], -thick), add(e[1], e[3], -thick), e[1], trim);
      });
      kit.with({ part: frameP(sx), surf: 'plastic' }, () => {
        for (const e of edges.values()) if (e) kit.quad(e[1], add(e[1], e[3], -0.075), add(e[0], e[2], -0.075), e[0], trim);
      });
    });
    return this;
  }
}
export { mid, add as offsetPoint, crossN, lerp3, Kit };
