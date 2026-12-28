// A fingerprint of everything the town is built of (all geometries and data textures, every car type in its states), for changes that may only make
// building faster: node tools/perf/shapes.mjs --write /tmp/before.json     then after the change     node tools/perf/shapes.mjs --against /tmp/before.json
// Prints the building time too. No browser: the game's own world in Node, with a seeded Math.random.
import { readFileSync, writeFileSync } from 'node:fs';
import { arg } from './lib.mjs';
import { bootCore, src } from '../gameplay-check/lib/world.mjs';
let a = 7; const seed = () => { a = 7; }; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
await bootCore('max'); const THREE = await import('three'), out = {}, times = {};
const fnv = (h, arr) => { const b = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); for (let i = 0; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619); return h >>> 0; };
const print = (name, root) => { let h = 2166136261, n = 0; const seen = new Set(); root.updateMatrixWorld?.(true); root.traverse((o) => { h = fnv(h, new Float32Array(o.matrixWorld.elements)); if (!o.geometry || seen.has(o.geometry)) return; seen.add(o.geometry); n++; for (const k of Object.keys(o.geometry.attributes).sort()) h = fnv(h, o.geometry.attributes[k].array); if (o.geometry.index) h = fnv(h, o.geometry.index.array); for (const m of [].concat(o.material)) for (const v of [m?.map, ...(m?.userData?.data ?? [])]) if (v?.isDataTexture || v?.isDataArrayTexture) h = fnv(h, v.image.data); }); out[name] = h + '/' + n; };
const real = performance.now.bind(performance); performance.now = () => 1000; Date.now = () => 1.8e12;
const time = (name, fn) => { seed(); const t = real(), r = fn(); times[name] = +(real() - t).toFixed(1); return r; };
const M = { ...(await src('models/cars.js')), ...(await src('models/index.js')) }, { buildEnvironment } = await src('models/environment.js'), W = await src('models/world/water.js');
if (arg('steps')) {      // --steps: the shapes are worked out in turns, a step of each type (cars/stepwise.js), as game/warmup.js does; prints the longest steps
  const jobs = [...M.CAR_TYPE_IDS.map((type) => ['car ' + type, () => M.warmCar({ type })]), ...['taxi', 'police', 'delivery', 'icecream', 'garbage', 'bus', 'scooter'].map((k) => [k, () => M.warmTraffic(k)]), ...[1, 2, 3].map((l) => ['tow ' + l, () => M.warmTow(l)])], took = [];
  for (let left = jobs, n = 0; left.length; n++) left = left.filter(([name, fn]) => { const t = real(), done = fn(); took.push([+(real() - t).toFixed(1), name + ' step ' + n]); return !done; }); took.sort((x, y) => y[0] - x[0]); console.log(`${took.length} steps, longest: ${took.slice(0, 8).map((q) => q.join(' ms ')).join(', ')}; ${took.filter((q) => q[0] > 8).length} over 8 ms, usual ${took[took.length >> 1][0]}`);
}
const scene = new THREE.Scene(); time('environment', () => buildEnvironment(scene)); print('environment', scene);
if (W.shoreData) out.shore = String(fnv(2166136261, W.shoreData()));
for (const id of M.CAR_TYPE_IDS) { const c = time('car ' + id, () => { const q = M.createCar({ type: id, color: 0x3366aa }); q.setProblems(['tire', 'oil', 'battery', 'engine', 'paint']); q.update(0.016, 0); q.setDoor?.('L', true); q.setDriver?.(0x3366aa); q.setDirt?.(1); q.setFoam?.(1); q.setMasked?.(true); q.update(0.05, 0); return q; }); print('car ' + id, c.group); }
for (const [n, l] of [['createTowTruck', [1, 2, 3]], ['createDiner', [1, 5]], ['createGasStation', [1, 5]], ['createQuickFit', [1, 5]], ['createWashArches', [1, 3]], ['createLoungeAnnex', [1, 2]], ['createPaintHall', [1]], ['createVipHall', [1]], ['createJunkyard', [1]], ['createShowroom', [1]], ['createDepot', [1]], ['createAcademy', [1]], ['createTowShed', [1, 3]]]) for (const i of l) if (M[n]) { const o = time(n + i, () => M[n](i)); print(n + i, o.group ?? o); }
for (let i = 0; i < 6; i++) { const c = time('person ' + i, () => M.createCharacter({ seed: i })); print('person ' + i, c.group); }
const sum = (re) => Object.entries(times).filter(([k]) => re.test(k)).reduce((s, [, v]) => s + v, 0).toFixed(0);
console.log(`built in: environment ${times.environment} ms, cars ${sum(/^car/)} ms, buildings ${sum(/^create/)} ms, people ${sum(/^person/)} ms`);
if (arg('write')) writeFileSync(arg('write'), JSON.stringify(out));
if (arg('against')) { const was = JSON.parse(readFileSync(arg('against'), 'utf8')), bad = Object.keys({ ...was, ...out }).filter((k) => was[k] !== out[k]); console.log(bad.length ? 'DIFFERENT: ' + bad.join(', ') : `the same: ${Object.keys(out).length} fingerprints`); }
process.exit(0);
