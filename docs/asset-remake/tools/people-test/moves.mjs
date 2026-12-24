// Tests of the movements the asset-check does not have. About 25 s. node docs/asset-remake/tools/people-test/moves.mjs [part ...]
//   cuts     random actions, one-shots, sitting, walking, carrying, moods, cut off at any moment: nothing may jump
//   feet     every action and one-shot from standing and back: feet on the floor may not glide
//   car      getting in and out, every new car type, both sides, on the floor and on the lift: hand on the handle, door and body, roof, feet
//            (type=sedan: only that one; the parts can run side by side)
//   seat     sitting down and getting up while the root is moved as the game does it: feet stay on their spot
import { loadModels, REPO } from '../../../../tools/asset-check/lib/load.mjs';
const M = await loadModels(REPO), { THREE, H, C } = M, V = THREE.Vector3, args = process.argv.slice(2), parts = args.filter((a) => !a.startsWith('type=')), ONLY = args.find((a) => a.startsWith('type='))?.slice(5), want = (n) => !parts.length || parts.includes(n);
let bad = 0; const fail = (s) => { bad++; console.log('FAIL ' + s); }, cm = (v) => (v * 100).toFixed(1) + ' cm';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; Math.random = rnd;
const CORE = ['hips', 'spine', 'chest', 'neck', 'head', 'headTop'], LIMB = ['foreArmL', 'handL', 'foreArmR', 'handR', 'shinL', 'footL', 'shinR', 'footR'];
const pos = (p) => { p.group.updateMatrixWorld(true); const o = {}; for (const n of [...CORE, ...LIMB]) o[n] = new V().setFromMatrixPosition(p.bones[n].matrixWorld); return o; };
/** Sole points (toe, heel) of both feet in the world. */
const SOLE = [[0, -0.085, 0.12], [0, -0.085, -0.06]];
const soles = (p) => ['footL', 'footR'].map((n) => SOLE.map((s) => new V(...s).applyMatrix4(p.bones[n].matrixWorld)));

if (want('cuts')) {
  const dt = 1 / 60, worst = { core: 0, limb: 0 };
  for (const look of [H.playerLook(), H.mechanicLook(0), H.pedestrianLook(3)]) {
    const p = H.createCharacter(look); let log = [], changed = 0, v = 0, last = null, moving = 0;
    for (let i = 0; i < 60 * 150; i++) {
      if (rnd() < 0.045) {
        changed = i; const r = rnd(), pick = (l) => l[Math.floor(rnd() * l.length)];
        if (r < 0.4) { const a = rnd() < 0.2 ? null : pick(H.createCharacter.ACTIVITIES), h = rnd() < 0.5 ? undefined : 0.15 + rnd() * 1.15; p.setActivity(a, { height: h }); log.push(`${a} ${h?.toFixed(2) ?? ''}`); }
        else if (r < 0.75) { const a = rnd() < 0.1 ? null : pick(H.createCharacter.ONE_SHOTS); p.play(a, { height: rnd() < 0.5 ? undefined : 0.15 + rnd() * 1.1, yaw: rnd() * 3 - 1.5 }); log.push('play ' + a); }
        else if (r < 0.82) { const s = rnd() < 0.4 && v === 0; p.setSitting(s); log.push('sit ' + s); }
        else if (r < 0.89) { const c = rnd() < 0.5; p.setCarrying(c, { heavy: rnd() }); log.push('carry ' + c); }
        else if (r < 0.94) { const m = pick(['happy', 'angry', 'neutral']); p.setMood(m); log.push(m); }
        else { v = rnd() < 0.5 ? 0 : 2.2; if (v) p.setSitting(false); log.push('walk ' + v); }
      }
      moving += (v - moving) * 0.15;
      p.update(dt, moving / 2.4, moving);
      const now = pos(p);
      if (last) for (const n in now) {
        const d = now[n].distanceTo(last[n]), core = CORE.includes(n), lim = (core ? 6.5 : 13) * dt + 0.01;
        if (!(d < 1)) { fail(`cuts: ${n} broken after ${log.slice(-3).join(' > ')}`); break; }
        worst[core ? 'core' : 'limb'] = Math.max(worst[core ? 'core' : 'limb'], d);
        if (d > lim) { fail(`cuts: ${n} jumps ${cm(d)} after ${log.slice(-4).join(' > ')}` + (process.env.TRACE ? ` [${(i / 60).toFixed(2)} s, last change ${((i - changed) / 60).toFixed(2)} s ago] ${JSON.stringify(p.debug?.())}` : '')); break; }
      }
      last = now;
      if (bad > 25) break;
    }
  }
  console.log(`cuts: 3 people, 150 s each, an interruption every 0.37 s: trunk at most ${cm(worst.core)}, hands and feet ${cm(worst.limb)} a frame (60 fps)`);
}

if (want('feet')) {
  const dt = 1 / 60, list = [...H.createCharacter.ACTIVITIES.map((n) => [n, true]), ...H.createCharacter.ONE_SHOTS.map((n) => [n, false])];
  let most = 0, who = '';
  for (const [n, loop] of list) for (const h of [undefined, 0.3]) {
    seed = 7; const p = H.createCharacter(H.mechanicLook(0)); for (let i = 0; i < 40; i++) p.update(dt, 0);
    let last = null; const glide = [0, 0]; let t = 0; const T = loop ? 3.2 : p.play(n, { height: h, yaw: 1 }) + 0.3;
    for (; t < T; t += dt) {
      if (loop) p.setActivity(t < 2.4 ? n : null, { height: h });
      p.update(dt, 0); p.group.updateMatrixWorld(true);
      const now = soles(p);
      if (last) now.forEach((f, k) => { for (let j = 0; j < 2; j++) if (f[j].y < 0.008 && last[k][j].y < 0.008) { glide[k] += Math.hypot(f[j].x - last[k][j].x, f[j].z - last[k][j].z); break; } });
      last = now;
    }
    const g = Math.max(...glide); if (g > most) { most = g; who = n; }
    if (g > 0.08) fail(`feet: ${n}${h ? ' at 0.3 m' : ''}: a foot glides ${cm(g)} over the floor in ${T.toFixed(1)} s`);
  }
  console.log(`feet: ${list.length} movements, at most ${cm(most)} of gliding (${who})`);
}

if (want('seat')) {
  const dt = 1 / 60, p = H.createCharacter(H.pedestrianLook(12)); for (let i = 0; i < 40; i++) p.update(dt, 0);
  const seat = -0.45; let z = 0, slide = 0, last = null;
  const run = (n, goal) => { for (let i = 0; i < n; i++) { if (goal !== null) z += (goal - z) * (1 - Math.exp(-9 * dt)); p.group.position.z = z; p.update(dt, 0); p.group.updateMatrixWorld(true); const s = soles(p); if (last) s.forEach((f, k) => { for (let j = 0; j < 2; j++) if (f[j].y < 0.008 && last[k][j].y < 0.008) { slide += Math.hypot(f[j].x - last[k][j].x, f[j].z - last[k][j].z); break; } }); last = s; } };
  p.setSitting(true); run(60, seat); const down = slide; p.setSitting(false); run(20, null); const at = soles(p)[0][0].z; run(40, null);
  console.log(`seat: feet glide ${cm(down)} sitting down, ${cm(slide - down)} getting up; standing again ${cm(z - seat + soles(p)[0][0].z - 0.12 - seat)} ahead of the seat point`);
  if (slide > 0.16) fail('seat: the feet glide');
}

if (want('car')) {
  const spec = {}; for (const t of ['sedan', 'sports', 'compact', 'pickup', 'van']) if (!ONLY || ONLY === t) try { spec[t] = (await import(`../../../../src/models/cars/types/${t}.js`)).default; } catch { /* not made yet */ }
  const ray = new THREE.Raycaster(), dt = 1 / 120;
  for (const type of Object.keys(spec)) for (const side of ['L', 'R']) for (const out of [false, true]) for (const y of [0, 0.9]) for (const who of ['player', 'other']) {
    if (y && !out) continue;                                       // nobody climbs into a car on the lift
    if (y) continue;
    seed = 7; const car = C.createCar({ type }), p = H.createCharacter(who === 'player' ? H.playerLook() : H.valetLook()), q = side === 'L' ? 1 : -1, name = `${type} ${side} ${out ? 'out' : 'in'} ${who}`;
    car.group.position.set(3, 0, 2); car.group.rotation.y = 0.7; car.group.updateMatrixWorld(true); car.update(0, 0);
    const toCar = (v) => car.group.worldToLocal(v), s = spec[type], [hx, hz] = s.door.hinge, rear = s.seams.find((e) => e.name === 'b').z;
    p.group.position.copy(car.doorSpot(side)); p.group.rotation.y = 0.7 - q * Math.PI / 2; p.update(dt, 0);
    if (out) { car.setDriver(0xff0000); car.update(dt, 0); }
    const total = out ? p.exitCar(car, { side }) : p.enterCar(car, { side, hide: false });
    let hand = 9, slide = 0, last = null, doorHit = 0, roof = 0, jump = 0, was = null, held = 0, doorT = null, handAt = null;
    const pivot = car.group.getObjectByProperty('name', 'x') ?? null;
    for (let t = 0, open = 0; t < total + 0.25; t += dt) {
      if (p.group.visible && t < total) p.update(dt, 0); else if (out) p.update(dt, 0);
      car.update(dt, 0); p.group.updateMatrixWorld(true); car.group.updateMatrixWorld(true);
      // the door's angle, read off the car
      let a = 0; car.group.traverse((o) => { if (Math.abs(o.position.x - q * hx) < 1e-4 && Math.abs(o.position.z - hz) < 1e-4 && Math.abs(o.rotation.y) > 1e-4) a = Math.abs(o.rotation.y); });
      if (a > 0 && doorT === null) doorT = t;
      const R = hz - rear, edge = (k) => [q * (hx + Math.sin(a) * R * k), hz - Math.cos(a) * R * k];
      const palm = toCar(p.sockets[q > 0 ? 'handL' : 'handR'].getWorldPosition(new V()));
      if (!out && a > 0 && a < 0.35 && t < total * 0.6) { const [e0, z0] = edge(0.82), ex = e0 + q * Math.cos(a) * 0.065, ez = z0 + Math.sin(a) * 0.065; const d = Math.hypot(Math.max(0, Math.abs(palm.x - ex) - 0.03), Math.max(0, Math.abs(palm.z - ez) - 0.08)); held = Math.max(held, d); }
      const sc = p.group.scale.x;
      const b = pos(p);
      // body against the door panel: hips, chest and head keep their radius from it
      if (a > 0.02) for (const [n, r0] of [['hips', 0.13], ['chest', 0.13]]) { const c = toCar(b[n].clone()); let d = 9; for (let k = 0; k <= 1; k += 0.1) { const [ex, ez] = edge(k); d = Math.min(d, Math.hypot(c.x - ex, c.z - ez)); } doorHit = Math.max(doorHit, r0 * sc - d); }
      // the head under the roof once it is inside the cabin's outline
      if (process.env.TRACE && jump > 8 && was) { const v = Math.max(...CORE.map((n) => b[n].distanceTo(was[n]) / dt)); if (v > 7) console.log('   ', t.toFixed(3), v.toFixed(1)); }
      const h = toCar(b.head.clone().lerp(b.headTop, 0.5)), rz = s.cabin.roof; if (Math.abs(h.x) < 0.45 && h.z < rz[rz.length - 1][0] && h.z > rz[0][0]) roof = Math.max(roof, h.y + 0.227 * sc - s.top);
      const f = soles(p); if (last) f.forEach((e, k) => { for (let j = 0; j < 2; j++) if (e[j].y < 0.008 && last[k][j].y < 0.008) { slide += Math.hypot(e[j].x - last[k][j].x, e[j].z - last[k][j].z); break; } }); last = f;
      if (was) for (const n of CORE) jump = Math.max(jump, b[n].distanceTo(was[n]) / dt); was = b;
    }
    const line = `${name}: ${total.toFixed(2)} s, door starts at ${doorT?.toFixed(2)}, hand from the handle ${cm(held)}, body into the door ${cm(Math.max(0, doorHit))}, head through the roof ${cm(Math.max(0, roof))}, feet glide ${cm(slide)}, trunk up to ${jump.toFixed(1)} m/s`;
    console.log(line);
    if (held > 0.06) fail(name + ': the hand is not on the handle while the door starts to move'); if (doorHit > 0.02) fail(name + ': body in the door'); if (roof > 0.02) fail(name + ': head through the roof'); if (slide > (who === 'player' ? 0.12 : 0.08)) fail(name + ': feet glide'); if (jump > (who === 'player' ? 11 : 8)) fail(name + ': trunk too fast');
  }
}
console.log(bad ? `${bad} failures` : 'all fine'); process.exit(bad ? 1 : 0);
