// Dev helper: puts a car on a lift in the running game's scene and takes pictures (see snap.js). Not used by the game.
export async function liftShots(types = ['sedan', 'sports'], heights = [0, 0.04, 1], pre = 'lift') {
  const M = await import(location.origin + '/src/models/index.js'), s = await import('http://127.0.0.1:5215/snap.js'), e = window.__game.engine, out = {};
  for (const id of types) for (const h of heights) {
    const l = M.createLift(), c = M.createCar({ type: id, ...(M.lookOf?.(id) ?? {}) }), x = 30, z = 60;
    l.group.position.set(x, 0.3, z); c.group.position.set(x, 0.3 + h * M.LIFT_RISE, z); c.group.rotation.y = Math.PI;
    e.scene.add(l.group, c.group); l.fitTo(c); l.setHeight(h); l.setLight(h ? 'busy' : 'idle');
    await s.shot(`${pre}-${id}-${h}`, { pos: [x + 3.4, 0.3 + h * 0.9 + 0.35, z + 4.2], look: [x, 0.9 + h * 0.3, z], fov: 34 }, 700, 560, 1);
    out[id] = l; e.scene.remove(l.group, c.group);
  }
  return Object.keys(out);
}
