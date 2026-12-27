// What setting sail costs, frame by frame: from "Set sail!" over the waiting, the voyage, the change of town and the arrival to the player's own steps.
//   node tools/perf/voyage.mjs                     per part: draw calls, longest frames, and what the long ones did (time with the graphics card: every frame is waited for)
//   ... --part wait|sail     only one half with the card's time and the profile, the other one quickly (run both halves side by side: about a minute)
//   ... --no-profile         the time with the card only (the profile adds a third)
//   ... --wide               the browser view      --only-calls          no waiting for the card, no profile
//   ... --shots dir          pictures at the moments of SHOTS            --against dir    compares with such pictures, pixel by pixel
//   ... --census 8.5         who draws at that second of the voyage      --long 20        from how many ms a frame is listed, --top 12 at most
//   ... --weigh 12           what every mesh gives to the picture at that second: the pixels that change without it (and how big it is there)
//   ... --walked             he has been all over the town before        --setup "js"     runs this in the page first
// Cold: the rest of the town has never been drawn before he sails, as after loading the game on the ferry's square.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { NEW, VIEWS, arg, open, visit } from './lib.mjs';

const SHOTS = [1.3, 4, 6.5, 9, 11.5, 13.6, 15.6, 18, 20.5, 24], shots = arg('shots'), against = arg('against'), census = arg('census'), weigh = arg('weigh'), long = +arg('long', 25), plain = !!arg('only-calls'), wide = !!arg('wide'), part = arg('part') || 'sail';
const edit = (s) => { Object.assign(s.town, { fameXp: 1e6, show: { cars: [{ uid: 1, id: 'bubble', hex: 0x7fb8d8, done: true, slot: 0, t: 0 }], desk: 0 } }); s.town.props.ferry = 1; s.cat = { ...(s.cat || {}), stage: 4, coat: 'ginger', name: 0, fed: 500, bowl: false, gift: '' }; };
const p = await open(NEW, { edit, wide, trace: !!(census || weigh), query: wide ? '&view=browser' : '', setup: arg('setup') || null, limit: +arg('limit', 80) });
if (arg('walked')) for (const v of VIEWS) await visit(p, [v[0], v[1], v[2]]);
await p.run(`(() => {
  const P = __perf, g = __game, E = g.engine, R = E.renderer, gl = R.getContext(), px = new Uint8Array(4), L = P.log = [];
  P.sync = false; P.stage = () => E.scene.children.find((o) => o.name === 'voyage');
  /** One drawn frame, noted: [part, second, ms of JavaScript, ms with the card, calls, textures, programs, geometries, real moment] */
  P.note = (part, sec) => { const a = P.real.now(), js = P.pump(); if (P.sync) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const all = P.real.now() - a, pr = R.info.programs; let who = ''; if (pr.length > (P.known || 0)) { const fresh = pr.slice(P.known || 0); if (P.known) E.scene.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && who.length < 160 && fresh.includes(R.properties.get(m).currentProgram)) who += ' ' + (m.name || m.type) + '/' + (o.name || o.parent?.name || o.type); }); } P.known = pr.length; L.push([part, sec, js, all, R.info.render.calls, P.gl.tex.size, R.info.programs.length, R.info.memory.geometries, a, who]); };
  P.many = (part, n, stop) => { for (let i = 0; i < n; i++) { P.note(part, P.sec || 0); P.sec = (P.sec || 0) + 1 / 60; if (stop?.()) return true; } return false; };
})(), __perf.go(57.4, 19.9, 1), __perf.many('square', 60), __perf.log.length = 0, __game.world.ferry.skip('away'), __perf.run(2, true), __game.world.ferry.board(), 0`);
let mark = 0; const watch = async () => { if (plain) return; await p.run('(__perf.sync = true, 0)'); if (arg('no-profile')) return; await p.send('Profiler.enable'); await p.send('Profiler.setSamplingInterval', { interval: 400 }); await p.send('Profiler.start'); mark = await p.run('(() => { const a = __perf.real.now(); (function perfMark() { while (__perf.real.now() - a < 12); })(); return a; })()'); };
if (part === 'wait') await watch();
for (let i = 0; i < 40; i++) if (await p.run(`__perf.many('wait', 240, () => __game.world.ferry.trip?.stage === 'open')`)) break;
await p.run(`(__game.player.teleport(47.4, 21.3), 0)`); if (part === 'sail') await watch();
for (let i = 0; i < 20; i++) if (await p.run(`__perf.many('aboard', 120, () => !!__perf.stage())`)) break;
await p.run('(__perf.sec = 0, 0)'); if (part === 'wait') SHOTS.length = 0; const pics = [], CHANGE = 14.2;
const at = async (sec, part) => p.run(`(__perf.many('${part}', 9999, () => __perf.sec >= ${sec} - 1e-6 || !__perf.stage()), +__perf.sec.toFixed(2))`);
if (part !== 'wait') for (const s of [...new Set([...SHOTS, ...(census ? [+census] : []), ...(weigh ? [+weigh] : []), CHANGE - 0.1, CHANGE + 0.2])].sort((a, b) => a - b)) {
  await at(s, s <= CHANGE - 0.1 ? 'voyage' : s <= CHANGE + 0.2 ? 'change' : 'arrival');
  if (census && s === +census) for (const sh of [false, true]) { const l = await p.run(`__perf.census(${sh})`); console.log(`second ${s}, ${sh ? 'shadow' : 'picture'}: ${l.reduce((n, r) => n + r.calls, 0)} calls\n` + l.slice(0, 40).map((r) => `  ${String(r.calls).padStart(4)} ${(r.tris / 1000).toFixed(1).padStart(6)}k  ${r.what}`).join('\n')); }
  if (weigh && s === +weigh) {
    const l = await p.run(`(() => { const P = __perf, E = __game.engine, R = E.renderer, c = R.domElement, k = document.createElement('canvas'), x = (k.width = c.width, k.height = c.height, k.getContext('2d', { willReadFrequently: true })), V = E.camera.position.constructor, v = new V();
      const grab = () => { E.drawScene(); x.drawImage(c, 0, 0); return new Uint32Array(x.getImageData(0, 0, k.width, k.height).data.buffer); }, was = grab().slice(), out = [], f = c.height / 2 / Math.tan((E.camera.fov * Math.PI) / 360);
      for (const [o, tris] of P.seen()) { const m = o.layers.mask; o.layers.mask = 0; const b = grab(); o.layers.mask = m; let n = 0, big = 0; for (let i = 0; i < b.length; i++) if (b[i] !== was[i]) { const p = b[i], q = was[i], d = Math.max(Math.abs((p & 255) - (q & 255)), Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)), Math.abs(((p >> 16) & 255) - ((q >> 16) & 255))); if (d > 6) { n++; if (d > 24) big++; } }
        const s = o.boundingSphere || o.geometry.boundingSphere; v.copy(s.center).applyMatrix4(o.matrixWorld); const r = o.name === 'crowd' ? o.geometry.boundingSphere.radius : s.radius * o.matrixWorld.getMaxScaleOnAxis(); out.push([n, big, +((r * f) / v.distanceTo(E.camera.position)).toFixed(1), Math.round(tris), P.by(o) + ' | ' + (o.material.name || o.material.type || 'array') + (o.count ? ' x' + o.count : '')]); }
      return out.sort((a, b) => a[0] - b[0]); })()`);
    for (const lim of [0, 5, 20, 60, 150, 400]) console.log(`  ${l.filter((r) => r[0] <= lim).length} of ${l.length} meshes change ${lim} pixels or fewer`); if (arg('list')) writeFileSync(arg('list'), l.map((r) => r.join('\t')).join('\n'));
  }
  if (SHOTS.includes(s)) { const f = (d) => `${d}/${wide ? 'wide' : 'phone'}-${s}.png`;
    if (shots) { mkdirSync(shots, { recursive: true }); writeFileSync(f(shots), Buffer.from((await p.run('__perf.png()')).split(',')[1], 'base64')); }
    if (against) { const d = await p.run(`__perf.diff('data:image/png;base64,${readFileSync(f(against)).toString('base64')}')`); pics.push(`${s} s: ${d.error || `${d.changed} differ, ${d.big} clearly`}`); if (d.mark) writeFileSync(f(against).replace('.png', '-diff.jpg'), Buffer.from(d.mark.split(',')[1], 'base64')); } }
}
if (part !== 'wait') { await at(60, 'arrival'); await p.run(`__perf.many('home', 240)`); }
const log = await p.run('__perf.log'), prof = !mark ? null : (await p.send('Profiler.stop')).profile;
const mid = (l, q) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0; }, parts = [...new Set(log.map((r) => r[0]))];
console.log(`${wide ? 'wide view' : 'phone'}: part      frames  calls most  usual |  ms usual   99 %   worst   over 33`);
for (const k of parts) { const l = log.filter((r) => r[0] === k), ms = l.map((r) => r[3]); console.log(`  ${k.padEnd(18)} ${String(l.length).padStart(6)} ${String(Math.max(...l.map((r) => r[4]))).padStart(8)} ${String(mid(l.map((r) => r[4]), 0.5)).padStart(8)}   |  ${mid(ms, 0.5).toFixed(1).padStart(6)} ${mid(ms, 0.99).toFixed(1).padStart(7)} ${Math.max(...ms).toFixed(1).padStart(7)} ${String(ms.filter((v) => v > 33).length).padStart(6)}`); }
{ const by = []; for (const r of log) if (r[0] === 'voyage' || r[0] === 'arrival') { const s = Math.floor(r[1]); by[s] = Math.max(by[s] || 0, r[4]); } console.log('  calls by second: ' + by.map((v, i) => `${i}:${v}`).join(' ')); }
// the long frames: what they were busy with (the profiler's clock runs from another zero)
const nodes = prof && new Map(prof.nodes.map((q) => [q.id, q])), up = new Map(); if (prof) for (const q of prof.nodes) for (const c of q.children || []) up.set(c, q.id);
const shift = prof ? (() => { let t = prof.startTime / 1000; const id = prof.nodes.find((q) => q.callFrame.functionName === 'perfMark')?.id; for (let i = 0; i < prof.samples.length; i++) { t += prof.timeDeltas[i] / 1000; if (prof.samples[i] === id) return t - mark; } return 0; })() : 0;
function blame(from, to) { const sum = new Map(); let t = prof.startTime / 1000, all = 0; prof.samples.forEach((id, i) => { const dt = prof.timeDeltas[i] / 1000; t += dt; if (t < from || t > to) return; all += dt; const seen = new Set(); for (let k = id; k; k = up.get(k)) { const f = nodes.get(k).callFrame, name = f.functionName; if (!name || seen.has(name) || /^\((root|program)/.test(name)) continue; seen.add(name); sum.set(name, (sum.get(name) || 0) + dt); } }); return [...sum].sort((a, b) => b[1] - a[1]).filter(([k, v]) => v > all * 0.12 && !/^(P\.\w+|frame|pump|drawScene|update)$/.test(k)).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', '); }
const top = new Set(log.map((r, i) => [r[3], i]).sort((a, b) => b[0] - a[0]).slice(0, +arg('top', 12)).map((r) => r[1]));
for (let i = 1; i < log.length; i++) { const r = log[i], q = log[i - 1]; if (r[3] < long || !top.has(i)) continue; console.log(`  ${r[0]} ${r[1].toFixed(2)} s: ${r[3].toFixed(0)} ms (JavaScript ${r[2].toFixed(0)}), new: ${r[5] - q[5]} textures, ${r[6] - q[6]} programs, ${r[7] - q[7]} geometries${r[9] ? ' [' + r[9].trim().slice(0, 120) + ']' : ''}${prof ? '   ' + blame(r[8] + shift, r[8] + r[3] + shift) : ''}`); }
if (pics.length) console.log('pictures: ' + pics.join('; ')); if (p.errors.length || (await p.run('__perf.errors')).length) console.log('ERRORS', p.errors, await p.run('__perf.errors'));
await p.close(); process.exit(0);
