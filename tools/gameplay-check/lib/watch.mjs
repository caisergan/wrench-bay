// The watchdog for whole runs: who stands for good, who drives through whom. Sees every step of every job (WATCH=1 node run.mjs --job ..., see ../watchdog.mjs); the game knows nothing of it.
//   faults: [{ kind: 'stands' | 'through' | 'forced', who, head, x, z, t, long, deep, seen, near }]
// stands   somebody who drives by himself has not got half a metre on for STAND s (who is at the head of the queue: `head`; a ring says 'ring')
// through  two bodies deeper than DEEP in each other for longer than THROUGH s (seen: a camera could see it)
// PROBE=from,to,x,z   every second what everybody within 11 m of that place is doing (PROBE=from,to,player: round the player)
// pushed   the same with the car the player steers (for others it is a circle of 0.85 m: up to 0.55 m deep is only a push)
// forced   one of the game's last ways out (driving through somebody after a long wait) was used
export const STAND = 45, DEEP = 0.35, THROUGH = 0.6;
const f1 = (v) => (v ?? 0).toFixed(1);
export const nameOf = (o) => (!o ? '-' : typeof o === 'string' ? o : o.onFoot !== undefined && o.stack ? 'player' : o.fac ? (o.mode === 'driven' ? "player's car" : `${o.special ? 'special' : 'customer'} ${o.mode}`) : o.driver !== undefined ? (o.driver === 'player' ? "player's " : o.mode === 'parked' ? 'parked ' : 'hired ') + (o.id || 'vehicle') : o.rail ? o.kind || 'visitor' : o.spot ? 'broken-down car' : o.tow !== undefined || o.truck ? 'towed car' : o.constructor?.name || 'somebody');
const DRIVES = new Set(['arriving', 'exiting', 'reversing', 'toPickup', 'valet', 'offerIn', 'washDrive']);
/** Who holds this one? */
const holds = (o) => (o.rail ? o.by : o.fac ? (o.bodyT > 0 ? o.bodyBy : null) || o.blockedBy || (o.waits && o.pedBy) || null : o.driver?.td?.blocker || null);
function headOf(o) { const seen = [o]; for (let k = holds(o); k; k = holds(k)) { if (seen.includes(k)) return { o: k, ring: true, n: seen.length }; seen.push(k); if (seen.length > 14) break; } return { o: seen[seen.length - 1], ring: false, n: seen.length - 1 }; }
const deep = (a, b) => {
  if (Math.abs(a.ax + a.bx - b.ax - b.bx) > 14 || Math.abs(a.az + a.bz - b.az - b.bz) > 14) return 0; let m = 1e9;
  for (let i = 0; i <= 4; i++) { const x = a.ax + ((a.bx - a.ax) * i) / 4, z = a.az + ((a.bz - a.az) * i) / 4, sx = b.bx - b.ax, sz = b.bz - b.az, t = Math.max(0, Math.min(1, ((x - b.ax) * sx + (z - b.az) * sz) / (sx * sx + sz * sz || 1e-6))); m = Math.min(m, Math.hypot(x - b.ax - sx * t, z - b.az - sz * t)); }
  return a.r + b.r - m;
};
export const line = (c) => `${c.id ?? ''} ${nameOf(c)}${c.fac ? ' ' + c.fac.id : ''} (${f1(c.pos.x)}, ${f1(c.pos.z)}) yaw ${(c.yaw ?? 0).toFixed(2)} v ${f1(c.speed)}${c.blockT > 0 ? ` block ${f1(c.blockT)}` : ''}${c.bodyT > 0 ? ` body ${f1(c.bodyT)}` : ''}${c.giveT > 0 ? ` gives ${f1(c.giveT)}` : ''}${c.wait > 0 ? ` wait ${f1(c.wait)}` : ''}${c.yields ? ' yields' : ''}${c.waits ? ` waits ${c.waits}` : ''}${c.asks ? ' asks' : ''}${c.stopped ? ' stopped' : ''}${c.stay >= 0 ? ' stays' : ''}${c.ghostT > 0 ? ' GHOST' : ''}${c.throughT > 0 ? ' THROUGH' : ''}${c.path?.[0]?.via ? ' goes round' : ''}${c.path?.length ? ` to ${c.path.slice(0, 3).map((q) => `${f1(q.x)},${f1(q.z)}`).join(' ')}` : ''}${holds(c) ? ' by ' + (holds(c).id ?? '') + ' ' + nameOf(holds(c)) : ''}`;

export function createWatch() {
  const faults = []; let ctx = null, still = new Map(), pairs = new Map(), n = 0;
  const all = (c) => [...(c.traffic?.cars || []), ...c.allCars, ...(c.vehicles?.list || [])];
  const around = (x, z, d = 11) => all(ctx).filter((o) => o.pos && !o.gone && o.mode !== 'gone' && Math.hypot(o.pos.x - x, o.pos.z - z) < d).map(line);
  /** Drives by itself and is not standing for a reason of its own. */
  const drives = (o) => (o.rail ? !o.stopped && !(o.stay >= 0) && !o.hold && !o.gone : o.fac ? (DRIVES.has(o.mode) || (o.mode === 'queued' && o.path.length > 0)) && !o.holding : o.mode === 'auto');
  const probe = process.env.PROBE?.split(','); let told = 0;
  function look(G, dt) {
    if (probe && G.time > +probe[0] && G.time < +probe[1] && Math.floor(G.time * 2) !== told) { told = Math.floor(G.time * 2); if (told % (+process.env.EVERY || 2) === 0) { const p = G.ctx.player, at = p.car?.pos || p.vehicle?.pos || p.pos, me = probe[2] === 'player', x = me ? at.x : +probe[2], z = me ? at.z : +probe[3]; ctx = G.ctx; console.log(`${G.time.toFixed(1)} player ${p.mode} (${f1(at.x)}, ${f1(at.z)}) stick ${f1(G.stick.x)},${f1(G.stick.z)} x ${f1(G.stick.mag)}\n   ${around(x, z, +process.env.WIDE || 11).join('\n   ')}`); } }
    if (G.ctx !== ctx) { ctx = G.ctx; still = new Map(); pairs = new Map(); } if (!ctx || ++n % 3) return; const T = G.time, D = dt * 3, list = all(ctx);
    for (const [o, q] of still) if (o.gone || o.mode === 'gone' || !drives(o)) { if (q.f) q.f.long = T - q.t; still.delete(o); }
    for (const o of list) {
      if (!drives(o)) continue; const q = still.get(o);
      if (!q || Math.hypot(q.x - o.pos.x, q.z - o.pos.z) > 0.5) { if (q?.f) q.f.long = T - q.t; still.set(o, { x: o.pos.x, z: o.pos.z, t: T, f: null }); continue; }
      if (q.f) { q.f.long = T - q.t; continue; }
      if (T - q.t > STAND) { const h = headOf(o), id = nameOf(o); q.f = { kind: 'stands', who: id, head: h.ring ? `ring with ${nameOf(h.o)}` : h.n ? nameOf(h.o) + (h.o.yields ? ' (gives way)' : '') : 'nobody', first: !h.n || h.ring, x: o.pos.x, z: o.pos.z, t: q.t, long: T - q.t, deep: 0, seen: ctx.near(o.pos, 0), near: around(o.pos.x, o.pos.z) }; faults.push(q.f); }
    }
    if (ctx.forced > (ctx._told || 0)) { ctx._told = ctx.forced; const o = list.find((c) => c.ghostT > 0 && c.forced); if (o) faults.push({ kind: 'forced', who: nameOf(o), head: nameOf(o.ghostBy), first: true, x: o.pos.x, z: o.pos.z, t: T, long: o.blockT, deep: 0, seen: true, near: around(o.pos.x, o.pos.z) }); }
    // ---- in each other
    const caps = ctx.capsules, now = new Set();
    for (let i = 0; i < caps.length; i++) for (let j = i + 1; j < caps.length; j++) {
      const a = caps[i], b = caps[j], p = a.owner, q = b.owner; if (!p || !q || p === q || Math.abs(a.ax) > 63) continue; const d = deep(a, b); if (d < DEEP) continue;
      if (p.truck === q || q.truck === p || p.ferry || q.ferry || p.haul?.truck === q || q.haul?.truck === p) continue; if (![p, q].some((o) => o.rail || o.fac || o.driver !== undefined)) continue; if ([p, q].every((o) => o.mode === 'parked' || o.mode === 'lift' || o.mode === 'snap' || o.stopped)) continue;
      const k = `${p.id ?? nameOf(p)}|${nameOf(p).split(' ')[0]}|${q.id ?? nameOf(q)}|${nameOf(q).split(' ')[0]}`; now.add(k); let e = pairs.get(k); if (!e) pairs.set(k, e = { t: T, long: 0, f: null }); e.long += D; const x = (a.ax + a.bx) / 2, z = (a.az + a.bz) / 2;
      if (e.f) { e.f.long = e.long; e.f.deep = Math.max(e.f.deep, d); e.f.seen ||= ctx.near({ x, z }, 0); } else if (e.long > THROUGH) { const mine = [p, q].some((o) => o.driver === 'player' || (o.fac && o.mode === 'driven')); if (mine && d < 0.6) { e.long -= D; continue; } e.f = { kind: mine ? 'pushed' : 'through', who: nameOf(p), head: nameOf(q), first: true, x, z, t: e.t, long: e.long, deep: d, seen: ctx.near({ x, z }, 0), near: around(x, z) }; faults.push(e.f); }
    }
    for (const k of pairs.keys()) if (!now.has(k)) pairs.delete(k);
  }
  return { faults, look, around };
}
