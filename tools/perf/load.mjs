// How long the game takes to start, and what blocks a frame: node tools/perf/load.mjs [--slow 2.5] [--save late|start|...] [--buy] [--dist dir]
// Builds the game (names kept, so that the blocks can be named), serves it from memory-less Node and opens it in a headless Chrome, `slow` times slower
// than this Mac (2.5 is about an iPhone 13). Prints the moments of the start, then every block over 50 ms with what it was busy with.
// --buy: opens every place one after the other and prints the longest block of each.
import { createServer } from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { arg } from './lib.mjs';
const slow = +arg('slow', 2.5), save = arg('save', 'late'), tmp = mkdtempSync(tmpdir() + '/wb-perf-load-'), dist = arg('dist') || join(tmp, 'dist'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
if (!arg('dist')) execFileSync('npx', ['vite', 'build', '--outDir', dist, '--minify', 'false', '--logLevel', 'error']);
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.flac': 'audio/flac', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = createServer((q, r) => { const p = join(dist, q.url === '/' || q.url.startsWith('/?') ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }); r.end(readFileSync(p)); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/`;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions', '--window-size=430,932', `--user-data-dir=${join(tmp, 'p')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const end = async (code) => { chrome.kill(); server.close(); await wait(400); rmSync(tmp, { recursive: true, force: true }); process.exit(code); }; setTimeout(() => { console.log('gave up after 170 s'); end(2); }, 170000).unref();
const port = await new Promise((ok) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = /127\.0\.0\.1:(\d+)/.exec(s); if (m) ok(m[1]); }); });
const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok) => { ws.onopen = ok; });
let n = 0; const calls = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { calls.get(d.id)(d.result ?? { error: d.error }); calls.delete(d.id); } };
const send = (method, params = {}) => new Promise((ok) => { calls.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const run = async (code) => { const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
const { presetSave } = await import('../gameplay-check/lib/world.mjs'), s = await presetSave(save); s.lastSeen = Date.now(); s.tutorialDone = true;
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 430, height: 932, deviceScaleFactor: 3, mobile: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('wrench-bay-sound','off'); localStorage.setItem('wrench-bay-save-v1:perf', ${JSON.stringify(JSON.stringify(s))});
  window.__t = {}; window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) __long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
  { const d = WebGL2RenderingContext.prototype.drawElements; WebGL2RenderingContext.prototype.drawElements = function (...a) { __t.firstDraw ??= performance.now(); WebGL2RenderingContext.prototype.drawElements = d; return d.apply(this, a); }; }
  addEventListener('DOMContentLoaded', () => { __t.scriptsRun = performance.now(); });` });
await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 500 }); await send('Emulation.setCPUThrottlingRate', { rate: slow });
/** What a stretch of time was busy with: the deepest functions that hold more than a third of it. */
const blame = (profile, from, to) => { const nodes = new Map(profile.nodes.map((q) => [q.id, q])), up = new Map(); for (const q of profile.nodes) for (const c of q.children || []) up.set(c, q.id); const sum = new Map(); let t = profile.startTime / 1000, all = 0;
  profile.samples.forEach((id, i) => { const dt = profile.timeDeltas[i] / 1000; t += dt; if (t < from || t > to) return; all += dt; const seen = new Set(); for (let k = id, depth = 0; k; k = up.get(k), depth++) { const f = nodes.get(k).callFrame, name = f.functionName || ''; if (!name || seen.has(name) || /^\(/.test(name)) continue; seen.add(name); sum.set(name, (sum.get(name) || 0) + dt); } });
  return [...sum].sort((a, b) => b[1] - a[1]).filter(([, v]) => v > all * 0.12).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v)}`).join(', '); };
const t0 = Date.now(); await send('Profiler.start'); await send('Page.navigate', { url: url + '?autoplay&save=perf&view=mobile' });
for (let i = 0; i < 400; i++) { await wait(50); if (await run('!!(window.__game && window.__t.firstDraw)').catch(() => false)) break; }
await wait(arg('buy') ? 6000 : 9000); const base = await run('performance.timeOrigin'), prof = await send('Profiler.stop'), t = await run('({ ...__t, now: performance.now() })'), long = await run('__long'), clock = await run('performance.now()'), end0 = prof.profile.endTime / 1000;
const shift = end0 - t.now;     // the profiler's clock against the page's
console.log(`start, ${slow} times slower than this Mac, save "${save}": scripts run at ${Math.round(t.scriptsRun)} ms, first picture at ${Math.round(t.firstDraw)} ms`);
for (const [a, d] of long) console.log(`  block ${String(d).padStart(5)} ms at ${String(a).padStart(6)}: ${blame(prof.profile, a + shift, a + d + shift)}`);
if (arg('top')) {     // where the time until the first picture went: own time by function, and with what it calls
  const P = prof.profile, nodes = new Map(P.nodes.map((q) => [q.id, q])), up = new Map(), own = new Map(), all = new Map(); for (const q of P.nodes) for (const c of q.children || []) up.set(c, q.id); let t1 = P.startTime / 1000;
  const name = (k) => { const f = nodes.get(k).callFrame; return (f.functionName || '(anonymous)') + ' ' + f.url.split('/').pop().replace(/-[\w-]{8}\.js/, '') + ':' + (f.lineNumber + 1); };
  P.samples.forEach((id, i) => { const dt = P.timeDeltas[i] / 1000; t1 += dt; if (t1 - shift > t.firstDraw) return; own.set(name(id), (own.get(name(id)) || 0) + dt); const seen = new Set(); for (let k = id; k; k = up.get(k)) { const q = name(k); if (!seen.has(q)) { seen.add(q); all.set(q, (all.get(q) || 0) + dt); } } });
  for (const [w, m] of [['own time', own], ['with what it calls', all]]) console.log(`${w} until the first picture (ms)\n` + [...m].sort((a, b) => b[1] - a[1]).slice(0, +arg('top')).map(([k, v]) => `  ${String(Math.round(v)).padStart(5)}  ${k}`).join('\n'));
}
if (arg('buy')) for (const id of ['tow', 'wash', 'lounge', 'paint', 'vip', 'junkyard', 'diner', 'showroom']) {
  await run('__long.length = 0'); await send('Profiler.start'); const a = await run('performance.now()'); await run(`(() => { try { const p = __game.town.padPos?.('${id}'); if (p) __game.teleport(p.x + 1.4, p.z + 1.4); } catch {} return __game.buy('${id}'); })()`); await wait(5500); const q = await send('Profiler.stop'), b = await run('performance.now()'), sh = q.profile.endTime / 1000 - b;
  const l = (await run('__long')).sort((x, y) => y[1] - x[1]); console.log(`opening ${id}: ${l.length} blocks, ${l.slice(0, 3).map(([at, d]) => `${d} ms after ${Math.round(at - a)} (${blame(q.profile, at + sh, at + d + sh)})`).join('; ')}`);
}
await end(0);
