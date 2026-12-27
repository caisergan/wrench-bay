// A headless Chrome with one phone-sized, silent tab and a run that repeats itself (prelude.js): used by the scripts next to it.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statfsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = (f) => fileURLToPath(new URL(f, import.meta.url)), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const arg = (n, def = null) => { const i = process.argv.indexOf('--' + n); if (i < 0) return def; const v = process.argv[i + 1]; return v === undefined || v.startsWith('--') ? true : v; };
export const NEW = arg('new', 'http://127.0.0.1:5214'), OLD = arg('old', 'http://127.0.0.1:5209');

/** The fourteen views: where the player stands. `cars: false` = before the first customer; sim = seconds to stay there first, until guests have come.
 *  The order is the order of the run. */
export const VIEWS = [
  ['garage empty', 0, 2.4, { cars: false }],
  ['garage busy', 0, 2.4, { sim: 150 }], ['lounge', 17.4, -2.2], ['wash', 19.3, 5.2], ['spray bay', -33, -1.5], ['tow shed', -11.7, 1.5], ['diner', -0.5, -26.2, { sim: 50 }],
  ['yard', -36.5, -30.5], ['showroom', 34, -30.5], ['club', 36, 0.5], ['harbour', 2, 18], ['corner', -22, -20], ['pump & go', -58, 5.5, { sim: 50 }], ['quick-fit', 58, 5.5, { sim: 50 }],
];

export async function open(url, { save = 'max', log = () => {}, setup = null, query = '', trace = false, wide = false, edit = null, limit = 150 } = {}) {
  const free = statfsSync('/System/Volumes/Data'); if (free.bavail * free.bsize < 1.5e9) throw new Error('less than 1.5 GB free on the disk');
  const dir = mkdtempSync(tmpdir() + '/wb-perf-');
  const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--remote-debugging-port=0', '--no-first-run', '--disable-extensions', '--window-size=430,932', '--enable-precise-memory-info', '--disable-gpu-vsync', '--disk-cache-size=1', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const close = async () => { try { ws?.close(); } catch { /* gone already */ } chrome.kill(); await wait(500); try { rmSync(dir, { recursive: true, force: true }); } catch { /* its own temp profile */ } };
  let ws; process.on('exit', () => chrome.kill());
  const port = await new Promise((ok, no) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = /127\.0\.0\.1:(\d+)/.exec(s); if (m) ok(m[1]); }); setTimeout(() => no(new Error('no chrome: ' + s)), 15000); });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok) => { ws.onopen = ok; });
  let n = 0; const calls = new Map(), errors = [];
  // three names every object with four Math.random() calls: one material more would shift the whole run. Its names get numbers of their own.
  const patch = async ({ requestId, request }) => {
    const t = await (await fetch(request.url)).text(), i = t.indexOf('function generateUUID');
    const q = i < 0 ? t : t.slice(0, i) + t.slice(i, i + 700).replaceAll('Math.random()', '__perf.uuid()') + t.slice(i + 700);
    await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/javascript' }], body: Buffer.from(q).toString('base64') });
  };
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Fetch.requestPaused') { patch(d.params); return; } if (d.id) { calls.get(d.id)(d.result ?? { error: d.error }); calls.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown' && errors.length < 6) errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200) || d.params.exceptionDetails.text); };
  const send = (method, params = {}) => new Promise((ok) => { calls.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
  setTimeout(() => { console.log(`gave up after ${limit} s`); chrome.kill(); process.exit(2); }, limit * 1000).unref();
  const run = async (code) => { const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: '*/deps/three*' }] });
  await send('Emulation.setDeviceMetricsOverride', wide ? { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false } : { width: 430, height: 932, deviceScaleFactor: 3, mobile: true });
  const { presetSave } = await import('../gameplay-check/lib/world.mjs'), s = await presetSave(save); s.lastSeen = Date.UTC(2026, 11, 20, 10); s.tutorialDone = true; edit?.(s);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__perfTrace = ${trace};localStorage.setItem('wrench-bay-sound','off');localStorage.setItem('wrench-bay-save-v1:perf', ${JSON.stringify(JSON.stringify(s))});` + readFileSync(here('./prelude.js'), 'utf8') });
  await send('Page.navigate', { url: `${url}/?autoplay&save=perf${query.includes('view=') ? '' : '&view=mobile'}${query}` });
  for (let i = 0; ; i++) { await wait(100); if (await run("document.readyState === 'complete' && !!window.__game && document.fonts.status === 'loaded'").catch(() => false)) break; if (i > 400) { await close(); throw new Error('the game did not start: ' + errors.join('; ')); } }
  await run('document.fonts.ready.then(() => new Promise((ok) => setTimeout(ok, 300)))'); await run(readFileSync(here('./probe.js'), 'utf8')); await run('__perf.takeTimers()'); if (setup) await run(setup); log('ready');
  return { run, send, close, errors };
}
/** Bring the open game to a view of the list (they are meant to be visited in order). */
export async function visit(p, [, x, z, o = {}]) {
  if (o.cars === false) await p.run('__game.cars; __game.world.facilityList.forEach((f) => { f.cars.paused = true; })');
  if (o.sim) { await p.run(`__game.world.facilityList.forEach((f) => { f.cars.paused = false; })`); for (let i = 0; i < o.sim; i += 25) await p.run(`(__perf.go(${x}, ${z}, 25), 0)`); }
  return p.run(`__perf.go(${x}, ${z})`);
}
