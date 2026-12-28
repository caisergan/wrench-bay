// The test player plays in the page with a real finger: pointer events on the game's own joystick, nothing is replaced. It also watches: does a car
// drive through another one on the lot, does the player's car jump? In the page (dev server, silent slot):
//   const pf = await import('/tools/gameplay-check/browser/page-finger.mjs'); await pf.ready();
//   await pf.play(240)            seconds of play with the clock held (page-strip.mjs); -> what it saw
//   await pf.sheet('lot', 12, 1)  12 pictures of the lot, one second apart, while it goes on playing (shots.mjs receives them)
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n, stick = { x: 0, z: 0, mag: 0 }, g = () => window.__game;
let bot = null, ps = null, down = false, body = null, lx = 0, lz = 0, last = 0, root = null; export const seen = { t: 0, cars: 0, longest: 0, through: [], jumps: [], far: 0 };
const X = 215, Y = 640, send = (type, x, y) => (type === 'pointerdown' ? root : window).dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: x, clientY: y }));
function finger() { const m = Math.min(1, stick.mag) * 52; if (m < 1) { if (down) { down = false; send('pointerup', X, Y); } return; } if (!down) { down = true; send('pointerdown', X, Y); } send('pointermove', X + stick.x * m, Y + stick.z * m); }
const near = (x, z, c) => { const sx = c.bx - c.ax, sz = c.bz - c.az, t = Math.min(1, Math.max(0, ((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6))); return Math.hypot(x - c.ax - sx * t, z - c.az - sz * t); };
const deep = (p, q) => { let d = 9; for (const s of [0, 0.5, 1]) d = Math.min(d, near(p.ax + (p.bx - p.ax) * s, p.az + (p.bz - p.az) * s, q), near(q.ax + (q.bx - q.ax) * s, q.az + (q.bz - q.az) * s, p)); return p.r + q.r - d; };
function look(dt) {
  const w = g().world, pl = w.player, l = w.facilities.garage.cars.list.filter((c) => !['lift', 'ready', 'snap', 'gone'].includes(c.mode) && c.pos.z < 10.5 && c.pos.z > -1); seen.t += dt; last += dt; seen.longest = Math.max(seen.longest, last);
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) if (l[i] !== pl.car && l[k] !== pl.car) { const d = deep(l[i].capsule, l[k].capsule); if (d > 0.12) seen.through.push(`${l[i].mode}+${l[k].mode} ${d.toFixed(2)} t${seen.t.toFixed(0)}`); }
  const c = pl.mode === 'driving' && pl.car?.mode === 'driven' ? pl.car.pos : null; if (c && c === body) { const d = Math.hypot(c.x - lx, c.z - lz); seen.far = Math.max(seen.far, d); if (d > 13 * dt + 0.06) seen.jumps.push(`${d.toFixed(2)} m t${seen.t.toFixed(0)}`); } body = c; if (c) { lx = c.x; lz = c.z; }
}
export async function ready() {
  const w = (ms) => new Promise((r) => { setTimeout(r, ms); }); while (!g()?.world?.facilities?.garage?.cars) await w(200); await w(2500);      // (loaded, and the welcome sheet is there)
  for (const b of document.querySelectorAll('button')) if (/Collect/.test(b.textContent)) b.click();
  const C = await import(/* @vite-ignore */ url('/src/config.js')), S = await import(/* @vite-ignore */ url('/src/core/state.js')), { onUpdate, root: r } = await import(/* @vite-ignore */ url('/src/core/engine.js')), { events } = await import(/* @vite-ignore */ url('/src/core/events.js')).catch(() => ({}));
  const { createBot } = await import('/tools/gameplay-check/lib/bot.mjs'), { findWay } = await import(/* @vite-ignore */ url('/src/game/way.js')); root = r; ps = await import('/tools/gameplay-check/browser/page-strip.mjs');
  bot = createBot({ stick, S, C, findWay, get ctx() { return g().world; } }, { work: true, turn: 0.6 }); events?.on?.('car:repaired', (e) => { if (e.facility === 'garage') { seen.cars++; last = 0; } });
  onUpdate((dt) => { bot.step(dt); finger(); look(dt); }); ps.hold(); return 'ready';
}
export const say = () => JSON.stringify({ ...seen, t: Math.round(seen.t), longest: Math.round(seen.longest), through: [seen.through.length, ...seen.through.slice(0, 5)], jumps: [seen.jumps.length, ...seen.jumps.slice(0, 5)], count: g().world.player.wayOut.counts });
export async function play(sec) { await ps.run(sec); return say(); }
export async function sheet(name, n = 12, every = 1, at = { x: 0, z: 3.6 }) { await ps.strip(name, { n, every, cols: 4, k: 1, at: () => at, tall: 1.1, cell: 300, label: () => seen.t.toFixed(0) }); return say(); }
