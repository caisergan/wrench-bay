// The sounds that go on: running engines, repairs, steps, the places of the town (wash, booth, lounge, harbour, air) and the owners' voices.
// Also tells src/audio what a one-shot is about (which part landed, which car honks, how far a pad is paid), read from the world, so no
// call site has to say it. Rule: every loop here has a visible cause and ends with it.
// Loops the game turns itself (src/audio/live.js): call them every frame while they run, they end a moment after the last call, or with the sound that says it is over:
//   ctx.sfxAt('pump-flow', car.pos, true, { fill: 0..1 })    ctx.sfxAt('reel', pos, true, { load: 0..1 })    ctx.sfxAt('cat-purr', cat.group.position)
import * as THREE from 'three';
import { LAYOUT as L, WASH, LOUNGE } from '../config.js';
import { TOWN } from '../config.town.js';
import { state, propLevel, isUnlocked } from '../core/state.js';
import { events } from '../core/events.js';
import { audio } from '../audio/index.js';
import { createLive, isLive } from '../audio/live.js';
import { kindOf, CRANK } from '../audio/sounds.js';
import { registerSystem } from './registry.js';

const ENGINES = 3, WORKS = 3, PLACES = 3, LOOPS = 9;   // most at once; LOOPS = all of them together (16 voices, the rest is for single sounds)
const SPRAY = { type: 'spray' };
const FRONT = /^(fault-|offer|siren|express-|applause|classic-|star-arrives|club-|flame-|globe-|pit-ready|bus-|ferry-|float-|fish-|catch-|trial-|ghost-|cat-)/;      // not the player's doing, but what they are looking at
const DRIVES = new Set(['arriving', 'valet', 'driven', 'reversing', 'toPickup', 'waitOwner', 'exiting', 'auto', 'parking']);
const RESTS = new Set(['queued', 'boarding', 'snap', 'lift', 'ready', 'gone', 'parked']);
const WORK = new Set(['tire', 'oil', 'battery', 'engine', 'paint']);
const what = (j) => j.kind || j.type;                 // (the club: a gold case for every fault, the work is the fault's own)
const GEARS = [3.7, 9];                               // m/s at the end of each gear of a toy gearbox
const REV = 0.8, SHOW = 2.6;                          // a blip of the gas (models/cars/kit-fire.js) and how long the engine idles after it
const rand = (a, b) => a + Math.random() * (b - a);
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
  const street = () => ctx.traffic?.cars || [], carAt = (p) => ctx.allCars.find((c) => c.pos === p) || ctx.vehicles.list.find((c) => c.pos === p) || street().find((c) => c.pos === p) || null;
  let sold = null; const ghosts = new WeakMap(), hooks = new WeakMap(), offSold = events.on('classic:sold', (e) => { sold = e.id; });
  const typeOf = (c) => { const P = ctx.project; if (P && (c === P.car || c === P.v)) return P.rec?.id; return c.classic?.id || ghosts.get(c) || c.look?.type || c.id; };
  const soundOf = (c) => kindOf(typeOf(c));

  // ---- one-shots: remember where sfxAt() plays, so the resolver knows whose sound it is
  const plain = ctx.sfxAt;
  ctx.sfxAt = (name, pos, mine, extra) => {
    // (two pumps at once are two loops: these do not wait for the shortest time between two of the same name)
    if (isLive(name) && feed(name, pos, !!mine, ctx.hearing(pos), extra)) return;
    at = pos; try { plain(name, pos, mine, extra); } finally { at = null; }
  };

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
    fix() { if (clock === hit) return { quiet: true }; const c = at && carAt(at); return { job: c?.jobs ? c.jobs.filter((j) => j.state === 'done').length - 1 : 0 }; },
    done() { const c = at && carAt(at); return { streak: c && c.patience > 0 ? Math.min(10, state.streak + 1) : 0, wait: clock === hit ? 0.17 : 0 }; },
    lift() { return { down: at?.phase === 'lower' }; },
    honk() { const c = (at && carAt(at)) || ctx.allCars.find((o) => o.honked && o.blockT > 0.3 && o.blockT < 0.5); return c ? { kind: soundOf(c).horn } : {}; },
    offer() { const c = at && carAt(at); return c ? { kind: soundOf(c).horn } : {}; },
    // a tow truck's lift goes down first and up again after that, every time
    winch() { const T = ctx.vehicles.list.find((v) => v.pos === at), k = T && hooks.get(T), up = !!k && !k.up && clock - k.t < 30; if (T) hooks.set(T, { up, t: clock }); return { up }; },
    engine() {
      const c = at ? carAt(at) : ctx.player.car || ctx.player.vehicle; if (!c) return {};
      const s = cars.get(c), k = soundOf(c);
      if (s?.idling) return false;                                              // the wreck's first start has its own sound
      if (s?.on && s.h) { s.blip = 0.3; return false; }                       // it is running already: a push on the pedal, not the starter
      memo(c).start = clock; return k;
    },
    // six ticks a second while the player repairs: the repair has its own sound now
    wrench() { for (const w of works.values()) if (w.mine) return false; const j = ctx.player.workLift?.car?.firstReady?.(); return j && WORK.has(what(j)) ? false : null; },
  };
  const turn = () => { const c = at && carAt(at); return c ? { turn: Math.sqrt(soundOf(c).tune) } : {}; };      // a small engine turns faster than a big one
  // ---- skill, test drive, star customer, club: how far along it is
  let hit = -9;
  const job = () => ctx.specials?.current?.car.job?.state?.() || {}, count = (s) => (s ? Object.values(s).filter((v) => v === true).length : 0);
  about['perfect-turn'] = () => { hit = clock; return { row: ctx.turn?.row || 1 }; };
  about['gate-pass'] = () => { const j = job(); return { gate: (j.gate || 1) - 1, of: j.of }; };                          // (it counts the gate behind the car already)
  about['step-done'] = () => ({ step: (String(job().steps || '').match(/\+/g) || []).length });
  about['special-won'] = () => (/^(drive|star)$/.test(ctx.specials?.current?.id) ? false : {});                             // these two have an ending of their own
  let starT = -9;                                                                                                       // the third star and the wide shine come at one moment: the shine answers
  about['polish-sweep'] = () => ({ wait: clock === starT ? 0.32 : 0 });
  about['star-fill'] = (o) => ({ n: o?.n || count(at && carAt(at)?.stars) || 1, at: (starT = clock) });
  about['flame-rev'] = () => { const c = at && carAt(at); if (!c) return {}; const moving = Math.abs(c.speed || 0) > 0.3; if (!moving) { memo(c).show = REV + SHOW; } return { moving }; };
  // ---- plates in one go: up with every one on the tray, up again with every one that lands. What the waitresses carry has no notes
  let served = 0; const dishes = () => ctx.player.stack.items.reduce((n, d) => n + (String(d.userData?.partType).startsWith('dish:') ? 1 : 0), 0);
  about['plate-take'] = (o) => { if (o?.haptic === false) return { row: 1 }; served = 0; return { row: o?.row || Math.max(1, dishes()) }; };
  about['plate-down'] = (o) => (o?.haptic === false ? afar() : { row: o?.row || ++served });
  // what the diner's own people do gets softer with every metre: in the garage next door it is not heard at all
  const afar = () => { const d = at ? Math.hypot(at.x - ctx.player.pos.x, at.z - ctx.player.pos.z) : 0; return d > 22 ? false : { gain: -0.6 * Math.max(0, d - 8) }; };
  about['plate-up'] = afar;
  for (const n of ['pump-flow', 'reel', 'cat-purr']) about[n] = (o) => { if (!at) feed(n, null, o?.haptic !== false, o?.vol ?? 1, o); return false; };      // (called through ui.sfx: where the player is)
  about['classic-crank'] = about['classic-bang'] = turn;
  about['classic-runs'] = () => { const c = at && carAt(at); if (c) { const s = memo(c); s.idling = true; s.start = clock; } return turn(); };
  audio.setResolver((name, o) => {
    const x = about[name] ? about[name](o) : {};
    // what the crew does stays behind what you do
    return x && o?.haptic === false && !FRONT.test(name) ? { ...x, gain: (x.gain || 0) + (name === 'coin' || name === 'honk' || name === 'engine' ? -2 : -4) } : x;
  });

  // ---- loops the game turns itself
  const turned = new Map();
  /** Remembers what is running now; false = it has just begun (then the call also goes the usual way, for whoever counts the names). */
  function feed(name, pos, mine, vol, o) {
    const key = !mine && pos && name === 'pump-flow' ? `${name} ${Math.round(pos.x)} ${Math.round(pos.z)}` : name, was = turned.get(key), s = was || {}; if (!was) turned.set(key, s);
    s.name = name; s.t = clock; s.mine = mine; s.fill = o?.fill ?? o?.x?.fill; s.load = o?.load ?? o?.x?.load; s.vol = vol; s.pan = pos ? pan(pos) : 0; return !!was;
  }
  // the nozzle clacks: not one gulp more. The fish is out or gone: nobody turns the reel
  const over = (name) => (o) => { const mine = o?.haptic !== false; for (const [k, s] of turned) if (s.name === name && (s.mine === mine || name === 'reel')) { s.h?.stop(); turned.delete(k); } return {}; };
  for (const [n, l] of [['pump-perfect', 'pump-flow'], ['pump-stop', 'pump-flow'], ['fish-out', 'reel'], ['fish-away', 'reel']]) about[n] = over(l);
  function live(dt) {
    for (const [k, s] of turned) {
      if (clock - s.t > 0.18 || s.vol < 0.02) { s.h?.stop(); turned.delete(k); continue; }
      const vol = s.mine || s.name === 'cat-purr' ? s.vol : s.vol * 0.6, bus = s.mine ? 'player' : 'world';
      if (!s.h?.on) s.h = createLive(audio.player, s.name, { bus, vol, pan: s.pan, key: k }); s.h?.set({ fill: s.fill, load: s.load, vol, pan: s.pan }, dt);
    }
  }

  // ---- other people's cars on the street: only their tyres, from the side they are on, the nearest two
  const passing = new Map(), WIDE = { compact: 'small', air: 'small', van: 'big' };
  function passers() {
    const me = ctx.player.pos, list = [];
    for (const c of street()) {
      if (c.gone || !(c.speed > 0.6) || cars.get(c)?.h) continue;
      const vol = ctx.hearing(c.pos) * clamp(1 - Math.hypot(c.pos.x - me.x, c.pos.z - me.z) / 15, 0, 1) ** 1.3 * clamp(c.speed / 5, 0.2, 1) * (1 - 0.55 * indoors); if (vol > (passing.has(c) ? 0.03 : 0.07)) list.push([c, vol]);
    }
    list.sort((a, b) => b[1] - a[1]); const keep = new Map(list.slice(0, 2));
    for (const [c, h] of passing) if (!keep.has(c) || !h.on) { h.stop(0.3); passing.delete(c); }
    for (const [c, vol] of keep) {
      const rate = 0.78 + 0.05 * Math.min(8, c.speed), h = passing.get(c); if (h) { h.set({ vol, pan: pan(c.pos), rate }, undefined, 0.1); continue; }
      if (audio.player.loops.size >= LOOPS) continue; const n = audio.player.loop('car_by_' + (WIDE[soundOf(c).kind] || 'mid'), { bus: 'world', vol, pan: pan(c.pos), rate, fade: 0.35, from: Math.random(), key: 'car-by' }); if (n) passing.set(c, n);
    }
  }

  // ---- engines
  function memo(c) { let s = cars.get(c); if (!s) cars.set(c, s = { v: 0, rpm: 0, load: 0, gear: 0, on: false, since: 0, start: -9, blip: 0, sent: 0, h: null }); return s; }
  function runs(c, s) {
    if (s.show > 0) return true;                                               // the Flame Rod shows what it has
    if (s.idling) return c.mode !== 'parked' && c.mode !== 'gone';             // a wreck that just came to life stays on until somebody moves it
    if (c.mode === 'queued') return s.on && clock - s.rest < 0.8;              // pulled up in the lane: the owner turns it off and gets out
    if (DRIVES.has(c.mode)) return true;
    if (RESTS.has(c.mode)) return false;
    return Math.abs(c.speed || 0) > 0.25 || (s.on && clock - s.rest < 0.8);    // modes of other places (wash, rescue ...): while it moves
  }
  const wheel = () => { const pl = ctx.player; return pl.mode === 'driving' ? pl.car : pl.mode === 'vehicle' ? pl.vehicle : null; };      // what the player drives
  // one model goes from hand to hand (a car on a lift, a parked vehicle, a ghost that drives away): the listener stays with it and asks who has it now
  const holds = new WeakMap(); let gone = false;
  function flame(model, e) { const c = holds.get(model), own = c === wheel(); if (gone) return; if (e === 'burst') ctx.sfxAt('flame-rev', c.pos, own); else ctx.sfxAt('flame-pop', c.pos, own); }
  function engines(dt) {
    const mine = wheel(), list = [];
    const each = (c) => {
      const s = memo(c), sp = Math.abs(c.speed || 0); s.seen = clock;
      if (s.show > 0) s.show -= dt;
      // fire out of open pipes tells itself when it is heard: 'burst' (gas) or 'pop'. Cars without it never call
      const m = c.model; if (m?.onFlame && holds.get(m) !== c) { if (!holds.has(m)) m.onFlame((e) => flame(m, e)); holds.set(m, c); }
      if (sp > 0.25) s.rest = clock; else s.rest ??= clock;
      const on = runs(c, s); if (on && !s.on) { s.rpm = 0; s.gear = 0; s.v = sp; } s.on = on;
      if (!on) { if (s.h) { s.h.stop(0.22); s.h = null; } return; }
      const acc = (sp - s.v) / dt; s.v = sp;
      if (s.gear === 0 && sp > GEARS[0] * 0.97) s.gear = 1; else if (s.gear === 1 && sp < GEARS[0] * 0.7) s.gear = 0;
      if (s.blip > 0) s.blip -= dt;
      const calm = c === mine ? 1 : 0.7;                                           // the others drive like Sunday, so the street stays in the background
      const rev = s.show > SHOW ? Math.min(1, (REV + SHOW - s.show) / 0.12) * (s.show > SHOW + 0.3 ? 1 : 0.25) : 0;
      const want = rev ? 0.72 * rev : s.blip > 0 ? 0.4 : sp < 0.15 ? 0 : calm * ((s.gear ? 0.12 : 0.14) + 0.72 * sp / GEARS[s.gear]);
      s.rpm += (want - s.rpm) * (1 - Math.exp(-(want > s.rpm ? 11 : 7) * dt));
      const load = clamp(sp < 0.15 ? 0.1 : calm * 0.34 + acc * 0.09 * calm, 0.06, 1); s.load += ((s.blip > 0 || rev ? 0.8 : load) - s.load) * (1 - Math.exp(-9 * dt));
      s.vol = c === mine ? 1 : ctx.hearing(c.pos); s.score = c === mine ? 99 : s.vol * (sp > 0.25 ? 1 : 0.55) * (s.h ? 1.3 : 1);
      if (s.vol > 0.03) list.push([c, s]); else if (s.h) { s.h.stop(0.3); s.h = null; }
    };
    ctx.allCars.forEach(each); ctx.vehicles.list.forEach(each);
    // a visitor of the pumps or the tyre shop has an engine too, but whoever comes to the garage goes first; the rest of the street is tyres only (passers)
    for (const c of street()) if (!c.gone && c.legs?.length > 1) { const s = memo(c), was = s.on; each(c); s.score *= 0.5; if (s.on && !was && c.leg > 0 && clock - s.start > 0.5 && s.vol > 0.1) { s.start = clock; audio.player.play('engine', { bus: 'world', vol: s.vol, pan: pan(c.pos), gain: -3, x: soundOf(c) }); } }
    for (const m of ctx.movers) { const g = m.owner; if (g && !g.mode && g.mover === m && g.wheelSpeed !== undefined) { if (!ghosts.has(g)) ghosts.set(g, sold); each(g); } }      // a sold classic drives out of town
    for (const [c, s] of cars) if (s.seen !== clock) { s.h?.stop(0.25); cars.delete(c); }      // the car is gone
    list.sort((a, b) => b[1].score - a[1].score);
    list.forEach(([c, s], i) => { if (i >= ENGINES && s.h) { s.h.stop(0.3); s.h = null; } });
    for (const [c, s] of list.slice(0, ENGINES)) {
      const own = c === mine || s.idling || s.show > 0, bus = own ? 'player' : 'world';
      if (s.h && s.h.bus !== bus) { s.h.stop(0.2); s.h = null; }
      if (!s.h) { const k = soundOf(c), wait = clock - s.start < 0.3 ? (s.idling ? 1.05 : CRANK[k.kind] / k.tune + 0.12) : 0; s.h = audio.player.engine(k.kind, { bus, tune: k.tune, tone: k.tone, valves: k.valves, vol: s.vol, pan: own ? 0 : pan(c.pos), gain: own ? 0 : -6.5, delay: wait, key: `${typeOf(c)} ${c.mode}` }); if (!s.h) continue; s.h.bus = bus; s.sent = 0; }
      if (clock - s.sent > 0.045) { s.sent = clock; s.h.set({ rpm: s.rpm, load: s.load, vol: s.vol, pan: own ? 0 : pan(c.pos) }); }
      if (c === mine) tyres(s.v);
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
      if (b?.sprayHex != null) { list.push({ b, j: SPRAY, mine: f.playerSpray != null && !!b.playerHere, seen: clock }); continue; }      // spray booth: a gun is on
      const j = b && b.car && b.phase === 'up' ? b.car.firstReady?.() : null; if (!j || !WORK.has(what(j))) continue;
      const moved = j.progress > (grown.get(j) ?? 0); grown.set(j, j.progress); const w = works.get(b);
      if (moved) list.push({ b, j, mine: !!b.playerHere && ctx.player.working, seen: clock }); else if (w && w.j === j && clock - w.seen < 0.12) list.push({ ...w, h: undefined });
    }
    for (const w of list) w.vol = w.mine ? 1 : ctx.hearing(w.b.workPos) * 0.62;
    list.sort((a, b) => (b.mine - a.mine) || b.vol - a.vol); const keep = new Set();
    for (const w of list.slice(0, WORKS)) {
      if (w.vol < 0.03) continue; keep.add(w.b); let o = works.get(w.b);
      if (o && o.j !== w.j) { o.h?.stop(0.04); o = null; }
      if (!o) { const bus = w.mine ? 'player' : 'world'; works.set(w.b, o = { ...w, h: audio.player.loop('work_' + what(w.j), { bus, vol: w.vol, pan: w.mine ? 0 : pan(w.b.workPos), rate: w.mine ? 1 : 0.95 + 0.03 * (w.b.index % 4), key: w.mine ? 'player' : 'crew' }) }); }
      o.seen = w.seen; o.mine = w.mine; o.h?.set({ vol: w.vol, pan: w.mine ? 0 : pan(w.b.workPos) });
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
  let indoors = 0;
  function air() {
    const p = ctx.player.pos, w = L.walls, d = Math.hypot(Math.max(0, w.minX - p.x, p.x - w.maxX), Math.max(0, w.minZ - p.z, p.z - w.maxZ)), vol = clamp(1 - d / 11, 0, 1) ** 1.5; indoors = clamp(1 - d / 3, 0, 1);
    if (vol > 0.02 && !halls) { const a = audio.player.loop('hall', { bus: 'ambience', vol: 0.02, pan: -0.7, fade: 1.2, key: 'hall' }), b = audio.player.loop('hall', { bus: 'ambience', vol: 0.02, pan: 0.7, rate: 0.93, from: 0.45, fade: 1.2, key: 'hall' }); if (a && b) halls = [a, b]; else { a?.stop(); b?.stop(); } }
    if (halls) { if (vol <= 0.02) { halls.forEach((h) => h.stop(0.5)); halls = null; } else halls.forEach((h) => h.set({ vol, tone: d > 0 ? 1400 : 0 }, undefined, 0.35)); }
  }

  // ---- the places. Each loop follows what is seen running there; a place that is off the screen fades like everything else.
  const spots = new Map(), next = { gull: rand(8, 25), horn: rand(40, 120), bar: rand(5, 15), cart: rand(8, 20) };
  let spotT = 0;
  const near = (car, x, reach) => Math.abs(car.pos.x - x) < reach;               // the same reach as the model (models/world/wash.js)
  function places(dt) {
    if ((spotT -= dt) > 0) return; const step = 0.06 - spotT; spotT = 0.06;
    const list = [], S = WASH.stations, me = ctx.player.pos, heard = (x, z) => ctx.hearing({ x, z });
    const add = (key, id, x, vol, weight, bus = 'ambience', fade = 0.5) => {
      // between the walls of the hall the town outside is half as loud; what is playing already stays until it is clearly further away
      const o = spots.get(key), least = bus === 'world' ? 0.1 : 0.16; vol *= 1 - 0.55 * indoors;
      if (vol > (o ? least * 0.5 : least)) list.push({ key, id, pan: x === null ? 0 : pan({ x }), vol, weight: vol * weight * (!o ? 1 : clock - o.t < 2 ? 4 : 1.4), bus, fade });
    };
    // car wash: arches, brushes and blower run while a car is under them
    let water = null, brush = false, blow = false;
    for (const c of ctx.allCars) { const ph = c.wash?.phase; if (ph !== 'tunnel' && ph !== 'pay') continue; if (near(c, S.soap, 1.45)) water = S.soap; else if (near(c, S.rinse, 1.45)) water = S.rinse; brush ||= near(c, S.brush, 1.6); blow ||= near(c, S.dryer, 1.6); }
    if (water !== null) add('water', 'wash_water', water, heard(water, WASH.laneZ), 1.2, 'world', 0.2);
    if (brush) add('brush', 'wash_brush', S.brush, heard(S.brush, WASH.laneZ), 1.3, 'world', 0.3);
    if (blow) add('blow', 'wash_blow', S.dryer, heard(S.dryer, WASH.laneZ), 1.3, 'world', 0.4);
    // spray booth: the fan runs while the doors are shut (lamp on "spray" or "cure")
    let booth = null, bv = 0; for (const f of ctx.facilityList) for (const b of f.bays?.list || []) if (b?.lamp === 'spray' || b?.lamp === 'cure') { const h = ctx.hearing(b.workPos); if (h > bv) { bv = h; booth = b; } }
    if (booth) add('booth', 'booth_fan', booth.workPos.x, bv, 1.1, 'world', 0.6);
    // lounge: as many voices as there are people on the sofas
    let seated = 0, cart = 0; const C = L.coffeeCart;
    for (const o of ctx.facilities.garage?.owners.list || []) { if (o.sitting) seated++; else if (o.state === 'lounge' && Math.hypot(o.pos.x - C.x, o.pos.z - C.z) < 5) cart++; }
    const W = LOUNGE.walls, room = heard((W.minX + W.maxX) / 2, (W.minZ + W.maxZ) / 2);
    if (seated > 1) add('lounge', 'murmur', (W.minX + W.maxX) / 2, room * Math.min(1, 0.35 + 0.11 * seated), 0.9, 'ambience', 0.8);
    // the diner's terrace: as many voices as guests at its tables
    let eating = 0, tx = 0, tz = 0; for (const g of ctx.diner?.guests || []) if (g.sitting) { eating++; tx += g.pos.x; tz += g.pos.z; }
    if (eating) { tx /= eating; tz /= eating; add('terrace', 'terrace', tx, heard(tx, tz) * Math.min(1, 0.35 + 0.08 * eating) * clamp(1.3 - Math.hypot(tx - me.x, tz - me.z) / 20, 0, 1), 0.95, 'ambience', 0.9); }
    // the club's lounge: as many voices as guests on its sofas
    let guests = 0; for (const o of ctx.facilities.vip?.owners.list || []) if (o.sitting) guests++;
    if (guests) add('club', 'club-room', 41.1, heard(41.1, -6.8) * Math.min(1, 0.4 + 0.15 * guests), 0.9, 'ambience', 0.8);
    // the harbour begins at the quay; the fountain stands in the park beside the wash (models/world/street-life.js)
    const sea = TOWN.water[0], quay = heard(clamp(me.x, sea.minX, sea.maxX), sea.minZ);
    add('quay', 'quay', clamp(me.x, sea.minX, sea.maxX), quay, 0.8, 'ambience', 1.2);
    add('fountain', 'fountain', 19.9, heard(19.9, 7.15), 0.6, 'ambience', 0.6);
    if (indoors < 0.5) add('outside', 'outside', null, 1 - indoors, 0.35, 'ambience', 1.2);
    const busy = [...audio.player.loops].length - [...spots.values()].filter((o) => o.h?.on).length;
    list.sort((a, b) => b.weight - a.weight); const most = Math.max(clamp(LOOPS - busy, 0, indoors > 0.5 ? 1 : PLACES), [...spots.values()].filter((o) => clock - o.t < 2).length), keep = list.slice(0, most), keys = new Set(keep.map((w) => w.key));
    for (const [k, o] of spots) if (!keys.has(k) || !o.h?.on) { o.h?.stop(k === 'outside' || k === 'quay' ? 1 : 0.4); spots.delete(k); }
    for (const w of keep) {
      const o = spots.get(w.key); if (o) { o.h.set({ vol: w.vol, pan: w.pan }, undefined, 0.12); continue; }
      const h = audio.player.loop(w.id, { bus: w.bus, vol: w.vol, pan: w.pan, fade: w.fade, from: w.bus === 'ambience' ? Math.random() : 0, key: w.key }); if (h) spots.set(w.key, { h, t: clock });
    }
    // now and then, single: a gull and a ship's horn from beyond the quay, the espresso machine for people who wait
    const once = (k, on, name, vol, x, [a, b], bus) => { if (!on || (next[k] -= step) > 0) return; next[k] = rand(a, b); audio.player.play(name, { bus, vol, pan: x === null ? rand(-0.7, 0.7) : pan({ x }), x: {} }); };
    once('gull', quay > 0.15, 'gull', quay * rand(0.3, 0.75), null, [16, 45], 'ambience');
    once('horn', quay > 0.25, 'farHorn', quay * 0.6, null, [90, 200], 'ambience');
    const bar = heard(LOUNGE.bar.x, LOUNGE.bar.z); once('bar', propLevel('lounge') > 0 && seated > 0 && bar > 0.08, 'espresso', bar, LOUNGE.bar.x, propLevel('lounge') > 1 ? [14, 32] : [25, 60], 'world');
    const cv = ctx.hearing(C); once('cart', isUnlocked('coffee') && cart > 0 && cv > 0.08, 'espresso', cv, C.x, [22, 50], 'world');
  }

  // ---- owners: one of six voices, by the person; never two at once, and a pause after each
  const people = new WeakMap(); let voiceFree = 0;
  function voiceOf(o) {
    if (people.has(o)) return people.get(o);
    const k = o.ch?.look || {}, soft = ['long', 'bob', 'bun', 'pony'].includes(k.hairStyle) || k.outfit === 'dress', pool = k.beard ? [0, 2, 5] : soft ? [1, 3, 4] : [0, 1, 2, 3, 4, 5];
    const who = pool[(((k.shirt | 0) * 31 + (k.hair | 0) * 17 + (k.skin | 0)) >>> 4) % pool.length]; people.set(o, who); return who;
  }
  function say(o, mood) {
    if (!audio.live || !audio.player?.bank.done || clock < voiceFree) return; const vol = ctx.hearing(o.pos); if (vol < 0.05) return;
    const good = mood === 'happy' || mood === 'star', m = good ? (Math.random() < (mood === 'star' ? 0.8 : 0.6) ? 'yay' : 'oh') : mood === 'angry' && Math.random() < 0.6 ? 'tsk' : 'hm', wait = good ? 0.6 : 0.05;      // after the chord of the finished car
    if (audio.player.play('voice', { bus: 'world', vol, pan: pan(o.pos), x: { mood: m, who: voiceOf(o), wait } }) === 'played') voiceFree = clock + wait + 1.8;
  }
  /** An owner shows how they feel with a bubble (owners.js emote): from now on they also say it. */
  function listen() {
    for (const f of ctx.facilityList) for (const o of f.owners?.list || []) { if (people.has(o)) continue; voiceOf(o); const show = o.emote; o.emote = (kind, t) => { say(o, kind); return show.call(o, kind, t); }; }
  }

  function quiet(fade = 0.1) {
    for (const o of spots.values()) o.h?.stop(fade); spots.clear();
    for (const s of cars.values()) { s.h?.stop(fade); s.h = null; } for (const o of works.values()) o.h?.stop(fade); works.clear();
    for (const s of turned.values()) s.h?.stop(fade); turned.clear(); for (const h of passing.values()) h.stop(fade); passing.clear();
    roll?.stop(fade); roll = null; halls?.forEach((h) => h.stop(fade)); halls = null;
  }
  return {
    update(dt) {
      if (!(dt > 0)) return;
      clock += dt; audio.beat(); listen();
      if (!audio.live || !audio.player?.bank.done) { if (cars.size || works.size || roll || halls || spots.size || turned.size || passing.size) quiet(); return; }
      engines(dt); repairs(); live(dt); passers(); walk(); air(); places(dt);
    },
    /** For tests: what is running. */
    debug: () => ({ engines: [...cars].filter(([, s]) => s.h).map(([c, s]) => ({ type: typeOf(c), mode: c.mode, rpm: +s.rpm.toFixed(2), load: +s.load.toFixed(2), vol: +s.vol.toFixed(2) })), works: [...works.values()].map((o) => o.j.type), steps, places: [...spots.keys()], loops: audio.player ? [...audio.player.loops].map((h) => h.id || 'engine_' + h.kind) : [] }),
    dispose() { offSold?.(); quiet(0.15); gone = true; cars.clear(); ctx.sfxAt = plain; audio.setResolver(null); },
  };
});
