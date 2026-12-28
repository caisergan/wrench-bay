// Gulls at the harbour (GULLS in config.town.js, TOWN.md 4.10). Up to eight, only while the quay is in or near the picture. They sit on rail, posts, piles and a few roofs, look about, step
// aside for a passer-by; somebody who comes close or runs, a car going fast or a horn sends them up, one after the other, against the wind of the day. They circle over the water, glide
// more than they flap, and come down on a place that is free and quiet. While fish are in the fisherman's bucket one likes the pile beside it. The model is a puppet (models/critters.js).
// ctx.gulls: list, wind (where it blows to), scare(pos, radius), follow(object3d) -> { stop() } one that sails along behind something (a ferry), state()
import * as THREE from 'three';
import * as M from '../models/index.js';
import { FISHING, GULLS as C } from '../config.js';
import { state, townOpen } from '../core/state.js';
import { camTarget } from '../core/engine.js';
import { registerSystem } from './registry.js';
import { angleDiff, clamp, damp, rand } from './util.js';

const S = C.scare, P = C.perches, TWO = Math.PI * 2, UP = 1.7, WATER = FISHING.water ? { x: 2.3, z: 27.5, r: 5 } : null;
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/** Air above everything that stands at (x, z). */
function floorAt(x, z) { let y = 0.9; for (const [a, b, r, h] of C.tall) if (h + 0.6 > y && Math.hypot(x - a, z - b) < r + 0.5) y = h + 0.6; return y; }
/** A bend from a (speed va) to b (speed vb) in T seconds: place at u 0..1. */
function bend(o, c, u) {
  const { a, va, b, vb, T } = c, u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = (u3 - 2 * u2 + u) * T, h2 = 3 * u2 - 2 * u3, h3 = (u3 - u2) * T;
  return o.set(a.x * h0 + va.x * h1 + b.x * h2 + vb.x * h3, a.y * h0 + va.y * h1 + b.y * h2 + vb.y * h3, a.z * h0 + va.z * h1 + b.z * h2 + vb.z * h3);
}
/** Nothing in the way: above whatever stands there; beside its own perch `at` as high as the distance allows. */
function free(c, at) { for (let i = 1; i < 14; i++) { bend(_q, c, i / 14); const d = Math.hypot(_q.x - at.x, _q.z - at.z), f = floorAt(_q.x, _q.z); if (_q.y < f && !(d < 3 && _q.y > at.y - 0.05 + Math.max(0, d - 0.5) * 0.3 && (d < 1.4 || _q.y > f - 0.7))) return false; } return true; }

/** ... and none of the others sits beside the way. */
const past = (c, g, list) => { for (let i = 1; i < 27; i++) { bend(_q, c, i / 28); for (const o of list) if (o !== g && o.perch >= 0 && Math.hypot(P[o.perch].x + o.side - _q.x, P[o.perch].y - _q.y, P[o.perch].z - _q.z) < 0.62) return false; } return true; };

registerSystem('gulls', (ctx) => {
  const pl = ctx.player, day = new Date(), wind = ((day.getFullYear() * 372 + day.getMonth() * 31 + day.getDate()) * 2.39996) % TWO;      // the same all day; the yaw it blows towards
  const against = wind + Math.PI, group = new THREE.Group(), list = []; let on = false, turn = 0, tick = 0, fished = 0; ctx.root.add(group);
  const taken = (i) => list.some((g) => g.perch === i), seen = (x, m = 0) => Math.abs(x - camTarget.x) < C.view + m;
  const vec = (yaw, v, up, o = new THREE.Vector3()) => o.set(Math.sin(yaw) * v, up, Math.cos(yaw) * v);

  function add() { const m = M.createSeagull(); group.add(m.group); const g = { m, pos: m.group.position, n: list.length, state: 'sit', perch: -1, t: 0, yaw: 0, vel: new THREE.Vector3(), roll: 0, flap: 0, flapT: 0, side: 0, fright: 0, stay: 0, curve: null, tail: null }; list.push(g); return g; }
  /** Sits down on perch i at once (nobody sees it). */
  function settle(g, i) { const p = P[i]; Object.assign(g, { state: 'sit', perch: i, t: 0, stay: rand(...C.sit), fright: 0, side: 0, curve: null, flap: 0, yaw: rest(p) }); g.pos.set(p.x, p.y, p.z); }
  /** They like the wind in their face; on a rail they look out to sea or into the street. */
  const rest = (p) => (p.slide ? (Math.cos(against) > 0 ? 0 : Math.PI) + rand(-0.4, 0.4) : against + rand(-0.6, 0.6));
  function near(i, r) {               // somebody within r metres of perch i
    const p = P[i]; if (pl.mode !== 'hidden' && Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < r) return true; for (const o of ctx.crowd?.list || []) if (o !== pl && o.pos && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < Math.min(r, 1.1)) return true; return false;
  }
  function places(from, to) { const l = []; for (let i = 0; i < P.length; i++) { const d = Math.abs(P[i].x - camTarget.x); if (d >= from && d < to && !taken(i) && i !== C.bucket && !near(i, 2.6)) l.push(i); } for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; }
  /** The quay comes into the picture: they are there already, not on every place. */
  function begin() { for (const g of list) if (!g.tail) { g.perch = -1; g.state = 'off'; } const l = places(0, C.view + 7); l.length = Math.min(l.length, C.max, Math.ceil(l.length * 0.65)); let k = 0; for (const g of list) if (g.state === 'off' && k < l.length) settle(g, l[k++]); while (k < l.length && list.length < C.max) settle(add(), l[k++]); for (const g of list) g.m.group.visible = g.state !== 'off'; }
  /** Who sits far behind is there again before him, outside the picture. */
  function tend() {
    const l = places(C.view + 1.5, C.view + 9); for (const g of list) if (l.length && !g.tail && (g.state === 'off' || (g.state === 'sit' && !seen(g.pos.x, 10)))) { settle(g, l.pop()); g.m.group.visible = true; }
    while (l.length && list.length < C.max && list.filter((g) => seen(g.pos.x, 9)).length < 6) settle(add(), l.pop());
  }

  // ---- up and away
  function rise(g, from = null, call = false) {
    let best = null; for (let i = 0; i < 16; i++) {
      const yaw = (i / 16) * TWO, away = from ? Math.cos(yaw - Math.atan2(g.pos.x - from.x, g.pos.z - from.z)) : 0, worth = Math.cos(yaw - against) + 0.7 * away + (Math.cos(yaw) > 0 ? 0.25 : 0); if (best && worth <= best.worth) continue;
      const a = g.pos.clone(), c = { a, va: vec(yaw, 1.3, 2.4), b: vec(yaw, 6.2, 3.5).add(a), vb: vec(yaw, C.speed, 0.9), T: UP }; if (free(c, a) && past(c, g, list)) best = { worth, yaw, c };
    }
    if (!best) { g.fright = 0.6; return; } g.state = 'up'; g.t = 0; g.curve = best.c; g.dir = best.yaw; g.turnTo = angleDiff(g.yaw, best.yaw); g.yaw0 = g.yaw; if (call) ctx.sfxAt('gull', g.pos);
  }
  function fright(g, from, wait) { if (g.state !== 'sit' && g.state !== 'hop') return; if (!g.fright) { g.fright = wait; g.from = { x: from.x, z: from.z }; } }
  /** Something at pos: everybody within r goes up, the nearest first, and some of their neighbours after them. */
  function scare(pos, r) { for (const g of list) { const d = Math.hypot(g.pos.x - pos.x, g.pos.z - pos.z); if (d < r) fright(g, pos, 0.06 + d * 0.07 + rand(0, 0.3)); else if (d < r + S.flock && Math.random() < 0.5) fright(g, pos, 0.5 + d * 0.06 + rand(0, 0.6)); } }

  // ---- in the air
  function cruise(g, x) { g.state = 'air'; g.t = 0; g.left = rand(...C.air); g.home = { x: clamp(x, -47, 46), z: rand(21.5, 23), r: rand(5, 7.5), way: Math.random() < 0.5 ? 1 : -1 }; g.high = C.high[0] + (C.high[1] - C.high[0]) * (g.n / C.max); g.flapT = rand(0.3, 1); }
  function steer(g, yaw, high, dt, speed = C.speed) {
    const d = angleDiff(g.yaw, yaw), w = clamp(d * 1.8, -1.25, 1.25); g.rate = (g.rate || 0) + (w - (g.rate || 0)) * damp(3.5, dt); g.yaw += g.rate * dt; const ahead = Math.max(floorAt(g.pos.x, g.pos.z), floorAt(g.pos.x + Math.sin(g.yaw) * 2.5, g.pos.z + Math.cos(g.yaw) * 2.5)), vy = clamp((Math.max(high, ahead + 0.2) - g.pos.y) * 0.9, -1.3, 2.4);
    g.vel.y += (vy - g.vel.y) * damp(3, dt); g.vel.x = Math.sin(g.yaw) * speed; g.vel.z = Math.cos(g.yaw) * speed; g.pos.addScaledVector(g.vel, dt);
    if ((g.flapT -= dt) <= 0) { g.beats = !g.beats; g.flapT = g.beats ? rand(0.7, 1.2) : rand(1.8, 3.6); }      // a few beats, then a long glide
    g.flap += ((g.beats || g.vel.y > 0.5 ? 0.62 + 0.3 * clamp(g.vel.y, 0, 1) : 0) - g.flap) * damp(5, dt); g.roll += (-g.rate * 0.42 - g.roll) * damp(4, dt); g.m.fly(dt, { flap: g.flap, rate: 2.7, pitch: -clamp(g.vel.y, -1, 1.5) * 0.14, roll: g.roll });
  }
  function round(g, dt) {
    const h = g.home, busy = ctx.fishing?.busy; let hx = h.x; if (busy && WATER && Math.abs(hx - WATER.x) < 12.5) hx = hx < WATER.x ? WATER.x - 12.5 : WATER.x + 12.5;      // nobody disturbs the fish
    const dx = g.pos.x - hx, dz = g.pos.z - h.z, d = Math.hypot(dx, dz) || 1, k = clamp((d - h.r) * 0.32, -1, 1.6), tx = (dz / d) * h.way - (dx / d) * k, tz = -(dx / d) * h.way - (dz / d) * k; let yaw = Math.atan2(tx, tz);
    if (busy && WATER && Math.hypot(g.pos.x - WATER.x, g.pos.z - WATER.z) < WATER.r + 3) yaw = Math.atan2(g.pos.x - WATER.x, Math.min(-0.2, g.pos.z - WATER.z)); if (Math.abs(g.pos.x) > 56) yaw = g.pos.x > 0 ? -1.57 : 1.57;      // (cliffs behind it)
    let sep = 0; for (const o of list) if (o !== g && o.state !== 'sit' && o.state !== 'off' && Math.hypot(o.pos.x - g.pos.x, o.pos.z - g.pos.z) < 5.5 && Math.abs(o.pos.y - g.pos.y) < 1.2) sep = o.n < g.n ? 1.3 : -0.5;      // one above the other
    steer(g, yaw, g.high + sep + 0.1 * Math.sin(g.t * 0.7 + g.n), dt);
  }
  /** A free, quiet place it can glide to from here, against the wind if that goes; null = go on circling. */
  function choose(g) {
    let best = null; const fish = wanted() && !taken(C.bucket);
    for (let i = 0; i < P.length; i++) {
      const p = P[i], d = Math.hypot(p.x - g.pos.x, p.z - g.pos.z); if (d < 5 || d > 17 || taken(i) || near(i, i === C.bucket ? 1.95 : 3)) continue; const off = Math.abs(angleDiff(g.yaw, Math.atan2(p.x - g.pos.x, p.z - g.pos.z))); if (off > Math.min(1.9, 1.1 + 0.08 * Math.max(0, g.t - g.left))) continue; if (i === C.bucket && !wanted()) continue;
      const worth = (fish && i === C.bucket ? 6 : 0) - off - 0.05 * d - (seen(p.x) ? 0 : 0.5) + rand(0, 0.8) - (list.some((o) => o.perch >= 0 && Math.hypot(P[o.perch].x - p.x, P[o.perch].z - p.z) < 1.2) ? 3 : 0); if (best && worth <= best.worth) continue;
      for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) { const yaw = against + a, c = { a: g.pos.clone(), va: g.vel.clone(), b: new THREE.Vector3(p.x, p.y, p.z), vb: vec(yaw, 1.5, -0.5), T: clamp(d / 3.9, 1.9, 4.2) }; if (Math.abs(angleDiff(g.yaw, yaw)) < 2.2 && free(c, p) && past(c, g, list)) { best = { worth, i, c, yaw }; break; } }
    }
    return best;
  }
  const wanted = () => state.fish.bucket.length > 0 && ctx.fishing?.bucketAt === 'rest';
  /** Along the bend: where, which way, how steep. */
  function along(g, dt, o) { const c = g.curve, u = clamp(g.t / c.T, 0, 1); bend(_a, c, u); bend(_b, c, Math.min(1, u + 0.02)); _p.copy(_b).sub(_a).multiplyScalar(1 / (0.02 * c.T)); if (u < 0.98) g.vel.copy(_p); g.pos.copy(_a); const go = Math.atan2(g.vel.x, g.vel.z), w = angleDiff(g.yaw, go); if (Math.hypot(g.vel.x, g.vel.z) > 0.4) { g.yaw += w * damp(o.turn, dt); g.roll += (clamp(-w * 1.6, -0.6, 0.6) - g.roll) * damp(4, dt); } return u; }

  const STATE = {
    sit(g, dt) {
      const p = P[g.perch]; if (g.fright > 0 && (g.fright -= dt) <= 0) { g.fright = 0; rise(g, g.from, Math.random() < 0.6); return; } if ((g.stay -= dt) < 0) { g.stay = rand(6, 14); if (seen(g.pos.x, 4)) { rise(g); return; } }
      const bucket = g.perch === C.bucket && wanted(), at = bucket ? FISHING.bucket : pl.pos, d = Math.hypot(at.x - g.pos.x, at.z - g.pos.z); void p; g.m.sit(dt, g.fright > 0 && g.fright < 0.2 ? 1 - g.fright / 0.2 : 0, d < 5.5 ? angleDiff(g.yaw, Math.atan2(at.x - g.pos.x, at.z - g.pos.z)) : null);
    },
    hop(g, dt) { const k = clamp(g.t / 0.32, 0, 1), p = P[g.perch]; g.pos.x = g.hop0 + (p.x + g.side - g.hop0) * k; g.pos.y = p.y + 0.5 * k * (1 - k); g.m.fly(dt, { flap: 0.5, rate: 5, fold: Math.abs(1 - 2 * k) ** 2, legs: 0 }); if (k >= 1) { g.pos.y = p.y; g.state = 'sit'; } },
    up(g, dt) {
      if (g.t < 0.16) { g.m.sit(dt, g.t / 0.16); g.yaw = g.yaw0 + g.turnTo * 0.5 * smooth(g.t / 0.16); return; } const k = g.t - 0.16, was = g.t; g.t = k; const u = along(g, 0, { turn: 0 }); g.t = was; if (k > 0.7) g.perch = -1;      // (free for others once it is well away)
      g.yaw = g.yaw0 + g.turnTo * (0.5 + 0.5 * smooth(k / 0.4)); g.roll *= 1 - damp(4, dt); g.flap = 1;
      g.m.fly(dt, { flap: smooth(k / 0.15), rate: 4.6 - 1.4 * u, pitch: -0.55 + 0.4 * u, fold: 1 - smooth(k / 0.22), legs: smooth((k - 0.3) / 0.5) }); if (u >= 1) { g.yaw = Math.atan2(g.vel.x, g.vel.z); g.rate = 0; cruise(g, g.pos.x); }
    },
    air(g, dt) { round(g, dt); if (g.t > g.left && (g.look = (g.look || 0) - dt) <= 0) { g.look = 0.25; const b = choose(g); if (b) { g.state = 'down'; g.t = 0; g.perch = b.i; g.curve = b.c; } } },
    down(g, dt) {
      const u = along(g, dt, { turn: 9 }); if (u < 0.75 && (g.look -= dt) <= 0) { g.look = 0.2; if (near(g.perch, g.perch === C.bucket ? 1.9 : 2.2)) { g.perch = -1; const x = g.pos.x; cruise(g, x); g.left = 3; g.rate = 0; return; } }      // somebody stands there now: once more round
      const flare = smooth((u - 0.72) / 0.28); g.flap += ((u > 0.72 ? 0.85 : 0) - g.flap) * damp(7, dt); g.roll *= 1 - damp(3, dt) * flare; g.m.fly(dt, { flap: g.flap * (1 - smooth((u - 0.95) / 0.05)), rate: 4, pitch: 0.05 - 0.6 * flare * (1 - smooth((u - 0.92) / 0.08)), roll: g.roll, fold: smooth((u - 0.93) / 0.07), legs: 1 - smooth((u - 0.5) / 0.3) });
      if (u >= 1) { const p = P[g.perch]; g.pos.set(p.x, p.y, p.z); g.state = 'sit'; g.t = 0; g.roll = 0; g.side = 0; g.stay = rand(...C.sit); g.fright = 0; }
    },
    /** Behind and above something that sails or drives. */
    tail(g, dt) { const o = g.tail; o.object.getWorldPosition(_p); o.v.x += ((_p.x - o.at.x) / dt - o.v.x) * damp(2, dt); o.v.z += ((_p.z - o.at.z) / dt - o.v.z) * damp(2, dt); o.at.copy(_p); const v = Math.hypot(o.v.x, o.v.z), a = v > 0.3 ? Math.atan2(o.v.x, o.v.z) : g.yaw, x = _p.x - Math.sin(a) * o.back + 1.6 * Math.sin(g.t * 0.5), z = _p.z - Math.cos(a) * o.back + 1.2 * Math.cos(g.t * 0.37), dx = x - g.pos.x, dz = z - g.pos.z, d = Math.hypot(dx, dz), on = dx * Math.sin(a) + dz * Math.cos(a), off = dx * Math.cos(a) - dz * Math.sin(a);
      if (d > 9) steer(g, Math.atan2(dx, dz), _p.y + o.up, dt, 8); else steer(g, a + clamp(off * 0.35, -0.9, 0.9), _p.y + o.up, dt, clamp(v + on * 0.8, 0.5 * v, 9)); },      // (it hangs in the wind of the ship: slower than one could fly otherwise)
  };

  /** One of them a frame: does anything frighten it? */
  function watch(g) {
    if (g.state !== 'sit' || g.fright) return; const p = g.pos, d = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z), bold = g.perch === C.bucket ? 0.15 : 0;
    if (pl.onFoot && d < (pl.speed > 2.6 ? S.run : S.foot) - bold) { scare(pl.pos, pl.speed > 2.6 ? S.run + 0.2 : S.foot + 0.2); return; }
    for (const l of [ctx.vehicles?.list, ctx.traffic?.cars, ctx.allCars]) for (const c of l || []) if (Math.abs(c.speed || 0) > S.fast && !c.gone && c.mode !== 'gone' && Math.abs(c.pos.x - p.x) < S.car && Math.abs(c.pos.z - p.z) < S.car) { scare(c.pos, S.car + 0.3); return; }
    for (const o of ctx.crowd?.list || []) { if (o === pl || !o.pos) continue; const e = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (e < S.walker) { scare(o.pos, S.walker + 0.1); return; } if (e < 1.25 && P[g.perch].slide && g.t > 2.5) { g.state = 'hop'; g.t = 0; g.hop0 = p.x; g.side = clamp(g.side + Math.sign(p.x - o.pos.x || 1) * 0.28, -P[g.perch].slide, P[g.perch].slide); return; } }
  }

  // a horn: whoever sits near it goes up
  const loud = ctx.sfxAt; ctx.sfxAt = (name, pos, ...more) => { if (on && pos && (name === 'honk' || name === 'horn')) scare(pos, S.honk); return loud(name, pos, ...more); };

  return {
    list, wind, scare, get on() { return on; },
    follow(object, { back = 4.5, up = 4.2 } = {}) {
      let g = list.find((o) => o.state === 'air') || list.find((o) => o.state === 'sit') || (list.length < C.max ? add() : list[0]); if (g.state === 'off' || g.state === 'sit' || !g.state) { object.getWorldPosition(g.pos); g.pos.y += up; g.pos.z += back; } g.perch = -1; g.state = 'tail'; g.t = 0; g.rate = 0; g.m.group.visible = true; g.tail = { object, back, up, at: object.getWorldPosition(new THREE.Vector3()), v: { x: 0, z: 0 } };
      return { gull: g, stop() { if (!g?.tail) return; g.tail = null; cruise(g, g.pos.x); g = null; } };
    },
    state: () => ({ on, wind: +wind.toFixed(2), gulls: list.map((g) => `${g.state}${g.perch >= 0 ? ' ' + g.perch : ''} ${g.pos.x.toFixed(1)},${g.pos.y.toFixed(1)},${g.pos.z.toFixed(1)}`) }),
    update(dt) {
      if (!ctx.game.started || !(dt > 0) || !townOpen()) return; const is = camTarget.z > 3.5; if (is !== on) { on = is; group.visible = on || list.some((g) => g.tail); if (on) begin(); else for (const g of list) if (!g.tail) g.m.group.visible = false; }
      if (!on && !list.some((g) => g.tail)) return; dt = Math.min(dt, 0.05);
      if (on) { if ((tick -= dt) <= 0) { tick = 0.5; tend(); fished = ctx.fishing?.busy && wanted() ? fished + 0.5 : 0; if (fished > 5 && !taken(C.bucket)) { fished = -8; const g = list.find((o) => o.state === 'sit' && Math.abs(o.pos.x) < 16); if (g) rise(g); } } if (list.length) watch(list[turn = (turn + 1) % list.length]); }
      for (const g of list) { if (g.state === 'off' || (!on && !g.tail)) continue; g.t += dt; STATE[g.state](g, dt); g.m.group.rotation.y = g.yaw; }
    },
    dispose() { for (const g of list) g.m.dispose(); group.removeFromParent(); if (ctx.sfxAt !== loud) ctx.sfxAt = loud; },
  };
});
