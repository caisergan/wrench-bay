// Compares townSolids(), plotSolids() and the size, solids and API of every prop with the old game: they may not change (new methods may come on top).
//   node src/models/world/tools/compare-old.mjs [this checkout] [old checkout]     (old: WB_BASELINE or ../asset-baseline)
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const A = resolve(process.argv[2] ?? fileURLToPath(new URL('../../../..', import.meta.url))), B = resolve(process.argv[3] ?? process.env.WB_BASELINE ?? join(A, '../asset-baseline'));
// the UI modules that the models pull in look at the page's address while they load
globalThis.location ??= { search: '', href: 'http://localhost/', origin: 'http://localhost', pathname: '/', hash: '' };
globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {};
globalThis.Image ??= class { addEventListener() {} };
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
// a page where every element swallows everything; canvases only have to report a text width and pixels
const any = new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(65536) : k === Symbol.iterator ? undefined : any), apply: () => any, set: () => true });
globalThis.document ??= { documentElement: any, body: any, createElement: () => ({ width: 1, height: 1, style: {}, classList: any, getContext: () => any, addEventListener() {}, append() {}, appendChild() {} }), createElementNS: () => any, getElementById: () => any, querySelector: () => any, addEventListener() {} };
const { loadModels } = await import(pathToFileURL(join(A, 'tools/asset-check/lib/load.mjs')).href);
/** Not through models/index.js: its fx.js starts the engine. */
async function read(root) {
  const M = await loadModels(root), T = M.THREE, at = (f) => import(pathToFileURL(join(root, f)).href), I = { ...await at('src/models/environment.js'), ...await at('src/models/props.js'), ...await at('src/models/props-town.js'), ...await at('src/models/props-rescue.js') }, t = await import(pathToFileURL(join(root, 'src/config.town.js')).href), c = await import(pathToFileURL(join(root, 'src/config.js')).href);
  const scene = new T.Scene(); I.buildEnvironment(scene);
  const out = { town: I.townSolids(), plots: {}, props: {} };
  for (const id of [...Object.keys(t.PROPERTIES ?? {}), ...Object.keys(t.SERVICES ?? {})]) out.plots[id] = I.plotSolids(id) ?? null;
  const ud = (o) => { const r = []; o.traverse((x) => { for (const [k, v] of Object.entries(x.userData ?? {})) if (/solid|obstacle|footprint|bounds|seats/i.test(k)) r.push([k, v]); else if (k === 'anchor') r.push([k, v.position.toArray()]); else if (typeof v === 'function') r.push([k, 'function']); }); return r; };
  const size = (o) => { o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o); return [b.min, b.max].flatMap((v) => v.toArray().map((q) => +q.toFixed(3))); };
  const orig = Math.random; Math.random = () => 0.5;
  const P = { lift: () => I.createLift(), cash: () => I.createCashStack(), scrap: () => I.createScrapBin(), cart: () => I.createCoffeeCart(), board: () => I.createBillboard(), valet: () => I.createValetStand(), toolbox: () => I.createToolbox(), pad: () => I.createUnlockPad(), up: () => I.createUpgradePad() };
  for (const p of c.PART_TYPES) { P['part-' + p] = () => I.createPart(p); P['station-' + p] = () => I.createPartStation(p); }
  for (const p of ['premium', 'lunch', 'spray:red', 'spray:white']) P['part-' + p] = () => I.createPart(p);
  Object.assign(P, { sale: () => I.createForSaleSign(), site: () => I.createConstructionSite(6, 6), 'site-big': () => I.createConstructionSite(14, 12), hoarding: () => I.createHoardingPanel(), boom: () => I.createBoomGate(), chain: () => I.createChainBarrier(4), bay: () => I.createParkingBay(), drop: () => I.createDropRing(), wrench: () => I.createGoldenWrench(), tray: () => I.createTipTray(), coins: () => I.createCoinStack(), safe: () => I.createSafe(), crew: () => I.createCrewTable(), bus: () => I.createBusStop(), triangle: () => I.createWarningTriangle(), tow: () => I.createTowZone(), phone: () => I.createPhone(), ring: () => I.createZoneRing(0.9) });
  for (const [n, f] of Object.entries(P)) { const r = f(), o = r.group ?? r; out.props[n] = { size: size(o), solids: ud(o), api: r.group ? Object.keys(r).sort() : [], anchor: r.partAnchor?.position.toArray(), platform: r.platform?.position.toArray() }; }
  out.numbers = [I.PART_H, I.CASH_H, I.LIFT_RISE]; Math.random = orig;
  return out;
}
const a = await read(A), b = await read(B);
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'same  ' : 'DIFF  ') + s); };
say(same(a.town, b.town), `townSolids: ${a.town.length} boxes against ${b.town.length}`);
say(same(a.plots, b.plots), `plotSolids: ${Object.values(a.plots).flat().filter(Boolean).length} boxes on ${Object.keys(a.plots).length} plots`); say(same(a.numbers, b.numbers), 'PART_H CASH_H LIFT_RISE ' + a.numbers);
for (const n of Object.keys(b.props)) { const x = a.props[n], y = b.props[n]; say(same(x.solids, y.solids) && y.api.every((k) => x.api.includes(k)) && same(x.anchor, y.anchor) && same(x.platform, y.platform), n + ' api, solids, anchors' + (x.api.length > y.api.length ? `, new: ${x.api.filter((k) => !y.api.includes(k))}` : '')); const d = Math.max(...x.size.map((v, i) => Math.abs(v - y.size[i]))); if (d > 0.001) console.log(`        size moved by up to ${(d * 100).toFixed(1)} cm: ${x.size} (was ${y.size})`); }
console.log(bad ? `${bad} differences` : 'all identical'); process.exit(bad ? 1 : 0);
