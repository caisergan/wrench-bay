// The time trial (docs/gameplay-overhaul/briefs/gameplay-5c.md part 3, numbers in TRIAL): once round the four streets against one's own best lap. A pastime: nobody has to.
//   Stop one's own vehicle in the box before the arch on Main Street: three red lamps, green, off. The rules (gates, pace, times, ghost): trial-lap.js. Over the line
//   the next lap begins at once; leaving the street, turning back or stopping ends it without a word. Whoever only drives through is never held.
// ctx.trial: busy (no special job now), phase 'idle' | 'ready' | 'run', lap, state(). Save: state.trial { best: { [vehicle]: { t, m, g } }, day, paid, starts, laps }
import * as THREE from 'three';
import * as M from '../models/index.js';
import { createGate } from '../models/special/drive.js';
import { LANES, TRIAL as T } from '../config.js';
import { state, save, addCash, addGems, districtOpen, propLevel } from '../core/state.js';
import { townIncome } from '../core/missions.js';
import { events } from '../core/events.js';
import { input } from '../core/input.js';
import { ui } from '../ui/index.js';
import { registerSystem } from './registry.js';
import { classicModel } from './project.js';
import { popOut } from './tween.js';
import { Tag, angleDiff, clamp, damp, fmt } from './util.js';
import { LENGTH, RANK, createLap, ghostOf, locate, medalFor, place, targets } from './trial-lap.js';

const BOX = { ...place(-T.box, T.lane) }, LINE = place(0, 0), ARCH = place(T.arch, T.lane + T.post), WEST = { x: Math.sin(LINE.yaw), z: Math.cos(LINE.yaw) };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

registerSystem('trial', (ctx) => createTrial(ctx));

function createTrial(ctx) {
  const pl = ctx.player, rec = () => state.trial, _v = new THREE.Vector3(), _was = new THREE.Vector3(), gates = [], past = [], aside = new Set(), corners = T.corners.list.map((c) => ({ s: c.s, stops: LANES[c.lanes].map((z) => ({ pos: { x: c.x, y: 0, z }, radius: 0.7, ped: true, hidden: true })) }));
  let P = null, phase = 'idle', t = 0, V = null, key = null, lap = null, ghost = null, lamps = 0, still = 0, pushed = -1, away = 0, armed = true, shown = '', tag = null, tagT = 0, side = 0, leadX = 0, leadZ = 0, before = 1, boxK = 0, calm = false, pushT = 0, lane, why = '', arrows = null, squash = 0, puff = 0, dusty = 1, due = null, slow = 1, party = 0, partyT = 0;

  // ---- what stands there
  function make() {
    const put = (o, x, y, z, yaw = 0) => { const g = o.group ?? o; g.position.set(x, y, z); g.rotation.y = yaw; ctx.root.add(g); return o; };
    P = { arch: put(M.createTrialArch(1), ARCH.x, 0, ARCH.z, ARCH.yaw), line: put(M.createStartLine(3.5), LINE.x, 0, LINE.z, LINE.yaw), board: put(M.createTrialBoard(), T.board.x, T.board.y, T.board.z), box: box() };
    P.board.group.rotation.x = -0.25; const s = P.arch.solid, c = Math.cos(ARCH.yaw), n = Math.sin(ARCH.yaw), x = ARCH.x + c * s.x + n * s.z, z = ARCH.z - n * s.x + c * s.z;
    ctx.obstacles.push(P.solid = { minX: x - s.r, maxX: x + s.r, minZ: z - s.r, maxZ: z + s.r }, { minX: T.board.x - 1.2, maxX: T.board.x + 1.2, minZ: T.board.z - 0.25, maxZ: T.board.z + 0.15 }); ctx.obstaclesVersion++;
    const g = P.posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 7), new THREE.MeshLambertMaterial({ color: 0x3b4a57 }), 2), m = new THREE.Matrix4(); g.castShadow = true;
    [-1, 1].forEach((q, i) => g.setMatrixAt(i, m.makeTranslation(T.board.x + q * 0.8, 0.75, T.board.z - 0.12))); ctx.root.add(g); board(last()); for (const c of corners) ctx.movers.push(...c.stops);
  }
  /** The place to stop: two brackets and an arrow, painted on the road. */
  function box() {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); if (g) { g.strokeStyle = g.fillStyle = '#fff6e2'; g.lineWidth = 11; g.lineJoin = 'round'; for (const s of [0, 1]) { const x = s ? 246 : 10, d = s ? -34 : 34; g.beginPath(); g.moveTo(x + d, 10); g.lineTo(x, 10); g.lineTo(x, 118); g.lineTo(x + d, 118); g.stroke(); } g.beginPath(); g.moveTo(78, 64); g.lineTo(118, 34); g.lineTo(118, 53); g.lineTo(178, 53); g.lineTo(178, 75); g.lineTo(118, 75); g.lineTo(118, 94); g.closePath(); g.fill(); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.75 })); m.position.set(BOX.x, 0.034, BOX.z); m.renderOrder = 1; ctx.root.add(m); return m;
  }

  // ---- whose car, whose times
  /** One's own vehicle with nobody on the hook: the tow truck, a restored classic. null = not this one. */
  function keyOf(v) { if (!v || v.mode !== 'driven') return null; if (v.id === 'tow') return ctx.rescue?.busy?.(v) || ctx.rescue?.towOf?.(v) ? null : 'tow'; const r = recOf(v); return r?.done ? r.id : null; }
  const recOf = (v) => v.classic || (ctx.project?.v === v ? ctx.project.rec : null), last = () => ({ key: rec().last || 'tow', speed: rec().speed || 8.6 });
  function board({ key: k, speed }) { const b = rec().best[k]; P.board.setTargets(targets(speed)); P.board.setBest(b ? b.t : null); P.board.setMedal(b?.m || null); P.board.setNow(rec().now || null); }
  function ghostCar(k) {
    const b = rec().best[k], run = b && ghostOf(b.g); if (!run) return null; let car;
    if (k === 'tow') car = { group: M.createTowTruck(Math.max(1, propLevel('tow'))).group, look: { type: 'tow' + propLevel('tow') } }; else { car = classicModel({ ...recOf(V) }); }
    const g = M.createGhostCar(car, { opacity: T.ghost.opacity }); ctx.root.add(g.group); g.setFade(0); return { ...g, run, fade: 0, time: b.t, at: {}, gone: false };
  }

  /** Three arrows on the road that run into the next gate: seen long before its cones are. */
  function chevrons() {
    if (arrows) return arrows; const p = [], w = 0.62, d = 0.42, h = 0.3; for (let i = 0; i < 3; i++) { const z = -1.15 - i * 0.95; for (const s of [-1, 1]) { const q = [[0, z], [s * w, z - d], [s * w, z - d - h], [0, z - h]]; const t = s < 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; for (const k of t) p.push(q[k][0], 0, q[k][1]); } }
    arrows = new THREE.BufferGeometry(); arrows.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return arrows;
  }
  // ---- gates: the next one and the one after stand on the road
  /** How near does another car's real shape come to (x, z)? */
  const nearest = (x, z) => { let m = 99, who = null; for (const c of ctx.capsules) { if (c.owner === V) continue; const sx = c.bx - c.ax, sz = c.bz - c.az, k = clamp(((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6), 0, 1), d = Math.hypot(x - c.ax - sx * k, z - c.az - sz * k) - c.r; if (d < m) { m = d; who = c.owner; } } return { d: m, who }; };
  const coneAt = (g, e) => ({ x: g.x + Math.cos(g.yaw) * e * T.gate / 2, z: g.z - Math.sin(g.yaw) * e * T.gate / 2 });
  /** Is a car where this gate shall stand? Then it is put up as soon as that one is gone, or not at all. */
  const taken = (g) => [-1, -0.5, 0, 0.5, 1].some((e) => { const p = coneAt(g, e); return nearest(p.x, p.z).d < 0.5; });
  /** Will a car that is on his way already (a dustcart, a taxi from before the lap) be at this gate before he is? Then it does not stand there yet. */
  function crossed(g) {
    const he = arrives(g); for (const l of [ctx.traffic.cars, ctx.allCars, ctx.vehicles.list]) for (const c of l) { if (c === V || c.gone || c.mode === 'gone' || c.mode === 'parked' || Math.abs(c.pos.x - g.x) > 40 || Math.abs(c.pos.z - g.z) > 40) continue; const q = locate(c.pos.x, c.pos.z); if (q.d > 2.4 || Math.abs(q.lat - g.lat) > T.gate / 2 + 1.3) continue; const on = ((g.s - q.s + LENGTH * 1.5) % LENGTH) - LENGTH / 2; if (on > -2.5 && on < 40 && (on - 2.5) / Math.max(5, Math.abs(c.speed || 0)) < he + 0.4) return true; }
    return false;
  }
  const arrives = (g) => (((g.s - (lap.s ?? 0) + LENGTH * 1.5) % LENGTH) - LENGTH / 2) / Math.max(7, V.speed) + (phase === 'ready' ? Math.max(0, T.lamp * 3 + T.hold - t) : 0);
  /** Somebody else drives into a cone: it flies, as from our own bumper. */
  function bowled() { for (const q of gates) for (const e of [-1, 1]) { const i = e < 0 ? 0 : 1; if (q.m.cones[i].v) continue; const p = coneAt(q.g, e), n = nearest(p.x, p.z); if (n.d > T.coneSize + 0.06 || !n.who) continue; const o = n.who, v = Math.max(1.5, Math.abs(o.speed || 0)), a = (o.yaw || 0) - q.g.yaw; q.m.knock(e, 1.1 * v * Math.sin(a), 1.1 * v * Math.cos(a)); q.bowled = true; sys.bowled++; ctx.sfxAt('cone', o.pos || V.pos); } }
  /** Whoever comes along a street he turns onto waits before the corner while he is about to come out (as before people on the road). */
  function guard(on) { for (const c of corners) { const d = on && lap?.s != null ? ((c.s - lap.s + LENGTH * 1.5) % LENGTH) - LENGTH / 2 : 99, hold = d < T.corners.time * Math.max(6, V.speed) && d > -T.corners.past; for (const m of c.stops) m.hidden = !hold; } }
  const put = (g) => { if (!g || gates.some((q) => q.g === g) || taken(g) || crossed(g) || (phase === 'run' && lap.t !== null && arrives(g) < 0.7)) return; const m = createGate(T.gate); m.group.position.set(g.x, 0, g.z); m.group.rotation.y = g.yaw; ctx.root.add(m.group); const c = new THREE.Mesh(chevrons(), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); c.position.y = 0.033; c.renderOrder = 1; m.group.add(c); gates.push({ g, m, c }); };
  function setGates() { for (const q of gates.slice()) if (arrives(q.g) > 1.3 && crossed(q.g)) clear(q.g, 'miss'); put(lap.next); put(lap.after); for (const q of gates) q.m.set(q.g === lap.next ? 'next' : 'after'); }
  function clear(g, how) { const i = gates.findIndex((q) => q.g === g); if (i < 0) return; const [q] = gates.splice(i, 1); if (how === 'miss') popOut(q.m.group, 0.25, () => q.m.dispose()); else { q.m.pass(); past.push(q); } q.c.visible = false; q.c.material.dispose(); }

  // ---- phases
  function ready() {
    phase = 'ready'; t = 0; lamps = 0; pushed = -1; away = 0; before = V.slowK ?? 1; V.slowK = 0; lane = V.opts.keepsLane; V.opts.keepsLane = false;      // (the gates do not lie in the middle of the lanes: nothing pulls at the wheel)
    quiet(true); ghost?.dispose?.(); ghost = ghostCar(key); board({ key, speed: V.maxSpeed() }); P.board.setNow(null);
    lap = createLap({ speed: V.maxSpeed(), half: V.width / 2, on: said, stands: (g) => gates.some((q) => q.g === g) }); lap.begin(V.pos.x, V.pos.z); setGates(); kerbs(true); events.emit('trial:ready', { key });
  }
  function go() {
    phase = 'run'; t = 0; P.arch.setLights(3, 'green'); ctx.sfxAt('trial-go', V.pos, true); rec().starts = (rec().starts || 0) + 1;
    const quick = pushed >= 0 && pushed < T.quick; lap.begin(V.pos.x, V.pos.z, quick); if (quick) kick(3); armed = false; events.emit('trial:go', { key, quick });
  }
  /** Dust from the rear wheels, to both sides (behind it the picture ends): it pulls. */
  function kick(n = 1) { const s = Math.sin(V.yaw), c = Math.cos(V.yaw), l = V.length * 0.3, w = V.width / 2 + 0.1; for (let i = 0; i < n; i++) for (const q of [-1, 1]) ctx.fx.dust?.(_v.set(V.pos.x - s * (l - i * 0.5) + c * q * w, 0.12, V.pos.z - c * (l - i * 0.5) - s * q * w)); }
  /** One step of pace more: a note higher, the car sits back on its springs, dust from the wheels, the picture draws back a little. */
  function faster(pace) { ctx.sfxAt('gate-pass', V.pos, true, { gate: pace, of: T.pace.most + 1 }); squash = 1; kick(3); }
  function said(what, e) {
    if (what === 'gate') { if (e.clean) faster(e.pace); else { const q = gates.find((o) => o.g === e.gate); q?.m.knock(e.knocked < 0 ? -1 : 1, 1.4 * e.knocked, 1.1 * V.speed); ctx.sfxAt('cone', V.pos, true); } clear(e.gate, 'pass'); setGates(); }
    else if (what === 'pass') faster(e.pace); else if (what === 'miss' || what === 'none') { clear(e.gate, 'miss'); setGates(); } else if (what === 'slip') { ctx.sfxAt('thud', V.pos, true); ctx.fx.dust?.(_v.set(V.pos.x, 0.3, V.pos.z)); }
  }
  /** Over the line. */
  function line() {
    ctx.sfxAt('trial-lap', V.pos, true); const l = lap.last; side = 0; if (!l) { if (ghost) ghost.gone = false; return; }
    const R = rec(), was = R.best[key], time = Math.round(l.time * 100) / 100, speed = V.maxSpeed(), m = medalFor(time, speed), better = !was || time < was.t, medal = m && RANK[m] > (RANK[was?.m] || 0) ? m : was?.m || '';
    R.laps = (R.laps || 0) + 1; R.last = key; R.speed = speed; R.now = time; if (better || medal !== (was?.m || '')) R.best[key] = { t: better ? time : was.t, m: medal, g: better ? (l.ghost.length <= T.ghost.most ? l.ghost : '') : was.g };
    board({ key, speed }); if (better) P.board.flash(); if (m) { ctx.sfxAt('trial-medal', V.pos, true, { band: RANK[m] }); prize(m); } if (better && was) ctx.sfxAt('trial-record', V.pos, true); if (m === 'gold' || (better && was)) party = 3; if (m || better) ctx.walkers?.wave?.(V.pos, 3);
    say(time, m, better && !!was); if (better) { ghost?.dispose(); ghost = ghostCar(key); } if (ghost) ghost.gone = false; save(); events.emit('trial:lap', { key, time, medal: m, record: better, clean: l.clean, gates: l.gates, passed: l.passed });
  }
  /** Paper from both kerbs, three times one after the other, each a little ahead: he drives through all of it. (One burst stands still on the road and is behind him at once.) */
  function cheer(dt) { if (party <= 0 || (partyT -= dt) > 0) return; party--; partyT = 0.2; if (!V) return; for (const q of [-1.9, 1.9]) { const c = place(lap.s + V.speed * 0.42 + 1, q); ctx.fx.confetti({ x: c.x, y: -0.4, z: c.z, size: 1.9 }); } }
  /** Once a day a small prize for a medal, for the best one of the day. */
  function prize(m) {
    const R = rec(); if (R.day !== today()) { R.day = today(); R.paid = 0; } const n = RANK[m], had = R.paid || 0; if (n <= had) return; R.paid = n; const round = (v) => { const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1); return Math.round(v / step) * step; };
    const cash = round(Math.max(T.prize.least, townIncome() * (T.prize.minutes[n - 1] - (had ? T.prize.minutes[had - 1] : 0)))); addCash(cash, null, { gift: true }); if (n === 3) addGems(T.prize.gems); due = { t: 2.2, cash, gems: n === 3 ? T.prize.gems : 0 };
  }
  /** The time over the roof for a moment, in the colour of its medal. */
  function say(time, m, best) { tag?.remove(); tag = new Tag({ text: time.toFixed(1), kind: 'info' }, 2.7); tagT = 2.6; const el = tag.label.el; if (el) { el.classList.add('lap-time'); if (m) el.dataset.medal = m; else delete el.dataset.medal; el.classList.toggle('best', best); } }
  function untag() { if (!tag) return; const el = tag.label.el; el?.classList.remove('lap-time', 'best'); if (el) delete el.dataset.medal; tag.remove(); tag = null; }
  function quiet(on) { if (on === calm) return; calm = on; ui.calm(on); }
  /** Over, without a word. */
  function stop() {
    if (V) { V.slowK = phase === 'ready' ? before : 1; V.opts.keepsLane = lane; V.group.scale.set(1, 1, 1); } phase = 'idle'; t = party = partyT = 0; armed = false; for (const q of gates.slice()) clear(q.g, 'miss'); if (ghost) ghost.gone = true; for (const o of [...aside]) letGo(o); guard(false); ctx.streets?.calm('trial', null); quiet(false); kerbs(false); ui.nudge(null); ctx.cam.reset?.(); P.arch.setLights(0); lap = null; events.emit('trial:over', {});
  }

  /** People at the kerb let him by: nobody steps onto a crossing he reaches within T.kerb seconds. (pedestrians.js asks its own clear(); while a lap runs it asks here first.) */
  function kerbs(on) {
    const W = ctx.walkers; if (!W || on === !!W.clear0) return; if (!on) { W.clear = W.clear0; W.clear0 = null; return; } W.clear0 = W.clear;
    const at = W.CROSS.map((c) => locate((c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2).s); W.clear = (i, who) => { const d = (at[i] - (lap?.s ?? 0) + LENGTH) % LENGTH; return d > 3 + T.kerb * Math.max(6, V?.speed || 0) && d < LENGTH - 3 && W.clear0(i, who); };
  }

  /**
   * Whoever stands or walks on the pavement he comes onto steps back from the kerb and waits there until he is past; who is on a crossing stops short of him. (The crowd's own way of making room, crowd.js: `back` for somebody
   * under way, `away` for who stands.) Where the wall behind them is too near the way keeps him off instead: he is pushed back towards the street, softly.
   */
  const no = () => false, letGo = (o) => { if (aside.delete(o)) delete o.giveWay; };
  function pavement(dt) {
    const K = T.aside, v = V.speed, L = V.length / 2, h = place(lap.s, 0).yaw, w = V.width / 2 + L * 0.8 * Math.abs(Math.sin(V.yaw - h)), drift = v * Math.sin(V.yaw - h); let off = 0; slow = 1;      // (not from vx, vz: our own push would be in it)
    for (const o of ctx.crowd?.list || []) {
      if (o.sitting || Math.abs(o.pos.x - V.pos.x) > 15 || Math.abs(o.pos.z - V.pos.z) > 15) continue; const q = locate(o.pos.x, o.pos.z, lap.s, 14); if (!q) continue;
      const ds = ((q.s - lap.s + LENGTH * 1.5) % LENGTH) - LENGTH / 2, tt = Math.max(0, ds - L) / Math.max(2, v), side = Math.sign(q.lat) || 1, out = side * q.lat; if (ds < -L - 0.5 || tt > K.see || out > 5) { letGo(o); continue; }
      const now = side * lap.lat + w, u = Math.min(tt, 0.6), f = locate(V.pos.x + Math.sin(V.yaw) * v * u, V.pos.z + Math.cos(V.yaw) * v * u, lap.s, 14), reach = Math.max(now, f ? side * f.lat + w : now), room = out - reach, mine = aside.has(o);      // (straight on from here: out of a bend that is onto the pavement)
      const need = now + K.air - out, keep = (most, t1) => { if (need > 0 && need < most && tt < t1 && need > Math.abs(off)) off = -side * need; };
      if (out < K.kerb) { if (tt < 0.35 && room > 0 && room < 1.1) o.back = { t: 0.3, way: [] }; keep(0.8, 0.25); continue; }
      if (room > K.room && !mine) continue; aside.add(o); o.giveWay = no; o.waving = 0; let to = null;
      if (room < K.step - 0.1) search: for (const on of [0, 0.7, 1.4]) for (const more of [K.step, 0.7, 0.5, 0.35]) { const p = place(q.s + on, side * Math.min(out + 1.4, reach + more)); if (reach + more > out + 0.08 && !ctx.crowd.hits(p.x, p.z, 0.16, o)) { to = p; break search; } }      // (a bench behind them: a step farther along)
      if (to) o.cur = Math.max(o.cur, K.speed); if (o.path.length) o.back = { t: 0.4, way: to ? [to] : [] }; else if (to) o.away = { x: to.x, z: to.z, x0: o.away?.x0 ?? o.pos.x, z0: o.away?.z0 ?? o.pos.z, t: 0.5 }; else if (o.away) o.away.t = 0.5;
      keep(2.6, 0.7); if (need > K.air && need < 2.6 && ds > 0) slow = Math.min(slow, clamp((ds - L - 0.8) / 5, 0, 1));      // (no room to either side: a bus there, the wall here. It brakes for them)
    }
    if (off) { const most = (K.push + Math.max(0, -Math.sign(off) * drift)) * dt, m = clamp(off * Math.min(1, 18 * dt), -most, most); _was.copy(V.pos); V.pos.x += Math.cos(h) * m; V.pos.z -= Math.sin(h) * m; V.collide(V.pos, _was, dt); }
  }

  // ---- every frame
  function idle(dt) {
    const v = pl.vehicle, k = keyOf(v), d = k ? Math.hypot(v.pos.x - BOX.x, v.pos.z - BOX.z) : 99; V = k ? v : null; key = k;
    // somebody who could drive a lap is near: the lamps run along the roof, the box on the road glows, the board shows this car's times
    const on = d < T.near, name = on ? k + v.maxSpeed().toFixed(1) : ''; boxK += ((on ? 1 : 0) - boxK) * damp(4, dt); P.box.material.opacity = 0.42 + boxK * (0.4 + 0.18 * Math.sin(t * 5)); if (on !== (shown !== '')) ctx.streets?.calm('trial', on ? T.traffic : null);
    if (name !== shown) { shown = name; if (on) board({ key: k, speed: v.maxSpeed() }); else P.arch.setLights(0); } if (on) P.arch.setLights(d > 2.2 ? Math.floor(t * 3) % 4 : 0, 'red');
    if (!armed) { if (d > T.again) armed = true; still = 0; return; }
    const inside = k && Math.abs(v.pos.x - BOX.x) < T.stopBox.x && Math.abs(v.pos.z - BOX.z) < T.stopBox.z && Math.abs(angleDiff(v.yaw, BOX.yaw)) < 0.7; still = inside && v.speed < 0.5 ? still + dt : 0; if (still > T.stopBox.time) { still = 0; ready(); }
  }
  function lights(dt) {
    if (keyOf(V) !== key || pl.vehicle !== V) { stop(); return; } const i = input.vector, ahead = i.mag > 0.3 && (i.x * WEST.x + i.z * WEST.z) / (Math.hypot(i.x, i.z) || 1) > 0.35; ctx.streets?.calm('trial', 0);
    pushed = ahead ? (pushed < 0 ? 0 : pushed + dt) : -1; away = i.mag > 0.4 && !ahead ? away + dt : 0; if (away > T.leave) { stop(); return; }      // the stick leads somewhere else: he drives on
    if ((rec().starts || 0) < T.hints) ui.nudge(t > T.lamp * 2.2 ? 'go' : null);
    const n = Math.min(3, Math.floor(t / T.lamp)); if (n > lamps) { lamps = n; P.arch.setLights(n, 'red'); ctx.sfxAt('trial-light', V.pos, true); } if (pushed >= 0 && t % 0.3 < dt && lamps) kick(1); look(dt, 6); setGates(); bowled(); if (t > T.lamp * 3 + T.hold) go();
  }
  function run(dt) {
    if (pl.vehicle !== V || V.mode !== 'driven' || keyOf(V) !== key) { stop(); return; }
    if (t > 1.2) { ui.nudge(null); if (t < 1.2 + dt) P.arch.setLights(0); } if (t < 0.25 && lap.pace === 0 && pushed < 0 && input.vector.mag > 0.3) { pushed = 0; lap.pace = 1; kick(3); }      // off with the green light: a quick start
    const r = lap.step(dt, V.pos.x, V.pos.z, pushT); if (r === 'line') { line(); setGates(); } else if (r === 'off') { why = lap.over; stop(); return; }
    if (Math.abs(V.pos.z - T.ring.south) < 2.5) { others(ctx.allCars); others(ctx.traffic.cars); } pavement(dt); setGates(); bowled(); guard(true);
    // what the pace looks like: the car sits back at every shove; at full pace its wheels leave a little dust behind
    squash = Math.max(0, squash - dt / 0.42); const u = squash > 0 && nearest(V.pos.x, V.pos.z).d > V.length / 2 + 0.5 ? Math.sin(squash * Math.PI) : 0;      // (not longer than it is with somebody right beside it)
    V.group.scale.set(1 - 0.03 * u, 1 - 0.05 * u, 1 + 0.07 * u); if (lap.pace >= T.pace.most && V.speed > 5 && (puff -= dt) <= 0) { puff = 0.3; dusty = -dusty; const q = Math.sin(V.yaw), c = Math.cos(V.yaw); ctx.fx.dust?.(_v.set(V.pos.x - q * V.length * 0.4 + c * dusty * 0.7, 0.12, V.pos.z - c * V.length * 0.4 - q * dusty * 0.7)); }
    V.slowK = lap.boost * slow; look(dt, V.speed); cheer(dt); if (lap.t !== null && r !== 'line') P.board.setNow(Math.floor(lap.t * 10) / 10);
  }
  /** Whoever drives or stands on the street near him: overtaken without a touch lets the car run faster, like a gate. */
  function others(list) { for (const c of list) { if (c.gone || c.mode === 'gone' || Math.abs(c.pos.x - V.pos.x) > 9 || Math.abs(c.pos.z - V.pos.z) > 3.5) continue; const q = locate(c.pos.x, c.pos.z, lap.s, 12); if (q) lap.pass(c, q.s, q.lat, c.speed || 0, V.speed); } }
  /** The camera looks along the way, farther the faster: into a bend before it comes. */
  function look(dt, v) {
    const K = T.look, zoom = clamp(K.zoom[0] + (v - K.zoom[2]) * K.zoom[1], 1.2, K.most) + lap.kick * K.punch, side = K.half * zoom - K.room, q = place((lap.s ?? 0) + v * K.time, 0), k = damp(9, dt), x = clamp((q.x - V.pos.x) * 1.15, -side, side) + V.vx * K.lag, z = clamp(q.z - V.pos.z, -K.north, K.south) + V.vz * K.lag;
    leadX += (x - leadX) * k; leadZ += (z - leadZ) * k; ctx.cam.lead(leadX, leadZ, zoom);
  }
  function ghosts(dt) {
    if (!ghost) return; const on = phase === 'run' && lap?.t !== null && lap?.t !== undefined && !ghost.gone && lap.t < ghost.time; ghost.fade = clamp(ghost.fade + (on ? dt * 4 : -dt * 3), 0, 1); ghost.setFade(ghost.fade); if (ghost.gone && ghost.fade <= 0) { ghost.dispose(); ghost = null; return; } if (!lap || lap.t === null) return;
    const q = ghost.run.at(lap.t, ghost.at), g = ghost.group; g.position.set(q.x, 0, q.z); g.rotation.y = q.yaw; ghost.giveWay(V.group); if (!on) return; const d = q.s - lap.run, n = d > 0.6 ? 1 : d < -0.6 ? -1 : side; if (side && n !== side && Math.abs(d) < 4) ctx.sfxAt('ghost-by', V.pos, true); side = n;
  }

  const playing = () => phase !== 'idle'; ctx.guide?.toys?.push(playing);
  const sys = {
    get busy() { return phase !== 'idle'; }, get phase() { return phase; }, get lap() { return lap; }, get props() { return P; }, get ghost() { return ghost; }, gates, /** cones other cars have knocked over */ bowled: 0, corners,
    state: () => ({ phase, key, why, t: +t.toFixed(2), lamps, lap: lap && { t: lap.t === null ? null : +lap.t.toFixed(2), s: +(lap.s ?? 0).toFixed(1), run: +lap.run.toFixed(1), pace: lap.pace, clean: lap.clean, next: lap.index }, ghost: !!ghost, best: Object.fromEntries(Object.entries(rec().best).map(([k, b]) => [k, [b.t, b.m, b.g.length]])) }),
    /** Checks and the dev console: puts the vehicle one drives into the box. */ set() { const v = pl.vehicle; if (!v) return false; v.pos.x = BOX.x; v.pos.z = BOX.z; v.yaw = BOX.yaw; v.speed = 0; armed = true; return true; }, BOX,
    update(dt) {
      if (!P) { if (!districtOpen(T.needs)) return; make(); } t += dt;
      if (V && phase === 'run') { const dx = V.vx, dz = V.vz, want = V.speed; pushT = want > 2.5 ? Math.max(0, want - Math.hypot(dx, dz)) : 0; }
      if (phase === 'idle') idle(dt); else if (phase === 'ready') lights(dt); else run(dt);
      ghosts(dt); P.board.update(dt); for (const q of gates) { q.m.update(dt); const on = lap && q.g === lap.next; q.c.material.opacity += ((on ? 0.72 + 0.28 * Math.sin(t * 9) : 0.16) - q.c.material.opacity) * damp(8, dt); } for (let i = past.length - 1; i >= 0; i--) if (!past[i].m.update(dt)) { past[i].m.dispose(); past.splice(i, 1); }
      if (tag) { if ((tagT -= dt) <= 0 || !V) untag(); else tag.place(V.pos.x + clamp(leadX, -2.6, 2.6), 0, V.pos.z); }
      if (due && (due.t -= dt) <= 0) { const p = (V || pl).pos, at = { x: p.x + clamp(leadX, -2, 2), y: 2.2, z: p.z }; ui.floatText(at, '+$' + fmt(due.cash), 'cash'); if (due.gems) ui.floatText({ ...at, y: 3 }, '+' + due.gems, 'gem'); due = null; }      // (after the time, not on top of it)
    },
    dispose() { if (phase !== 'idle') stop(); untag(); ghost?.dispose(); ghost = null; for (const q of [...gates, ...past]) q.m.dispose(); gates.length = past.length = 0; for (const c of corners) for (const m of c.stops) { const i = ctx.movers.indexOf(m); if (i >= 0) ctx.movers.splice(i, 1); } if (P) { P.arch.dispose(); P.line.dispose(); P.board.dispose(); } },
  };
  if (typeof window !== 'undefined') queueMicrotask(() => { if (window.__game) window.__game.trial = () => sys.state(); });
  return sys;
}
