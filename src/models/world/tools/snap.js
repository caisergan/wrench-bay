// Same-view screenshots of the running game, old and new, without the UI. Start `node src/models/world/tools/shots.mjs`, then in the
// page (dev server, any port):
//   const s = await import('http://127.0.0.1:5215/snap.js');
//   await s.preset('late', 'world-late');      // on a ?nogame&save=scratch page; then open ?autoplay&save=world-late
//   s.freeze(); await s.sheet('new-late');     // writes new-late-left.jpg ... and returns draw calls and triangles per view
// Tabs must be silent (the user's rule): on every port first open /package.json, run localStorage.setItem('wrench-bay-sound', 'off'),
// and only then load the game. Close the tab when you are done.
// Loading this from another port leaves one "Script error." in the console: that is this file, not the game.
const E = () => window.__game.engine;
function at(x, z) {
  const e = E(), s = e.sun, off = s.position.clone().sub(s.target.position);
  s.target.position.set(x, 0, z); s.position.copy(off).add(s.target.position); s.target.updateMatrixWorld(); s.updateMatrixWorld();
}
/** view: { x, z, k } game camera at a target, or { pos, look, fov } free. Renders the live scene once, posts a JPEG. */
export async function shot(name, v, w = 430, h = 932, dpr = 2, q = 0.9) {
  const e = E(), cam = e.camera.clone(), r = e.renderer, old = r.getSize(new (cam.position.constructor)()), pr = r.getPixelRatio();
  if (v.pos) { cam.position.set(...v.pos); cam.fov = v.fov ?? 32; cam.aspect = w / h; cam.up.set(0, 1, 0); cam.lookAt(...v.look); at(v.look[0], v.look[2]); }
  else { const k = v.k ?? 1; cam.fov = w / h < 0.5 ? 47 : 44; cam.aspect = w / h; cam.position.set(v.x, 29 * k, v.z + 17.3 * k); cam.lookAt(v.x, 0, v.z); at(v.x, v.z); }
  cam.zoom = v.zoom ?? 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  r.setPixelRatio(dpr); r.setSize(w, h, false);
  r.shadowMap.needsUpdate = true;
  r.info.autoReset = false; r.info.reset(); r.render(e.scene, cam);
  const all = { calls: r.info.render.calls, tris: r.info.render.triangles };
  const url = await new Promise((ok) => r.domElement.toBlob(ok, 'image/jpeg', q));
  const cs = e.sun.castShadow, au = r.shadowMap.enabled; 
  r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.info.reset(); r.render(e.scene, cam);
  const main = { calls: r.info.render.calls, tris: r.info.render.triangles };
  r.shadowMap.autoUpdate = true; r.info.autoReset = true;
  r.setPixelRatio(pr); r.setSize(old.x, old.y, false);
  if (name) await fetch('http://127.0.0.1:5215/' + name + '.jpg', { method: 'POST', body: url });
  return { all, main, shadow: { calls: all.calls - main.calls, tris: all.tris - main.tris } };
}
/** Write a preset save into a slot. Call it from a ?nogame page (a running game would save over it). */
export async function preset(id, slot, patch = {}) {
  const { PRESETS } = await import(location.origin + '/src/dev/actions.js');
  const { state } = await import(location.origin + '/src/core/state.js');
  const s = JSON.parse(JSON.stringify(state));
  PRESETS.find((p) => p.id === id).build(s);
  Object.assign(s, { tutorialDone: true, lastSeen: Date.now() }, patch);
  localStorage.setItem('wrench-bay-save-v1:' + slot, JSON.stringify(s));
  return s.unlocked.length;
}
/** The same inside a running game: writes the preset with these properties (levels) and reloads. */
export async function jump(id, props = null, patch = {}) {
  const A = await import(location.origin + '/src/dev/actions.js'), { state } = await import(location.origin + '/src/core/state.js'), s = JSON.parse(JSON.stringify(state));
  A.PRESETS.find((p) => p.id === id).build(s);
  if (props) s.town.props = props;
  Object.assign(s.town, patch); Object.assign(s, { tutorialDone: true, lastSeen: Date.now() });
  setTimeout(() => A.replaceSave(s), 50);
}
/** Stop everything that moves so old and new show the same garage. */
export function freeze() { const w = window.__game.world; if (w?.cars) w.cars.paused = true; return !!w; }
/** The standard set of views. */
export const VIEWS = {
  back: { x: 0, z: -5 }, left: { x: -5.2, z: -4 }, right: { x: 5.2, z: -4 }, front: { x: 0, z: 2.4 }, lot: { x: 3, z: 7 },
};
/** The home block: tow shed, wash, lounge, paint hall. */
export const HOME = {
  wash: { x: 19.3, z: 4.4, k: 0.62 }, washg: { x: 19.3, z: 4.4 }, washc: { pos: [20.2, 7.5, 13], look: [20.2, 1.0, 3.6], fov: 36 },
  paintA: { x: -34.5, z: -4 }, paintB: { x: -26, z: -4 }, paintc: { pos: [-34.6, 9, 6], look: [-34.6, 0.6, -5], fov: 40 },
  lounge: { x: 17.4, z: -4.6 }, loungec: { pos: [17.4, 10, 8.5], look: [17.4, 0.6, -4.6], fov: 46 },
  tow: { x: -11.7, z: -2 }, towc: { pos: [-12.6, 7.5, 7], look: [-11.7, 0.8, -2.4], fov: 36 },
};
/** Main Street and the corner buildings. ...c = close and free. */
export const MAIN = {
  yard: { x: -36.5, z: -30.5 }, yardw: { x: -36.5, z: -31, k: 0.78 }, yarde: { x: -28.8, z: -30.5 }, yardc: { pos: [-37, 9, -17], look: [-37, 0.6, -33], fov: 46 },
  showroom: { x: 34, z: -31 }, showroomc: { pos: [34, 10, -17.5], look: [34, 0.6, -32.5], fov: 46 }, showroomw: { x: 34, z: -31.5, k: 0.78 },
  diner: { x: -0.5, z: -30 }, dinerc: { pos: [-0.5, 8, -16.5], look: [-0.5, 1.4, -30.5], fov: 46 },
  gas: { x: -54.6, z: 2 }, gasc: { pos: [-54.5, 9, 17], look: [-55.5, 1.2, 2], fov: 46 },
  quickfit: { x: 54.6, z: 2 }, quickfitc: { pos: [54.5, 9, 17], look: [55.5, 1.2, 2], fov: 46 },
  shopsw: { x: -53, z: -29 }, shopse: { x: 53, z: -29 }, homesw: { x: -54, z: -12.5 }, homese: { x: 54, z: -12.5 },
  ferry: { x: 55, z: 19 }, ferryc: { pos: [55, 7, 31], look: [55.6, 1, 19], fov: 40 },
};
export async function sheet(prefix, keys = Object.keys(VIEWS)) {
  const out = {};
  for (const k of keys) out[k] = await shot(prefix + '-' + k, VIEWS[k] ?? HOME[k] ?? MAIN[k]);
  return out;
}
/** Fill the lifts and the lane with fixed cars so both versions show the same busy garage. */
export async function busy(seed = 5) {
  let a = seed; const orig = Math.random; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { for (const p of [['tire'], ['oil'], ['tire', 'oil']]) window.__game.spawnCar?.({ problems: p }); } finally { Math.random = orig; }
  return window.__game.cars.length;
}
export function speed(v) { window.__game.timeScale = v; }
/** What a view spends its triangles on: meshes in the picture grouped by geometry, biggest first: [triangles, meshes, size, colour hint]. */
export function census(v = VIEWS.lot, top = 25, w = 430, h = 932) {
  const e = E(), cam = e.camera.clone(), k = v.k ?? 1, V3 = cam.position.constructor, M4 = cam.matrixWorld.constructor;
  cam.fov = 47; cam.aspect = w / h; cam.position.set(v.x, 29 * k, v.z + 17.3 * k); cam.lookAt(v.x, 0, v.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const pm = new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), map = new Map(), c = new V3(); let all = 0;
  const walk = (o) => {
    if (!o.visible) return;
    if (o.isMesh && o.geometry) {
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * Math.max(...[0, 1, 2].map((i) => new V3().setFromMatrixColumn(o.matrixWorld, i).length())); c.applyMatrix4(cam.matrixWorldInverse);
      const t = Math.tan((47 * Math.PI) / 360), d = -c.z, inside = d + r > 0 && Math.abs(c.y) < d * t + r * 1.1 && Math.abs(c.x) < d * t * cam.aspect + r * 1.05;
      if (inside || o.isInstancedMesh || o.isSkinnedMesh) {
        const n = ((g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1);
        if (n) { const a = map.get(g.uuid) ?? { n: 0, m: 0, name: '', inst: o.isInstancedMesh ? o.count : 0 }; a.n += n; a.m++; if (!a.name) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; let q = o, nm = []; while (q) { if (q.name) nm.push(q.name); q = q.parent; } a.name = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map((x) => x.toFixed(2)).join('x') + ' ' + nm.join('<') + (a.inst ? ' inst ' + a.inst : ''); } map.set(g.uuid, a); all += n; }
      }
    }
    for (const q of o.children) walk(q);
  };
  walk(e.scene);
  return [Math.round(all), ...[...map.values()].sort((a, b) => b.n - a.n).slice(0, top).map((a) => `${Math.round(a.n)} tris, ${a.m} meshes: ${a.name}`)];
}
/** Hide everything that drives or walks (cars, staff, owners, player, oil, effects), so two versions can be compared by their world alone. */
export function onlyWorld() {
  const g = window.__game, ctx = g.world, hide = new Set(), add = (o) => { const q = o?.group ?? o?.model?.group ?? o?.char?.group ?? o?.body?.group ?? o?.car?.group ?? o?.ch?.group ?? o?.chr?.group; if (q?.isObject3D) hide.add(q); return !!q; };
  for (const list of [ctx.allCars, g.cars, g.staff, g.owners, [g.player], g.vehicles]) for (const o of Array.isArray(list) ? list : list ? Object.values(list) : []) { if (!add(o) && o && typeof o === 'object') for (const v of Object.values(o)) if (v && typeof v === 'object') add(v); }
  E().scene.traverse((o) => { if (o.isSkinnedMesh || /oil-leak|car-smoke|water-drips/.test(o.name)) hide.add(o); });
  for (const o of hide) o.visible = false;
  return hide.size;
}
/** Same views of one place at several levels: jump() first, then this in the background; the results land in window.__o. */
export async function views(prefix, keys, pause = true) { if (pause) freeze(); const o = {}; for (const k of keys) o[k] = (await shot(prefix + '-' + k, HOME[k])).main; return (window.__o = o); }
/** Sends one car of this type through the wash and takes a picture each time its middle passes one of xs. */
export async function washRide(type, xs, view = HOME.washc) {
  const w = window.__game, F = w.world.cars, L = w.world.L ?? w.world.garage?.L, real = F.spawn, out = [];
  F.spawn = function (o, ...r) { return real.call(this, { ...o, type }, ...r); };
  const id = w.wash.send({ x: 9 }); F.spawn = real;
  for (const x of xs) {
    const t0 = performance.now(); let c;
    while (!((c = w.wash.list.find((q) => q.id === id)) && c.pos.x >= x)) { if (performance.now() - t0 > 40000) return (window.__o = [...out, 'timeout at ' + x + ' ' + JSON.stringify(w.wash.state())]); await new Promise((ok) => setTimeout(ok, 16)); }
    await shot(`wash-${type}-${x}`, view, 640, 480, 1.5); out.push([x, +c.pos.x.toFixed(2)]);
  }
  return (window.__o = out);
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export async function until(f, ms = 40000) { const t0 = performance.now(); while (!f()) { if (performance.now() - t0 > ms) return false; await wait(40); } return true; }
/** Walks (or drives) the player to x, z with the arrow keys, like a hand on the stick. */
export async function go(x, z, tol = 0.3, ms = 15000) {
  const pl = window.__game.player, K = { ArrowUp: (a, b) => b < -0.35, ArrowDown: (a, b) => b > 0.35, ArrowLeft: (a) => a < -0.35, ArrowRight: (a) => a > 0.35 }, down = {}, t0 = performance.now();
  const key = (k, on) => { if (!!down[k] !== on) { down[k] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k, bubbles: true })); } };
  let ok = false;
  while (performance.now() - t0 < ms) { const p = (pl.mode === 'foot' ? pl : pl.car ?? pl.vehicle ?? pl).pos, dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz); if (l < tol) { ok = true; break; } for (const k in K) key(k, K[k](dx / l, dz / l)); await wait(25); }
  for (const k in K) key(k, false);
  return ok;
}
/** A respray from the lane to the finished car by the player's own hands. Writes pictures, returns a log. */
export async function handPaint(type, color, view, bay = 0) {
  const g = window.__game, f = g.paint.fac, B = f.bays.active[bay], L = f.L, log = [], t0 = performance.now(), note = (s) => { log.push(((performance.now() - t0) / 1000).toFixed(1) + ' ' + s); window.__o = log; }, bx = B.pos?.x ?? -34.6, bz = B.pos?.z ?? -3.4;
  const id = g.spawnPaintCar({ type, color }); note('car ' + id); let car;
  if (!(await until(() => (car = f.cars.list.find((c) => c.id === id)) && /wait|queue/i.test(car.mode)))) { note('stuck: ' + car?.mode); return log; }
  note(car.mode + ' at ' + car.pos.x.toFixed(1)); g.teleport(car.pos.x, car.pos.z + (L.queuePickupOffsetZ ?? -1.55) - 0.6); await go(car.pos.x, car.pos.z - 1.5);
  note('in car: ' + (await until(() => g.player.mode === 'driving', 12000)));
  await go(car.pos.x + 1.2, 4.6, 0.8, 6000); await go(bx + 1.6, 4.0, 0.9, 9000); await go(bx, 2.6, 0.5, 9000); await go(bx, bz + 1.6, 0.6); note('booth: ' + (await until(() => B.phase === 'up' && g.player.mode === 'foot', 12000)) + ' ' + B.phase);
  await shot(`hand-${type}-1`, view, 640, 720, 1.5);
  const T = L.stations[color], cans = car.jobs.length; g.teleport(T.x, T.z + 1.9); await go(T.x, T.z + 1.2, 0.25); note('carrying: ' + (await until(() => (g.player.stack.items ?? g.player.stack.list ?? []).length >= cans || g.player.stack.count >= cans, 12000)));
  await go(bx - 2.87, bz - 3.4, 0.4); await go(bx - 2.87, bz - 1.95, 0.25); note('loaded: ' + (await until(() => B.cans.filter(Boolean).length >= cans, 12000)));
  await shot(`hand-${type}-2`, view, 640, 720, 1.5);
  return handSpray(type, view, bay, log);
}
/** Second half of handPaint: round the open door leaf into the booth, spray, cure. */
export async function handSpray(type, view, bay = 0, log = []) {
  const g = window.__game, B = g.paint.fac.bays.active[bay], t0 = performance.now(), note = (s) => { log.push('+' + ((performance.now() - t0) / 1000).toFixed(1) + ' ' + s); window.__o = log; }, bx = B.pos?.x ?? -34.6, bz = B.pos?.z ?? -3.4;
  await go(bx - 3.4, -6.6, 0.3); await go(bx - 3.4, -7.8, 0.3); await go(bx, -7.7, 0.3); await go(bx, bz - 2.25, 0.25); note('spraying: ' + (await until(() => B.lamp === 'spray', 9000)));
  await wait(1200); await shot(`hand-${type}-3`, view, 640, 720, 1.5);
  note('cure: ' + (await until(() => B.phase === 'cure', 40000))); await wait(900); await shot(`hand-${type}-4`, view, 640, 720, 1.5);
  note('done: ' + (await until(() => B.phase !== 'cure', 30000)) + ' ' + B.phase); await wait(1500); await shot(`hand-${type}-5`, view, 640, 720, 1.5);
  return log;
}
/** Cost of the standard town views with only the world in the picture. */
export async function townCost(keys = ['tow', 'washg', 'lounge', 'paintA', 'paintB']) { freeze(); onlyWorld(); const o = {}; for (const k of keys) { const r = await shot(null, HOME[k]); o[k] = [r.main.calls, r.main.tris, r.shadow.calls, r.shadow.tris]; } return (window.__o = o); }
/** Buys a place (or its next level) and takes pictures while it is built and after it. */
export async function buyShots(id, view, times = [1.6, 3.55, 5.5], tag = 'buy') {
  const g = window.__game, t0 = performance.now(), log = [g.buy(id)];
  for (const t of times) { await until(() => performance.now() - t0 > t * 1000, 60000); await shot(`${tag}-${id}-${t}`, HOME[view], 430, 640, 1); log.push(+((performance.now() - t0) / 1000).toFixed(1)); }
  return log;
}
/** Every level of a place in one go: hides the building that stands there and shows createX(level) instead. Writes `${prefix}-${level}`. */
export async function levels(id, make, view, list = [1, 2, 3, 4, 5], prefix = id, w = 430, h = 700, dpr = 1.5) {
  const I = await import(location.origin + '/src/models/buildings-main.js'), b = window.__game.world.town.building(id), old = b?.group ?? b, sc = E().scene, out = {};
  if (old) old.visible = false;
  for (const l of list) { const m = I[make](l), o = m.group ?? m; for (let i = 0; i < 40; i++) (m.update ?? o.update)?.(0.05); sc.add(o); const r = await shot(`${prefix}-${l}`, VIEWS[view] ?? HOME[view] ?? MAIN[view], w, h, dpr); out[l] = r.main.calls; sc.remove(o); }
  if (old) old.visible = true;
  return out;
}
/** Streets, lots and harbour: the eight places of docs/asset-remake/img/streets-before.jpg, then a few more for the edges of the map. */
export const STREETS = {
  paintlot: { x: -32, z: 12 }, quay: { x: 0, z: 12.5 }, viplot: { x: 34, z: 12 }, east: { x: 50, z: 12 },
  park: { x: 19.5, z: 2.3 }, junklot: { x: -33, z: -20 }, showlot: { x: 34, z: -20 }, academy: { x: 14, z: -33 },
  west: { x: -52, z: 12 }, nw: { x: -57, z: -33 }, ne: { x: 57, z: -33 }, sw: { x: -57, z: 15.5 }, se: { x: 57, z: 15.5 }, lane: { x: 0, z: -14 }, lanew: { x: -30, z: -12 }, dinerlot: { x: 0, z: -24 }, pier: { x: 0, z: 15.5 },
};
const viewOf = (k) => STREETS[k] ?? MAIN[k] ?? HOME[k] ?? VIEWS[k];
/** Draw calls and triangles of the world alone, per view: [calls, triangles, shadow calls, shadow triangles]. */
export async function cost(keys) { freeze(); onlyWorld(); const o = {}; for (const k of keys) { const r = await shot(null, viewOf(k)); o[k] = [r.main.calls, r.main.tris, r.shadow.calls, r.shadow.tris]; } return (window.__o = o); }
/** What a view spends its draw calls on: visible meshes by owner (the group under the scene), biggest first. */
export function calls(v, top = 40, w = 430, h = 932) {
  if (typeof v === 'string') v = viewOf(v);
  const e = E(), cam = e.camera.clone(), k = v.k ?? 1, M4 = cam.matrixWorld.constructor;
  cam.fov = 47; cam.aspect = w / h; cam.position.set(v.x, 29 * k, v.z + 17.3 * k); cam.lookAt(v.x, 0, v.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const m = new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, planes = [];
  for (const [a, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const p = [0, 1, 2, 3].map((c) => m[c * 4 + 3] + s * m[c * 4 + a]), l = Math.hypot(p[0], p[1], p[2]); planes.push(p.map((q) => q / l)); }
  const map = new Map(), c = new cam.position.constructor(); let all = 0;
  const walk = (o, path, id) => {
    if (!o.visible) return;
    if ((o.isMesh || o.isSprite || o.isPoints || o.isLine) && o.geometry) {
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const r = g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
      if (!o.frustumCulled || planes.every((p) => p[0] * c.x + p[1] * c.y + p[2] * c.z + p[3] > -r)) {
        const n = Array.isArray(o.material) ? g.groups.length : 1, tri = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3, a = map.get(id) ?? { n: 0, t: 0, s: [], path };
        a.n += n; a.t += tri; if (a.s.length < 8) a.s.push(`${Math.round(tri)}@${c.x.toFixed(0)},${c.z.toFixed(0)}r${r.toFixed(0)}${o.material.map ? 'm' : ''}${o.material.transparent ? 't' : ''}${o.castShadow ? 'S' : ''}`); map.set(id, a); all += n;
      }
    }
    for (const q of o.children) walk(q, path, id);
  };
  const roots = []; for (const o of e.scene.children) { if (o.children.length > 60) for (const q of o.children) roots.push([q, (o.name || 'root') + '/' + (q.name || q.type)]); else roots.push([o, o.name || o.type]); }
  for (const [o, p] of roots) { const single = o.isMesh && !o.children.length; walk(o, p, single ? p + '|' + (o.material.map ? 'map ' : 'plain ') + (o.material.transparent ? 'transp' : '') + (o.castShadow ? ' casts' : '') : o.uuid); }
  return [all, ...[...map.values()].sort((a, b) => b.n - a.n).slice(0, top).map((a) => `${a.n} calls ${Math.round(a.t)} tris: ${a.path} [${a.s.join(' ')}]`)];
}
/** Pictures of the world alone from a list of views { name: view }, written as `${tag}-${name}.jpg`; costs land in window.__o. */
export async function look(tag, list, dpr = 2) { freeze(); onlyWorld(); const o = {}; for (const k in list) { const r = await shot(tag + '-' + k, typeof list[k] === 'string' ? viewOf(list[k]) : list[k], 430, 932, dpr); o[k] = [r.main.calls, r.main.tris, r.shadow.calls, r.shadow.tris]; } window.__o = o; return JSON.stringify(o); }
