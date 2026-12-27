// The time trial in the page (one silent tab, ?autoplay&save=<role>, 430 x 932):
//   const q = await import('/tools/gameplay-check/browser/page-trial.mjs'); await q.ready();          into the truck, onto Main Street (q.ready('gt') a restored one, 'classic' any)
//   q.bot({ lag: .2, slip: .08 }) drives laps with the real stick object, q.bot(null) stops; q.laps() what they took; __game.trial() what goes on
//   Films and sheets with the clock in our hands: const ps = await q.stage(5314); await q.film(ps, 'arrive' | 'lights' | 'lap' | 'harbor' | 'line' | 'second' | 'classic'); await q.sheet(ps, 'g5c-trial-start')
import { aimer } from '../lib/trial-thumb.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n, g = () => window.__game, T = () => g().world.trial, mod = (n) => import(/* @vite-ignore */ url(n));
export const stick = { x: 0, z: 0, mag: 0 };
let aim = null, R = null, log = [], loop = false, last = 0, drive = null;
let real = null;      // the thumb's own stick
export const laps = () => log, rules = () => R;
export async function steer(on = true) { const { input } = await mod('/src/core/input.js'); real ||= Object.getOwnPropertyDescriptor(input, 'vector'); Object.defineProperty(input, 'vector', on ? { get: () => stick, configurable: true } : { ...real, configurable: true }); }
export async function ready(kind = 'tow') {
  [...document.querySelectorAll('button')].filter((b) => /collect|explore/i.test(b.textContent)).forEach((b) => b.click()); R = await mod('/src/game/trial-lap.js'); const { events } = await mod('/src/core/events.js'); if (!log.on) { log.on = true; events.on('trial:lap', (e) => log.push(e)); } await steer();
  if (g().world.rescue) g().world.rescue.paused = true; const id = kind === 'tow' ? 'tow' : g().world.vehicles.list.find((v) => v.id === kind || v.classic?.id === kind || (kind === 'classic' && v.id.startsWith('classic')))?.id; if (!id) return 'no such car here';
  g().player.mode === 'foot' && g().drive(id); for (let i = 0; i < 150 && g().player.vehicle?.mode !== 'driven'; i++) await new Promise((r) => setTimeout(r, 60)); const v = g().player.vehicle; if (!v) return 'not in it'; v.pos.x = 34; v.pos.z = -22.8; v.yaw = -Math.PI / 2; return v.id;      // (out of the showroom at once: standing on its turntable he would get out again)
}
const others = () => [...g().world.allCars.filter((c) => c.mode !== 'gone'), ...g().world.traffic.cars.filter((c) => !c.gone)].map((c) => ({ x: c.pos.x, z: c.pos.z, v: c.speed || 0 }));
/** One frame of the thumb (called by the loop below, or by a film frame by frame). */
export function think(dt) { const v = g().player.vehicle, t = T(); if (drive) { drive(v, t, dt); return; } if (!aim || !v) { stick.mag = 0; return; } if (t.phase === 'run' && t.lap) { const a = aim(dt, t.lap, v.pos, v.speed); stick.x = Math.sin(a); stick.z = Math.cos(a); stick.mag = 1; } else if (t.phase === 'ready') { stick.x = -1; stick.z = 0; stick.mag = t.state().t > 2.1 ? 1 : 0; } else stick.mag = 0; }
function run() { if (!loop) return; const n = performance.now(); think(Math.min(0.05, (n - last) / 1000 || 0.016)); last = n; requestAnimationFrame(run); }
export function bot(o = {}) { drive = null; aim = o ? aimer(R, Math.random, { cars: others, ...o }) : null; if (!loop) { loop = true; last = performance.now(); run(); } if (!o) stick.mag = 0; return T().phase; }
/**
 * By hand: a real finger on the glass, with a person's delay. It sees a gate only when it is in the picture (first laps), after `learn` laps it knows the way and turns in time (about half as late); its thumb is `lag` s late,
 * trembles, and moves over the glass no faster than a thumb does (px/s); before a start it waits for green. q.hands({ lag: .27, slip: .07, learn: 2 }), q.hands(null) lifts it.
 */
let hand = null;
export async function hands(o = {}) {
  aim = null; if (!o) { if (hand) lift(); hand = null; drive = null; return 'off'; } await steer(false);
  const { lag = 0.27, slip = 0.07, learn = 2, fast = 900, quick = 0.2 } = o, mk = (see, late) => aimer(R, Math.random, { cars: others, lag: late, slip, see }), eyes = mk(14, lag), knows = mk(Infinity, lag * 0.55), n0 = log.length;
  hand = { x: 215, y: 720, dx: 0, dy: 0, down: false, green: 0 };
  drive = (v, t, dt) => {
    let a = null; if (t.phase === 'run') { hand.green += dt; if (hand.green > quick) a = t.lap ? (log.length - n0 >= learn ? knows : eyes)(dt, t.lap, v.pos, v.speed) : null; } else hand.green = 0;
    if (a === null) { if (hand.down) lift(); return; } if (!hand.down) { hand.x = 150 + Math.random() * 130; hand.y = 690 + Math.random() * 90; hand.dx = hand.dy = 0; hand.down = true; fire('pointerdown'); }
    const wx = Math.sin(a) * 58 - hand.dx, wy = Math.cos(a) * 58 - hand.dy, d = Math.hypot(wx, wy), k = Math.min(1, (fast * dt) / (d || 1)); hand.dx += wx * k; hand.dy += wy * k; fire('pointermove');
  };
  if (!loop) { loop = true; last = performance.now(); run(); } return 'on';
}
function fire(type) { const x = hand.x + hand.dx, y = hand.y + hand.dy, el = type === 'pointerdown' ? document.elementFromPoint(x, y) || document.querySelector('canvas') : window; el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y })); }
function lift() { fire('pointerup'); hand.down = false; }
export const box = () => T().set();
/** Out of this vehicle, into that one ('gt', 'tow'), and into the box: with the clock held (ps) or not. */
export async function change(ps, kind) { bot(null); const pl = g().player, L = g().world.vehicles.list, v = L.find((x) => x.id === kind || x.classic?.id === kind); if (pl.vehicle) { pl.exitVehicle(); await ps.runTo(() => pl.mode === 'foot' && !pl.vehicle, 8); } g().drive(v.id); await ps.runTo(() => pl.vehicle === v && v.mode === 'driven', 12); if (pl.vehicle !== v) return 'not in it: ' + pl.mode; v.pos.x = 34; v.pos.z = -22.8; v.yaw = -Math.PI / 2; await ps.run(0.5); return v.id; }
/** The clock in our hands (page-strip.mjs). */
export async function stage(port = 5314) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold(); await new Promise((r) => setTimeout(r, 200)); if (!loop) bot(null); return ps; }
/** The whole picture, what lies between the HUD and the thumb, n times. */
export const sheet = (ps, name, o = {}) => ps.strip(name, { every: 0.35, n: 12, cols: 6, at: () => { const v = g().player.vehicle; return { x: v.pos.x, z: v.pos.z }; }, k: 1, tall: 1.3, cell: 300, ...o });
/** A lap with one picture of every gate, `far` metres before it (the next one after a reload or a change: does anything stand between it and the camera? onGate: close to the gate, k: how much of the picture's width). await q.gates(ps, 'gates-9', 9) */
export async function gates(ps, name, far = 9, { cols = 5, cell = 260, tall = 1.25, k = 1, onGate = false } = {}) {
  bot(null); await ps.run(6); bot({ lag: 0.14, slip: 0.05 }); if (T().phase !== 'run') { box(); await ps.runTo(() => T().phase === 'run' && T().lap?.t !== null, 12); } await ps.runTo(() => T().lap?.t !== null && T().lap?.t < 0.6, 40);
  const n = R.GATES.length, out = document.createElement('canvas'), c = out.getContext('2d'), src = g().engine.renderer.domElement, ch = Math.round(cell * tall), got = []; out.width = cols * cell; out.height = Math.ceil(n / cols) * ch; c.font = '600 15px system-ui';
  for (let i = 0; i < 60 * 60 && got.length < n && T().phase === 'run'; i++) {
    const l = T().lap, q = l.next, d = q ? (q.s - l.s + R.LENGTH * 1.5) % R.LENGTH - R.LENGTH / 2 : 99, hit = l.t !== null && !got.includes(q.i) && d < far && q.i === got.length; ps.frame(1 / 60, hit); if (!hit) { if (i % 60 === 59) await new Promise((r) => setTimeout(r)); continue; }
    const E = g().engine, V3 = g().player.pos.constructor, P = onGate ? q : g().player.vehicle.pos, v = new V3(P.x, 0.6, P.z).project(E.camera), w = src.width * k, h = w * tall, y = Math.min(src.height - h, Math.max(0, (0.5 - v.y * 0.5) * src.height - h * (onGate ? 0.5 : 0.55))), x = Math.min(src.width - w, Math.max(0, (v.x * 0.5 + 0.5) * src.width - w / 2)), X = (got.length % cols) * cell, Y = Math.floor(got.length / cols) * ch; got.push(q.i);
    c.drawImage(src, x, y, w, h, X, Y, cell, ch); c.fillStyle = '#000a'; c.fillRect(X, Y, 84, 20); c.fillStyle = '#fff'; c.fillText(`${q.i}  s ${q.s}`, X + 4, Y + 15);
  }
  await ps.post(name, out); return `${got.length} of ${n}`;
}
/** What stands between the game's camera and a gate at s, lat (cones, bar, arrows): rays from the camera as it is just now, moved so that the gate lies where it does when one drives up to it. -> parts hidden, 0 to 1, and by what */
export async function hidden(s, lat, { lead = 3.5 } = {}) {
  const THREE = await mod('/deps/three.js'), E = g().engine, w = g().world, cam = E.camera, t = R.place(s - lead, 0), q = R.place(s, lat), off = cam.position.clone().sub(E.camTarget), eye = new THREE.Vector3(t.x, 0, t.z).add(off), T0 = w.trial, W = 1.35;
  if (!hidden.list) { hidden.list = []; const no = new Set([...T0.gates.flatMap((x) => [x.m.group]), T0.ghost?.group, g().player.vehicle?.group, g().player.group, ...w.allCars.map((c) => c.group), ...w.traffic.cars.map((c) => c.group), ...(w.crowd?.list || []).map((o) => o.group)]); (function walk(o) { if (no.has(o) || o.visible === false) return; if (o.isMesh && o.geometry?.attributes?.position && !o.isSkinnedMesh) hidden.list.push(o); o.children.forEach(walk); })(E.scene); E.scene.updateMatrixWorld(true); }
  const c = Math.cos(q.yaw), n = Math.sin(q.yaw), at = (x, y, z) => new THREE.Vector3(q.x + c * x + n * z, y, q.z - n * x + c * z), sets = { cones: [], bar: [], arrows: [] };
  for (const e of [-W, W]) for (const y of [0.12, 0.45]) for (const x of [-0.12, 0.12]) sets.cones.push(at(e + x, y, 0)); for (let i = -4; i <= 4; i++) sets.bar.push(at(i * 0.25, 0.09, 0)); for (let i = 0; i < 3; i++) for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) sets.arrows.push(at(x, 0.09, -1.3 - i * 0.95 - Math.abs(x) * 0.68));
  const ray = new THREE.Raycaster(), out = {}, by = {}; for (const k in sets) { let hit = 0; for (const p of sets[k]) { const d = eye.clone().sub(p), l = d.length(); ray.set(p, d.normalize()); ray.far = l; ray.near = 0.05; const box = hidden.list.filter((o) => { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); return true; }), h = ray.intersectObjects(box, false).find((x) => x.point.y > 0.12); if (h) { hit++; by[h.object.name || h.object.parent?.name || h.object.type] = (by[h.object.name || h.object.parent?.name || h.object.type] || 0) + 1; } } out[k] = +(hit / sets[k].length).toFixed(2); }
  return { s, ...out, by };
}
const go = (x, z, mag = 1) => (v) => { const d = Math.hypot(x - v.pos.x, z - v.pos.z); stick.x = (x - v.pos.x) / (d || 1); stick.z = (z - v.pos.z) / (d || 1); stick.mag = d < 1.2 ? 0 : d < 4 ? 0.45 : mag; };
/** Drives to a place like a thumb that eases off (null: nothing). */
export function to(x, z, mag = 1) { aim = null; drive = x === null ? null : go(x, z, mag); if (!loop) { loop = true; last = performance.now(); run(); } }
/** Round the same way without a lap: lat = metres from the middle of the street, null = from gate to gate like a lap. */
export function along(lat = null) {
  aim = null; let s = null; drive = (v) => { const w = R.locate(v.pos.x, v.pos.z, s) || R.locate(v.pos.x, v.pos.z); s = w.s; const n = R.GATES.find((x) => x.s > s + 0.5 && x.s < s + 14), q = R.place(s + 3.6, lat ?? n?.lat ?? 0.98); stick.x = q.x - v.pos.x; stick.z = q.z - v.pos.z; const d = Math.hypot(stick.x, stick.z) || 1; stick.x /= d; stick.z /= d; stick.mag = 1; }; if (!loop) { loop = true; last = performance.now(); run(); }
}
/** What a lap costs against ordinary driving on the same way: real time, tab in the foreground (await q.rate(4, 14): four times each in turn, 14 s). -> a line for each run and the middle of them */
export async function rate(n = 4, sec = 14) {
  const E = g().engine, info = E.renderer.info, wait = (ms) => new Promise((r) => setTimeout(r, ms)), rows = [], mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1];
  const one = async (kind) => {
    if (kind === 'lap') { drive = null; bot(null); for (let i = 0; i < 80 && T().phase !== 'idle'; i++) await wait(100); await wait(300); box(); bot({ lag: 0.14, slip: 0.05 }); for (let i = 0; i < 120 && !(T().phase === 'run' && T().lap?.t > 1); i++) await wait(100); } else { along(); for (let i = 0; i < 120 && T().phase !== 'idle'; i++) { if (T().phase !== 'idle') { aim = null; drive = null; stick.mag = 0; } await wait(100); } along(); await wait(2500); }
    const d = [], calls = [], tris = []; let t0 = performance.now(), end = t0 + sec * 1000, zoom = 0, way = 0; const v = g().player.vehicle, p = { x: v.pos.x, z: v.pos.z };
    await new Promise((ok) => { const f = (t) => { const now = performance.now(); d.push(now - t0); t0 = now; calls.push(info.render.calls); tris.push(info.render.triangles); way += Math.hypot(v.pos.x - p.x, v.pos.z - p.z); p.x = v.pos.x; p.z = v.pos.z; zoom += E.camera.position.y; now < end ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); d.shift();
    rows.push({ kind, phase: T().phase, fps: +((d.length * 1000) / d.reduce((a, b) => a + b, 0)).toFixed(1), ms: +mid(d).toFixed(1), p95: +[...d].sort((a, b) => a - b)[Math.floor(d.length * 0.95)].toFixed(1), long: d.filter((x) => x > 34).length, calls: mid(calls), tris: Math.round(mid(tris) / 1000), cam: +(zoom / calls.length).toFixed(1), mps: +(way / sec).toFixed(1), hidden: document.hidden });
  };
  for (let i = 0; i < n; i++) { await one(i % 2 ? 'plain' : 'lap'); await one(i % 2 ? 'lap' : 'plain'); } bot(null); const sum = {}; for (const k of ['lap', 'plain']) { const l = rows.filter((r) => r.kind === k); sum[k] = Object.fromEntries(['fps', 'ms', 'p95', 'long', 'calls', 'tris', 'cam', 'mps'].map((q) => [q, mid(l.map((r) => r[q]))])); } return { sum, rows };
}
/** The same without the screen's 60 a second: the clock in our hands, every frame drawn and waited for (readPixels). kinds: 'lap', 'plain', and a lap without 'ghost', without 'gates', with the picture as in ordinary driving 'near'. Milliseconds: mean (the page's clock only knows whole ones), 95 of 100 */
export async function cost(ps, kinds = ['lap', 'plain', 'plain', 'lap', 'ghost', 'gates', 'near'], sec = 9) {
  const E = g().engine, gl = E.renderer.getContext(), px = new Uint8Array(4), now = window.__realTime.now, info = E.renderer.info, mid = (l, k = 0.5) => +[...l].sort((x, y) => x - y)[Math.floor(l.length * k)].toFixed(2), rows = [], C = g().world.cam, lead0 = C.lead;
  for (const kind of kinds) {
    const lap = kind !== 'plain'; bot(null); await ps.run(5); C.lead = kind === 'near' ? (x, z) => lead0.call(C, x, z, 1.15) : lead0; if (lap) { box(); bot({ lag: 0.14, slip: 0.03 }); await ps.runTo(() => T().phase === 'run' && T().lap?.t > 0.5, 20); } else { const v = g().player.vehicle; v.pos.x = 24; v.pos.z = -21; v.yaw = -Math.PI / 2; along(); await ps.run(2); }
    const all = [], draw = [], calls = [], tris = []; for (let i = 0; i < sec * 60; i++) { if (kind === 'ghost' && T().ghost) T().ghost.group.visible = false; if (kind === 'gates') for (const q of T().gates) q.m.group.visible = false; ps.frame(1 / 60, false); const t = now(); ps.frame(1 / 600, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); draw.push(now() - t); calls.push(info.render.calls); tris.push(info.render.triangles / 1000); if (i % 30 === 29) await new Promise((r) => setTimeout(r)); }
    rows.push({ kind, phase: T().phase, mean: +(draw.reduce((a, b) => a + b, 0) / draw.length).toFixed(2), p95: mid(draw, 0.95), calls: mid(calls), tris: mid(tris) });
  }
  C.lead = lead0; bot(null); return rows;
}
/** The time over the roof and the white stick are HTML: drawn in by hand. */
function over(k, w) {
  const root = document.getElementById('ui').getBoundingClientRect(), q = w / root.width, tag = document.querySelector('.lap-time b'); if (tag) { const r = tag.getBoundingClientRect(), x = (r.left - root.left) * q, y = (r.top - root.top) * q, m = tag.parentElement.dataset.medal; k.fillStyle = { gold: '#ffc93c', silver: '#e3ebf2', bronze: '#d98d52' }[m] || 'rgba(47,72,88,.93)'; k.beginPath(); k.roundRect(x, y, r.width * q, r.height * q, 8); k.fill(); k.fillStyle = m ? '#33414d' : '#fff'; k.font = '700 ' + 28 * q + 'px Fredoka, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(tag.textContent, x + (r.width * q) / 2, y + (r.height * q) / 2 + 1); k.textAlign = 'left'; k.textBaseline = 'alphabetic'; }
  if (g().player.vehicle) { const X = 215 * (w / 430), Y = 760 * (w / 430); k.strokeStyle = 'rgba(255,255,255,.6)'; k.lineWidth = 3; k.beginPath(); k.arc(X, Y, 50, 0, 7); k.stroke(); k.fillStyle = 'rgba(255,255,255,.85)'; k.beginPath(); k.arc(X + stick.x * stick.mag * 34, Y + stick.z * stick.mag * 34, 21, 0, 7); k.fill(); }
}
const SCENES = {
  async arrive(ps) { aim = null; const v = g().player.vehicle; v.pos.x = 40; v.pos.z = -21; v.yaw = -Math.PI / 2; await ps.run(1); drive = go(T().BOX.x, T().BOX.z); const r = await ps.film('trial', { from: 0, max: 7, text: 'The arch on Main Street', over, until: () => T().phase === 'ready' }); drive = null; return r; },
  async lights(ps) { bot({ lag: 0.14, slip: 0.05 }); return ps.film('trial', { max: 5, text: 'Stop in the box: three lamps', over, until: () => T().phase === 'run' && T().lap?.t !== null }); },
  lap: (ps) => ps.film('trial', { max: 12, text: 'Clean gates let it run faster', over, until: () => T().lap?.s > 99 && T().lap?.s < 200 }),
  harbor: (ps) => ps.film('trial', { max: 9, text: 'Harbor Street: overtake', over, until: () => T().lap?.s > 188 }),
  line: (ps) => ps.film('trial', { max: 9, text: 'Over the line', over, until: () => T().lap?.t > 1.6 && T().lap?.t < 6 }),
  second: (ps) => ps.film('trial', { max: 12, text: 'Against your own best lap', over, until: () => T().lap?.s > 100 && T().lap?.s < 200 }),
  /** Half on the quay, where people walk. */
  async quay(ps) { along(-1.9); const w = g().world.walkers; for (const [x, to] of [[-22, -40], [-14, 10], [-8.5, null], [2, -30], [9, null]]) { const p = w.person({ x, z: 15.95, yaw: 0 }); if (p) to === null ? p.setPath([]) : p.follow([{ x: to, z: 15.95 }], (o) => o.free()); } const r = await ps.film('trial', { max: 5, text: 'On the pavement people step back', over, until: () => T().lap?.s > 152 }); bot({ lag: 0.14, slip: 0.04 }); return r; },
  /** A restored classic: over the line with a gold and a record (from: number of the last picture so far). */
  async classic(ps, from = null) { const id = await change(ps, 'gt'); if (!/classic/.test(id)) return id; g().state.trial.best.gt = { t: 23.5, m: '', g: '' }; box(); bot({ lag: 0.12, slip: 0.03 }); await ps.runTo(() => T().phase === 'run' && T().lap?.t > 14 && T().lap.s > 240, 40); return ps.film('trial', { from, max: 6, text: 'Every vehicle has its own time', over, until: () => T().lap?.t > 2.4 && T().lap.t < 8 }); },
};
export const film = (ps, name, ...a) => SCENES[name](ps, ...a);
