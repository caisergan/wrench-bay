// What the livelier moments cost, frame by frame, played by a thumb of the script: node tools/perf/scenes.mjs quay|pier|lap|pump [--seconds 40] [--wide] [--census] [--no-card]
//   quay   the ferry comes, unloads, loads and sails; he stands on the square     pier  he fishes off the pier     lap  the time trial with his truck     pump  Pump & Go with drivers and shoppers
// Prints draw calls (picture and shadow pass) and milliseconds of a frame, with the graphics card waited for. --census: who draws in the dearest frame's second.
import { NEW, arg, open } from './lib.mjs';
const name = process.argv[2] || 'quay', sec = +arg('seconds', 40), wide = !!arg('wide'), census = !!arg('census');
const edit = (s) => { Object.assign(s.town, { fameXp: 1e6 }); if (name === 'lap') s.town.managers = []; };
const p = await open(NEW, { edit, wide, trace: census, query: wide ? '&view=browser' : '', limit: 90 });
await p.run(`(async () => {
  const P = __perf, g = __game, E = g.engine, R = E.renderer, gl = R.getContext(), px = new Uint8Array(4), L = (P.log = []), w = () => g.world, stick = (P.stick = { x: 0, z: 0, mag: 0 });
  const { input } = await __perf.mod('/src/core/input.js'); Object.defineProperty(input, 'vector', { configurable: true, get: () => stick });
  const push = (x, z, mag = 1) => { stick.x = x; stick.z = z; stick.mag = mag; }; P.each = () => {};
  P.play = (n, note) => { for (let i = 0; i < n; i++) { P.each(1 / 60); const a = P.real.now(); P.pump(); if (note) { ${arg('no-card') ? '' : 'gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);'} L.push([P.real.now() - a, R.info.render.calls, R.info.render.triangles]); } } };
  const kind = '${name}'; if (kind === 'lap') { w().rescue.paused = true; P.go(0, 2.4, 1); for (let i = 0; i < 40 && w().vehicles.get('tow').mode !== 'parked'; i++) P.run(60); } else P.go(0, 2.4, 20);
  if (kind === 'quay') { P.go(57.4, 19.9, 2); w().ferry.skip('in'); w().ferry.skip('in'); }
  if (kind === 'pump') P.go(-57.4, 5.4, 25);
  if (kind === 'pier') { P.go(0.12, 25.2, 1); let last = '', t = 0; P.each = (dt) => { const f = w().fishing, k = f.phase + (f.fight?.phase || ''); t += dt; if (k !== last) { last = k; t = 0; } const on = f.phase === 'bite' ? t > 0.3 : f.phase === 'fight' ? f.fight?.phase === 'calm' && t > 0.3 : false; push(0, -1, on ? 1 : 0); }; P.play(120); }
  if (kind === 'lap') {
    const T = await __perf.mod('/src/game/trial-lap.js'), { aimer } = await import('/tools/gameplay-check/lib/trial-thumb.mjs'), v = w().vehicles.get('tow'); P.took = [v.mode, g.drive('tow')]; P.run(200); const tr = w().trial; tr.set(); P.run(70);
    const aim = aimer(T, Math.random, { cars: () => [...w().allCars.filter((c) => c.mode !== 'gone'), ...w().traffic.cars.filter((c) => !c.gone)].map((c) => ({ x: c.pos.x, z: c.pos.z, v: c.speed || 0 })) });
    P.each = (dt) => { if (tr.phase === 'run') { const a = aim(dt, tr.lap, v.pos, v.speed || 0); push(Math.sin(a), Math.cos(a)); } else if (tr.phase === 'ready') push(-1, 0); else { push(0, 0, 0); P.off = (P.off || 0) + dt; if (P.off > 3) { P.off = 0; tr.set(); } } };
  }
  P.play(45);
})()`);
const say = async () => p.run(`(() => { const w = __game.world, t = w.trial, f = w.fishing; return '${name}' === 'quay' ? JSON.stringify(w.ferry.state()) : '${name}' === 'lap' ? JSON.stringify([t.phase, t.lap?.s | 0, w.player?.vehicle?.pos.x | 0, __perf.took]) : '${name}' === 'pier' ? f.phase + ' ' + JSON.stringify(f.state?.() || '').slice(0, 120) : ''; })()`);
let best = 0, who = null; for (let s = 0; s < sec; s += 2) { const top = await p.run('(() => { const n = __perf.log.length; __perf.play(120, true); return Math.max(...__perf.log.slice(n).map((r) => r[1])); })()'); if (arg('say')) console.log(s + 2, top, await say()); if (census && top > best) { best = top; who = [s + 2, await p.run('__perf.census()'), await p.run('__perf.census(true)')]; } }
const L = await p.run('__perf.log'), mid = (k, q) => { const s = L.map((r) => r[k]).sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
console.log(`${name.padEnd(5)} ${wide ? 'wide ' : 'phone'} ${sec} s: calls usual ${mid(1, 0.5)}, most ${mid(1, 1)}; triangles usual ${(mid(2, 0.5) / 1000).toFixed(0)}k; ms usual ${mid(0, 0.5).toFixed(1)}, 99 % ${mid(0, 0.99).toFixed(1)}, worst ${mid(0, 1).toFixed(1)}, over 33: ${L.filter((r) => r[0] > 33).length}   (${await say()})`);
if (who) for (const i of [1, 2]) console.log(`second ${who[0]}, ${i === 1 ? 'picture' : 'shadow'} ${who[i].reduce((n, r) => n + r.calls, 0)}\n` + who[i].slice(0, 14).map((r) => `  ${String(r.calls).padStart(4)} ${(r.tris / 1000).toFixed(1).padStart(6)}k  ${r.what}`).join('\n'));
if (p.errors.length || (await p.run('__perf.errors')).length) console.log('ERRORS', p.errors, await p.run('__perf.errors')); await p.close(); process.exit(0);
