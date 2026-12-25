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
