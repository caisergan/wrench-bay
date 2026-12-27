// The guide (game/guide.js, guide-way.js): a player who only follows it gets on; it stays calm; its trail never goes through anything.
import { bootGame, src } from '../lib/world.mjs';
import { createGuideBot } from '../lib/guide-bot.mjs';

/** Where a person can really walk to from (x, z), as a test: a flood over a grid of 12 cm, round walls and whatever stands there. */
function reach(ctx, x, z, blocked) {
  const B = ctx.bounds, C = 0.12, W = Math.ceil((B.maxX - B.minX) / C), H = Math.ceil((B.maxZ - B.minZ) / C), seen = new Uint8Array(W * H), at = (x, z) => Math.floor((z - B.minZ) / C) * W + Math.floor((x - B.minX) / C), list = [at(x, z)];
  seen[list[0]] = 1;
  while (list.length) {
    const k = list.pop(), i = k % W, j = (k / W) | 0;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) { const m = b * W + a; if (a < 0 || b < 0 || a >= W || b >= H || seen[m]) continue; seen[m] = 2; if (!blocked(B.minX + (a + 0.5) * C, B.minZ + (b + 0.5) * C)) { seen[m] = 1; list.push(m); } }
  }
  return (x, z) => seen[at(x, z)] === 1;
}
/** From 200 places to every target there is: always a way, never through a solid, a waiting car or a bay with a car on it; and how long it takes. */
async function ways(t, G, targets, name) {
  const { createWays } = await src('game/guide-way.js'), { circleHitsBoxes } = await src('game/collision.js');
  const ctx = G.ctx, B = ctx.bounds, w = createWays(ctx), door = ctx.facilities.paint?.labSolid, solid = ctx.obstacles.filter((b) => b !== door),      // (it slides open for the player)
    slices = [], total = [], bad = [], none = [];
  const still = ctx.capsules.filter((c) => c.owner && Math.abs(c.owner.speed || 0) < 0.1);
  const inCar = (x, z, r = 0.1) => still.some((c) => { const sx = c.bx - c.ax, sz = c.bz - c.az, k = Math.max(0, Math.min(1, ((x - c.ax) * sx + (z - c.az) * sz) / (sx * sx + sz * sz || 1e-6))); return Math.hypot(x - c.ax - sx * k, z - c.az - sz * k) < c.r + r; });
  const home = targets.find(([id]) => id === 'board')[1], walks = reach(ctx, home.x, home.z, (x, z) => circleHitsBoxes(x, z, 0.36, solid) || inCar(x, z, 0.36));
  const sure = name === 'town' ? [{ x: 0.1, z: 25.5 }, { x: -0.2, z: 21 }] : [];      // (always: the end of the pier, where he fishes)
  for (let i = 0; i < 200; i++) {
    let a = sure[i]; if (!a) do a = { x: B.minX + 0.5 + Math.random() * (B.maxX - B.minX - 1), z: B.minZ + 0.5 + Math.random() * (B.maxZ - B.minZ - 1) }; while (!walks(a.x, a.z) || circleHitsBoxes(a.x, a.z, 0.36, ctx.obstacles) || inCar(a.x, a.z, 0.36));      // (where a person can get to and fits)
    for (const [id, p] of targets) {
      w.seek(a, p); let sum = 0;
      while (w.state === 'busy') { const t0 = performance.now(); w.step(); const d = performance.now() - t0; slices.push(d); sum += d; }
      if (w.state === 'found') for (let r = 0; r < 2 && sum > 1; r++) { w.seek(a, p); let again = 0; while (w.state === 'busy') { const t0 = performance.now(); w.step(); again += performance.now() - t0; } sum = Math.min(sum, again); }      // (a slow one again: was it the search, or another program?)
      total.push(sum);
      if (w.state === 'none') { none.push(`${id} from ${a.x.toFixed(1)},${a.z.toFixed(1)}`); continue; }
      const y = w.way;
      for (let k = 1; k < y.n; k++) for (let q = 0, m = Math.max(1, Math.ceil((y.s[k] - y.s[k - 1]) / 0.1)); q <= m; q++) {
        const x = y.x[k - 1] + ((y.x[k] - y.x[k - 1]) * q) / m, z = y.z[k - 1] + ((y.z[k] - y.z[k - 1]) * q) / m;
        if (y.s[k] < 0.5 || y.length - y.s[k] < 0.5) continue;                 // where one stands and where one goes may be at a wall
        if (circleHitsBoxes(x, z, 0.22, solid) || inCar(x, z)) { bad.push(`${id} from ${a.x.toFixed(1)},${a.z.toFixed(1)} at ${x.toFixed(1)},${z.toFixed(1)}`); k = 1e9; break; }
      }
    }
  }
  const at = (l, q) => l.sort((a, b) => a - b)[Math.floor(l.length * q)];
  t.ok(`${name}: a way from everywhere (${total.length} searches)`, !none.length, `${none.length}: ${none.filter((_, i) => i % 32 === 0).slice(0, 6).join(' | ')}`);
  t.ok(`${name}: never through a solid or a standing car`, !bad.length, bad.slice(0, 3).join(' | '));
  t.ok(`${name}: a search takes under 1.5 ms in all (95 of 100)`, at(total, 0.95) < 1.5, `${at(total, 0.5).toFixed(2)} / ${at(total, 0.95).toFixed(2)} / ${total.at(-1).toFixed(2)} ms`);
  t.ok(`${name}: no frame pays more than 1 ms (99 of 100)`, at(slices, 0.99) < 1, `${at(slices, 0.99).toFixed(2)} ms`);
}
const lot = (G) => {
  const L = G.C.LAYOUT, ctx = G.ctx, l = [['board', ctx.facilities.garage.board.pos]];
  ctx.piles.forEach((p, i) => l.push(['cash' + i, p.trigger])); for (const b of ctx.lifts.list) if (b) l.push(['work' + b.index, b.workPos]);
  for (const k in L.stations) l.push([k, { x: L.stations[k].x, z: L.stations[k].z + L.stationPickupOffsetZ }]);
  return l;
};

export async function guide(t) {
  const G = await bootGame(null); G.onWay = (await src('game/guide-way.js')).onWay;
  const bot = createGuideBot(G), g = G.ctx.guide; let at = 0, over = 0, most = 0;
  G.step(400, 1 / 30, (dt) => { bot.step(dt); over = g.target?.kind === 'work' && G.ctx.player.working && g.view.pins.list.some((p) => p.alpha > 0.05) ? over + dt : 0; most = Math.max(most, over); if (G.state.stats.unlocks >= 3) { at = G.time; return true; } });
  t.ok('following only the guide leads to the third purchase', at > 0 && at < 260, `after ${at.toFixed(0)} s`);
  t.ok('no pin over the mat while the player works on it', most < 0.7, `${most.toFixed(2)} s`);
  t.ok('never without a target for long', bot.lost < 9, `${bot.lost.toFixed(1)} s (the first car needs 8 to arrive)`);
  t.ok('a way for every target', bot.noWay < 0.1, `${bot.noWay.toFixed(1)} s without`);
  const quick = g.log.filter((c, i) => i && c.key && g.log[i - 1].key && !c.done && c.t - g.log[i - 1].t < 1);
  t.ok('no two changes within a second unless a step is done', !quick.length, `${quick.length} of ${g.log.length}: ${quick.slice(0, 3).map((q) => q.key)}`);
  G.step(3);
  // who goes first when several want it
  const ask = (id, x) => g.show('t-' + id, { pos: { x, z: 5 }, icon: 'flag', rank: g.RANK[id] }), key = () => g.target?.id.slice(2);      // (names of its own: the systems clear theirs)
  for (const [i, id] of ['map', 'project', 'special', 'rescue'].entries()) { ask(id, i * 2 - 3); G.step(1.6); t.ok(`${id} comes before what was there`, key() === id, key()); }
  for (const id of ['rescue', 'special', 'project']) g.hide('t-' + id, true);
  G.step(0.4); t.ok('... and gives way again when it is done', key() === 'map', key()); g.hide('t-map');
  G.step(1); t.ok('nothing to show, nothing drawn', !g.target && !g.view.pins.mesh.visible, key());
  await ways(t, G, lot(G), 'lot');
}
export async function guideTown(t) {
  const G = await bootGame('late'); G.step(12);
  const l = lot(G); if (G.ctx.facilities.paint?.board) l.push(['paint board', G.ctx.facilities.paint.board.pos]); for (const id in G.C.PROPERTIES) { const p = G.ctx.town.padPos(id); if (p) l.push([id, p]); }
  await ways(t, G, l, 'town');
}
