// Does anything grow for good? node tools/perf/long.mjs towns|late|laps|fish|panels [--rounds n] [--minutes 60]     (each its own process: two at a time, about a minute; late: three)
//   towns   the whole voyage, three times, every new town built up again at once; the same places looked at after each
//   late    an hour of the late game, he goes round all places every ten minutes    laps  30 laps of the time trial    fish  50 fish    panels  every panel 20 times
// --who: afterwards, who made what came onto the graphics card in the second half and is still there
// Prints after each round, with the garbage collected: textures, geometries, programs, MB of textures and buffers on the card, MB of JavaScript, objects in the scene, elements and listeners of the page,
// subscribers of the game's events. Last line: what is still growing in the second half.
import { NEW, VIEWS, arg, open } from './lib.mjs';
const kind = process.argv[2] || 'towns', N = +arg('rounds', { towns: 3, laps: 6, fish: 5, panels: 5 }[kind] ?? Math.round(+arg('minutes', 60) / 10));
const edit = (s) => { Object.assign(s.town, { fameXp: 1e6, show: { cars: [{ uid: 1, id: 'bubble', hex: 0x7fb8d8, done: true, slot: 0, t: 0 }], desk: 0 } }); if (kind === 'towns') s.town.props.ferry = 1; s.cat = { ...(s.cat || {}), stage: 4, coat: 'ginger', name: 0, fed: 500, bowl: false, gift: '' }; if (kind === 'laps') s.town.managers = []; };
const p = await open(NEW, { edit, trace: !!arg('who'), limit: kind === 'late' ? 120 + 6 * +arg('minutes', 60) : 170 }); await p.send('HeapProfiler.enable'); await p.send('Performance.enable');
await p.run(`(async () => {
  const P = __perf, g = __game, w = () => g.world, stick = { x: 0, z: 0, mag: 0 }, { input } = await __perf.mod('/src/core/input.js'), { events } = await __perf.mod('/src/core/events.js'), S = await __perf.mod('/src/core/state.js');
  Object.defineProperty(input, 'vector', { configurable: true, get: () => stick }); const push = (P.push = (x, z, m = 1) => { stick.x = x; stick.z = z; stick.mag = m; });
  const on = events.on; P.subs = 0; events.on = (n, f) => { const off = on.call(events, n, f); let live = true; P.subs++; return () => { if (live) { live = false; P.subs--; } off(); }; };
  P.save0 = JSON.stringify(S.state); P.S = S; P.events = events; P.each = null; P.step = kindStep();
  function kindStep() { return '${kind}' === 'late' ? 50 : '${kind}' === 'towns' || '${kind}' === 'panels' ? 1000 / 60 : 1000 / 30; }
  const R = g.engine.renderer, draw = R.render, idle = () => {};
  /** n frames, every k-th drawn; stop() ends it. */
  P.play = (n, k = 5, stop = null) => { let i = 0; for (; i < n; i++) { P.each?.(P.step / 1000); R.render = i % k ? idle : draw; P.pump(); if (stop?.()) break; } R.render = draw; return i < n; };
  P.tour = () => { for (const [, x, z] of ${JSON.stringify(VIEWS)}) { if (g.player.mode === 'foot') g.player.teleport(x, z); P.play(40, 3); } if (g.player.mode === 'foot') g.player.teleport(0, 2.4); P.play(40, 3); };
  P.objects = () => { let n = 0; g.engine.scene.traverse(() => n++); return n; };
})()`);
const rows = [], COLS = ['textures', 'geometries', 'programs', 'texMB', 'geoMB', 'heapMB', 'objects', 'nodes', 'listeners', 'subs'];
async function snap(name) { await p.run('__perf.wait(60)'); for (let i = 0; i < 2; i++) await p.send('HeapProfiler.collectGarbage'); const m = await p.run('({ ...__perf.memory(), programs: __game.engine.renderer.info.programs.length, objects: __perf.objects(), subs: __perf.subs })'), { metrics } = await p.send('Performance.getMetrics'), v = (k) => metrics.find((q) => q.name === k)?.value; Object.assign(m, { heapMB: +(v('JSHeapUsedSize') / 1048576).toFixed(1), nodes: v('Nodes'), listeners: v('JSEventListeners') }); rows.push({ name, ...m }); if (arg('who') && rows.length === Math.ceil((N + 1) / 2)) await p.run('(__perf.was = new Set(__perf.onCard()), 0)'); console.log(name.padEnd(12) + COLS.map((c) => `${c} ${m[c]}`).join('  ')); }
const go = async (what) => { for (let i = 0; i < 200; i++) if (await p.run(what)) return true; return false; };
if (kind === 'towns') {
  await p.run('__perf.tour(), 0'); await snap('town 1');
  for (let i = 1; i <= N; i++) {
    await p.run('__game.player.teleport(57.4, 19.9), __perf.play(60), __game.world.ferry.skip("away"), __game.world.ferry.board(), 0'); await go(`__perf.play(300, 4, () => __game.world.ferry.trip?.stage === 'open')`); await p.run('__game.player.teleport(47.4, 21.3), 0');
    const at = `__game.engine.scene.children.some((o) => o.name === 'voyage')`; await go(`__perf.play(200, 4, () => ${at})`); await go(`__perf.play(300, 2, () => !(${at}))`);
    await p.run(`(() => { const s = JSON.parse(__perf.save0), t = __perf.S.state; Object.assign(t, { unlocked: s.unlocked, upgrades: s.upgrades, town: { ...t.town, ...s.town }, cash: s.cash }); __perf.events.emit('shop:changed'); __perf.play(60); __perf.tour(); return __game.state.shopLevel; })()`); await snap(`town ${i + 1}`);
  }
} else if (kind === 'late') {
  await p.run('__perf.tour(), 0'); await snap('start'); for (let i = 1; i <= N; i++) { for (let k = 0; k < 10; k++) await p.run('__perf.play(1200, 12), 0'); await p.run('__perf.tour(), 0'); await snap(`${i * 10} min`); }
} else if (kind === 'panels') {
  const all = await p.run(`(async () => { const { ui } = await __perf.mod('/src/ui/index.js'); __perf.ui = ui; return 1; })()`); void all;
  const once = `(async () => { const P = __perf, X = () => dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), seen = []; const root = document.getElementById('ui');
    const opened = () => [...root.querySelectorAll('.open')].map((e) => e.className.split(' ')[0] + (e.id ? '#' + e.id : '')).join(); const show = async (n, f) => { f(); P.play(4, 2); await P.wait(5); seen.push(n + ':' + (opened() || '-')); for (let i = 0; i < 3 && opened(); i++) { X(); P.play(3, 2); } };
    for (const k of ['openMap', 'openFame', 'openProGear', 'openAcademy']) await show(k, () => P.ui[k]()); await show('pause', X);
    for (const b of [...root.querySelectorAll('.hud button, #hud button, .dock button')]) if (b.offsetParent && !/rescue|call/.test(b.className)) await show(b.className.split(' ').slice(-1)[0], () => b.click());
    P.play(10, 2); return seen.join(' '); })()`;
  await p.run('(__perf.step = 50, __perf.play(3600, 20), __perf.tour(), __perf.play(1200, 20), __perf.step = 1000 / 60, 0)'); console.log(await p.run(once)); await snap('once'); for (let i = 1; i <= N; i++) { for (let k = 0; k < 20 / N; k++) await p.run(once); await snap(`${(i * 20) / N} times`); }
} else if (kind === 'laps') {
  await p.run(`(async () => { const P = __perf, g = __game, w = g.world, T = await __perf.mod('/src/game/trial-lap.js'), { aimer } = await import('/tools/gameplay-check/lib/trial-thumb.mjs'); w.rescue.paused = true; P.laps = 0; P.events.on('trial:lap', () => P.laps++); const v = w.vehicles.get('tow'); P.play(1200, 50, () => v.mode === 'parked'); g.drive('tow'); P.play(100); const tr = w.trial; let off = 9;
    const aim = aimer(T, Math.random, { cars: () => [...w.allCars.filter((c) => c.mode !== 'gone'), ...w.traffic.cars.filter((c) => !c.gone)].map((c) => ({ x: c.pos.x, z: c.pos.z, v: c.speed || 0 })) });
    P.each = (dt) => { if (tr.phase === 'run') { const a = aim(dt, tr.lap, v.pos, v.speed || 0); P.push(Math.sin(a), Math.cos(a)); } else if (tr.phase === 'ready') P.push(-1, 0); else { P.push(0, 0, 0); if ((off += dt) > 4) { off = 0; tr.set(); } } }; })()`);
  await go('__perf.play(300, 6, () => __perf.laps >= 2)'); await snap('2 laps'); for (let i = 1; i <= N; i++) { await go(`__perf.play(300, 6, () => __perf.laps >= ${2 + i * 5})`); await snap(`${await p.run('__perf.laps')} laps`); }
} else if (kind === 'fish') {
  await p.run(`(() => { const P = __perf, w = __game.world; P.events.on('fish:caught', () => {}); let last = '', t = 0; __game.player.teleport(0.12, 25.2); P.fish = 0; P.phases = new Set(); P.each = (dt) => { const f = w.fishing, k = f.phase + (f.fight?.phase || ''); t += dt; if (k !== last) { if (f.phase === 'show' && !last.startsWith('show')) P.fish++; P.phases.add(k); last = k; t = 0; } P.push(0, -1, f.phase === 'bite' ? (t > 0.25 ? 1 : 0) : f.phase === 'fight' ? (f.fight?.phase === 'calm' ? 1 : 0) : 0); }; })()`);
  await go('__perf.play(300, 6, () => __perf.fish >= 5)'); await snap(`${await p.run('__perf.fish')} fish`); console.log('phases', await p.run('[...__perf.phases].join()')); for (let i = 1; i <= N; i++) { await go(`__perf.play(300, 6, () => __perf.fish >= ${5 + i * 10})`); await snap(`${await p.run('__perf.fish')} fish`); }
}
if (arg('who')) for (const [t, k] of [['textures', 'isTexture'], ['geometries', 'isBufferGeometry']]) { const l = await p.run(`(() => { const P = __perf, m = new Map(), live = new Set(); __game.engine.scene.traverse((o) => { if (o.geometry) live.add(o.geometry); }); for (const o of P.onCard()) if (o.${k} && !P.was.has(o)) { const n = P.by(o) + (o.isBufferGeometry && live.has(o) ? '   (in the scene)' : ''); m.set(n, (m.get(n) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); })()`); console.log(`${t} that stayed: ${l.reduce((n, r) => n + r[1], 0)}\n` + l.slice(0, 40).map(([w, n]) => `  ${String(n).padStart(4)}  ${w}`).join('\n')); }
const mid = rows[Math.floor(rows.length / 2)], last = rows.at(-1), up = COLS.filter((c) => last[c] - mid[c] > Math.max(2, mid[c] * 0.02)).map((c) => `${c} ${mid[c]} -> ${last[c]}`);
console.log(`${kind}: ${up.length ? 'grew in the second half: ' + up.join(', ') : 'nothing grew by more than 2 % in the second half'}`); const err = [...p.errors, ...(await p.run('__perf.errors'))]; if (err.length) console.log('ERRORS', err.slice(0, 3)); await p.close(); process.exit(0);
