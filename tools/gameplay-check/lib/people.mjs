// Does anybody walk through anybody? Everybody in a place's crowd (game/crowd.js) and the player, five times a second.
//   const w = watchPeople(G); G.step(60, 1 / 30, (dt) => { act(dt); w.look(dt); return false; }); w.judge(t, 'name')
const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 5).join(' | ')}`;
export function watchPeople(G, { hits = true, patience = 14, only = null } = {}) {
  const through = [], stuck = [], walls = [], at = new Map(), over = new Map(), name = (o) => (o.player ? 'player' : `${o.constructor.name} ${o.state}`); let n = 0, most = 0;
  return {
    through, stuck, walls,
    look(dt) {
      const C = G.ctx.crowd; if (!C || ++n % 6) return; const l = C.list.filter((o) => (only ? only(o) : !o.slide || G.ctx.near(o.pos, 0.5)));      // (people of the town whom nobody sees only slide along)
      if (!C.me.off) l.push(C.me); most = Math.max(most, l.length); for (const a of at.keys()) if (!l.includes(a)) at.delete(a);
      for (let i = 0; i < l.length; i++) {
        const a = l[i];
        for (let j = i + 1; j < l.length; j++) { const b = l[j], d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), k = a.id0 + ':' + b.id0; if (d < 0.36) { a.id0 ??= Math.random(); b.id0 ??= Math.random(); const key = a.id0 + ':' + b.id0, t = (over.get(key) || 0) + 1; over.set(key, t); if (t > 1) through.push(`${name(a)} + ${name(b)} ${d.toFixed(2)} at ${a.pos.x.toFixed(1)},${a.pos.z.toFixed(1)}`); } else if (a.id0 && b.id0) over.delete(k); }
        if (a.player) continue;
        if (hits && !a.sitting && C.hits(a.pos.x, a.pos.z, 0.06, a)) walls.push(`${name(a)} at ${a.pos.x.toFixed(1)},${a.pos.z.toFixed(1)}`);
        const q = at.get(a); if (!q || Math.hypot(q.x - a.pos.x, q.z - a.pos.z) > 0.3 || !a.path.length || a.sitting) at.set(a, { x: a.pos.x, z: a.pos.z, t: G.time }); else if (G.time - q.t > patience) { stuck.push(`${name(a)} at ${a.pos.x.toFixed(1)},${a.pos.z.toFixed(1)} to ${a.path[0].x.toFixed(1)},${a.path[0].z.toFixed(1)}`); if (process.env.WHY) console.log(stuck.at(-1), 't', G.time.toFixed(1), 'way', +(a.wayT || 0).toFixed(1), 'wall', a.inWall, 'back', !!a.back, 'near', C.list.concat(C.me).filter((o) => o !== a && Math.hypot(o.pos.x - a.pos.x, o.pos.z - a.pos.z) < 1.6).map((o) => name(o) + ' ' + o.pos.x.toFixed(1) + ',' + o.pos.z.toFixed(1)).join(' | '), 'cars', G.ctx.allCars.concat(G.ctx.traffic.cars).filter((o) => Math.hypot(o.pos.x - a.pos.x, o.pos.z - a.pos.z) < 4).map((o) => (o.kind || o.mode) + ' ' + o.pos.x.toFixed(1) + ',' + o.pos.z.toFixed(1) + ' v ' + o.speed.toFixed(1)).join(' | ')); at.delete(a); }
      }
    },
    judge(t, what) { t.ok(`${what}: nobody walks through anybody`, !through.length, `${some(through)} (up to ${most} people)`); t.ok(`${what}: nobody is stuck or in a wall`, !stuck.length && !walls.length, some([...stuck, ...walls])); },
  };
}
