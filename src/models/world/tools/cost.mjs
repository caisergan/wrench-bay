// Triangles, draw calls and shadow triangles of the home block and Main Street buildings, old against new.
//   node src/models/world/tools/cost.mjs [name filter]
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import './fake-page.mjs';
import { HOME } from '../../lab/home.js'; import { MAIN } from '../../lab/main.js';

const A = resolve(fileURLToPath(new URL('../../../..', import.meta.url))), B = resolve(process.env.WB_BASELINE ?? join(A, '../asset-baseline')), only = process.argv[2] ?? '';
const { loadModels } = await import(pathToFileURL(join(A, 'tools/asset-check/lib/load.mjs')).href);
async function read(root) {
  await loadModels(root);
  const at = (f) => import(pathToFileURL(join(root, 'src/models', f)).href), I = { ...await at('buildings-home.js'), ...await at('buildings-main.js') }, out = {};
  for (const [n, [f]] of Object.entries({ ...HOME, ...MAIN })) {
    if (!n.includes(only)) continue;
    const r = f(I), o = r.group ?? r, c = { tris: 0, calls: 0, shadow: 0, casts: 0 };
    o.traverse((m) => {
      if (!m.isMesh) return;
      let v = true; for (let q = m; q; q = q.parent) v &&= q.visible;
      if (!v) return;
      const t = ((m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1), k = Array.isArray(m.material) ? m.material.length : 1;
      c.tris += t; c.calls += k; if (m.castShadow) { c.shadow += t; c.casts += k; }
    });
    out[n] = c;
  }
  return out;
}
const a = await read(A), b = await read(B);
for (const n of Object.keys(b)) {
  const x = a[n], y = b[n], bad = [x.tris > y.tris * 1.5 && 'TRIANGLES', x.calls > y.calls && 'CALLS', x.shadow > y.shadow && 'SHADOW', x.casts > y.casts && 'SHADOW CALLS'].filter(Boolean);
  console.log(`${n.padEnd(12)} tris ${y.tris} -> ${x.tris} (${(x.tris / y.tris).toFixed(2)}x)  calls ${y.calls} -> ${x.calls}  shadow ${y.shadow} -> ${x.shadow}  shadow calls ${y.casts} -> ${x.casts} ${bad.length ? ' OVER: ' + bad.join(', ') : ''}`);
}
