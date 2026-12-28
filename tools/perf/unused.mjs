// Files under src/ that the game never loads: node tools/perf/unused.mjs   (follows every import from src/main.js; then says who else uses them:
// a page for looking at models, a tool, a check, or nobody)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url))), files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return f === 'node_modules' ? [] : statSync(p).isDirectory() ? files(p) : [p]; });
const refs = (f) => { const t = readFileSync(f, 'utf8'), out = []; for (const m of t.matchAll(/(?:from\s*|import\s*\(?\s*|new URL\(\s*|src\(\s*|src=)['"`]([^'"`\n]+)['"`]/g)) { const s = m[1]; for (const base of [resolve(dirname(f), s), join(ROOT, s), join(ROOT, 'src', s)]) if (existsSync(base) && statSync(base).isFile()) { out.push(base); break; } } return out; };
const reach = (from) => { const seen = new Set(), go = (f) => { if (seen.has(f)) return; seen.add(f); if (/\.(m?js|html)$/.test(f)) for (const r of refs(f)) go(r); }; from.forEach(go); return seen; };
const game = reach([join(ROOT, 'index.html'), join(ROOT, 'src/main.js')]), src = files(join(ROOT, 'src')).filter((f) => f.endsWith('.js')), left = src.filter((f) => !game.has(f));
const others = [...files(join(ROOT, 'tools')), ...files(join(ROOT, 'docs')).filter((f) => /\.(m?js|html)$/.test(f)), ...src, ...files(join(ROOT, 'src')).filter((f) => f.endsWith('.html'))].filter((f) => /\.(m?js|html)$/.test(f) && !game.has(f));
const by = new Map(left.map((f) => [f, []])); for (const o of others) for (const r of refs(o)) if (by.has(r) && r !== o) by.get(r).push(relative(ROOT, o));
let kb = 0; for (const [f, u] of by) { const n = statSync(f).size / 1024; kb += n; console.log(`${n.toFixed(0).padStart(5)} KB  ${relative(ROOT, f).padEnd(44)} ${u.length ? u.slice(0, 4).join(', ') + (u.length > 4 ? ` +${u.length - 4}` : '') : 'NOBODY'}`); }
console.log(`${left.length} of ${src.length} files, ${kb.toFixed(0)} KB, are not part of the game`);
// ---- names a file gives away that nobody else mentions (a name used inside its own file only is marked `own`: the `export` could go, not the thing)
if (process.argv.includes('--exports')) {
  const text = new Map([...src, ...others].map((f) => [f, readFileSync(f, 'utf8')])); let n = 0;
  for (const f of src.filter((x) => game.has(x) && x.includes('/models/'))) {
    const t = text.get(f), names = [...t.matchAll(/^export (?:async )?(?:const|let|function\*?|class) ([\w$]+)/gm)].map((m) => m[1]), dead = [];
    for (const name of names) { const re = new RegExp(`(?<![\\w$])${name.replace('$', '\\$')}(?![\\w$])`); if ([...text].some(([g, s]) => g !== f && re.test(s))) continue; dead.push(t.match(new RegExp(re, 'g')).length > 1 ? name + ' (own)' : name); }
    const gone = dead.filter((d) => !d.endsWith('(own)')); if (gone.length) { n += gone.length; console.log(`  ${relative(ROOT, f).padEnd(40)} ${gone.join(', ')}`); }
  }
  console.log(n, 'names nobody uses');
}
