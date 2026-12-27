// The time trial in the page (one silent tab, ?autoplay&save=<role>, 430 x 932):
//   const q = await import('/tools/gameplay-check/browser/page-trial.mjs'); await q.ready();          into the truck, into the box (q.ready('classic') a restored one)
//   q.bot({ lag: .2, slip: .08 }) drives laps with the real stick object, q.bot(null) stops; q.laps() what they took; __game.trial() what goes on
//   Films and sheets with the clock in our hands: const ps = await q.stage(5314); await q.film(ps, 'arrive' | 'lights' | 'lap' | 'harbor' | 'line' | 'second' | 'classic'); await q.sheet(ps, 'g5c-trial-start')
import { aimer } from '../lib/trial-thumb.mjs';
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n, g = () => window.__game, T = () => g().world.trial, mod = (n) => import(/* @vite-ignore */ url(n));
export const stick = { x: 0, z: 0, mag: 0 };
let aim = null, R = null, log = [], loop = false, last = 0, drive = null;
export const laps = () => log;
export async function steer(on = true) { const { input } = await mod('/src/core/input.js'); if (on) Object.defineProperty(input, 'vector', { get: () => stick, configurable: true }); else delete input.vector; }
export async function ready(kind = 'tow') {
  [...document.querySelectorAll('button')].filter((b) => /collect|explore/i.test(b.textContent)).forEach((b) => b.click()); R = await mod('/src/game/trial-lap.js'); const { events } = await mod('/src/core/events.js'); if (!log.on) { log.on = true; events.on('trial:lap', (e) => log.push(e)); } await steer();
  if (g().world.rescue) g().world.rescue.paused = true; const id = kind === 'tow' ? 'tow' : g().world.vehicles.list.find((v) => v.id.startsWith('classic'))?.id; return id ? g().drive(id) : 'no classic here';
}
const others = () => [...g().world.allCars.filter((c) => c.mode !== 'gone'), ...g().world.traffic.cars.filter((c) => !c.gone)].map((c) => ({ x: c.pos.x, z: c.pos.z, v: c.speed || 0 }));
/** One frame of the thumb (called by the loop below, or by a film frame by frame). */
export function think(dt) { const v = g().player.vehicle, t = T(); if (drive) { drive(v, t, dt); return; } if (!aim || !v) { stick.mag = 0; return; } if (t.phase === 'run' && t.lap) { const a = aim(dt, t.lap, v.pos, v.speed); stick.x = Math.sin(a); stick.z = Math.cos(a); stick.mag = 1; } else if (t.phase === 'ready') { stick.x = -1; stick.z = 0; stick.mag = t.state().t > 2.1 ? 1 : 0; } else stick.mag = 0; }
function run() { if (!loop) return; const n = performance.now(); think(Math.min(0.05, (n - last) / 1000 || 0.016)); last = n; requestAnimationFrame(run); }
export function bot(o = {}) { drive = null; aim = o ? aimer(R, Math.random, { cars: others, ...o }) : null; if (!loop) { loop = true; last = performance.now(); run(); } if (!o) stick.mag = 0; return T().phase; }
export const box = () => T().set();
/** The clock in our hands (page-strip.mjs). */
export async function stage(port = 5314) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold(); await new Promise((r) => setTimeout(r, 200)); if (!loop) bot(null); return ps; }
/** The whole picture, what lies between the HUD and the thumb, n times. */
export const sheet = (ps, name, o = {}) => ps.strip(name, { every: 0.35, n: 12, cols: 6, at: () => { const v = g().player.vehicle; return { x: v.pos.x, z: v.pos.z }; }, k: 1, tall: 1.3, cell: 300, ...o });
const go = (x, z, mag = 1) => (v) => { const d = Math.hypot(x - v.pos.x, z - v.pos.z); stick.x = (x - v.pos.x) / (d || 1); stick.z = (z - v.pos.z) / (d || 1); stick.mag = d < 1.2 ? 0 : d < 4 ? 0.45 : mag; };
/** The time over the roof and the white stick are HTML: drawn in by hand. */
function over(k, w) {
  const root = document.getElementById('ui').getBoundingClientRect(), q = w / root.width, tag = document.querySelector('.lap-time b'); if (tag) { const r = tag.getBoundingClientRect(), x = (r.left - root.left) * q, y = (r.top - root.top) * q, m = tag.parentElement.dataset.medal; k.fillStyle = { gold: '#ffc93c', silver: '#e3ebf2', bronze: '#d98d52' }[m] || 'rgba(47,72,88,.93)'; k.beginPath(); k.roundRect(x, y, r.width * q, r.height * q, 8); k.fill(); k.fillStyle = m ? '#33414d' : '#fff'; k.font = '700 ' + 28 * q + 'px Fredoka, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(tag.textContent, x + (r.width * q) / 2, y + (r.height * q) / 2 + 1); k.textAlign = 'left'; k.textBaseline = 'alphabetic'; }
  if (g().player.vehicle) { const X = 215 * (w / 430), Y = 760 * (w / 430); k.strokeStyle = 'rgba(255,255,255,.6)'; k.lineWidth = 3; k.beginPath(); k.arc(X, Y, 50, 0, 7); k.stroke(); k.fillStyle = 'rgba(255,255,255,.85)'; k.beginPath(); k.arc(X + stick.x * stick.mag * 34, Y + stick.z * stick.mag * 34, 21, 0, 7); k.fill(); }
}
const SCENES = {
  async arrive(ps) { aim = null; const v = g().player.vehicle; v.pos.x = 40; v.pos.z = -21; v.yaw = -Math.PI / 2; await ps.run(1); drive = go(T().BOX.x, T().BOX.z); const r = await ps.film('trial', { from: 0, max: 7, text: 'The arch on Main Street', over, until: () => T().phase === 'ready' }); drive = null; return r; },
  async lights(ps) { bot({ lag: 0.14, slip: 0.05 }); return ps.film('trial', { max: 5, text: 'Stop in the box: three lamps', over, until: () => T().phase === 'run' && T().lap?.t !== null }); },
  lap: (ps) => ps.film('trial', { max: 12, speed: 1.3, text: 'Clean gates let it run faster', over, until: () => T().lap?.s > 99 && T().lap?.s < 200 }),
  harbor: (ps) => ps.film('trial', { max: 9, speed: 1.3, text: 'Harbor Street: overtake', over, until: () => T().lap?.s > 188 }),
  line: (ps) => ps.film('trial', { max: 9, text: 'Over the line', over, until: () => T().lap?.t > 1.6 && T().lap?.t < 6 }),
  second: (ps) => ps.film('trial', { max: 12, speed: 1.3, text: 'Against your own best lap', over, until: () => T().lap?.s > 100 && T().lap?.s < 200 }),
  classic: (ps) => ps.film('trial', { max: 9, text: 'Every vehicle has its own time', over }),
};
export const film = (ps, name) => SCENES[name](ps);
