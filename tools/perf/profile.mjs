// Where the JavaScript of a frame goes: node tools/perf/profile.mjs "garage busy" [--old-game] [--frames 400] [--top 30]
// Prints milliseconds per frame, by file and by function (self time), from the browser's own sampling profiler.
import { NEW, OLD, VIEWS, arg, open, visit } from './lib.mjs';
const name = process.argv[2], view = VIEWS.find((v) => v[0] === name), frames = +arg('frames', 400), top = +arg('top', 30), p = await open(arg('old-game') ? OLD : NEW);
const busy = VIEWS.find((v) => v[3]?.sim); if (view !== busy && view[3]?.cars !== false) await visit(p, busy); await visit(p, view); await p.run('__perf.time(60)');
await p.send('Profiler.enable'); await p.send('Profiler.setSamplingInterval', { interval: 100 }); await p.send('Profiler.start'); const t = await p.run(`__perf.time(${frames})`); const { profile } = await p.send('Profiler.stop'); await p.close();
const self = new Map(), files = new Map(), nodes = new Map(profile.nodes.map((n) => [n.id, n])), time = new Map(); profile.samples.forEach((s, i) => time.set(s, (time.get(s) || 0) + profile.timeDeltas[i] / 1000 / frames));
const incl = new Map(), total = (n, seen) => { let ms = time.get(n.id) || 0; const f = n.callFrame, key = f.functionName + ' ' + f.url.replace(/^.*\/(src|deps)\//, '').replace(/\?.*/, '') + ':' + (f.lineNumber + 1), first = !seen.has(key); const s2 = first ? new Set(seen).add(key) : seen; self.set(key, (self.get(key) || 0) + ms); const file = f.url ? f.url.replace(/^.*\/(src|deps)\//, '').replace(/\?.*/, '') : `(${f.functionName})`; files.set(file, (files.get(file) || 0) + ms); for (const c of n.children || []) ms += total(nodes.get(c), s2); if (first) incl.set(key, (incl.get(key) || 0) + ms); return ms; };
total(profile.nodes[0], new Set());
const list = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `  ${v.toFixed(3).padStart(7)}  ${k}`).join('\n');
console.log(name, JSON.stringify(t), `\nby file (self)\n${list(files, 16)}\nby function (self)\n${list(self, top)}\nby function (with what it calls)\n${list(incl, top)}`); process.exit(0);
