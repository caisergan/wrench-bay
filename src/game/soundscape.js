// The sounds that go on: running engines, repairs, steps and the air of the garage. Also tells src/audio what a one-shot is about
// (which part landed, which car honks, how far a pad is paid), read from the world, so no call site has to say it.
// Rule: every loop here has a visible cause and ends with it.
import * as THREE from 'three';
import { LAYOUT as L } from '../config.js';
import { TOWN } from '../config.town.js';
import { state } from '../core/state.js';
import { audio } from '../audio/index.js';
import { kindOf, CRANK } from '../audio/sounds.js';
import { registerSystem } from './registry.js';

const ENGINES = 4, WORKS = 3;                         // most at once
const DRIVES = new Set(['arriving', 'valet', 'driven', 'reversing', 'toPickup', 'waitOwner', 'exiting', 'auto', 'parking']);
const RESTS = new Set(['queued', 'boarding', 'snap', 'lift', 'ready', 'gone', 'parked']);
const WORK = new Set(['tire', 'oil', 'battery', 'engine', 'paint']);
const GEARS = [3.7, 9];                               // m/s at the end of each gear of a toy gearbox
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const inBox = (p, b, m = 0) => p.x > b.minX - m && p.x < b.maxX + m && p.z > b.minZ - m && p.z < b.maxZ + m;

/** What the player walks on. The garage, its forecourt and the pavements are concrete; roads and alleys asphalt; the rest dull. */
function ground(p) {
  if (inBox(p, L.walls) || inBox(p, L.forecourt)) return ['concrete', 0];
  for (const k in TOWN.roads) { const r = TOWN.roads[k], d = Math.abs((r.axis === 'x' ? p.z - r.z : p.x - r.x)); if (d < r.halfWidth) return ['asphalt', 0]; if (d < r.halfWidth + TOWN.sidewalkWidth) return ['concrete', -2]; }
  for (const k in TOWN.alleys) if (inBox(p, TOWN.alleys[k])) return ['asphalt', 0];
  return ['asphalt', -4];
}

registerSystem('soundscape', (ctx) => {
  const v = new THREE.Vector3(), cars = new Map(), works = new Map(), known = new WeakSet(), grown = new WeakMap(), foot = { L: { min: 9, up: false }, R: { min: 9, up: false } };
  let clock = 0, at = null, halls = null, steps = 0;
  const pan = (p) => { const c = ctx.player.pos; return clamp((p.x - c.x) / 24, -1, 1) * 0.6; };
  const carAt = (p) => ctx.allCars.find((c) => c.pos === p) || ctx.vehicles.list.find((c) => c.pos === p) || null;
  const typeOf = (c) => c.look?.type || c.id;
  const soundOf = (c) => kindOf(typeOf(c));

  // ---- one-shots: remember where sfxAt() plays, so the resolver knows whose sound it is
  const plain = ctx.sfxAt;
  ctx.sfxAt = (name, pos, mine) => { at = pos; try { plain(name, pos, mine); } finally { at = null; } };

  const about = {
    pickup() {
      const pl = ctx.player; if (at) return {};
      if (pl.mode !== 'foot') return { car: true };
      for (const f of ctx.facilityList) for (const s of f.stations?.list || []) if (s && s.onMat?.(pl.pos)) return { part: WORK.has(s.type) ? s.type : 'paint', count: pl.stack.count };
      return { count: pl.stack.count };
    },
    drop() {
      const c = at && carAt(at); if (!c) return { part: 'paint' };
      if (c.mode === 'snap') return { capture: true };
      let part = null; for (const j of c.jobs || []) if (j.state === 'ready' && !known.has(j)) { known.add(j); part = j.type; }
      return { part: WORK.has(part) ? part : 'paint' };
    },
    pay() {
      const pl = ctx.player.pos;
      for (const f of ctx.facilityList) for (const p of f.pads?.list || []) if (p.playerOn && p.price > 0 && Math.abs(p.pos.x - pl.x) < 2) return { progress: clamp(p.paid / p.price, 0, 1) };
      return {};
    },
    fix() { const c = at && carAt(at); return { job: c?.jobs ? c.jobs.filter((j) => j.state === 'done').length - 1 : 0 }; },
    done() { const c = at && carAt(at); return { streak: c && c.patience > 0 ? Math.min(10, state.streak + 1) : 0 }; },
    lift() { return { down: at?.phase === 'lower' }; },
    honk() { const c = (at && carAt(at)) || ctx.allCars.find((o) => o.honked && o.blockT > 0.3 && o.blockT < 0.5); return c ? { kind: soundOf(c).kind } : {}; },
    engine() {
      const c = at ? carAt(at) : ctx.player.car || ctx.player.vehicle; if (!c) return {};
      const s = cars.get(c), k = soundOf(c);
      if (s?.on && s.h) { s.blip = 0.3; return false; }                       // it is running already: a push on the pedal, not the starter
      memo(c).start = clock; return k;
    },
    // six ticks a second while the player repairs: the repair has its own sound now
    wrench() { for (const w of works.values()) if (w.mine) return false; return WORK.has(ctx.player.workLift?.car?.firstReady?.()?.type) ? false : null; },
  };
  audio.setResolver((name, o) => {
    const x = about[name] ? about[name](o) : {};
    // what the crew does stays behind what you do
    return x && o?.haptic === false ? { ...x, gain: name === 'coin' || name === 'honk' || name === 'engine' ? -2 : -4 } : x;
  });

  // ---- engines
  function memo(c) { let s = cars.get(c); if (!s) cars.set(c, s = { v: 0, rpm: 0, load: 0, gear: 0, on: false, since: 0, start: -9, blip: 0, sent: 0, h: null }); return s; }
  function runs(c, s) {
    if (c.mode === 'queued') return s.on && clock - s.rest < 0.8;              // pulled up in the lane: the owner turns it off and gets out
    if (DRIVES.has(c.mode)) return true;
    if (RESTS.has(c.mode)) return false;
    return Math.abs(c.speed || 0) > 0.25 || (s.on && clock - s.rest < 0.8);    // modes of other places (wash, rescue ...): while it moves
  }
  function engines(dt) {
    const pl = ctx.player, mine = pl.mode === 'driving' ? pl.car : pl.mode === 'vehicle' ? pl.vehicle : null, list = [];
    const each = (c) => {
      const s = memo(c), sp = Math.abs(c.speed || 0); s.seen = clock;
      if (sp > 0.25) s.rest = clock; else s.rest ??= clock;
      const on = runs(c, s); if (on && !s.on) { s.rpm = 0; s.gear = 0; s.v = sp; } s.on = on;
      if (!on) { if (s.h) { s.h.stop(0.22); s.h = null; } return; }
      const acc = (sp - s.v) / dt; s.v = sp;
      if (s.gear === 0 && sp > GEARS[0] * 0.97) s.gear = 1; else if (s.gear === 1 && sp < GEARS[0] * 0.7) s.gear = 0;
      if (s.blip > 0) s.blip -= dt;
      const calm = c === mine ? 1 : 0.7;                                           // the others drive like Sunday, so the street stays in the background
      const want = s.blip > 0 ? 0.4 : sp < 0.15 ? 0 : calm * ((s.gear ? 0.12 : 0.14) + 0.72 * sp / GEARS[s.gear]);
      s.rpm += (want - s.rpm) * (1 - Math.exp(-(want > s.rpm ? 11 : 7) * dt));
      const load = clamp(sp < 0.15 ? 0.1 : calm * 0.34 + acc * 0.09 * calm, 0.06, 1); s.load += ((s.blip > 0 ? 0.8 : load) - s.load) * (1 - Math.exp(-9 * dt));
      s.vol = c === mine ? 1 : ctx.hearing(c.pos); s.score = c === mine ? 99 : s.vol * (sp > 0.25 ? 1 : 0.55) * (s.h ? 1.3 : 1);
      if (s.vol > 0.03) list.push([c, s]); else if (s.h) { s.h.stop(0.3); s.h = null; }
    };
    ctx.allCars.forEach(each); ctx.vehicles.list.forEach(each);
    for (const [c, s] of cars) if (s.seen !== clock) { s.h?.stop(0.25); cars.delete(c); }      // the car is gone
    list.sort((a, b) => b[1].score - a[1].score);
    list.forEach(([c, s], i) => { if (i >= ENGINES && s.h) { s.h.stop(0.3); s.h = null; } });
    for (const [c, s] of list.slice(0, ENGINES)) {
      const own = c === mine, bus = own ? 'player' : 'world';
      if (s.h && s.h.bus !== bus) { s.h.stop(0.2); s.h = null; }
      if (!s.h) { const k = soundOf(c), wait = clock - s.start < 0.3 ? CRANK[k.kind] + 0.12 : 0; s.h = audio.player.engine(k.kind, { bus, tune: k.tune, vol: s.vol, pan: own ? 0 : pan(c.pos), gain: own ? 0 : -6.5, delay: wait, key: `${typeOf(c)} ${c.mode}` }); if (!s.h) continue; s.h.bus = bus; s.sent = 0; }
      if (clock - s.sent > 0.045) { s.sent = clock; s.h.set({ rpm: s.rpm, load: s.load, vol: s.vol, pan: own ? 0 : pan(c.pos) }); }
      if (own) tyres(s.v);
    }
    if (!mine) tyres(0);
  }
  let roll = null;
  /** The player's own wheels on the ground. */
  function tyres(speed) {
    const vol = clamp((speed - 0.4) / 6, 0, 1);
    if (vol > 0.02 && !roll) roll = audio.player.loop('tyres', { bus: 'player', vol: 0.02, key: 'player car' });
    if (roll) { if (vol <= 0.02) { roll.stop(0.15); roll = null; } else roll.set({ vol, rate: 0.7 + 0.5 * vol }); }
  }

  // ---- repairs
  function repairs() {
    const list = [];
    for (const f of ctx.facilityList) for (const b of f.bays?.list || []) {
      const j = b && b.car && b.phase === 'up' ? b.car.firstReady?.() : null; if (!j || !WORK.has(j.type)) continue;
      const moved = j.progress > (grown.get(j) ?? 0); grown.set(j, j.progress); const w = works.get(b);
      if (moved) list.push({ b, j, mine: !!b.playerHere && ctx.player.working, seen: clock }); else if (w && w.j === j && clock - w.seen < 0.12) list.push({ ...w, h: undefined });
    }
    for (const w of list) w.vol = w.mine ? 1 : ctx.hearing(w.b.workPos) * 0.62;
    list.sort((a, b) => (b.mine - a.mine) || b.vol - a.vol); const keep = new Set();
    for (const w of list.slice(0, WORKS)) {
      if (w.vol < 0.03) continue; keep.add(w.b); let o = works.get(w.b);
      if (o && (o.j !== w.j || o.mine !== w.mine)) { o.h?.stop(0.04); o = null; }
      if (!o) { const bus = w.mine ? 'player' : 'world'; works.set(w.b, o = { ...w, h: audio.player.loop('work_' + w.j.type, { bus, vol: w.vol, pan: w.mine ? 0 : pan(w.b.workPos), rate: w.mine ? 1 : 0.95 + 0.03 * (w.b.index % 4), key: w.mine ? 'player' : 'crew' }) }); }
      o.seen = w.seen; o.h?.set({ vol: w.vol, pan: w.mine ? 0 : pan(w.b.workPos) });
    }
    for (const [b, o] of works) if (!keep.has(b)) { o.h?.stop(0.05); works.delete(b); }
  }

  // ---- steps: when a foot of the figure touches the ground, not on a timer
  function walk() {
    const pl = ctx.player, b = pl.ch.bones; if (!pl.onFoot || !b?.footL || pl.speed < 0.35) { foot.L.up = foot.R.up = false; return; }
    for (const k of ['L', 'R']) {
      const f = foot[k], y = b['foot' + k].getWorldPosition(v).y; f.min = Math.min(y, f.min + 0.0004);
      if (!f.up) { if (y - f.min > 0.026) f.up = true; continue; }
      if (y - f.min > 0.012) continue;
      f.up = false; const [g, db] = ground(pl.pos); steps++;
      audio.player.play('step', { bus: 'player', x: { ground: g, heavy: pl.stack.count > 2, db: db + (pl.speed < 2 ? -3 : 0) + (k === 'L' ? 0.4 : -0.4) } });
    }
  }

  // ---- the air of the hall, wider than one speaker: the same loop twice, apart in time and speed
  function air() {
    const p = ctx.player.pos, w = L.walls, d = Math.hypot(Math.max(0, w.minX - p.x, p.x - w.maxX), Math.max(0, w.minZ - p.z, p.z - w.maxZ)), vol = clamp(1 - d / 11, 0, 1) ** 1.5;
    if (vol > 0.02 && !halls) { const a = audio.player.loop('hall', { bus: 'ambience', vol: 0.02, pan: -0.7, fade: 1.2, key: 'hall' }), b = audio.player.loop('hall', { bus: 'ambience', vol: 0.02, pan: 0.7, rate: 0.93, from: 0.45, fade: 1.2, key: 'hall' }); if (a && b) halls = [a, b]; else { a?.stop(); b?.stop(); } }
    if (halls) { if (vol <= 0.02) { halls.forEach((h) => h.stop(0.5)); halls = null; } else halls.forEach((h) => h.set({ vol, tone: d > 0 ? 1400 : 0 }, undefined, 0.35)); }
  }

  function quiet(fade = 0.1) {
    for (const s of cars.values()) { s.h?.stop(fade); s.h = null; } for (const o of works.values()) o.h?.stop(fade); works.clear();
    roll?.stop(fade); roll = null; halls?.forEach((h) => h.stop(fade)); halls = null;
  }
  return {
    update(dt) {
      if (!(dt > 0)) return;
      clock += dt; audio.beat();
      if (!audio.live || !audio.player?.bank.done) { if (cars.size || works.size || roll || halls) quiet(); return; }
      engines(dt); repairs(); walk(); air();
    },
    /** For tests: what is running. */
    debug: () => ({ engines: [...cars].filter(([, s]) => s.h).map(([c, s]) => ({ type: typeOf(c), mode: c.mode, rpm: +s.rpm.toFixed(2), load: +s.load.toFixed(2), vol: +s.vol.toFixed(2) })), works: [...works.values()].map((o) => o.j.type), steps, loops: audio.player ? [...audio.player.loops].map((h) => h.id || 'engine_' + h.kind) : [] }),
    dispose() { quiet(0.15); cars.clear(); ctx.sfxAt = plain; audio.setResolver(null); },
  };
});
