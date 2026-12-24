// Runs a piece of JS on a page in a headless Chrome that has its sound output switched off (--mute-audio) and its own empty profile.
//   node tools/sound/chrome.mjs <url> <file.js> [--save <preset or save.json>] [--limit <s>]     the file's last expression (may be a
// promise) is printed as JSON. --save: the page starts with this save (a preset of the dev tool, 'late' ...). Gives up after the limit (120 s).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv.splice(i, 2)[1] : null; }, preset = arg('--save'), limit = +(arg('--limit') || 120), [url, file] = process.argv.slice(2), dir = mkdtempSync(tmpdir() + '/wb-chrome-'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', '--no-first-run', '--window-size=430,932', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const port = await new Promise((ok, no) => { let s = ''; chrome.stderr.on('data', (d) => { s += d; const m = /127\.0\.0\.1:(\d+)/.exec(s); if (m) ok(m[1]); }); setTimeout(() => no(new Error('no chrome: ' + s)), 15000); });
const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok) => { ws.onopen = ok; });
let n = 0; const open = new Map(), errors = []; ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { open.get(d.id)(d.result); open.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown' && errors.length < 6) errors.push(d.params.exceptionDetails.exception?.description?.slice(0, 200) || d.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((ok) => { open.set(++n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
await send('Runtime.enable'); await send('Page.enable'); const kill = setTimeout(() => { console.log(`gave up after ${limit} s`); chrome.kill(); process.exit(2); }, limit * 1000);
if (preset) {      // the save is there before the game reads it
  const save = preset.endsWith('.json') ? JSON.parse(readFileSync(preset, 'utf8')) : await (await import('../gameplay-check/lib/world.mjs')).presetSave(preset), slot = new URL(url).searchParams.get('save');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem(${JSON.stringify('wrench-bay-save-v1' + (slot ? ':' + slot : ''))}, ${JSON.stringify(JSON.stringify(save))});` });
}
await send('Page.navigate', { url });
for (let i = 0; i < 100; i++) { await wait(100); const q = await send('Runtime.evaluate', { expression: "location.href !== 'about:blank' && document.readyState === 'complete' && !!(window.__game || window.mix || window.__listen)" }); if (q.result?.value) break; }      // as soon as the page is ready
const r = await send('Runtime.evaluate', { expression: readFileSync(file, 'utf8'), awaitPromise: true, returnByValue: true, userGesture: true });
console.log(r.exceptionDetails ? 'ERROR ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : typeof r.result.value === 'string' ? r.result.value : JSON.stringify(r.result.value)); if (errors.length) console.log('page errors:', errors);
clearTimeout(kill); ws.close(); chrome.kill(); await wait(400); try { rmSync(dir, { recursive: true, force: true }); } catch { /* its own temp profile */ }
process.exit(errors.length ? 1 : 0);
