// The ordinary traffic of the town (TOWN.md 4.10): who drives where, and when. How they drive is traffic.js, buses and the others with something to do at the
// kerb are in street-stops.js. Rules:
//   - only what is in the picture or within TRAFFIC.activeRadius exists. They come from where nobody looks (or out of a tunnel) and are gone when nobody looks;
//   - lanes and turns as painted: only the inner lane of a street turns into an avenue; both avenues give way;
//   - it is the player's town: before a test drive, a star's tour or a tow the street thins out (limit()), and it never costs anybody anything.
//   ctx.streets   { list, limit(), send(kind, { line, plan, at }) -> TrafficCar | null, calm(id, n | null) = at most n cars while something runs (time trial), lines, fill() }
// Debug: __game.streets() -> what is on the road, __game.streets('bus') sends one now.
import { TOWN, TRAFFIC, TRAFFIC_TYPES } from '../config.js';
import { districtOpen, townOpen } from '../core/state.js';
import { events } from '../core/events.js';
import * as M from '../models/index.js';
import { registerSystem } from './registry.js';
import { warmLook } from './warmup.js';
import { rand } from './util.js';

const T = TRAFFIC, R = TOWN.roads, X0 = TOWN.edge.westX, X1 = TOWN.edge.eastX, [H0, H1] = R.harbor.lanes, [M0, M1] = R.main.lanes, E = R.east.lanes[0], W = R.west.lanes[0], p = (x, z) => ({ x, z });
/** Ways through the town, in at one tunnel and out at another. weight: how often; main: needs Main Street. */
const LINES = [
  { id: 'quay', weight: 3, pts: [p(X0, H0), p(X1, H0)] },
  { id: 'quayOuter', weight: 2.4, pts: [p(X0, H1), p(X1, H1)] },
  { id: 'main', weight: 2, main: true, pts: [p(X1, M0), p(X0, M0)] },
  { id: 'mainOuter', weight: 2.4, main: true, pts: [p(X1, M1), p(X0, M1)] },
  { id: 'up', weight: 2, main: true, pts: [p(X0, H0), p(E, H0), p(E, M0), p(X0, M0)] },
  { id: 'down', weight: 2, main: true, pts: [p(X1, M0), p(W, M0), p(W, H0), p(X1, H0)] },
];
const WIDE_LINE = 0.92;                                                 // m from the middle of the street: buses and rubbish trucks (1.8 m) have a line of their own, 0.08 m from the kerb
for (const id of ['quayOuter', 'mainOuter']) { const l = LINES.find((q) => q.id === id), z = id === 'mainOuter' ? R.main.z - WIDE_LINE : R.harbor.z + WIDE_LINE; LINES.push({ id: id + 'Wide', weight: l.weight, main: l.main, wide: true, pts: l.pts.map((q) => p(q.x, z)) }); }
const ONE = new Set(['bus', 'police', 'icecream', 'garbage']);          // never two of them at once
const WIDE = new Set(['bus', 'garbage']);                               // they keep to the outer lane and do not turn into the avenues

registerSystem('streets', (ctx) => {
  const list = [], calms = new Map(), lines = LINES.map((l) => ({ ...l, rail: null })), tr = ctx.traffic; let t = 0, lookT = 0, open = false, last = '', soon = null, warmT = false, gone = false;
  const railOf = (l) => (l.rail ||= tr.line(l.pts)), seen = (q, m = 4) => ctx.near(q, m), far = (q) => Math.hypot(q.x - me().x, q.z - me().z), me = () => (ctx.player.vehicle || ctx.player.car || ctx.player).pos;

  /** At most so many. A test drive has the street to itself, already while its car waits on the lot; a tow and a star's tour meet few. */
  function limit() {
    let n = districtOpen('main') ? T.max : T.maxBeforeMain; const c = ctx.specials?.current, pl = ctx.player;
    if (pl.car?.ownWay || c?.id === 'drive') n = Math.min(n, T.drive); else if (c?.id === 'star') n = Math.min(n, T.star);
    if (pl.vehicle?.id === 'tow' && (ctx.rescue?.calls.length || ctx.project?.haul)) n = Math.min(n, T.tow);
    for (const k of calms.values()) n = Math.min(n, k);
    return n;
  }

  /** Where on this line a car can start: just before the picture, else somewhere near; null = there is no such place now. */
  function start(l, half) {
    const r = railOf(l), n = r.length, V = ctx.player.vehicle, fast = V && Math.abs(V.speed || 0) > 3.5; let a = -1, b = -1, k = 0, d = 1e9;
    for (let i = 0; i < n; i += 4) { const q = r[i]; if (seen(q)) { if (a < 0) a = i; b = i; } const e = far(q); if (e < d) { d = e; k = i; } }
    if (d > T.activeRadius) return null; let s;
    if (a >= 0) {
      s = r[a].s - half - rand(1, 8);
      // (whoever drives sees somebody ahead now and then: the ones behind never catch up)
      if (fast && Math.random() < 0.6) { const q = r[Math.min(n - 1, b + 4)]; if (!seen(q) && far(q) < T.activeRadius - 14) s = q.s + rand(4, 14); }
      if (s < half + 0.1) { if (a < 8) return null; s = half + 0.1; }
    } else s = r[k].s - rand(-6, 26);
    s = Math.max(half + 0.1, Math.min(r[n - 1].s - 12, s)); const q = r[Math.min(n - 1, Math.round((s / r[n - 1].s) * (n - 1)))]; return seen(q, 3 + half) || !room(q, half) ? null : s;
  }
  /** The same for somebody who stops at `to` metres: far enough before it, not farther than need be. */
  function before(l, half, to) { const r = railOf(l), len = r[r.length - 1].s; for (let s = to - 15 - half - rand(0, 4), i = 0; i < 14 && s > half + 0.1; i++, s -= 3) { const q = r[Math.round((s / len) * (r.length - 1))]; if (!seen(q, 3 + half) && room(q, half)) return s; } return null; }
  /** Nobody there, nobody close behind who would have to brake. */
  function room(q, half) { for (const c of ctx.capsules) { const x = (c.ax + c.bx) / 2 - q.x, z = (c.az + c.bz) / 2 - q.z; if (x * x + z * z < (half + 9.5) ** 2) return false; } for (const c of tr.cars) if (!c.gone && Math.hypot(c.pos.x - q.x, c.pos.z - q.z) < half + 9.5) return false; for (const c of ctx.allCars) if (c.mode !== 'gone' && Math.abs(c.pos.z - q.z) < 1.2) { const d = (c.pos.x - q.x) * (q.z > 0 ? 1 : -1); if (d > -13 && d < half + 6) return false; } return true; }

  function kindNow() {
    let sum = 0; const l = Object.keys(TRAFFIC_TYPES).filter((k) => !(k === 'bus' && ctx.stops) && !(ONE.has(k) && list.some((c) => c.kind === k)) && !(k === last && k !== 'car')); for (const k of l) sum += TRAFFIC_TYPES[k].weight; let n = Math.random() * sum; for (const k of l) if ((n -= TRAFFIC_TYPES[k].weight) <= 0) return k; return 'car';
  }
  function lineFor(kind) {
    const l = lines.filter((q) => (!q.main || districtOpen('main')) && WIDE.has(kind) === !!q.wide); let sum = 0; const w = l.map((q) => { const r = railOf(q); let v = 0.25; for (let i = 0; i < r.length; i += 12) if (seen(r[i], 0)) { v = 1; break; } sum += v * q.weight; return v * q.weight; });
    let n = Math.random() * sum; for (let i = 0; i < l.length; i++) if ((n -= w[i]) <= 0) return l[i]; return l[0];
  }
  /** One more car. at: metres along the line instead of a place nobody sees. plan(line, s) -> legs for somebody who has something to do on the way, to(line) -> metres where they stop. */
  function send(kind = kindNow(), { line = null, at = null, plan = null, to = null, look } = {}) {
    if (ONE.has(kind) && list.some((c) => c.kind === kind && !c.gone)) return null;      // (there is only one of it: two would share one body)
    const l = line ? lines.find((q) => q.id === line) : lineFor(kind), size = TRAFFIC_TYPES[kind].size, r = railOf(l), s = at ?? (to ? before(l, size[1] / 2, to(r)) : start(l, size[1] / 2)); if (s === null) return null;
    const legs = plan ? plan(r, s) : [{ line: r, from: s, out: true }]; if (!legs) return null;
    const c = tr.drive({ kind, look, street: true, legs, speed: (T.speeds[kind] || T.speed) * rand(0.92, 1.06), onStop: (q, i) => q.plan?.stop?.(i), onGone: () => {} }); c.speed = c.cruise * 0.9; c.wheelSpeed = c.speed; c.lineId = l.id; c.plan = null; list.push(c); last = kind; return c;
  }
  const alive = (c) => !c.gone;
  function tidy(n) {
    for (const c of list) {
      if (!c.gone && Math.abs(c.pos.x) > 64 + c.half && c.blockT > 6) { c.leave(); continue; }      // (somebody stands in the tunnel's mouth)
      if (c.gone || seen(c.pos, 3 + c.half)) continue; const d = far(c.pos);
      if (d > T.activeRadius + 6 || (list.length > n && !c.keep) || c.blockT > 14 || c.stay > 45) c.leave();
    }
    for (let i = list.length - 1; i >= 0; i--) if (!alive(list[i])) list.splice(i, 1);
  }
  /** Who comes next, and his car's look: its shape is worked out before he comes (warmup.js). once: also those of whom there is only one. */
  function pick(once = true) { let kind = kindNow(); if (!once) for (let i = 0; i < 8 && ONE.has(kind); i++) kind = kindNow(); return { kind, look: kind === 'car' ? M.randomCarLook({ vip: false }) : undefined, ready: false }; }
  /** One car somewhere in the middle of its way, where nobody looks; null = no such place this time. */
  function place(kind, look) { const l = lineFor(kind), r = railOf(l), s = start(l, 1.6); if (s === null) return null; const q = rand(0.2, 0.9), a = Math.max(2, s - q * 30), at = r[Math.min(r.length - 1, Math.round((a / r[r.length - 1].s) * (r.length - 1)))]; if (!seen(at, 5) && far(at) < T.activeRadius && room(at, 1.6)) return send(kind, { line: l.id, at: a, look }); return null; }
  /** The streets as they are in the middle of a day, wherever nobody looks: one car after the other. */
  function fill(n = Math.min(4, limit())) {
    for (let i = 0; i < n; i++) { const q = pick(false); let tries = 5; ctx.opening.add(() => { if (gone || list.length >= Math.min(n, limit())) return true; if (!q.ready) { q.ready = warmLook(q.kind, q.look); return false; } return !!place(q.kind, q.look) || --tries <= 0; }); }
  }

  const sys = {
    list, lines, limit, send, fill, stops: null,
    calm(id, n) { if (n === null || n === undefined) calms.delete(id); else calms.set(id, n); },
    update(dt) {
      if (!townOpen()) return;
      if (!open) { open = true; t = rand(0.5, 1.5); if (!opened) fill(); }
      const n = limit(); if ((lookT -= dt) <= 0) { lookT = 0.3; tidy(n); }
      if (!ctx.opening.busy && (warmT = !warmT)) { soon ||= pick(); soon.ready ||= warmLook(soon.kind, soon.look); }
      if ((t -= dt) <= 0) { if (list.length >= n) t = 1; else if (!soon?.ready) t = 0.1; else { t = send(soon.kind, { look: soon.look }) ? T.spawnEvery * rand(0.7, 1.3) : 0.6; soon = null; } }
    },
    dispose() { gone = true; off(); for (const c of list) c.remove(); list.length = 0; },
  };
  // the town opens: the first car is on the road at once
  let opened = false; const off = events.on('town:opened', () => { opened = true; open = true; send('taxi', { line: 'quay' }) || send('car', { line: 'quayOuter' }); t = 2; });
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.streets = (kind, o) => { if (kind) { const c = send(kind, o); return c && c.id; } return list.map((c) => [c.kind, c.lineId, +c.pos.x.toFixed(1), +c.pos.z.toFixed(1), +c.speed.toFixed(1), +c.blockT.toFixed(1)]); }; });
  return sys;
}, { after: 'traffic' });
