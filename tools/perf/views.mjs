// What every view of the game costs, old game against new: fourteen places, the same save, a phone's window (430 x 932, ratio 3).
//   node tools/perf/views.mjs                    table old | new (both dev servers must run; about a minute and a half)
//   ... --only new | old      one game            --views wash,diner   some views (the run still passes through all of them)
//   ... --shots dir           a PNG of every view at a frozen moment     --against dir   compares with such PNGs pixel by pixel
//   ... --overdraw dir        layers drawn per pixel, as pictures        --census        what draws, per view (the 14 biggest rows)
//   ... --setup "js"         runs this in the page first (a switch, for A against B)
//   ... --fast                counts only, no times                      --json file     everything as JSON
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { NEW, OLD, VIEWS, arg, open, visit } from './lib.mjs';

const only = arg('only'), want = arg('views')?.split?.(','), shots = arg('shots'), against = arg('against'), over = arg('overdraw'), census = arg('census'), fast = arg('fast'), file = (d, v, e) => `${d}/${v.replace(/\W+/g, '-')}.${e}`, out = {};
const keep = (path, url) => { mkdirSync(path.slice(0, path.lastIndexOf('/')), { recursive: true }); writeFileSync(path, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')); };
const pad = (v, n) => String(v).padStart(n), k = (n) => (n / 1000).toFixed(1);
for (const [name, url] of [['old', OLD], ['new', NEW]]) {
  if (only && only !== name) continue;
  const p = await open(url, { trace: !!census, setup: arg('setup') || null }), rows = (out[name] = {});
  try {
    for (const v of VIEWS) {
      const at = await visit(p, v); if (want && !want.includes(v[0])) continue;
      const r = (rows[v[0]] = { at, ...(await p.run('__perf.count()')), ...(await p.run('__perf.memory()')), ...(await p.run('__perf.cast()')) });
      if (shots) keep(file(shots + '/' + name, v[0], 'png'), await p.run('__perf.png()'));
      if (against) { const d = await p.run(`__perf.diff('data:image/png;base64,${readFileSync(file(against + '/' + name, v[0], 'png')).toString('base64')}')`); if (d.mark) keep(file(against + '/diff', v[0], 'jpg'), d.mark); delete d.mark; r.diff = d; }
      if (over) { const o = await p.run('__perf.overdraw()'); keep(file(over, name + '-' + v[0], 'jpg'), o.jpg); r.layers = o.layers; r.top = o.top; }
      if (census) { r.census = await p.run('__perf.census()'); r.twins = await p.run('[__perf.twins(), __perf.twins(true)]'); r.shadowCensus = await p.run('__perf.census(true)'); }
    }
    if (!fast) for (const v of [...VIEWS].reverse()) { if (want && !want.includes(v[0])) continue; await p.run(`(__perf.go(${v[1]}, ${v[2]}, 1), 0)`); Object.assign(rows[v[0]], await p.run('__perf.time(300)'), { gpu: await p.run('__perf.gpu()') }); }
    rows.errors = [...p.errors, ...(await p.run('__perf.errors'))];
    if (arg('biggest')) console.log(name, 'biggest textures', (await p.run('__perf.biggest(20)')).join(' | '));
  } finally { await p.close(); }
}
const cols = Object.keys(out); if (arg('json')) writeFileSync(arg('json'), JSON.stringify(out, null, 1));
console.log(`${'view'.padEnd(13)}${cols.map((c) => `| ${c}: calls  tris k  shadow  tris k   all progs  tex MB  geo MB${fast ? '' : '  js ms worst  gpu'} cars/people `).join('')}`);
for (const [v] of VIEWS) if (out[cols[0]][v]) console.log(v.padEnd(13) + cols.map((c) => { const r = out[c][v]; return `|${pad(r.calls, 11)}${pad(k(r.tris), 8)}${pad(r.sCalls, 8)}${pad(k(r.sTris), 8)}${pad(r.calls + r.sCalls, 6)}${pad(r.programs, 6)}${pad(r.texMB, 8)}${pad(r.geoMB, 8)}${fast ? '' : pad(r.js, 7) + pad(r.worst, 6) + pad(r.gpu ?? '-', 5)}${pad(r.cars + '/' + r.people, 7)}${r.layers ? ` layers ${r.layers}` : ''}${r.diff ? ` diff ${JSON.stringify(r.diff)}` : ''} `; }).join(''));
if (census) for (const c of cols) for (const [v] of VIEWS) if (out[c][v]) for (const [t, l] of [['picture', out[c][v].census], ['shadow', out[c][v].shadowCensus]]) console.log(`\n${c} ${v}, ${t}:\n` + l.slice(0, +census || 14).map((r) => `  ${pad(r.calls, 4)} calls ${pad(k(r.tris), 6)}k  ${r.what}`).join('\n'));
for (const c of cols) if (out[c].errors?.length) console.log(c, 'errors:', out[c].errors);
process.exit(0);
