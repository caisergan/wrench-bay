// Lab scene 'fishing': the end of a pier in 14 seconds: waiting, throwing the line, a nibble, the bite, the pull, the catch held up, into the bucket.
export function fishingScene(M, S) {
  const P = M.PL, T = M.THREE, V = T.Vector3, WATER = 0.05, DECK = 0.55, root = S.group, box = (x, y, z, w, h, d, c) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  const sea = new T.Mesh(new T.PlaneGeometry(22, 26), new T.MeshLambertMaterial({ color: 0x58c0cb })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, WATER, 0); sea.receiveShadow = true; root.add(sea); for (let i = 0; i < 14; i++) box(0, DECK - 0.05, -6.9 + i * 0.52, 3.2, 0.1, 0.5, i % 2 ? 0xb98457 : 0xc18e60); for (const x of [-1.5, 1.5]) for (const z of [-6, -3, -0.3]) box(x, 0.4, z, 0.26, 0.9, 0.26, 0x8a5f3e);
  const put = (o, x, y, z, ry = 0) => { const g = o.group ?? o; g.position.set(x, y, z); g.rotation.y = ry; root.add(g); return o; };
  const boss = put(M.H.createCharacter(M.H.playerLook()), 0.25, DECK, -0.35), rest = put(P.createRodRest(), -0.55, DECK, -0.2), bucket = put(P.createBucket(0), 0.95, DECK, -0.5), rod = P.createFishingRod(), line = P.createFishingLine(), sp = P.createSplashes(), float = P.createFloat(sp), board = put(P.createCatchBoard(), 0, DECK + 0.25, -5.4); root.add(line.mesh); put(sp, 0, WATER, 0); put(float, 0, WATER, 2.6); void rest; board.set(['perch', 'boot', 'eel', 'moonfish', 'duck']);
  const other = put(M.H.createCharacter(M.H.pedestrianLook(9)), -1.05, DECK, -2.0, 0.9), cat = put(P.createCat('tuxedo'), 1.15, DECK, -1.15, -0.6); cat.setState('sit'); other.setActivity(null); void other;
  const order = ['pike', 'goldfish', 'puffer', 'steering']; let n = 0, step = '', T0 = 0, c = null; const a = new V(), b = new V(), once = (k, f) => { if (step !== k) { step = k; f?.(); } };
  const act = (name) => boss.setActivity(name, { prop: false });
  S.every((dt) => {
    T0 += dt; const t = T0;
    if (t < 0.4) once('ready', () => { boss.sockets.handR.add(rod.group); rod.group.position.set(0, 0, 0); rod.group.rotation.set(0, 0, 0); act('fishWait'); float.setState('off'); line.mesh.visible = false; rod.setBend(0.05); boss.setMood('neutral'); });
    else if (t < 1.0) once('cast', () => boss.play('cast')); else if (t < 4.2) once('fly', () => { float.throwTo(rod.tip(a), 0.1, 2.7); rod.setBend(0.22); }); else if (t < 6.4) once('dip', () => { float.setState('dip'); rod.setBend(0.28); });
    else if (t < 7.4) once('bite', () => { act('fishBite'); float.setState('pull'); rod.setBend(0.75); }); else if (t < 10.4) once('pull', () => act('fishPull')); else if (t < 13.4) once('show', () => { const id = order[n++ % order.length]; sp.splash(0.1, 2.0, 1); float.setState('off'); line.mesh.visible = false; rod.setBend(0.03); act('fishShow'); boss.setMood('happy'); c = P.createCatch(id); c.hang(boss.sockets.handL, boss.group); board.set(['perch', 'boot', 'eel', 'moonfish', 'duck', id]); board.flash(id); cat.setState('lookUp'); cat.lookAt(b); });
    else if (t < 14) once('keep', () => { c.dispose(); c = null; bucket.setFish(Math.min(3, n)); cat.lookAt(null); cat.setState('sit'); act('fishWait'); }); else { T0 = 0; }
    if (step === 'bite' || step === 'pull') rod.setBend((step === 'bite' ? 0.6 : 0.72) + 0.22 * Math.sin(t * 7)); if (step === 'fly' && t > 1.9) rod.setBend(0.07);
    boss.update(dt, 0); other.update(dt, 0); cat.update(dt, 0); if (c) { c.update(dt); c.group.getWorldPosition(b); } sp.update(dt); float.update(dt); board.update(dt); rod.aim(float.group.getWorldPosition(b)); if (c) c.group.getWorldPosition(b); rod.update(dt);
    if (float.state !== 'off' && t > 1) { rod.tip(a); line.set(a, float.top(new V()), step === 'bite' || step === 'pull' ? 0 : float.flying ? 0.15 : 0.55); }
  });
  return { boss, float };
}
