// The way one can really walk (or drive) from the player to the guide's target, for its trail (guide-show.js).
//
// A grid of CELL metres over ctx.bounds holds how far each cell is from the nearest solid box. The search (A*) starts at the TARGET
// and runs towards the player, in slices of SLICE ms, so no frame pays more than that; the cells it has settled know their way to
// the target, so when the player steps off the trail inside them the new way costs nothing. The cells found are pulled taut like a
// string and get round corners. Things that stand still (parked and waiting cars) are gone round, moving ones are not.
//   const ways = createWays(ctx);
//   ways.seek(from, to, { mode: 'foot' | 'car' | 'truck', tail, skip, bounds })   tail: a last straight piece (into a bay), not tested
//   ways.step()             once a frame; true when a way has just been finished
//   ways.way                { n, x, z, s, yaw, length, partial }: partial = only the first REACH metres (then call again() on the way)
//   ways.again(from) -> bool   a new way from here without a search; false = seek() it
//   ways.state              'idle' | 'busy' | 'found' | 'none'          ways.stats   times for the check
import { LAYOUT, PAINT, TOWN } from '../config.js';

export const CELL = 0.4;
const FAR = 1.6, SLICE = 0.55, REACH = 34, PTS = 160;
/** r: how close to a solid it may come (m; on foot a hair under 0.42, what the middle of the pier keeps, as the grid's numbers are rounded); wide: closer than this costs more; keep: what the finished line must keep (its corners too). */
const MODES = {
  foot: { r: 0.419, wide: 0.75, keep: 0.34, corner: 1.0 },
  car: { r: 0.88, wide: 1.1, keep: 0.8, corner: 1.6 },
  truck: { r: 0.95, wide: 1.4, keep: 0.86, corner: 2.4 },
};
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const LAB = PAINT.decor.colourLab;             // the one door narrower than the grid likes (doors())
const now = () => performance.now();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const makeWay = () => ({ n: 0, x: new Float32Array(PTS), z: new Float32Array(PTS), s: new Float32Array(PTS), yaw: new Float32Array(PTS), length: 0, partial: false });

export function createWays(ctx) {
  // ---- the grid
  let W = 0, H = 0, N = 0, x0 = 0, z0 = 0, clear = null, road = null, edge = null, bounds = null;
  let boxI = -1, boxN = -1, boxV = -1;                       // filling: next box, and the state of ctx.obstacles it stands for
  let g, stamp, shut, from, dyn, dynStamp, busy;                   // per cell: cost, search id it is valid for, settled in search, neighbour nearer to the target, still things
  let id = 0;
  const heads = new Int32Array(256);
  let node = null, next = null, free = 0;
  const caps = [], work = [];                                // the still things of this search; bays with a car on them
  const stats = { searches: 0, slices: 0, worst: 0, last: 0, cells: 0, grid: 0 };

  function size() {
    const B = ctx.bounds; bounds = B;
    x0 = B.minX; z0 = B.minZ; W = Math.ceil((B.maxX - B.minX) / CELL) + 1; H = Math.ceil((B.maxZ - B.minZ) / CELL) + 1; N = W * H;
    clear = new Float32Array(N); road = null; g = new Int32Array(N); stamp = new Int32Array(N); shut = new Int32Array(N); from = new Int32Array(N);
    dyn = new Float32Array(N); dynStamp = new Int32Array(N); busy = new Int32Array(N); node = new Int32Array(N * 3); next = new Int32Array(N * 3);
    boxI = -1;
  }
  const stale = () => ctx.bounds !== bounds || boxN !== ctx.obstacles.length || boxV !== ctx.obstaclesVersion;
  /** Fill the grid, a few boxes at a time. true when it is up to date. */
  function fill(until) {
    if (ctx.bounds !== bounds) size();
    if (boxI < 0 || boxN !== ctx.obstacles.length || boxV !== ctx.obstaclesVersion) { clear.fill(FAR); boxI = 0; boxN = ctx.obstacles.length; boxV = ctx.obstaclesVersion; }
    while (boxI < boxN) {
      const b = ctx.obstacles[boxI++];
      const i0 = Math.max(0, Math.floor((b.minX - FAR - x0) / CELL)), i1 = Math.min(W - 1, Math.ceil((b.maxX + FAR - x0) / CELL)), j0 = Math.max(0, Math.floor((b.minZ - FAR - z0) / CELL)), j1 = Math.min(H - 1, Math.ceil((b.maxZ + FAR - z0) / CELL));
      for (let j = j0; j <= j1; j++) {
        const z = z0 + j * CELL, dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0;
        for (let i = i0, k = j * W + i0; i <= i1; i++, k++) {
          const x = x0 + i * CELL, dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0, d = dx === 0 ? dz : dz === 0 ? dx : Math.sqrt(dx * dx + dz * dz);
          if (d < clear[k]) clear[k] = d;
        }
      }
      if ((boxI & 7) === 0 && now() > until) { if (boxI === boxN) doors(); return false; }
      if (boxI === boxN) doors();
    }
    return true;
  }
  /** Doors that open by themselves for the player, and are narrower than the grid likes: a free line through the middle. */
  function doors() {
    const D = LAB, j = Math.round((D.doorZ - z0) / CELL);
    if (D.minX < x0 || j < 0 || j >= H) return;                     // (the town is not open yet)
    for (let i = Math.ceil((D.minX - 1 - x0) / CELL); i <= (D.minX + 0.9 - x0) / CELL; i++) { const k = j * W + i; clear[k] = Math.max(clear[k], 0.43); }      // (just enough, so nobody cuts the corner)
  }
  /** What a car drives on: 0 grass and pavements (dear), 1 paved, 2 to 5 a one-way street towards +x, -x, +z, -z. */
  function paved() {
    road = new Uint8Array(N);
    const put = (a, b, c, d, v) => { for (let j = Math.max(0, Math.ceil((c - z0) / CELL)); j <= Math.min(H - 1, Math.floor((d - z0) / CELL)); j++) for (let i = Math.max(0, Math.ceil((a - x0) / CELL)); i <= Math.min(W - 1, Math.floor((b - x0) / CELL)); i++) road[j * W + i] = v; };
    for (const a of [...Object.values(TOWN.alleys), TOWN.towApron, LAYOUT.forecourt, { minX: 12.3, maxX: 14.7, minZ: 1.8, maxZ: 12 }, { minX: -13.2, maxX: -10.8, minZ: 4, maxZ: 12 }]) put(a.minX, a.maxX, a.minZ, a.maxZ, 1);      // (the last two: in and out of the lot)
    for (const k in TOWN.roads) { const r = TOWN.roads[k], h = r.halfWidth; if (r.axis === 'x') put(r.from, r.to, r.z - h, r.z + h, r.dir > 0 ? 2 : 3); else put(r.x - h, r.x + h, r.from, r.to, r.dir > 0 ? 4 : 5); }
    // the strip along a kerb: one drives in the lane, not in the gutter (where a lot or an alley joins there is no kerb)
    edge = new Uint8Array(N);
    for (let k = 0; k < N; k++) if (road[k] > 1) { const o = road[k] < 4 ? W : 1; for (const e of [-2 * o, -o, o, 2 * o]) if (road[k + e] === 0) edge[k] = 1; }
  }

  const capDist = (c, x, z) => {
    const sx = c.bx - c.ax, sz = c.bz - c.az, l = sx * sx + sz * sz || 1e-6, t = clamp(((x - c.ax) * sx + (z - c.az) * sz) / l, 0, 1);
    return Math.hypot(x - c.ax - sx * t, z - c.az - sz * t) - c.r;
  };
  /** Distance from (x, z) to the nearest solid thing. */
  function gap(x, z) {
    const u = clamp((x - x0) / CELL, 0, W - 1.001), v = clamp((z - z0) / CELL, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * W + i;
    return (at(k) * (1 - a) + at(k + 1) * a) * (1 - b) + (at(k + W) * (1 - a) + at(k + W + 1) * a) * b;
  }
  const at = (k) => (dynStamp[k] === id && dyn[k] < clear[k] ? dyn[k] : clear[k]);
  /** The same, measured and not read from the grid: for the first and last metre, where one may stand tight beside something. */
  const close = [];
  function near(p, more) {
    if (!more) close.length = 0;
    for (const b of ctx.obstacles) if (p.x > b.minX - 3.2 && p.x < b.maxX + 3.2 && p.z > b.minZ - 3.2 && p.z < b.maxZ + 3.2 && !close.includes(b)) close.push(b);
  }
  function real(x, z) {
    let d = FAR;
    for (const b of close) { const dx = x < b.minX ? b.minX - x : x > b.maxX ? x - b.maxX : 0, dz = z < b.minZ ? b.minZ - z : z > b.maxZ ? z - b.maxZ : 0, e = dx === 0 ? dz : dz === 0 ? dx : Math.sqrt(dx * dx + dz * dz); if (e < d) d = e; }
    for (const c of caps) { const e = capDist(c, x, z); if (e < d) d = e; }
    if (Math.abs(z - LAB.doorZ) < 0.3 && Math.abs(x - LAB.minX) < 1.1) d = Math.max(d, 0.43);        // (the door that slides open)
    return d;
  }
  /** Can a person squeeze straight from a to b? */
  const TIGHT = 0.26;
  function fits(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12), lim = Math.min(TIGHT, real(ax, az) - 0.02);
    for (let i = 1; i <= n; i++) if (real(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n) < lim) return false;
    return true;
  }
  const cellOf = (x, z) => clamp(Math.round((z - z0) / CELL), 0, H - 1) * W + clamp(Math.round((x - x0) / CELL), 0, W - 1);

  // ---- the search
  let M = MODES.foot, mode = 'foot', area = null, goal = -1, start = -1, f0 = 0, count = 0, phase = 'idle', spent = 0;
  const A = { x: 0, z: 0 }, B = { x: 0, z: 0 }, T = { x: 0, z: 0, on: false };
  let skip = null;
  const inside = (k) => { const x = x0 + (k % W) * CELL, z = z0 + ((k / W) | 0) * CELL; return x >= area.minX + M.r && x <= area.maxX - M.r && z >= area.minZ + M.r && z <= area.maxZ - M.r; };
  const open = (k) => at(k) >= M.r && inside(k);

  /** The things that stand still, as distances on the grid. */
  function stamps() {
    caps.length = 0;
    for (const c of ctx.capsules) {
      const o = c.owner;
      if (o === skip || !o || Math.abs(o.speed || 0) > 0.1 || o.mode === 'reversing') continue;
      caps.push(c);
    }
    if (mode === 'car' && ctx.carObstacles[0]) { const b = ctx.carObstacles[0], z = (b.minZ + b.maxZ) / 2, r = (b.maxZ - b.minZ) / 2; caps.push({ ax: b.minX + r, az: z, bx: b.maxX, bz: z, r }); }      // the patio: owners stand there
    for (const c of caps) {
      const m = c.r + 1.2, i0 = Math.max(0, Math.floor((Math.min(c.ax, c.bx) - m - x0) / CELL)), i1 = Math.min(W - 1, Math.ceil((Math.max(c.ax, c.bx) + m - x0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(c.az, c.bz) - m - z0) / CELL)), j1 = Math.min(H - 1, Math.ceil((Math.max(c.az, c.bz) + m - z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i, d = capDist(c, x0 + i * CELL, z0 + j * CELL); if (dynStamp[k] !== id) { dynStamp[k] = id; dyn[k] = FAR; } if (d < dyn[k]) dyn[k] = d; }
    }
  }
  /** A bay with a car on it is a work place: one goes round it, and through it only when it is where one is going. */
  function works() {
    work.length = 0;
    for (const f of ctx.facilityList) for (const b of f.bays.list) {
      if (!b?.car || b.car === skip) continue;
      const w = { x0: b.x - 1.6, x1: b.x + 1.6, z0: b.z - 2.95, z1: b.z + 1.75 }, has = (p) => p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1;
      if (has(A) || has(B)) continue;
      work.push(w);
      for (let j = Math.max(0, Math.ceil((w.z0 - z0) / CELL)); j <= Math.min(H - 1, (w.z1 - z0) / CELL); j++) for (let i = Math.max(0, Math.ceil((w.x0 - x0) / CELL)); i <= Math.min(W - 1, (w.x1 - x0) / CELL); i++) busy[j * W + i] = id;
    }
  }
  const inWork = (x, z) => { for (let i = 0; i < work.length; i++) { const w = work[i]; if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) return true; } return false; };
  /** The nearest open cell within 2.8 m, one that can be reached in a straight line before any other. */
  function snap(p) {
    const c = cellOf(p.x, p.z);
    if (open(c)) return c;
    near(p);
    const ci = c % W, cj = (c / W) | 0; let best = -1, bd = 1e4;
    for (let j = Math.max(0, cj - 7); j <= Math.min(H - 1, cj + 7); j++) for (let i = Math.max(0, ci - 7); i <= Math.min(W - 1, ci + 7); i++) {
      const dx = x0 + i * CELL - p.x, dz = z0 + j * CELL - p.z, d = dx * dx + dz * dz;
      if (d > 7.84 || d >= bd || !open(j * W + i)) continue;
      const e = fits(p.x, p.z, x0 + i * CELL, z0 + j * CELL) ? d : d + 100;
      if (e < bd) { bd = e; best = j * W + i; }
    }
    return best;
  }
  /** The player stands where the grid is too coarse (between a shelf and a wall): the way out on a grid of 12 cm to the first cell that is `ok`.
   *  -> that cell or -1; the way is in ex, ez (outN points, without the one they stand on and without the cell). */
  const FINE = 0.12, FN = 53, fine = new Int16Array(FN * FN), line2 = new Int16Array(FN * FN), ex = new Float32Array(48), ez = new Float32Array(48); let outN = 0;
  function escape(p, ok) {
    outN = 0; const c = cellOf(p.x, p.z);
    if (ok(c) && fits(p.x, p.z, x0 + (c % W) * CELL, z0 + ((c / W) | 0) * CELL)) return c;
    const mid = FN >> 1, lim = Math.min(0.33, real(p.x, p.z) - 0.02); let head = 0, tail = 1;
    fine.fill(-1); line2[0] = mid * FN + mid; fine[line2[0]] = line2[0];
    while (head < tail) {
      const k = line2[head++], i = k % FN, j = (k / FN) | 0, x = p.x + (i - mid) * FINE, z = p.z + (j - mid) * FINE, m = cellOf(x, z), mx = x0 + (m % W) * CELL, mz = z0 + ((m / W) | 0) * CELL;
      if (ok(m) && fits(x, z, mx, mz)) {
        let n = 0; for (let q = k; fine[q] !== q; q = fine[q]) n++;
        const each = Math.max(1, Math.ceil(n / 40)); outN = Math.floor(n / each);
        for (let q = k, a = n; a > 0; a--, q = fine[q]) if (a % each === 0 && a / each <= outN) { ex[a / each - 1] = p.x + ((q % FN) - mid) * FINE; ez[a / each - 1] = p.z + (((q / FN) | 0) - mid) * FINE; }
        return m;
      }
      for (let d = 0; d < 4; d++) {
        const a = i + DX[d], b = j + DZ[d], q = b * FN + a;
        if (a < 0 || b < 0 || a >= FN || b >= FN || fine[q] >= 0 || real(p.x + (a - mid) * FINE, p.z + (b - mid) * FINE) < lim) continue;
        fine[q] = k; line2[tail++] = q;
      }
    }
    return -1;
  }
  const settled = (k) => shut[k] === id;
  const guess = (k) => { const dx = Math.abs((k % W) - (goal % W)), dz = Math.abs(((k / W) | 0) - ((goal / W) | 0)); return dx > dz ? 10 * dx + 4 * dz : 10 * dz + 4 * dx; };
  function push(k, f) { if (free >= node.length) return; const b = f & 255; node[free] = k; next[free] = heads[b]; heads[b] = free++; count++; }

  function begin() {
    id++; heads.fill(-1); free = 0; count = 0;
    stamps(); works();
    if (mode === 'truck' && !road) paved();
    start = snap(B);                    // it runs from the target (start) to the player (goal)
    near(A); goal = escape(A, open);
    if (goal < 0 || start < 0) return false;
    g[start] = 0; stamp[start] = id; from[start] = start; f0 = guess(start); push(start, f0);
    return true;
  }
  /** true when the player's cell is settled; false: out of time (phase stays) or nothing left (phase 'none'). */
  function run(until) {
    let n = 0;
    while (count > 0) {
      let e = heads[f0 & 255];
      while (e < 0) { f0++; e = heads[f0 & 255]; }
      heads[f0 & 255] = next[e]; count--;
      const k = node[e];
      if (shut[k] === id) continue;
      shut[k] = id; stats.cells++;
      if (k === goal) return true;
      const i = k % W, j = (k / W) | 0, gk = g[k];
      for (let d = 0; d < 8; d++) {
        const a = i + DX[d], b = j + DZ[d];
        if (a < 0 || b < 0 || a >= W || b >= H) continue;
        const m = b * W + a;
        if (shut[m] === id) continue;
        const c = at(m);
        if (c < M.r || !inside(m)) continue;
        let cost = d < 4 ? 10 : 14;
        if (c < M.wide) cost = (cost * 3) >> 1;
        if (busy[m] === id) cost *= 2;
        else if (mode === 'truck') {                                   // one drives from m to k: against a one-way street is dearest
          const v = road[m];
          if (v === 0) cost *= 3; else if (edge[m]) cost = (cost * 7) >> 2;
          if (v > 1 && (v === 2 ? DX[d] : v === 3 ? -DX[d] : v === 4 ? DZ[d] : -DZ[d]) > 0) cost *= 3;
        }
        const ng = gk + cost;
        if (stamp[m] === id && g[m] <= ng) continue;
        stamp[m] = id; g[m] = ng; from[m] = k; push(m, ng + guess(m));
      }
      if ((++n & 31) === 0 && now() > until) return false;
    }
    // all that can be reached is settled and the player's cell is not: they stand in a pocket of the grid. By the fine way out of it, then
    near(A); const k = escape(A, settled);
    if (k >= 0) { goal = k; return true; }
    phase = 'none';
    return false;
  }

  // ---- from cells to a line
  const px = new Float32Array(Math.ceil(REACH / CELL) + 60), pz = new Float32Array(px.length), qx = new Float32Array(48), qz = new Float32Array(48);
  /** Is the straight line free? Near its two ends of the whole way it may be tighter: one stands at a wall, a mat lies at a shelf. */
  function sees(ax, az, bx, bz, endA, endB) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.2), ka = cellOf(ax, az), kb = cellOf(bx, bz), street = mode === 'truck' && road[ka] && road[kb], mid = street && !edge[ka] && !edge[kb];      // no short cut over the grass or along the kerb
    for (let i = 1; i < n; i++) {
      const t = i / n, d = t * l, tight = (endA && d < 0.7) || (endB && l - d < 0.7);
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if ((tight ? real(x, z) < TIGHT : gap(x, z) < M.r - 0.03) || (street && !road[cellOf(x, z)]) || (mid && edge[cellOf(x, z)]) || (work.length && inWork(x, z) && !(inWork(ax, az) && inWork(bx, bz)))) return false;
    }
    return true;
  }
  const ways = [makeWay(), makeWay()]; let turn = 0;
  function add(w, x, z, yaw) {
    if (w.n >= PTS) return;
    const i = w.n++;
    w.x[i] = x; w.z[i] = z; w.s[i] = i ? w.s[i - 1] + Math.hypot(x - w.x[i - 1], z - w.z[i - 1]) : 0;
    if (i) { let d = (yaw - w.yaw[i - 1]) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; yaw = w.yaw[i - 1] + d; }
    w.yaw[i] = yaw; w.length = w.s[i];
  }
  function line(p) {
    // the cells, from the player's on
    let n = 0, k = cellOf(p.x, p.z);
    near(p); near(B, true);
    k = escape(p, settled); if (k < 0) return null;
    px[0] = p.x; pz[0] = p.z; n = 1;
    for (let e = 0; e < outN; e++) { px[n] = ex[e]; pz[n++] = ez[e]; }
    const out = n;                                               // up to here (and one further) it is measured, not read from the grid
    if (out > 1) { px[n] = x0 + (k % W) * CELL; pz[n++] = z0 + ((k / W) | 0) * CELL; }
    let len = 0;
    while (k !== start && len < REACH && n < px.length - 1) { k = from[k]; px[n] = x0 + (k % W) * CELL; pz[n] = z0 + ((k / W) | 0) * CELL; if (Math.abs(px[n] - LAB.minX) < 0.9 && Math.abs(pz[n] - LAB.doorZ) < 0.25) pz[n] = LAB.doorZ; len += Math.hypot(px[n] - px[n - 1], pz[n] - pz[n - 1]); n++; }
    const whole = k === start;
    if (whole) {      // the target itself, not the middle of its cell
      if (gap(B.x, B.z) > 0.3) { if (n > 1 && Math.hypot(px[n - 1] - B.x, pz[n - 1] - B.z) < CELL * 1.5) n--; px[n] = B.x; pz[n++] = B.z; }
    }
    // pull it taut
    let q = 1, i = 0, tightQ = 1; qx[0] = px[0]; qz[0] = pz[0];
    while (out > 1 && i < out && q < 40) { let j = out; while (j > i + 1 && !fits(px[i], pz[i], px[j], pz[j])) j--; i = j; qx[q] = px[i]; qz[q++] = pz[i]; tightQ = q; }
    const from0 = i;
    while (i < n - 1 && q < 40) {
      let lo = i + 1, hi = Math.min(n - 1, i + 40), step = 2;
      while (lo < hi) {                                              // as far as one can see: big steps first, then the last one exactly
        const j = Math.min(hi, lo + step);
        if (sees(px[i], pz[i], px[j], pz[j], i === from0, j === n - 1 && whole)) { lo = j; step *= 2; } else { hi = j - 1; step = 1; if (hi <= lo) break; }
      }
      i = lo; qx[q] = px[i]; qz[q++] = pz[i];
    }
    if (whole && T.on) { qx[q] = T.x; qz[q++] = T.z; }
    // drop corners that are none
    let m = 1;
    for (let c = 1; c < q; c++) {
      if (c < q - 1) { const a = Math.atan2(qx[c] - qx[m - 1], qz[c] - qz[m - 1]), b = Math.atan2(qx[c + 1] - qx[c], qz[c + 1] - qz[c]); if (Math.abs(Math.sin(a - b)) < 0.02 && Math.cos(a - b) > 0) continue; }
      if (Math.hypot(qx[c] - qx[m - 1], qz[c] - qz[m - 1]) < 0.05) continue;
      qx[m] = qx[c]; qz[m++] = qz[c];
    }
    if (m < 2) { if (!whole) return null; qx[1] = qx[0]; qz[1] = qz[0] + 0.01; m = 2; }          // they stand on the target already: a way of no length, not "no way"
    // round the corners
    const w = ways[turn ^= 1]; w.n = 0; w.length = 0; w.partial = !whole;
    let ax = qx[0], az = qz[0]; add(w, ax, az, Math.atan2(qx[1] - ax, qz[1] - az));
    for (let c = 1; c < m - 1; c++) {
      const bx = qx[c], bz = qz[c], l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(qx[c + 1] - bx, qz[c + 1] - bz), ux = (ax - bx) / l1, uz = (az - bz) / l1, vx = (qx[c + 1] - bx) / l2, vz = (qz[c + 1] - bz) / l2;
      let r = Math.min(M.corner, l1 * 0.95, l2 * 0.5);
      for (let t = 0; t < 4; t++) {        // a corner may not cut into what it goes round
        const mx = bx + (ux + vx) * r * 0.25, mz = bz + (uz + vz) * r * 0.25;
        if ((c <= tightQ && l1 < 3) || (c === m - 2 && l2 < 1.2) ? real(mx, mz) >= TIGHT : gap(mx, mz) >= M.keep) break;
        r *= 0.55;
      }
      const y1 = Math.atan2(-ux, -uz); let dy = Math.atan2(vx, vz) - y1; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const steps = clamp(Math.ceil(Math.abs(dy) * 5), 2, 9);
      for (let t = 0; t <= steps; t++) {
        const u = t / steps, a = (1 - u) * (1 - u) * r, b = u * u * r, X = bx + ux * a + vx * b, Z = bz + uz * a + vz * b;
        const tx = -ux * (1 - u) + vx * u, tz = -uz * (1 - u) + vz * u;
        add(w, X, Z, Math.atan2(tx, tz));
      }
      ax = bx + vx * r; az = bz + vz * r;
    }
    add(w, qx[m - 1], qz[m - 1], Math.atan2(qx[m - 1] - ax, qz[m - 1] - az));
    return w;
  }

  const sys = {
    way: null, stats, gap, get cell() { return CELL; }, get grid() { return { W, H }; },
    get state() { return phase === 'idle' || phase === 'none' || phase === 'found' ? phase : 'busy'; },
    seek(p, to, opts = {}) {
      A.x = p.x; A.z = p.z; B.x = to.x; B.z = to.z; T.on = !!opts.tail; if (T.on) { T.x = opts.tail.x; T.z = opts.tail.z; }
      mode = opts.mode || 'foot'; M = MODES[mode]; skip = opts.skip || null; area = opts.bounds || ctx.bounds;
      phase = 'grid'; spent = 0; stats.searches++;
    },
    step() {
      if (phase !== 'grid' && phase !== 'run' && phase !== 'line') return false;
      const t0 = now(), until = t0 + SLICE; let got = false;
      if (phase === 'grid') { if (fill(until)) phase = begin() ? 'run' : 'none'; }
      else if (phase === 'run') { if (run(until)) phase = 'line'; }
      else { sys.way = line(A); phase = sys.way ? 'found' : 'none'; got = !!sys.way; }
      const t = now() - t0; spent += t; stats.slices++; stats.worst = Math.max(stats.worst, t);
      if (phase === 'found' || phase === 'none') stats.last = spent;
      return got;
    },
    again(p) {
      if (phase !== 'found' || stale()) return false;
      const k = cellOf(p.x, p.z);
      if (shut[k] !== id) return false;
      A.x = p.x; A.z = p.z;
      const w = line(p); if (w) sys.way = w;
      return !!w;
    },
    drop() { phase = 'idle'; sys.way = null; },
  };
  return sys;
}

/** Where (x, z) is on a way: writes { s, off } into out. `hint` = its last segment, so a long way costs nothing. */
export function onWay(way, x, z, out) {
  let best = 1e9, bs = 0, bi = 0;
  const lo = Math.max(0, (out.i | 0) - 4), hi = Math.min(way.n - 2, (out.i | 0) + 14);
  for (let i = lo; i <= hi; i++) {
    const ax = way.x[i], az = way.z[i], sx = way.x[i + 1] - ax, sz = way.z[i + 1] - az, l = sx * sx + sz * sz || 1e-6, t = clamp(((x - ax) * sx + (z - az) * sz) / l, 0, 1), dx = x - ax - sx * t, dz = z - az - sz * t, d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; bs = way.s[i] + Math.sqrt(l) * t; }
  }
  out.s = bs; out.off = Math.sqrt(best); out.i = bi;
  return out;
}
