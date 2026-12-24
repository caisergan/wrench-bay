// Drives every car type through the wash (level 2) and measures the top roller against the car's real vertices: how deep it goes in, and how
// far above hood, roof and tail it runs.   node src/models/world/tools/wash-roller.mjs [type,type]
import { fileURLToPath, pathToFileURL } from 'node:url'; import { join } from 'node:path';
const A = fileURLToPath(new URL('../../../..', import.meta.url)), at = (f) => import(pathToFileURL(join(A, f)).href);
await import('./fake-page.mjs');
const { loadModels } = await at('tools/asset-check/lib/load.mjs'), M = await loadModels(A), T = M.THREE;
const { createCar } = await at('src/models/cars.js'), { createWashArches } = await at('src/models/world/wash.js'), { WASH } = await at('src/config.js'), { readdirSync } = await import('node:fs');
const types = process.argv[2]?.split(',') ?? readdirSync(join(A, 'src/models/cars/types')).filter((f) => f !== 'service.js').map((f) => f.replace('.js', ''));
const R = 0.25 * 1.07, OVER = WASH.stations.brush + 0.5, v = new T.Vector3(); let bad = 0;
for (const type of types) {
  let car; try { car = createCar({ type, color: 0x3b82c4 }); } catch (e) { console.log(type, 'not built:', e.message); continue; }
  const b = createWashArches(2), pos = new T.Vector3(WASH.tunnel.minX - 1.5, 0, WASH.laneZ), pts = [], roller = b.group.children.find((o) => Math.abs(o.position.x - OVER) < 0.01 && o.children.length === 2);
  car.group.updateMatrixWorld(true); car.group.traverse((o) => { if (!o.isMesh || !o.castShadow) return; const p = o.geometry.attributes.position, ix = o.geometry.index, used = ix ? new Set(ix.array) : p.count; for (const i of ix ? used : Array(used).keys()) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (Math.abs(v.x) < 0.66 && v.y > 0.4) pts.push([v.z, v.y]); } });
  let deep = 0, where = 0, low = 9, jump = 0, prev = roller.position.y; const gaps = [], dt = 1 / 60;
  for (; pos.x < WASH.tunnel.maxX + 1; pos.x += WASH.slowSpeed * dt) {
    b.setCars([{ pos, model: car }]); b.update(dt);
    const y = roller.position.y, dz = OVER - pos.x; let gap = 9;
    for (const [z, h] of pts) { const s = Math.abs(z - dz); if (s < R) gap = Math.min(gap, y - Math.sqrt(R * R - s * s) - h); }
    if (gap < 9) gaps.push(gap); if (gap < deep) { deep = gap; where = dz; } low = Math.min(low, y); jump = Math.max(jump, Math.abs(y - prev)); prev = y;
  }
  const near = gaps.filter((g) => g < 0.05).length / gaps.length, fail = deep < -0.01 || near < 0.6; if (fail) bad++;
  console.log((fail ? 'FAIL ' : 'ok   ') + type.padEnd(10), `deepest ${(deep * 100).toFixed(1)} cm${deep < -0.01 ? ` at ${where.toFixed(2)}` : ''}, touches ${(near * 100).toFixed(0)} % of the way, widest gap ${(Math.max(...gaps) * 100).toFixed(0)} cm, axis down to ${low.toFixed(2)} m, fastest ${(jump / dt).toFixed(1)} m/s, back up at ${prev.toFixed(2)}`);
}
process.exit(bad ? 1 : 0);
