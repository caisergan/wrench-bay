// Does anybody walk through anybody? Everybody in a place's crowd (game/crowd.js) and the player, five times a second.
//   const w = watchPeople(G); G.step(60, 1 / 30, (dt) => { act(dt); w.look(dt); return false; }); w.judge(t, 'name')
const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 5).join(' | ')}`;
export function watchPeople(G, { hits = true, patience = 14, only = null } = {}) {
  const through = [], stuck = [], walls = [], at = new Map(), over = new Map(), name = (o) => (o.player ? 'player' : `${o.constructor.name} ${o.state}`); let n = 0, most = 0;
  return {
    through, stuck, walls,
    look(dt) {
      const C = G.ctx.crowd; if (!C || ++n % 6) return; const l = only ? C.list.filter(only) : [...C.list]; if (!C.me.off) l.push(C.me); most = Math.max(most, C.list.length);
      for (let i = 0; i < l.length; i++) {
        const a = l[i];
        for (let j = i + 1; j < l.length; j++) { const b = l[j], d = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), k = a.id0 + ':' + b.id0; if (d < 0.36) { a.id0 ??= Math.random(); b.id0 ??= Math.random(); const key = a.id0 + ':' + b.id0, t = (over.get(key) || 0) + 1; over.set(key, t); if (t > 1) through.push(`${name(a)} + ${name(b)} ${d.toFixed(2)} at ${a.pos.x.toFixed(1)},${a.pos.z.toFixed(1)}`); } else if (a.id0 && b.id0) over.delete(k); }
        if (a.player) continue;
        if (hits && !a.sitting && C.hits(a.pos.x, a.pos.z, 0.06, a)) walls.push(`${name(a)} at ${a.pos.x.toFixed(1)},${a.pos.z.toFixed(1)}`);
        const q = at.get(a); if (!q || Math.hypot(q.x - a.pos.x, q.z - a.pos.z) > 0.3 || !a.path.length || a.sitting) at.set(a, { x: a.pos.x, z: a.pos.z, t: G.time }); else if (G.time - q.t > patience) { stuck.push(`${name(a)} at ${a.pos.x.toFixed(1)},${a.pos.z.toFixed(1)} to ${a.path[0].x.toFixed(1)},${a.path[0].z.toFixed(1)}`); at.delete(a); }
      }
    },
    judge(t, what) { t.ok(`${what}: nobody walks through anybody`, !through.length, `${some(through)} (up to ${most} people)`); t.ok(`${what}: nobody is stuck or in a wall`, !stuck.length && !walls.length, some([...stuck, ...walls])); },
  };
}
