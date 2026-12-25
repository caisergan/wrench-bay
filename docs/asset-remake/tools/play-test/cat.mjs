// The garage cat measured: floor, sliding paws, jumps in the picture, legs it rubs along, every car it sleeps on. node docs/asset-remake/tools/play-test/cat.mjs [states | go | rub | cars | cars:0/2 (half of them)]
import { loadModels } from '../../../../tools/asset-check/lib/load.mjs';
import { SETS, createAsset, withRandom } from '../../../../src/models/lab/registry.js';
const M = await loadModels(), T = M.THREE, P = M.PL, V = T.Vector3, dt = 1 / 60; let bad = 0; const [want = '', slice] = (process.argv[2] ?? '').split(':'), on = (n) => !want || want === n, [part, parts] = (slice ?? '0/1').split('/').map(Number); const say = (ok, ...a) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', ...a); };
const _v = new V();
/** All skin points of the cat in the world. */
function skin(cat, out = []) { cat.group.updateMatrixWorld(true); cat.mesh.skeleton.update(); const n = cat.mesh.geometry.attributes.position.count; for (let i = 0; i < n; i++) { cat.mesh.getVertexPosition(i, _v).applyMatrix4(cat.mesh.matrixWorld); (out[i] ??= new V()).copy(_v); } return out; }
const low = (S) => S.reduce((m, p) => Math.min(m, p.y), 9);
// 1. every state and one-shot: above the floor, calm from frame to frame
const from = (cat, secs, each) => { let prev = null, jump = 0, floor = 9, top = 0; for (let t = 0; t < secs; t += dt) { cat.update(dt, 0); each?.(t); const S = skin(cat).map((p) => p.clone()); floor = Math.min(floor, low(S)); for (const p of S) top = Math.max(top, p.y); if (prev) for (let i = 0; i < S.length; i++) jump = Math.max(jump, S[i].distanceTo(prev[i]) / dt); prev = S; } return { jump, floor, top }; };
if (on('states')) for (const n of P.CAT_STATES) { const c = P.createCat('ginger'); c.update(dt, 0); c.setState(n); const r = from(c, 4); say(r.floor > -0.012 && r.jump < 4.2, n.padEnd(8), `lowest ${(r.floor * 100).toFixed(1)} cm, fastest point ${r.jump.toFixed(1)} m/s, top ${r.top.toFixed(2)}`); const q = from(c, 2.5, (t) => { if (t < dt) c.setState('stand'); }); say(q.floor > -0.012 && q.jump < 4.2, n.padEnd(8), `back to standing: lowest ${(q.floor * 100).toFixed(1)} cm, fastest ${q.jump.toFixed(1)} m/s`); }
if (on('states')) for (const n of ['stretch', 'drop']) { const c = P.createCat('ginger'); c.setCoin(n === 'drop'); let s = 0; const r = from(c, 5, (t) => { if (t < dt) s = c.play(n); }); say(r.floor > -0.012 && r.jump < 4.2, n.padEnd(8), `${s.toFixed(1)} s, lowest ${(r.floor * 100).toFixed(1)} cm, fastest ${r.jump.toFixed(1)} m/s`); }
// 2. walking: a paw on the ground stays where it is (straight and on a circle)
if (on('go')) for (const [v, w] of [[0.4, 0], [0.7, 0], [1.2, 0], [2.2, 0], [3.2, 0], [4.8, 0], [0.6, 1.5], [2.2, 1.6], [0, 2.5]]) {
  const c = P.createCat('ginger'), g = c.group, prev = {}; let worst = 0, floor = 9, sum = 0, n = 0;
  for (let t = 0; t < 4; t += dt) { g.rotation.y += w * dt; g.position.x += Math.sin(g.rotation.y) * v * dt; g.position.z += Math.cos(g.rotation.y) * v * dt; c.update(dt); if (t < 1.2) continue; g.updateMatrixWorld(true);
    if (Math.round(t * 60) % 3 === 0) floor = Math.min(floor, low(skin(c)));
    for (const [b, rest] of [['pawFL', 0.036], ['pawFR', 0.036], ['pawHL', 0.03], ['pawHR', 0.03]]) { const p = c.bones[b].getWorldPosition(new V()), q = prev[b]; if (q && p.y < rest + 0.0015 && q.y < rest + 0.0015) { const s = Math.hypot(p.x - q.x, p.z - q.z) / dt; worst = Math.max(worst, s); sum += s; n++; } prev[b] = p; } }
  say(worst < Math.max(0.35, v * 0.1) && sum / n < 0.04 && floor > -0.015, `go ${v} m/s, ${w} rad/s`.padEnd(22), `paws slide ${(100 * sum / n).toFixed(1)} cm/s, at most ${(worst * 100).toFixed(0)}; lowest ${(floor * 100).toFixed(1)} cm, ${(v / c.gait().stride).toFixed(1)} strides/s`);
}
// 3. round somebody's legs: skin of the cat against the skin of the person
if (on('rub')) for (const side of [1, -1]) {
  const who = M.H.createCharacter(M.H.playerLook()); who.update(dt, 0); who.group.updateWorldMatrix(true, true); let mesh; who.group.traverse((m) => { if (m.isSkinnedMesh) mesh = m; }); mesh.skeleton.update(); const legs = []; for (let i = 0; i < mesh.geometry.attributes.position.count; i++) { mesh.getVertexPosition(i, _v).applyMatrix4(mesh.matrixWorld); if (_v.y < 0.62) legs.push(_v.clone()); }
  // the person as a stack of flat ovals, 3 cm apart, one for each leg and each hand
  const O = Array.from({ length: 22 }, (_, i) => [0, 1, 2, 3].map((k) => { let x0 = 9, x1 = -9, z0 = 9, z1 = -9; for (const p of legs) if (Math.abs(p.y - i * 0.03) < 0.05 && (p.x > 0 ? 0 : 1) + (Math.abs(p.x) > 0.2 ? 2 : 0) === k) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } return x1 > x0 ? [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2] : null; }).filter(Boolean));
  const c = P.createCat('calico'); c.group.position.set(side * 0.75, 0, 0.5); c.group.rotation.y = side > 0 ? -2.4 : 2.4; const secs = c.rub(who.group); let where = '', who2 = '', near = 9, fast = 0, prev = null, t = 0;
  for (; c.busy && t < 12; t += dt) { c.update(dt); const S = skin(c); for (const p of S) { for (const o of O[Math.max(0, Math.round(p.y / 0.03))] ?? []) { const x = p.x - o[0], z = p.z - o[1], q = Math.hypot(x / o[2], z / o[3]), d = Math.hypot(x, z) * (1 - 1 / q); if (d < near) { near = d; where = `${p.x.toFixed(2)}, ${p.y.toFixed(2)}, ${p.z.toFixed(2)} at ${t.toFixed(1)} s`; } } } const k = S.map((p) => p.clone()); if (prev) for (let i = 0; i < k.length; i++) { const f = k[i].distanceTo(prev[i]) / dt; if (f > fast) { fast = f; who2 = Object.keys(c.bones)[c.mesh.geometry.attributes.skinIndex.getX(i)] + ` at ${t.toFixed(2)} s`; } } prev = k; }
  say(near > -0.03 && near < 0.05 && fast < 5, `rub, side ${side}`.padEnd(22), `${t.toFixed(1)} s (says ${secs.toFixed(1)}), nearest ${(near * 100).toFixed(1)} cm from the legs' outline (${where}), fastest ${fast.toFixed(1)} m/s (${who2})`);
}
// 4. every car: a bed, and a leap from three sides that touches nothing on the way
const kinds = {}; let cars = 0;
if (on('cars')) for (const [set, id] of ['cars', 'town', 'vip', 'classics', 'service'].flatMap((s) => SETS[s].ids(M).map((i) => [s, i])).filter((_, i) => i % parts === part)) {
  const a = withRandom(0.4, () => createAsset(M, set, id)).api; a.update(dt, 0); const s = P.createCatSpot(a); cars++; if (!s) { (kinds.none ??= []).push(id); continue; } (kinds[s.on] ??= []).push(`${id} ${s.height.toFixed(2)}`);
  a.group.updateWorldMatrix(true, true); const tris = []; a.group.traverseVisible((m) => { if (!m.isMesh || m.material.transparent) return; m.raycast = T.Mesh.prototype.raycast; tris.push(m); }); const ray = new T.Raycaster(); ray.far = 3; const roof = new Map();
  const top = (x, z) => { const k = Math.round(x * 40) + '|' + Math.round(z * 40); let y = roof.get(k); if (y === undefined) { ray.set(new V(Math.round(x * 40) / 40, 3, Math.round(z * 40) / 40), new V(0, -1, 0)); const h = ray.intersectObjects(tris, false); y = h.length ? h[0].point.y : 0; roof.set(k, y); } return y; };
  const why = []; for (const side of ['front', 'L', 'R']) {
    const c = P.createCat('tuxedo'); c.group.position.copy(s.from(side)); { const g = c.group.position, q = s.at(); c.group.rotation.y = Math.atan2(q.x - g.x, q.z - g.z); } c.jump(s.at(), { up: s.up(), yaw: s.yaw() }); let deep = 0, when = 0, t = 0; for (; c.busy; t += dt) { c.update(dt); if (Math.round(t * 60) % 2) continue; for (const p of skin(c)) { const d = top(p.x, p.z) - p.y; if (d > deep) { deep = d; when = t; } } }
    if (deep > 0.045) why.push(`${side} ${(deep * 100).toFixed(0)} cm in the metal at ${when.toFixed(2)} s`); if (side === 'front') { c.setState('sleep'); for (let i = 0; i < 150; i++) c.update(dt, 0); let d = 0, up = 9; for (const p of skin(c)) { const e = p.y - top(p.x, p.z); d = Math.max(d, -e); up = Math.min(up, e); } if (d > 0.06) why.push(`asleep ${(d * 100).toFixed(0)} cm in the metal`); if (up > 0.02) why.push(`asleep ${(up * 100).toFixed(0)} cm above it`); }
  }
  if (why.length) say(false, id.padEnd(12), s.on, s.height.toFixed(2), why.join('; '));
}
if (cars) console.log(cars, 'cars:', Object.entries(kinds).map(([k, v]) => `${k} (${v.length}): ${v.join(', ')}`).join('\n  ')); console.log(bad ? bad + ' failures' : 'all fine'); process.exit(bad ? 1 : 0);
