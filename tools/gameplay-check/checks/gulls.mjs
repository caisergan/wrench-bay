// Gulls at the harbour (src/game/gulls.js). gullsPerch: every place to sit is really there. gullsHour1..4: half an hour in four parts along the whole quay: never inside anything (rays along
// their way), never two in one place, no jump, they glide more than they flap, up one after the other. gullsScare: somebody close, a horn, the fisherman, the bucket, the ferry's gull, a reload.
import * as THREE from 'three';
import { bootGame, presetSave, src } from '../lib/world.mjs';

const DT = 1 / 30, some = (l, n = 4) => `${l.length}: ${l.slice(0, n).join(' | ')}`;
async function boot(preset = 'late') {
  const s = await presetSave(preset); Object.assign(s.town, { open: true, districts: ['harbor', 'main'] }); const G = await bootGame(s, { env: true }), step = G.step; if (G.ctx.rescue) G.ctx.rescue.paused = true;
  G.step = (n, dt = DT, fn = null) => step(n, dt, (d) => { const p = G.ctx.player.pos; G.engine.camTarget.set(Math.max(-57, Math.min(57, p.x)), 0, Math.max(-33, Math.min(15.5, p.z))); return fn ? fn(d) : false; }); return G;
}
async function solidRays(G) {
  const { buildEnvironment, setPlotCleared } = await src('models/environment.js'), env = new THREE.Scene(); buildEnvironment(env); for (const id in G.C.PROPERTIES) setPlotCleared(id, G.S.owns(id)); env.updateMatrixWorld(true); G.ctx.root.updateMatrixWorld(true);
  const skip = new Set(), list = [], box = new THREE.Box3(), ray = new THREE.Raycaster(); ray.camera = G.engine.camera; for (const c of [...G.ctx.allCars, ...(G.ctx.traffic?.cars || []), ...G.ctx.vehicles.list]) c.group?.traverse((o) => skip.add(o)); for (const g of G.ctx.gulls.list) g.m.group.traverse((o) => skip.add(o));
  for (const root of [env, G.ctx.root]) root.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || skip.has(o) || o.name === 'crowd' || o.name === 'sea') return; for (let p = o; p; p = p.parent) if (!p.visible) return; o.geometry.boundingBox ?? o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (box.max.z > 11 && box.max.y > 0.1) list.push(o); });
  return (a, dir, far) => { ray.set(a, dir); ray.far = far; let d = Infinity; for (const o of list) for (const h of ray.intersectObject(o, false)) d = Math.min(d, h.distance); return d; };
}

export async function gullsPerch(t) {
  for (const [name, preset] of [['empty town', 'garage'], ['built town', 'max']]) {
    const G = await boot(preset); G.step(0.2); const see = await solidRays(G), down = new THREE.Vector3(0, -1, 0), bad = [], P = G.C.GULLS.perches;
    P.forEach((p, i) => { for (const s of p.slide ? [-p.slide, 0, p.slide] : [0]) { const d = see(new THREE.Vector3(p.x + s, p.y + 0.5, p.z), down, 3) - 0.5; if (Math.abs(d) > 0.045) bad.push(`${i} (${(p.x + s).toFixed(2)}, ${p.z}) ${d.toFixed(2)}`); } });
    t.ok(`${name}: all ${P.length} places to sit are there`, !bad.length, some(bad, 12)); const two = P.filter((p, i) => P.some((q, k) => k < i && Math.hypot(p.x - q.x, p.z - q.z) < 0.9)); t.ok(`${name}: no two in one place`, !two.length, two.length);
  }
}

async function hour(t, seed, preset, minutes = 10) {
  for (let i = 0; i < seed; i++) Math.random(); const G = await boot(preset), F = () => G.ctx.gulls, inn = [], jump = [], two = [], mid = [], waters = []; G.step(0.3); const see = await solidRays(G); let glide = 0, flap = 0, n = 0, most = 0, x = -57, way = 1, air = 0, sat = 0, rises = 0; const last = new Map(), perched = new Set(), dir = new THREE.Vector3(), out = new Map(); G.ctx.player.teleport(-57, 11.4);
  G.step(minutes * 60, 1 / 30, (dt) => {
    // he strolls and runs along Harbor Street, on one pavement and on the other, stops, goes on
    const pl = G.ctx.player, s = G.stick, p = G.time % 40; if (pl.pos.x > 48) way = -1; if (pl.pos.x < -56) way = 1; x = pl.pos.x; s.mag = p < 14 ? 0 : p < 27 ? 0.45 : 1; s.x = way; const lane = G.time % 200 < 100 ? 11.4 : 15.8; s.z = pl.pos.z < lane - 0.12 ? 0.5 : pl.pos.z > lane + 0.12 ? -0.5 : 0; const q = Math.hypot(s.x, s.z); s.x /= q; s.z /= q;
    n++; const L = F().list; most = Math.max(most, L.length);
    for (const g of L) {
      if (g.state === 'off') { last.delete(g); continue; } const w = last.get(g), v = g.m.group.visible, moved = w ? Math.hypot(g.pos.x - w.x, g.pos.y - w.y, g.pos.z - w.z) : 0;
      if (w && moved > 0.5) { if (Math.abs(g.pos.x - G.engine.camTarget.x) < 9 || Math.abs(w.x - G.engine.camTarget.x) < 9) jump.push(`${g.state} ${moved.toFixed(1)} m at ${G.time.toFixed(0)}`); last.set(g, g.pos.clone()); out.set(g, g.pos.clone()); continue; }
      last.set(g, g.pos.clone()); if (!v) continue; if (g.state === 'sit') { sat += dt; perched.add(g.perch); } if (g.state === 'air' || g.state === 'down') { air += dt; if (g.flap > 0.12) flap += dt; else glide += dt; } if (g.state === 'up' && w && g.t < dt * 1.5) rises++;
      if (n % 6 === 0 && g.state !== 'sit' && g.state !== 'hop') { const a = out.get(g) || g.pos, len = a.distanceTo(g.pos); if (len > 0.05 && len < 3 && !(g.state === 'down' && g.t > g.curve.T - 0.4)) { dir.copy(g.pos).sub(a).normalize(); const at = a.clone(); at.y += 0.17; if (see(at, dir, len) < len - 0.02) inn.push(`${g.state} ${g.pos.x.toFixed(1)},${g.pos.y.toFixed(1)},${g.pos.z.toFixed(1)}`); } } if (n % 6 === 0) out.set(g, g.pos.clone());
      for (const o of L) if (o.n < g.n && o.state !== 'off' && o.m.group.visible) { if (o.perch >= 0 && o.perch === g.perch) two.push('perch ' + g.perch); if (g.pos.distanceTo(o.pos) < 0.45) mid.push(`${g.state}/${o.state} at ${G.time.toFixed(0)}`); }
    }
    return false;
  });
  t.ok(`${preset}: never through anything`, !inn.length, some(inn)); t.ok(`${preset}: never two on one place`, !two.length, some(two)); t.ok(`${preset}: they keep clear of each other`, mid.length < 8, some(mid)); t.ok(`${preset}: no jump in the picture`, !jump.length, some(jump));
  t.ok(`${preset}: they glide more than they flap`, glide > flap, `${glide.toFixed(0)} s, ${flap.toFixed(0)} s`); t.ok(`${preset}: at most eight`, most <= G.C.GULLS.max && most > 3, most); t.ok(`${preset}: they fly up and sit down again`, rises > 10 && perched.size > 12 && sat > air, `${rises} times up, ${perched.size} places, ${sat.toFixed(0)} s sitting, ${air.toFixed(0)} s in the air`); void waters;
}
export const gullsHour1 = (t) => hour(t, 0, 'late'), gullsHour2 = (t) => hour(t, 41, 'garage'), gullsHour3 = (t) => hour(t, 90, 'max', 5), gullsHour4 = (t) => hour(t, 17, 'max', 5);

export async function gullsScare(t) {
  const G = await boot('late'), F = () => G.ctx.gulls, pl = () => G.ctx.player, until = (s, fn) => { let hit = false; G.step(s, DT, () => (hit = !!fn())); return hit; }, P = G.C.GULLS.perches;
  pl().teleport(4, 11.4); G.step(2); const sit = () => F().list.filter((g) => g.state === 'sit' && Math.abs(g.pos.x - pl().pos.x) < 11); t.ok('some sit there when he comes', sit().length >= 3, sit().length);
  // a horn: all of them, one after the other, against the wind
  const up = []; for (const g of F().list) g.was = g.state; G.ctx.sfxAt('honk', { x: 4, y: 0, z: 15 }); const near = sit().filter((g) => Math.hypot(g.pos.x - 4, g.pos.z - 15) < G.C.GULLS.scare.honk).length; G.step(3, DT, () => { for (const g of F().list) if (g.state === 'up' && !up.some((u) => u.g === g)) up.push({ g, at: G.time, dir: g.dir }); });
  t.ok('a horn sends them up', up.length >= near && near > 0, `${up.length} of ${near}`); const gaps = up.map((u) => u.at).sort((a, b) => a - b).slice(1).map((a, i, l) => a - (i ? l[i - 1] : up[0].at)); t.ok('... one after the other', up.length < 2 || new Set(up.map((u) => u.at.toFixed(2))).size > up.length / 2, gaps.map((v) => v.toFixed(2)).join(' '));
  const face = up.filter((u) => Math.cos(u.dir - F().wind) < 0.3).length; t.ok('... against the wind', face >= up.length * 0.6, `${face} of ${up.length}`); t.ok('they come down again', until(60, () => sit().length >= Math.max(2, near - 1)), sit().length);
  // he comes close
  { const g = sit().find((o) => P[o.perch].slide) || sit()[0]; pl().teleport(g.pos.x, 15.5); t.ok('who comes close sends it up', until(2.5, () => g.state === 'up')); }
  // the fisherman: nobody in his water, one at the bucket
  G.state.fish.bucket.length = 0; G.state.fish.bucket.push('perch', 'sprat'); G.state.fish.n = 5; pl().teleport(0.1, 25.4); G.step(8); t.ok('he fishes', G.ctx.fishing.busy);      // (whoever is just over it has some seconds to go)
  let wet = 0, bucket = 0; G.step(150, DT, (dt) => { G.stick.mag = 0; for (const g of F().list) { if (!g.m.group.visible || g.state === 'off') continue; if (g.pos.x > -0.5 && g.pos.x < 5 && g.pos.z > 24.5 && g.pos.z < 31 && G.ctx.fishing.busy) wet += dt; if (g.state === 'sit' && g.perch === G.C.GULLS.bucket) bucket += dt; } });
  t.ok('none over the water he fishes in', wet < 0.5, `${wet.toFixed(1)} s`); t.ok('one sits by the bucket', bucket > 20, `${bucket.toFixed(0)} s`); t.ok('it takes nothing', G.state.fish.bucket.length >= 2, G.state.fish.bucket.length);
  // one that sails along
  { pl().teleport(20, 11.4); G.step(2); const boat = new THREE.Object3D(); boat.position.set(20, 0, 24); G.ctx.root.add(boat); const f = F().follow(boat); let far = 0, k = 0; G.step(25, DT, (dt) => { boat.position.x += 1.4 * dt; if ((k += dt) > 8) far = Math.max(far, f.gull.pos.distanceTo(boat.position)); }); t.ok('one follows a ship', far < 11, `${far.toFixed(1)} m`); const g = f.gull; f.stop(); G.step(1); t.ok('... and goes its own way again', g.state === 'air' && !g.tail); boat.removeFromParent(); }
  G.game.rebuild(); G.step(2); t.ok('after a reload they are there', F().list.length > 0); pl().teleport(0, -30); G.step(1); t.ok('nobody near the quay: they cost nothing', !F().on);
  // what they cost
  pl().teleport(4, 11.4); G.step(2); F().scare({ x: 4, z: 16 }, 20); G.step(1.5); const t0 = performance.now(); for (let i = 0; i < 6000; i++) F().update(1 / 60); const ms = (performance.now() - t0) / 6000; t.ok('under 0.1 ms a frame', ms < 0.1, `${ms.toFixed(3)} ms`);
}
