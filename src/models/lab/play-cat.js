// Lab scene 'cat': half a day in the life of the garage cat in 32 seconds. It follows the player, sits and looks up, eats, rubs along the legs, is
// stroked, jumps onto a warm bonnet, stretches and falls asleep; two others are about. S = scene() of play.js. Shows how the game would drive it, too.
export const STORY = 32;
/** Walks g (with its api) towards (x, z) at up to v m/s and says when it is there; yaw: the way it faces in the end. */
export function steer(g, x, z, v, dt, yaw = null) {
  const dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), near = d < 0.03, to = near ? yaw ?? g.rotation.y : Math.atan2(dx, dz), e = Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y));
  g.rotation.y += Math.max(-5 * dt, Math.min(5 * dt, e * Math.min(1, 9 * dt))); if (near) return Math.abs(e) < 0.06;
  const s = Math.min(v * Math.max(0, Math.cos(e)), 0.12 + d * 3.2) * dt; g.position.x += (dx / d) * Math.min(d, s); g.position.z += (dz / d) * Math.min(d, s); return false;
}
export function catStory(M, S) {
  const P = M.PL, V = M.THREE.Vector3, head = new V(), at = new V(), up = new V();
  const boss = M.H.createCharacter(M.H.playerLook()), cat = P.createCat('ginger'), b = boss.group, c = cat.group, car = M.C.createCar({ type: 'sedan', color: 0x4f8fc4, vip: false }), bowl = P.createCatBowl(1); S.group.add(b, c, bowl); S.add(car, 2.35, 0, -1.55, 0.25);
  const van = M.C.createCar({ type: 'hatch', color: 0xf6c453, vip: false }); S.add(van, -2.7, 0, -1.7, -0.2); const other = P.createCatSpot(van), old = S.cat('calico', 0, 0, 0); S.group.updateMatrixWorld(true); other.at(old.group.position); old.setGround(other.up(new V())); old.group.rotation.y = other.yaw()[0]; old.setState('sleep', { now: true });
  const guest = S.person((H) => H.pedestrianLook(4), -1.7, 2.9, 0.5), third = S.cat('tuxedo', -1.35, 3.35, 0.5 + Math.PI); third.setState('lookUp'); third.lookAt(new V(-1.7, 1.3, 2.9)); S.cue(9, 4, () => third.setState('lick')); S.cue(9, 8.5, () => third.setState('lookUp')); guest.lookAt(new V(-1.35, 0.3, 3.35));
  const spot = P.createCatSpot(car), start = spot.from('R', new V()), stop = [0.2, 1.3], yaw = -0.5, pet = [stop[0] + 0.42 * Math.sin(yaw), stop[1] + 0.42 * Math.cos(yaw)]; let T = 0, step = '', px = 0, pz = 0, petting = false;
  const once = (n, f) => { if (step !== n) { step = n; f(); } };
  S.every((dt) => {
    if (T === 0) { b.position.set(-3.6, 0, 1.3); b.rotation.y = 1.57; c.position.set(-4.5, 0, 1.6); c.rotation.y = 1.57; cat.setGround(null); cat.setState('stand', { now: true }); cat.lookAt(head); boss.setActivity(null); boss.lookAt(null); step = ''; petting = false; }
    T += dt; px = b.position.x; pz = b.position.z; b.getWorldPosition(head); head.y = 1.25; bowl.visible = T > 4.6 && T < 14.5; bowl.position.set(-0.65, 0, 1.75); bowl.setFood(1 - Math.max(0, Math.min(1, (T - 6) / 3)));
    if (T < 4) { steer(b, stop[0], stop[1], 2.4, dt, yaw); if (steer(c, -0.35, 2.05, 2.6, dt, 2.5) && T > 2) once('up', () => { cat.setState('lookUp'); boss.lookAt(c.position); boss.setMood('happy'); }); }
    else if (T < 9.6) { if (steer(c, -0.65 + P.CAT.bowl * Math.sin(1.0), 1.75 + P.CAT.bowl * Math.cos(1.0), 0.6, dt, 1.0 - Math.PI)) once('eat', () => cat.setState('eat')); else if (step !== 'eat') once('go', () => cat.setState('stand')); }
    else if (T < 15.4) once('rub', () => cat.rub(b));
    else if (T < 19.4) { once('pet', () => cat.setState('stand')); if (steer(c, pet[0], pet[1], 0.6, dt, yaw + Math.PI / 2) && !petting) { petting = true; cat.setState('enjoy'); boss.setActivity('petCat', { height: P.CAT.back }); } }
    else {
      once(step === 'pet' ? 'leave' : step, () => { boss.setActivity(null); cat.setState('stand'); });
      if (step === 'leave' && steer(c, start.x, start.z, 1.5, dt, Math.atan2(spot.at(at).x - start.x, at.z - start.z))) once('leap', () => cat.jump(spot.at(at), { up: spot.up(up), yaw: spot.yaw() }));
      else if (step === 'leap' && !cat.busy) once('stretch', () => { cat.lookAt(null); boss.lookAt(null); cat.play('stretch'); });
      else if (step === 'stretch' && !cat.playing) once('sleep', () => cat.setState('sleep'));
    }
    boss.update(dt, 0, Math.hypot(b.position.x - px, b.position.z - pz) / dt); cat.update(dt); if (T >= STORY) T = 0;
  });
  return { cat, boss };
}
