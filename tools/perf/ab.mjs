// A against B in one page, in turns, so the Mac's mood does not matter: node tools/perf/ab.mjs "<js for A>" "<js for B>" [--views "garage busy,diner"]
// Without code: the savings off against on (perf.savings of src/core/perf.js). `perf` in the code is that object.
import { NEW, VIEWS, arg, open, visit } from './lib.mjs';
const code = process.argv.slice(2).filter((a, i, l) => !a.startsWith('--') && !l[i - 1]?.startsWith('--')), [a, b] = code.length > 1 ? code : ['perf.savings = false', 'perf.savings = true'], want = (arg('views') || 'garage busy,tow shed,diner,club').split(',');
const p = await open(NEW); await p.run('window.perf = __game.engine.perf, 0');
for (const v of VIEWS) { await visit(p, v); if (!want.includes(v[0])) continue; const r = await p.run(`__perf.ab(${JSON.stringify(a)}, ${JSON.stringify(b)})`); console.log(v[0].padEnd(13), `A js ${r.a.js} (game ${r.a.game}, drawing ${r.a.draw})   B js ${r.b.js} (game ${r.b.game}, drawing ${r.b.draw})`); if (v[0] === want.at(-1)) break; }
await p.close(); process.exit(0);
