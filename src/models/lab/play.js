// The things to play with (src/models/play/) for the lab and the checks. PL = play/index.js, BM = buildings-main.js.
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
};
export const playBudget = (id) => { const [, tris, calls, shadow] = PLAY[id]; return { tris, calls, shadow }; };
export const makePlay = (M, id) => PLAY[id][0](M);

/** A person in a scene: moved by hand here, as the game does it. look: a name in characters.js or a look. */
export function person(M, g, look, x, z, ry, on) {
  const c = M.H.createCharacter(typeof look === 'function' ? look(M.H) : look); c.group.position.set(x, 0, z); c.group.rotation.y = ry; g.add(c.group); on?.(c); return c;
}
/** Everything in a scene that wants its update(dt). */
export function scene(M, build) {
  const group = new M.THREE.Group(), list = [], S = { group, add: (o, x, y, z, ry) => { put(group, o.group ?? o, x, y, z, ry); if (o.update) list.push(o); return o; }, every: (f) => { list.push({ update: f }); }, person: (look, x, z, ry, on) => { const c = person(M, group, look, x, z, ry, on); list.push({ update: (dt) => c.update(dt, 0) }); return c; } };
  let t = 0; build(S);
  return { group, update(dt) { t += dt; for (const o of list) o.update(dt, t); } };
}
