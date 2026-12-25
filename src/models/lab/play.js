// The things to play with (src/models/play/) for the lab and the checks. PL = play/index.js, BM = buildings-main.js.
import { catStory } from './play-cat.js';
import { fishingScene } from './play-fishing.js';
import { trialScene } from './play-trial.js';
const put = (g, o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
/** A tray with n dishes, all kinds mixed. */
export function loaded(M, n, seed = 0) {
  const t = M.PL.createServingTray(); t.arrange(n, true);
  for (let i = 0; i < n; i++) t.slots[i].add(M.PL.createDish(M.PL.DISHES[(i * 2 + (i >> 1) + seed) % 3]));
  return t;
}

/** name -> [build(M), triangles, draw calls, shadow triangles it may cost] */
export const PLAY = {
  ...Object.fromEntries(['burger', 'pie', 'shake'].flatMap((d) => [[d, [(M) => M.PL.createDish(d), 260, 1]], [d + '-eaten', [(M) => M.PL.createDish(d, { eaten: true }), 260, 1]]])),
  dishes: [(M) => { const g = new M.THREE.Group(); M.PL.DISHES.forEach((d, i) => { put(g, M.PL.createDish(d), (i - 1) * 0.5, 0, -0.25); put(g, M.PL.createDish(d, { eaten: true }), (i - 1) * 0.5, 0, 0.25); }); return g; }],
  'tray-0': [(M) => loaded(M, 0), 200, 1],
  ...Object.fromEntries([1, 2, 3, 5, 8].map((n) => ['tray-' + n, [(M) => loaded(M, n)]])),
  // the tray in the player's hands: 1 to 8 dishes, seen from every side
  'tray-held': [(M) => scene(M, (S) => [1, 2, 3, 4, 5, 6, 7, 8].forEach((n, i) => {
    const c = S.person((H) => H.playerLook(), (i % 4 - 1.5) * 2, i < 4 ? -1.2 : 1.2, i * 0.8, (p) => p.setCarrying(true, { grip: 'tray' })), t = loaded(M, n, i); c.carryAnchor.add(t.group);
  }))],
  // the garage cat: its three coats, every state side by side, walking on the spot at four speeds
  ...Object.fromEntries(['ginger', 'tuxedo', 'calico'].map((c) => ['cat-' + c, [(M) => scene(M, (S) => { S.cat(c, 0, 0, 0); }), 1400, 2]])),
  'cat-states': [(M) => scene(M, (S) => M.PL.CAT_STATES.forEach((n, i) => { const c = S.cat(i % 3, (i % 4 - 1.5) * 1.15, i < 4 ? -0.65 : 0.75, 0.35); c.setState(n, { now: true }); if (n === 'eat') { const b = M.PL.createCatBowl(); b.position.set(c.group.position.x + Math.sin(0.35) * M.PL.CAT.bowl, 0, c.group.position.z + Math.cos(0.35) * M.PL.CAT.bowl); S.group.add(b); } }))],
  'cat-gaits': [(M) => scene(M, (S) => [0.5, 1.1, 2.2, 4.6].forEach((v, i) => { const c = M.PL.createCat(M.PL.CAT_COATS[i % 3]); c.group.position.set((i - 1.5) * 0.9, 0, 0); c.group.rotation.y = 1.1; S.group.add(c.group); S.every((dt) => c.update(dt, v)); }))],
  cat: [(M) => scene(M, (S) => { S.group.userData.story = catStory(M, S); })],
  // the cat with somebody: round the legs, stroked, looking up with a coin; a leap onto a bonnet and onto a crate 1.1 m high, a sleeper on a warm bonnet
  'cat-moves': [(M) => scene(M, (S) => {
    const V = M.THREE.Vector3, boss = S.person((H) => H.playerLook(), -1.6, 0, 0.3), rub = S.cat('ginger', -0.9, 0.5, -2.4); S.cue(7, 0, () => { rub.group.position.set(-0.9, 0, 0.5); rub.group.rotation.y = -2.4; rub.rub(boss.group); });
    S.person((H) => H.pedestrianLook(11), 0.2, -0.9, 0.2, (p) => p.setActivity('petCat', { height: M.PL.CAT.back })); S.cat('calico', 0.2 + 0.42 * Math.sin(0.2), -0.9 + 0.42 * Math.cos(0.2), 0.2 + Math.PI / 2).setState('enjoy');
    const st = S.cat('tuxedo', 0.0, 1.0, 0.5), dr = S.cat('ginger', 1.4, 0.4, 0.3); S.cue(5, 0, () => { st.play('stretch'); dr.setCoin(true); }); S.cue(5, 1, () => dr.play('drop'));
    const car = M.C.createCar({ type: 'sedan', color: 0x4f8fc4, vip: false }); S.add(car, 3.4, 0, -0.6, 0); const spot = M.PL.createCatSpot(car), j = S.cat('calico', 4.65, 0.3, 0);
    S.cue(8, 0, () => { j.setState('stand', { now: true }); j.setGround(null); spot.from('L', j.group.position); j.group.rotation.y = -Math.PI / 2; }); S.cue(8, 0.3, () => j.jump(spot.at(new V()), { up: spot.up(new V()), yaw: spot.yaw() })); S.cue(8, 2.4, () => j.setState('sleep')); S.cue(8, 5, () => j.jump(spot.from('L', new V()), { edge: spot.edge('L', new V()) }));
  })],
  // fishing: the 14 catches (hanging from a line at 0.75 m), the board, the small things
  ...Object.fromEntries(['sprat', 'perch', 'flounder', 'pike', 'puffer', 'eel', 'moonfish', 'catfish', 'goldfish', 'boot', 'hubcap', 'bottle', 'steering', 'duck'].map((id) => ['catch-' + id, [(M) => { const g = new M.THREE.Group(); put(g, M.PL.createCatch(id).group, 0, 0.75); return g; }, 250, 1]])),
  catches: [(M) => { const g = new M.THREE.Group(); M.PL.CATCHES.forEach((c, i) => { put(g, M.PL.createCatch(c.id).group, (i % 7 - 3) * 0.6, 0.8, i < 7 ? -0.6 : 0.7); }); return g; }],
  'catch-board': [(M) => { const b = M.PL.createCatchBoard(); b.set(['sprat', 'perch', 'pike', 'eel', 'goldfish', 'boot', 'bottle', 'duck']); return b; }, 300, 3],
  tackle: [(M) => scene(M, (S) => { const rest = S.add(M.PL.createRodRest(), 0, 0, 0, 0), rod = M.PL.createFishingRod(); rest.hold(rod); S.every((dt) => rod.update(dt)); [0, 1, 3].forEach((n, i) => put(S.group, M.PL.createBucket(n), 0.7 + i * 0.5, 0, 0)); [0.1, 0.5, 1].forEach((b, i) => { const r = M.PL.createFishingRod(); r.group.rotation.set(-0.7, 0, 0); put(S.group, r.group, 0.7 + i * 0.45, 0.6, 0.6); r.setBend(b); r.aim(new M.THREE.Vector3(0.7 + i * 0.45, 0, 4)); S.every((dt) => r.update(dt)); }); const w = M.PL.createSplashes(), f = M.PL.createFloat(w); put(S.group, w.group, 0, 0.01, 0); put(S.group, f.group, -1.2, 0.1, 0.6); S.every((dt) => { w.update(dt); f.update(dt); }); })],
  fishing: [(M) => scene(M, (S) => { fishingScene(M, S); })],
  // the time trial: arch (roof on either side), medals, board, ghosts of six cars beside the cars themselves
  arch: [(M) => { const a = M.PL.createTrialArch(1); a.setLights(2, 'red'); return a; }, 600, 2],
  ...Object.fromEntries(['bronze', 'silver', 'gold'].map((b) => ['medal-' + b, [(M) => { const g = new M.THREE.Group(); put(g, M.PL.createMedal(b), 0, 0.8); return g; }, 350, 1]])),
  'trial-board': [(M) => { const b = M.PL.createTrialBoard(); b.setBest(41.2); b.setNow(38.7); b.setTargets({ bronze: 48, silver: 42, gold: 37.5 }); b.setMedal('silver'); return b; }, 300, 3],
  ghosts: [(M) => scene(M, (S) => ['sedan', 'suv', 'sports', 'pickup', 'classic', 'limo'].forEach((type, i) => { const c = M.C.createCar({ type, color: [0x4f8fc4, 0x2b3a4a, 0xf26b5b, 0xf6c453, 0x57b5a4, 0x33373f][i], vip: false }), x = (i % 3 - 1) * 3.9, z = i < 3 ? -2 : 2; S.add(c, x - 0.9, 0, z, 0.3); S.add(M.PL.createGhostCar(c), x + 0.9, 0, z, 0.3); }))],
  trial: [(M) => scene(M, (S) => { trialScene(M, S); })],
  // the people of the three places
  crew: [(M) => scene(M, (S) => [(H) => H.cookLook(), (H) => H.waitressLook(0), (H) => H.waitressLook(1), (H) => H.attendantLook(), (H) => H.pitCrewLook(0), (H) => H.pitCrewLook(1), (H) => H.playerLook()].forEach((l, i) => S.person(l, (i - 3) * 0.95, 0, 0.12 * (3 - i))))],
  // Pump & Go: a car at the live pump, the player fills it, the attendant is on the way with the second hose, the needle in the zone, the globe lit
  pump: [(M) => scene(M, (S) => {
    const gas = M.BM.createGasStation(3), W = new M.THREE.Group(), live = gas.pumps[1], other = gas.pumps[2]; W.position.set(55.4, 0, -3.2); S.group.add(W); W.add(gas.group ?? gas);
    const car = M.C.createCar({ type: 'hatch', color: 0x4f8fc4, vip: false }); car.group.position.set(-54.9, 0, 4); W.add(car.group); car.update(0.1, 0);
    gas.setGlobe(true); gas.setZone(0.74, 0.86);
    const flap = M.PL.createFlap(car, 'R'), h1 = M.PL.createFuelHose(), h2 = M.PL.createFuelHose(); live.take(); other.take(); S.group.add(h1.mesh, h2.mesh); W.updateWorldMatrix(true, true);
    const boss = M.H.createCharacter(M.H.playerLook()), at = flap.spot(); boss.group.position.copy(at); boss.group.position.sub(W.position); boss.group.rotation.y = at.yaw; W.add(boss.group);
    boss.setActivity('fuel', { height: flap.height }); boss.sockets.handR.add(h1.nozzle); boss.setMood('happy');
    const man = M.H.createCharacter(M.H.attendantLook()); W.add(man.group); man.setActivity('nozzle'); man.sockets.handR.add(h2.nozzle);
    S.every((dt, t) => {
      const u = t % 9, a = Math.max(0, Math.min(1, (u - 0.5) / 2)), b = Math.max(0, Math.min(1, (u - 5) / 2)), k = a - b, go = (u > 0.5 && u < 2.5) || (u > 5 && u < 7);
      man.group.position.set(-56.05, 0, 6.6 + 2.2 * k); man.group.rotation.y = u > 4 && u < 8.4 ? Math.PI : 0; man.update(dt, 0, go ? 1.1 : 0); boss.update(dt, 0);
      flap.update(dt); car.update(dt, 0); gas.setDial(Math.min(0.8, 1 - Math.exp(-(t % 9) * 0.5))); gas.update(dt);
      h1.set(live.outlet, h1.nozzle.hoseEnd, dt); h2.set(other.outlet, h2.nozzle.hoseEnd, dt);
    });
  })],
  // a wheel standing, leaning, lying, worn; the hub it came from; the board in its three bands, the mat dark and lit
  wheels: [(M) => scene(M, (S) => {
    const car = M.C.createCar({ type: 'sedan', color: 0xf26b5b, vip: false }); S.add(car, -1.3, 0.35, 0, 0); car.setWheel(1, false); car.setWheel(3, false); car.update(0.1, 0);
    [[0.1, 'stand'], [0.8, 'lean'], [1.5, 'lie'], [2.2, 'stand']].forEach(([x, how], i) => { const w = M.PL.createLooseWheel(car, 1, { worn: i === 3 }); S.group.add(w.group); if (how === 'lie') w.lie(x, 0, 0.9); else w[how](x, 0.9, how === 'lean' ? 0 : 1.1); });
    const b = S.add(M.PL.createStopwatchBoard(), 1.3, 0.05, -1.4, 0); b.group.rotation.x = -0.3; b.setTime(23.4); b.setRecord(21.8); b.setBand('silver');
    const m = S.add(M.PL.createPitMat(), 3.2, 0, 0.5, 0), n = S.add(M.PL.createPitMat(), 3.2, 0, -1.1, 0); n.setGlow(1); void m;
  })],
  // Quick-Fit, level 2: the crew at the front wheels, the player brings a wheel to the back, the clock runs
  pit: [(M) => scene(M, (S) => {
    const Q = M.BM.createQuickFit(2), W = new M.THREE.Group(); W.position.set(-56, 0, -3.2); S.group.add(W); W.add(Q.group);
    const car = M.C.createCar({ type: 'sedan', color: 0x4f8fc4, vip: false }), bay = Q.bays[0]; car.group.position.set(bay.x, 0, bay.z); car.group.rotation.y = Math.PI; W.add(car.group); Q.setBusy(0, true, { rise: 0.35, car, gun: 1 });
    const board = M.PL.createStopwatchBoard(); Q.board.add(board.group); board.setRecord(21.8); const mat = M.PL.createPitMat(); mat.group.position.set(54.1, 0, 5.0); W.add(mat.group);
    const who = (look, x, z, ry) => { const c = M.H.createCharacter(look); c.group.position.set(x, 0, z); c.group.rotation.y = ry; W.add(c.group); return c; };
    const a = who(M.H.pitCrewLook(0), bay.x + 1.35, bay.z - 0.98, -Math.PI / 2), b = who(M.H.pitCrewLook(1), bay.x - 1.35, bay.z - 0.98, Math.PI / 2), boss = who(M.H.playerLook(), bay.x - 1.17, bay.z + 0.86, Math.PI / 2);
    const wheel = M.PL.createLooseWheel(car, 3), old = M.PL.createLooseWheel(car, 3, { worn: true }); W.add(old.group); old.lean(54.0, 3.4, 0.5, 0.0); old.lie(53.7, 0, 3.2);
    let step = '', T = 0; const hub = new M.THREE.Vector3();
    S.every((dt) => {
      T = (T + dt) % 9; car.group.position.y = 0.08 + Q.liftHeight(0); car.update(dt, 0); Q.update(dt); board.setTime(T * 2.1); board.setBand(T < 5.5 ? 'gold' : T < 7 ? 'silver' : 'bronze'); mat.setGlow(0.5 + 0.5 * Math.sin(T * 4)); hub.setY(car.group.position.y + car.dims.wheelR);
      const h = hub.y, say = (n, f) => { if (step !== n) { step = n; f(); } }, hold = { grip: 'wheel', wide: wheel.r };
      if (T > 0.6 && T < 1.5) say('off', () => { boss.setCarrying(true, hold); boss.play('wheelOff', { height: h, wide: wheel.r }); });
      if (T > 0.86 && T < 3) { if (wheel.group.parent !== boss.carryAnchor) { wheel.carry(boss.carryAnchor); car.setWheel(3, false); } }
      if (T > 3 && T < 4) say('on', () => boss.play('wheelOn', { height: h, wide: wheel.r }));
      if (T > 3.46 && wheel.group.parent) { wheel.group.removeFromParent(); car.setWheel(3, true); boss.setCarrying(false); }
      if (T > 4.4 && T < 5) say('nuts', () => boss.setActivity('tyre', { height: h }));
      if (T > 6.4 && T < 7) say('caps', () => { boss.setActivity(null); boss.cheer(); a.setActivity(null); b.setActivity(null); a.play('capToss'); b.play('capToss', { speed: 0.94 }); });
      if (T < 6.4) for (const p of [a, b]) p.setActivity('tyre', { height: h });
      // a step back with the wheel, and forward again: the hub is WHEEL_REACH ahead of whoever takes the wheel off or puts it on
      const back = Math.max(0, Math.min(1, (T - 1.5) / 0.5)) - Math.max(0, Math.min(1, (T - 2.4) / 0.5)), v = (T > 1.5 && T < 2) || (T > 2.4 && T < 2.9) ? 1 : 0; boss.group.position.x = bay.x - 0.62 - M.PL.WHEEL_REACH - 0.5 * back;
      a.update(dt, 0); b.update(dt, 0); boss.update(dt, 0, v);
    });
  })],
  table: [(M) => M.PL.createDinerTable(), 420, 1],
  // The Greasy Spoon, level 2: plates on the hatch, the player with a full tray, a waitress serving, guests eating, done and clapping
  diner: [(M) => scene(M, (S) => {
    const D = M.BM.createDiner(2), W = new M.THREE.Group(); W.position.set(1.2, 0, 26.6); S.group.add(W); W.add(D.group ?? D); S.every((dt) => D.update?.(dt));
    ['burger', 'shake', 'pie'].forEach((d, i) => { const m = M.PL.createDish(d); m.position.set(-1.55 + i * 0.4, 1.07, -27.86); W.add(m); });
    const who = (look, x, z, ry) => { const c = M.H.createCharacter(look); c.group.position.set(x, 0, z); c.group.rotation.y = ry; W.add(c.group); S.every((dt) => c.update(dt, 0)); return c; };
    const boss = who(M.H.playerLook(), 0.6, -26.7, 0.5), tray = loaded(M, 6, 1); boss.setCarrying(true, { grip: 'tray' }); boss.carryAnchor.add(tray.group);
    const w = who(M.H.waitressLook(0), -2.1, -26.35, 0.35), t2 = loaded(M, 3, 0); w.setCarrying(true, { grip: 'tray' }); w.carryAnchor.add(t2.group); let next = 0.4; S.every((dt, t) => { if (t > next) { next = t + 2.4; w.play('serve', { height: 0.68 }); } });
    who(M.H.waitressLook(1), 3.05, -26.25, 0.0).setActivity('wipeTable', { height: 0.68 }); const cook = who(M.H.cookLook(), -3.9, -27.0, 0.4); cook.setActivity('wave');
    [[-1.75, -25.6, 0xe2604f, ['burger', 'pie'], [0, 0]], [0.75, -24.6, 0xf6c453, ['shake', 'burger'], [0, 1]], [3.05, -25.8, 0x57b5a4, ['pie', 'shake'], [1, 1]]].forEach(([x, z, c, d, done], n) => {
      const t = M.PL.createDinerTable(c); t.position.set(x, 0, z); W.add(t);
      d.forEach((k, i) => { const q = t.dishAt(i), m = M.PL.createDish(k, { eaten: !!done[i] }); m.position.set(q.x, q.y, q.z); m.rotation.y = 0; t.add(m); if (n === 2) return; const s = t.seatAt(i), g = who(M.H.pedestrianLook(n * 7 + i * 3 + 4), x + s.x, z + s.z, s.yaw); g.setSitting(true, { now: true }); g.setActivity(n ? 'applaud' : i ? 'eat' : null); g.setMood('happy'); });
    });
  })],
};
export const playBudget = (id) => { const [, tris, calls, shadow] = PLAY[id]; return { tris, calls, shadow }; };
export const makePlay = (M, id) => PLAY[id][0](M);

/** A person in a scene: moved by hand here, as the game does it. look: a name in characters.js or a look. */
export function person(M, g, look, x, z, ry, on) {
  const c = M.H.createCharacter(typeof look === 'function' ? look(M.H) : look); c.group.position.set(x, 0, z); c.group.rotation.y = ry; g.add(c.group); on?.(c); return c;
}
/** Everything in a scene that wants its update(dt). */
export function scene(M, build) {
  const group = new M.THREE.Group(), list = [], S = { group, add: (o, x, y, z, ry) => { put(group, o.group ?? o, x, y, z, ry); if (o.update) list.push(o); return o; }, every: (f) => { list.push({ update: f }); }, cue: (period, when, f) => { let last = -1; list.push({ update: (dt, t) => { const n = Math.floor((t - when) / period + 1e-6); if (n > last) { last = n; f(); } } }); }, cat: (coat, x, z, ry) => { const c = M.PL.createCat(coat); put(group, c.group, x, 0, z, ry); list.push({ update: (dt) => c.update(dt) }); return c; }, person: (look, x, z, ry, on) => { const c = person(M, group, look, x, z, ry, on); list.push({ update: (dt) => c.update(dt, 0) }); return c; } };
  let t = 0; build(S);
  return { group, update(dt) { t += dt; for (const o of list) o.update(dt, t); } };
}
