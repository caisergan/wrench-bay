// A way through town for a car, round everything solid (crates in the alleys, fences, buildings): A* on a grid of half metres.
//   findWay(ctx, from, to) -> [{ x, z }] corners from the first step to `to`, or null
//   roomFor(ctx, x, z, r) -> is there nothing solid within r metres?        corridor(ctx, x, z, yaw, len, half) -> is this strip free?
// Streets, alleys and the lots are cheap, grass and pavements dear, and against a one-way street dearer still. The map is made once and
// kept until something solid comes or goes: about 10 ms, so only for rare moments (somebody fetches a car), never every frame.
import { TOWN, LAYOUT } from '../config.js';

const S = 0.5, B = TOWN.bounds, W = Math.ceil((B.maxX - B.minX) / S), H = Math.ceil((B.maxZ - B.minZ) / S), R = 0.9;
const R4 = TOWN.roads, AL = TOWN.alleys, F = LAYOUT.forecourt;
const band = (r) => (r.axis === 'x' ? { minX: B.minX, maxX: B.maxX, minZ: r.z - r.halfWidth, maxZ: r.z + r.halfWidth } : { minX: r.x - r.halfWidth, maxX: r.x + r.halfWidth, minZ: r.from, maxZ: r.to });
const STREETS = Object.values(R4).map((r) => ({ ...band(r), axis: r.axis, dir: r.dir })), ONEWAY = [...STREETS, { minX: -9, maxX: 12, minZ: LAYOUT.exitLaneZ - 1.3, maxZ: LAYOUT.exitLaneZ + 1.3, axis: 'x', dir: 1 }];      // (the garage's exit lane goes east as well)
const PAVED = [AL.west, AL.east, AL.back, TOWN.towApron, F, { minX: 12.3, maxX: 14.7, minZ: 1.8, maxZ: 12 }, { minX: -13.2, maxX: -10.8, minZ: 4, maxZ: 12 }, { minX: B.minX, maxX: B.maxX, minZ: -18.9, maxZ: -18.9 }];
const inside = (b, x, z, m = 0) => x > b.minX - m && x < b.maxX + m && z > b.minZ - m && z < b.maxZ + m;

const maps = new WeakMap();
function mapOf(ctx) {
  const key = ctx.obstacles.length + ':' + ctx.obstaclesVersion;
  let m = maps.get(ctx);
  if (m?.key === key) return m;
  const cost = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = B.minX + (i + 0.5) * S, z = B.minZ + (j + 0.5) * S;
    cost[j * W + i] = STREETS.some((b) => inside(b, x, z)) || PAVED.some((b) => inside(b, x, z)) ? 1 : 5;
  }
  const lay = (b, r, f) => {
    const i0 = Math.max(0, Math.floor((b.minX - r - B.minX) / S)), i1 = Math.min(W - 1, Math.ceil((b.maxX + r - B.minX) / S)), j0 = Math.max(0, Math.floor((b.minZ - r - B.minZ) / S)), j1 = Math.min(H - 1, Math.ceil((b.maxZ + r - B.minZ) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = B.minX + (i + 0.5) * S, z = B.minZ + (j + 0.5) * S, dx = x - Math.max(b.minX, Math.min(b.maxX, x)), dz = z - Math.max(b.minZ, Math.min(b.maxZ, z));
      if (dx * dx + dz * dz < r * r) f(j * W + i);
    }
  };
  const solid = [...ctx.obstacles, { ...LAYOUT.lounge, maxX: LAYOUT.lounge.maxX + 2 }, { minX: LAYOUT.queueSlots[3].x - 1.6, maxX: LAYOUT.queueSlots[0].x + 1.5, minZ: LAYOUT.queueLaneZ - 0.75, maxZ: LAYOUT.queueLaneZ + 0.75 }];      // (cars wait in the lane)
  for (const b of solid) lay(b, R + 0.55, (k) => { if (cost[k] > 0) cost[k] += 0.8; });                         // not too close
  for (const b of solid) lay(b, R, (k) => { cost[k] = 0; });
  m = { key, cost }; maps.set(ctx, m);
  return m;
}
const cell = (p) => [Math.max(0, Math.min(W - 1, Math.floor((p.x - B.minX) / S))), Math.max(0, Math.min(H - 1, Math.floor((p.z - B.minZ) / S)))];
/** The nearest free cell (a car may stand closer to a wall than the map likes). */
function free(cost, [i, j]) {
  for (let r = 0; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H && cost[y * W + x] > 0) return y * W + x; }
  return -1;
}
/** Going against a one-way street costs four times as much. */
function against(k, dx, dz) {
  const x = B.minX + ((k % W) + 0.5) * S, z = B.minZ + (Math.floor(k / W) + 0.5) * S;
  for (const b of ONEWAY) if (inside(b, x, z)) { const v = (b.axis === 'x' ? dx : dz) * b.dir; if (v < 0) return 4; if (v > 0) return 1; }
  return 1;
}

export function findWay(ctx, from, to) {
  const { cost } = mapOf(ctx), start = free(cost, cell(from)), goal = free(cost, cell(to));
  if (start < 0 || goal < 0) return null;
  const g = new Float32Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), shut = new Uint8Array(W * H), heap = [], gi = goal % W, gj = Math.floor(goal / W);
  const push = (k, f) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= f) break; heap[i] = heap[p]; i = p; } heap[i] = [f, k]; };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top[1]; };
  g[start] = 0; push(start, 0);
  while (heap.length) {
    const k = pop(); if (shut[k]) continue; shut[k] = 1; if (k === goal) break;
    const i = k % W, j = Math.floor(k / W);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const n = y * W + x; if (shut[n] || !(cost[n] > 0) || (a && b && !(cost[j * W + x] > 0 && cost[y * W + i] > 0))) continue;
      const c = g[k] + Math.hypot(a, b) * cost[n] * against(n, a, b); if (c < g[n]) { g[n] = c; prev[n] = k; push(n, c + Math.hypot(gi - x, gj - y)); }
    }
  }
  if (prev[goal] < 0 && goal !== start) return null;
  const pt = (k) => ({ x: B.minX + ((k % W) + 0.5) * S, z: B.minZ + (Math.floor(k / W) + 0.5) * S }), line = []; for (let k = goal; k >= 0; k = prev[k]) line.unshift(k);
  // only the corners: straight on as long as the straight line is as cheap as the way itself
  const sum = (a, b) => { const p = pt(a), q = pt(b), d = Math.hypot(q.x - p.x, q.z - p.z), n = Math.ceil(d / 0.25); let s = 0; for (let i = 1; i <= n; i++) { const [u, v] = cell({ x: p.x + (q.x - p.x) * i / n, z: p.z + (q.z - p.z) * i / n }), c = cost[v * W + u]; if (!(c > 0)) return Infinity; s += c * against(v * W + u, q.x - p.x, q.z - p.z) * d / n; } return s; };
  const out = []; let i = 0;
  while (i < line.length - 1) { let j = Math.min(line.length - 1, i + 90); while (j > i + 1 && sum(line[i], line[j]) > (g[line[j]] - g[line[i]]) * S * 1.02 + 0.05) j -= j - i > 12 ? 3 : 1; out.push(pt(line[j])); i = j; }
  out.pop(); out.push({ x: to.x, z: to.z });
  return out;
}

export function roomFor(ctx, x, z, r) {
  for (const b of ctx.obstacles) { const dx = x - Math.max(b.minX, Math.min(b.maxX, x)), dz = z - Math.max(b.minZ, Math.min(b.maxZ, z)); if (dx * dx + dz * dz < r * r) return false; }
  return true;
}
/** A strip through (x, z) along yaw, `len` metres to both ends, `half` to both sides (yaw along an axis). */
export function corridor(ctx, x, z, yaw, len, half) {
  const s = Math.abs(Math.sin(yaw)), c = Math.abs(Math.cos(yaw)), hx = s * len + c * half, hz = c * len + s * half;
  return !ctx.obstacles.some((b) => b.maxX > x - hx && b.minX < x + hx && b.maxZ > z - hz && b.minZ < z + hz);
}
