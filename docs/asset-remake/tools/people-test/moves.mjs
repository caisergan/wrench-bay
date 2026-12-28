// Tests of the movements the asset-check does not have. About 25 s. node docs/asset-remake/tools/people-test/moves.mjs [part ...]
//   cuts     random actions, one-shots, sitting, walking, carrying, moods, cut off at any moment: nothing may jump
//   feet     every action and one-shot from standing and back: feet on the floor may not glide
//   doors    src/models/people/doors.js against the models: hinge, handle, edge, seat of every vehicle
//   car      getting in and out of every car type and tow truck, both sides, sound and as a wreck: hand on the handle, door and body, roof, feet
//            (type=sedan,van: only those; shard=1/3: every third type, for running it side by side; LIST=1: every line; the parts can run side by side)
//   lift     the same on the garage lift, all types, both sides, both ways round: door and body against the real post, the body through the gap that is left
//   game     (only when named) two minutes of the running garage: no open door may touch a post, also while the car still rolls
//   walk     planted feet while walking in every mood and with a heavy load
//   work     hands and tools at the wheel, below, over the bonnet of real cars, on the floor and lifted
//   seat     sitting down and getting up while the root is moved as the game does it: feet stay on their spot
import { loadModels, REPO } from '../../../../tools/asset-check/lib/load.mjs';
const M = await loadModels(REPO), { THREE, H, C } = M, V = THREE.Vector3, args = process.argv.slice(2), parts = args.filter((a) => !/^(type|shard)=/.test(a)), ONLY = args.find((a) => a.startsWith('type='))?.slice(5).split(','), SHARD = args.find((a) => a.startsWith('shard='))?.slice(6).split('/').map(Number), want = (n) => !parts.length || parts.includes(n);
let bad = 0; const fail = (s) => { bad++; console.log('FAIL ' + s); }, cm = (v) => (v * 100).toFixed(1) + ' cm';
let seed = +(process.env.SEED || 7); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; Math.random = rnd;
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

if (want('walk')) {
  const dt = 1 / 60;
  for (const [n, set] of [['neutral', () => {}], ['happy', (p) => p.setMood('happy')], ['angry', (p) => p.setMood('angry')], ['heavy load', (p) => p.setCarrying(true, { heavy: 1 })]]) for (const v of [1, 2.4]) {
    seed = 7; const p = H.createCharacter(H.pedestrianLook(12)); set(p); let last = null, sum = 0, k = 0;
    for (let i = 0; i < 600; i++) {
      p.group.position.z += v * dt; p.update(dt, 0, v); p.group.updateMatrixWorld(true); const now = soles(p);
      if (last && i > 90) { let best = null; now.forEach((f, q) => { for (let j = 0; j < 2; j++) if (f[j].y < 0.012 && last[q][j].y < 0.012) { const g = Math.hypot(f[j].x - last[q][j].x, f[j].z - last[q][j].z) / dt; if (best === null || g < best) best = g; } }); if (best !== null) { sum += best; k++; } }
      last = now;
    }
    const g = sum / k; if (g > 0.12) fail(`walk: ${n} at ${v} m/s glides ${(g * 100).toFixed(0)} cm/s`); else console.log(`walk: ${n} at ${v} m/s: the planted foot glides ${(g * 100).toFixed(1)} cm/s`);
  }
}

if (want('work')) {
  const v = new V(), box = new THREE.Box3();
  for (const type of ['sedan', 'sports']) for (const y of [0, 0.9]) for (const job of ['tyre', 'drain', 'battery', 'engine', 'pour', 'sand', 'touchUp']) for (const o of job === 'tyre' ? [{ wheel: 'FL' }, { wheel: 'RR' }] : [{ side: 'R' }]) {
    if (job === 'drain' && !y) continue;                          // nobody lies under a car on its wheels
    const car = C.createCar({ type }), p = H.createCharacter(H.mechanicLook(0)); car.group.position.set(2, y, -1); car.group.rotation.y = 0.6; car.update(0, 0);
    const s = H.workSpot(car, job, o); p.group.position.set(s.x, 0, s.z); p.group.rotation.y = s.yaw; p.setActivity(job, { height: s.height });
    for (let i = 0; i < 90; i++) p.update(1 / 60, 0);
    let far = 0, stretch = 9, inside = 0;
    for (let i = 0; i < 240; i++) {
      p.update(1 / 60, 0); p.group.updateMatrixWorld(true);
      // hands: how far from where they were asked to be (the arm is too short)
      for (const [r, sock] of [[p.rig.reachR, 'handR'], [p.rig.reachL, 'handL']]) if (r.w > 0.99) far = Math.max(far, p.group.worldToLocal(p.sockets[sock].getWorldPosition(v)).distanceTo(r.p));
      // the trunk stays out of the car's body (its box, sides and nose)
      for (const n of ['hips', 'spine']) { v.setFromMatrixPosition(p.bones[n].matrixWorld); car.group.worldToLocal(v); const m = Math.min(car.dims.width / 2 + 0.05 - Math.abs(v.x), car.dims.length / 2 - Math.abs(v.z)); if (v.y > 0.15 && v.y < 0.6) inside = Math.max(inside, m); }
    }
    const tip = car.group.worldToLocal(p.workPoint(v)), line = `work: ${job}${o.wheel ? ' ' + o.wheel : ''} on ${type} at ${y} m: hands at ${s.height.toFixed(2)} m${s.ok ? '' : ' (OUT OF REACH, nearest)'}, ${cm(far)} short, works at x ${tip.x.toFixed(2)} y ${tip.y.toFixed(2)} z ${tip.z.toFixed(2)} of the car`;
    console.log(line); if (far > 0.05) fail(line); if (inside > 0.02) fail(`work: ${job} on ${type}: the body is ${cm(inside)} inside the car`);
  }
}

if (want('seat')) {
  const dt = 1 / 60, p = H.createCharacter(H.pedestrianLook(12)); for (let i = 0; i < 40; i++) p.update(dt, 0);
  const seat = -0.45; let z = 0, slide = 0, last = null;
  const run = (n, goal) => { for (let i = 0; i < n; i++) { if (goal !== null) z += (goal - z) * (1 - Math.exp(-9 * dt)); p.group.position.z = z; p.update(dt, 0); p.group.updateMatrixWorld(true); const s = soles(p); if (last) s.forEach((f, k) => { for (let j = 0; j < 2; j++) if (f[j].y < 0.008 && last[k][j].y < 0.008) { slide += Math.hypot(f[j].x - last[k][j].x, f[j].z - last[k][j].z); break; } }); last = s; } };
  p.setSitting(true); run(60, seat); const down = slide; p.setSitting(false); run(20, null); const at = soles(p)[0][0].z; run(40, null);
  console.log(`seat: feet glide ${cm(down)} sitting down, ${cm(slide - down)} getting up; standing again ${cm(z - seat + soles(p)[0][0].z - 0.12 - seat)} ahead of the seat point`);
  if (slide > 0.16) fail('seat: the feet glide');
}

// every vehicle people get into: the 21 types of car and the three trucks
const { DOORS, doorOf } = await import('../../../../src/models/people/doors.js'), { truckSpec } = await import('../../../../src/models/vehicles/tow-shape.js');
const spec = {}; for (const t of Object.keys(DOORS)) if (!t.startsWith('tow')) spec[t] = (await import(`../../../../src/models/cars/types/${t}.js`)).default;
for (const l of [1, 2, 3]) spec['tow' + l] = truckSpec(l);
const make = (t) => (t.startsWith('tow') ? M.V.createTowTruck(+t[3]) : C.createCar({ type: t, color: 0x3366aa })), rearOf = (s) => (s.seams ? s.seams.find((e) => e.name === 'b').z : s.S.door[1]);
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
const TYPES = Object.keys(spec).filter((t, i) => (!ONLY || ONLY.includes(t)) && (!SHARD || i % SHARD[1] === SHARD[0] - 1));

if (want('doors')) {
  const { readFileSync, readdirSync } = await import('node:fs'), dir = new URL('../../../../src/models/cars/types/', import.meta.url);
  for (const f of readdirSync(dir)) if (f !== 'service.js' && !DOORS[f.slice(0, -3)]) fail(`doors: ${f} is not in src/models/people/doors.js`);
  for (const t of TYPES) {
    const car = make(t), s = spec[t], K = doorOf(car); car.update(0, 0); car.group.updateMatrixWorld(true);
    if (!K) { fail(`doors: ${t} has no door`); continue; }
    const say = (n, a, b, tol) => { if (!(Math.abs(a - b) <= tol)) fail(`doors: ${t}: ${n} is ${b?.toFixed?.(3)} on the model, ${a} in doors.js`); };
    say('hinge x', K.hx, s.door.hinge[0], 0.002); say('hinge z', K.hz, s.door.hinge[1], 0.002); say('opening', K.open, s.door.open, 0.01); say('rear edge', K.rear, rearOf(s), 0.006); say('seat', K.seatY, s.inside.seat[1], 0.002);
    const src = s.S ? null : readFileSync(new URL(t + '.js', dir), 'utf8').match(/part: door \}, \(\) => \{[\s\S]{0,60}?on\.hit\('left', (-?[\d.]+), (-?[\d.]+)\)/);
    if (src) { say('handle z', K.z, +src[1], 0.004); say('handle y', K.y, +src[2], 0.004); }
    const at = (y) => new THREE.Raycaster(new V(3, y, K.z), new V(-1, 0, 0)).intersectObject(car.group, true).filter((h) => h.object.visible)[0]?.point.x ?? 0;
    say('handle x', K.x, Math.max(at(K.y), at(K.y + 0.006), at(K.y + 0.012)), 0.012);
  }
  console.log(`doors: ${TYPES.length} vehicles compared with their models`);
}

if (want('car')) {
  const dt = 1 / 120, worst = {}, note = (k, v, who) => { if (!(worst[k]?.[0] >= v)) worst[k] = [v, who]; };
  let n = 0;
  for (const type of TYPES) for (const wreck of [false, true]) for (const side of ['L', 'R']) for (const out of [false, true]) for (const who of ['player', 'other']) {
    if (wreck && side === 'R') continue;
    n++; seed = 7; const car = make(type), p = H.createCharacter(who === 'player' ? H.playerLook() : H.valetLook()), q = side === 'L' ? 1 : -1, name = `${type}${wreck ? ' wreck' : ''} ${side} ${out ? 'out' : 'in'} ${who}`;
    if (wreck) { if (type.startsWith('tow')) car.setLoad?.(true); else { car.setTyreStory('flat'); car.setProblems(['tire', 'tire', 'tire', 'tire', 'oil', 'battery', 'engine', 'paint']); if (['bubble', 'finback', 'gt', 'hotrod', 'surfvan', 'woody'].includes(type)) car.setRestore(0); } }
    car.group.position.set(3, 0, 2); car.group.rotation.y = 0.7; car.group.updateMatrixWorld(true); car.update(0, 0); if (wreck) for (let i = 0; i < 60; i++) car.update(1 / 60, 0);
    const toCar = (v) => car.group.worldToLocal(v), s = spec[type], K = DOORS[type] ?? DOORS[type === 'tow1' ? 'tow1' : 'tow2'], hx = K.hx, hz = K.hz, sag = car.group.worldToLocal(car.seatSpot(new V())).y - K.seatY;
    p.group.position.copy(car.doorSpot(side)); p.group.rotation.y = 0.7 - q * Math.PI / 2; p.update(dt, 0);
    if (out) { car.setDriver(0xff0000); car.update(dt, 0); p.group.visible = false; }
    const total = out ? p.exitCar(car, { side }) : p.enterCar(car, { side, hide: false });
    let slide = 0, last = null, doorHit = 0, roof = 0, jump = 0, was = null, held = 0, doorT = null;
    for (let t = 0; t < total + 0.25; t += dt) {
      if (p.group.visible && t < total) p.update(dt, 0); else if (out) p.update(dt, 0);
      car.update(dt, 0); p.group.updateMatrixWorld(true); car.group.updateMatrixWorld(true);
      // the door's angle, read off the car
      let a = 0; car.group.traverse((o) => { if (Math.abs(o.position.x - q * hx) < 1e-4 && Math.abs(o.position.z - hz) < 1e-3 && Math.abs(o.rotation.y) > 1e-4) a = Math.abs(o.rotation.y); });
      if (a > 0 && doorT === null) doorT = t;
      const R = hz - K.rear, edge = (k) => [q * (hx + Math.sin(a) * R * k), hz - Math.cos(a) * R * k];
      const palm = toCar(p.sockets[q > 0 ? 'handL' : 'handR'].getWorldPosition(new V()));
      if (!out && a > 0 && a < 0.35 && t < total * 0.6) {
        const r = hz - K.z, ex = q * (hx + Math.sin(a) * r + Math.cos(a) * (K.x - hx)), ez = hz - Math.cos(a) * r + Math.sin(a) * (K.x - hx);
        if (process.env.HAND) console.log(name, t.toFixed(3), 'angle', a.toFixed(2), 'hand off by', [palm.x - ex, palm.y - K.y - sag, palm.z - ez].map((v) => v.toFixed(3)).join(' '));
        held = Math.max(held, Math.hypot(Math.max(0, Math.abs(palm.x - ex) - 0.03), Math.max(0, Math.abs(palm.z - ez) - 0.06), Math.max(0, Math.abs(palm.y - K.y - sag) - 0.05)));
      }
      const sc = p.group.scale.x, b = pos(p);
      // body against the door panel: hips, chest and head keep their radius from it
      if (a > 0.02) for (const [n, r0] of [['hips', 0.13], ['chest', 0.13]]) { const c = toCar(b[n].clone()); let d = 9; for (let k = 0; k <= 1; k += 0.1) { const [ex, ez] = edge(k); d = Math.min(d, Math.hypot(c.x - ex, c.z - ez)); } doorHit = Math.max(doorHit, r0 * sc - d); }
      // the head under the roof once it is inside the cabin's outline (an open car has none)
      const h = toCar(b.head.clone().lerp(b.headTop, 0.5)), rz = s.cabin?.roof ?? s.S.roof; if (!s.open && Math.abs(h.x) < 0.45 && h.z < rz[rz.length - 1][0] && h.z > rz[0][0]) roof = Math.max(roof, h.y + 0.227 * sc - s.top);
      const f = soles(p); if (last) f.forEach((e, k) => { for (let j = 0; j < 2; j++) if (e[j].y < 0.008 && last[k][j].y < 0.008) { slide += Math.hypot(e[j].x - last[k][j].x, e[j].z - last[k][j].z); break; } }); last = f;
      if (was) for (const n of CORE) jump = Math.max(jump, b[n].distanceTo(was[n]) / dt); was = b;
    }
    if (process.env.LIST) console.log(`${name}: ${total.toFixed(2)} s, door starts at ${doorT?.toFixed(2)}, hand from the handle ${cm(held)}, body into the door ${cm(Math.max(0, doorHit))}, head through the roof ${cm(Math.max(0, roof))}, feet glide ${cm(slide)}, trunk up to ${jump.toFixed(1)} m/s`);
    note('hand from the handle', held, name); note('body into the door', Math.max(0, doorHit), name); note('head through the roof', Math.max(0, roof), name); note('feet glide', slide, name); note('m/s of the trunk / 100', jump / 100, name);
    if (doorT === null) fail(name + ': the door never opens');
    if (held > 0.06) fail(`${name}: the hand is ${cm(held)} from the handle while the door starts to move`); if (doorHit > 0.02) fail(`${name}: body ${cm(doorHit)} in the door`); if (roof > 0.02) fail(`${name}: head ${cm(roof)} through the roof`); if (slide > (who === 'player' ? 0.12 : 0.08)) fail(`${name}: feet glide ${cm(slide)}`); if (jump > (who === 'player' ? 11 : 8)) fail(`${name}: trunk too fast, ${jump.toFixed(1)} m/s`);
  }
  console.log(`car: ${n} times in or out of ${TYPES.length} vehicles, worst: ` + Object.entries(worst).map(([k, [v, w]]) => `${k} ${cm(v)} (${w})`).join(', '));
}
if (want('lift')) {
  const { createLift } = await import('../../../../src/models/world/lift.js'), { getIn, getOut, postOf, DOOR } = await import('../../../../src/game/getin.js'), { postsOf } = await import('../../../../src/models/people/doors.js');
  const { between, doorAt, doorShare } = await import('../../../../src/models/cars/kit-door.js');
  const dt = 1 / 120, worst = {}, shares = {}, note = (k, v, who) => { if (!(worst[k]?.[0] >= v)) worst[k] = [v, who]; }; let n = 0;
  const bay = { model: createLift(), L: { bayPostOffsetX: 1.15 } }, lift = bay.model.group; lift.position.set(4, 0, -3); lift.updateMatrixWorld(true);
  const sides = postsOf(bay.model).sides, gapTo = (block, x, z) => { let d = -9; for (let i = 0; i < block.length; i++) { const p = block[i], q = block[(i + 1) % block.length], nx = q[1] - p[1], nz = p[0] - q[0]; d = Math.max(d, ((x - p[0]) * nx + (z - p[1]) * nz) / Math.hypot(nx, nz)); } return d; };
  for (const type of TYPES.filter((t) => !t.startsWith('tow'))) for (const yaw of [Math.PI, 0]) for (const side of ['L', 'R']) for (const out of [false, true]) for (const who of ['player', 'staff', 'leave']) {
    if (who === 'leave' && out) continue;
    n++; seed = 7; const car = make(type), p = H.createCharacter(who === 'player' ? H.playerLook() : H.valetLook()), q = side === 'L' ? 1 : -1, name = `lift: ${type} ${yaw ? 'nose in' : 'nose out'} ${side} ${out ? 'out' : 'in'} ${who}`, D = car.dims.door, K = DOORS[type];
    car.group.position.copy(lift.position); car.group.rotation.y = yaw; car.group.updateMatrixWorld(true); car.update(0, 0);
    const toCar = (v) => car.group.worldToLocal(v), post = sides[q * (yaw ? -1 : 1) > 0 ? 1 : 0], block = post.block.map(([x, z]) => [Math.abs(x), z * (yaw ? -1 : 1)]); if (area(block) < 0) block.reverse(); const full = D.open * doorShare(D, block);
    p.group.position.copy(car.group.localToWorld(new V(q * 1.12, 0, -0.75))); p.group.rotation.y = yaw - q * Math.PI / 2; p.update(dt, 0);
    if (out) { car.setDriver(0xff0000); car.update(dt, 0); p.group.visible = false; }
    let done = false; const o = { side, time: who === 'leave' ? DOOR.leave : who === 'player' ? (out ? DOOR.playerOut : DOOR.player) : out ? DOOR.staffOut : DOOR.staff, post: postOf(bay), hide: false, onDone: () => { done = true; } };
    if (who === 'player' && out) o.to = car.group.localToWorld(new V(q * 1.74, 0, -0.3));
    (out ? getOut : getIn)({ ch: p }, car, o);
    let wide = 0, metal = 9, held = 0, inDoor = 0, inPost = 0, pillar = 0, head = 0, T = 0;
    for (; T < 2 && !done; T += dt) {
      p.update(dt, 0); car.update(dt, 0); p.group.updateMatrixWorld(true); car.group.updateMatrixWorld(true);
      let a = 0; car.group.traverse((e) => { if (Math.abs(e.position.x - q * D.x) < 1e-4 && Math.abs(e.position.z - D.z) < 1e-3 && Math.abs(e.rotation.y) > 1e-4) a = Math.abs(e.rotation.y); });
      const opening = a > wide; wide = Math.max(wide, a); if (a) metal = Math.min(metal, between(doorAt(D, a), block));
      const palm = toCar(p.sockets[q > 0 ? 'handL' : 'handR'].getWorldPosition(new V())), sc = p.group.scale.x, b = pos(p), R = D.z - K.rear;
      if (!out && opening && a < 0.32 * full) { const r = D.z - K.z, off = K.x - D.x; held = Math.max(held, Math.hypot(Math.max(0, Math.abs(q * palm.x - D.x - Math.sin(a) * r - Math.cos(a) * off) - 0.03), Math.max(0, Math.abs(palm.z - D.z + Math.cos(a) * r - Math.sin(a) * off) - 0.06), Math.max(0, Math.abs(palm.y - K.y) - 0.05))); }
      { if (process.env.HEAD_OF && Math.round(T * 120) % 3 === 0) { const c = toCar(b.head.clone()), r = toCar(p.group.position.clone()); console.log('  ' + [T, q * r.x, r.z, q * c.x, c.y, c.z, sc].map((v) => v.toFixed(2)).join(' ')); } const c = toCar(b.head.clone().lerp(b.headTop, 0.5)); head = Math.max(head, 0.227 * sc - gapTo(block, q * c.x, c.z)); }
      for (const [bone, r0] of [['hips', 0.13], ['chest', 0.13]]) {
        const c = toCar(b[bone].clone()), x = q * c.x;
        if (a > 0.02) { let d = 9; for (let k = 0; k <= 1; k += 0.05) d = Math.min(d, Math.hypot(x - D.x - Math.sin(a) * R * k, c.z - D.z + Math.cos(a) * R * k)); inDoor = Math.max(inDoor, r0 * sc - d); }
        inPost = Math.max(inPost, r0 * sc - gapTo(block, x, c.z));
        if (process.env.PATH_OF && bone === 'hips' && Math.round(T * 120) % 3 === 0) console.log(`  ${T.toFixed(3)} a ${a.toFixed(2)} hips ${x.toFixed(3)} ${c.z.toFixed(3)} r ${(r0 * sc).toFixed(3)}`);
        if (x > D.x - 0.1) pillar = Math.max(pillar, r0 * sc - Math.hypot(x - D.x, Math.max(0, c.z - K.rear)));       // the body behind the opening (its flank is a wall from the pillar back)
      }
    }
    (shares[type] ??= [9, 0]); shares[type][0] = Math.min(shares[type][0], wide / D.open); shares[type][1] = Math.max(shares[type][1], wide / D.open);
    if (process.env.LIST) console.log(`${name}: ${T.toFixed(2)} s, door ${(wide / D.open).toFixed(2)}, ${cm(metal)} from the post, hand off ${cm(held)}, body in the door ${cm(inDoor)}, in the post ${cm(inPost)}, in the pillar ${cm(pillar)}`);
    note('door to post (minus = clear)', -metal, name); note('hand from the handle', held, name); note('body in the door', inDoor, name); note('body in the post', inPost, name); note('body in the pillar', pillar, name); note('head in the post', head, name);
    if (![wide, metal, held, inDoor, inPost, pillar].every(Number.isFinite)) fail(name + ': broken numbers');
    if (!done) fail(name + ' never ends'); if (metal < 0.015) fail(`${name}: the door comes within ${cm(metal)} of the post`); if (wide < 0.2) fail(name + ': the door hardly opens');
    if (pillar > 0.05) fail(`${name}: body ${cm(pillar)} in the frame behind the door`);
    if (held > 0.06) fail(`${name}: hand ${cm(held)} from the handle`); if (inDoor > (who === 'leave' ? 0.03 : 0.02)) fail(`${name}: body ${cm(inDoor)} in the door`); if (inPost > 0.02) fail(`${name}: body ${cm(inPost)} in the post`);
  }
  console.log(`lift: ${n} times in or out beside the posts; share of the full angle: ` + Object.entries(shares).map(([k, [a, b]]) => `${k} ${a.toFixed(2)}${b - a > 0.005 ? '-' + b.toFixed(2) : ''}`).join(', '));
  console.log('lift: worst: ' + Object.entries(worst).map(([k, [v, w]]) => `${k} ${cm(v)} (${w.slice(6)})`).join(', '));
}
if (args.includes('game')) {          // only when asked for: it starts the whole game
  const { bootGame } = await import('../../../../tools/gameplay-check/lib/world.mjs'), { createBot } = await import('../../../../tools/gameplay-check/lib/bot.mjs');
  const { between, doorAt, hull } = await import('../../../../src/models/cars/kit-door.js'), { postsOf } = await import('../../../../src/models/people/doors.js');
  const G = await bootGame(process.env.SAVE || 'garage'), bot = createBot(G, { work: true }), v = new V(), dt = 1 / 60, seen = {}, now = []; let steps = 0, worst = 9, at = '', rides = 0, was = new Set();
  const lifts = () => Object.values(G.ctx.facilities).flatMap((f) => (f.bays?.list ?? []).filter((b) => b && b.L.bayPostOffsetX < 1.4));
  G.step(+(process.env.SECONDS || 120), dt, () => {
    bot.step(dt); const open = new Set();
    for (const bay of lifts()) for (const car of G.ctx.allCars) {
      if (Math.hypot(car.pos.x - bay.x, car.pos.z - bay.z) > 2.5) continue;
      const g = car.model.group, D = car.model.dims?.door; if (!D) continue;
      for (const e of g.children[0].children[0].children) {
        const q = Math.sign(e.position.x), a = Math.abs(e.rotation.y);
        if (a < 0.01 || Math.abs(Math.abs(e.position.x) - D.x) > 1e-4 || Math.abs(e.position.z - D.z) > 1e-3) continue;
        const key = car.model.look.type + (q > 0 ? 'L' : 'R'); open.add(key); steps++; g.updateMatrixWorld(true);
        const door = hull(doorAt(D, a, now).map(([x, z]) => { v.set(q * x, 0, z).applyMatrix4(g.matrixWorld); return [v.x - bay.x, v.z - bay.z]; }));
        for (const s of postsOf(bay.model).sides) { const d = between(door, s.block); seen[key] = Math.min(seen[key] ?? 9, d); if (d < worst) { worst = d; at = `${key}, car ${(car.pos.x - bay.x).toFixed(2)} ${(car.pos.z - bay.z).toFixed(2)} from its place, door at ${(a / D.open).toFixed(2)}`; } }
      }
    }
    for (const k of open) if (!was.has(k)) rides++; was = open;
  });
  console.log(`game: ${rides} times a door opened beside a post (${steps} frames), nearest ${cm(worst)} (${at}); ` + Object.entries(seen).map(([k, d]) => `${k} ${cm(d)}`).join(', '));
  if (!rides) fail('game: no door ever opened on a lift'); if (worst < 0) fail(`game: a door cuts ${cm(-worst)} into a post`);
}
console.log(bad ? `${bad} failures` : 'all fine'); process.exit(bad ? 1 : 0);
