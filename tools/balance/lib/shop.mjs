// Everything a player can buy now, and what somebody buys next.
/** [{ id, kind, price, buy() }] open now, and `locked`: what only waits for fame. */
export function offers(G) {
  const { S, C, state } = G, out = [], locked = [], T = state.town, mult = S.shopMult();
  const pay = (price, fn) => () => { if (state.cash < price) return false; if (fn() === false) return false; S.trySpend(price); return true; };
  let n = 0; for (const u of C.UNLOCKS) { if (S.isUnlocked(u.id)) continue; if (n++ >= C.VISIBLE_PADS) break; const price = S.unlockPrice(u); out.push({ id: u.id, kind: 'garage', price, buy: pay(price, () => { G.ctx.completePad({ u }); }) }); }
  for (const k in C.UPGRADES) if (state.upgrades[k] < C.UPGRADES[k].max) out.push({ id: `${k} ${state.upgrades[k] + 1}`, kind: 'tool', price: S.upgradeCost(k), buy: () => S.buyUpgrade(k) });
  if (!T.open) return { out, locked };
  for (const id in C.PROPERTIES) {
    const q = S.nextPropLevel(id); if (!q) continue; const o = { id: `${id} ${q.level}`, kind: id === 'ferry' ? 'ferry' : q.level > 1 ? 'level' : 'place', price: q.price, fame: q.fame, buy: pay(q.price, () => G.game.buy(id)) };
    if (q.locked) locked.push({ ...o, reason: q.reason }); else out.push(o);
  }
  for (const k in C.PRO_UPGRADES) if (S.proLevel(k) < C.PRO_UPGRADES[k].max) out.push({ id: `pro ${k} ${S.proLevel(k) + 1}`, kind: 'pro', price: S.proCost(k), buy: () => S.buyPro(k) });
  for (const id in C.MANAGERS) if (!S.hasManager(id) && S.managerAvailable(id)) { const m = C.MANAGERS[id], o = { id: `manager ${id}`, kind: 'manager', price: Math.round(m.price * mult), fame: m.fame, buy: () => S.buyManager(id) }; if (S.fameLevel() < m.fame) locked.push({ ...o, reason: 'fame' }); else out.push(o); }
  for (const [prop, list] of [['paint', C.PAINT_UNLOCKS], ['vip', C.VIP_UNLOCKS]]) {
    if (!S.owns(prop) || !G.ctx.facilities[prop]) continue; let k = 0;
    for (const u of list) { if (S.townUnlocked(u.id)) continue; if (k++ >= C.VISIBLE_PADS) break; const price = Math.round(u.price * mult); out.push({ id: u.id, kind: prop, price, buy: pay(price, () => G.game.unlockTown(u.id, prop)) }); }
  }
  return { out, locked };
}

/** Order of buying. usual: roughly the cheapest first, a new place counts as cheaper (one wants it), a little taste of one's own.
 *  garage / town / tools: this first, whenever it costs at most eight times the cheapest thing. */
const LIKE = {
  usual: { place: 0.35, ferry: 0, garage: 0.6, paint: 0.8, vip: 0.8, level: 1, manager: 0.8, tool: 1, pro: 1.2 },
  garage: { garage: 0.12, tool: 1 }, town: { place: 0.1, level: 0.3, paint: 0.3, vip: 0.3, garage: 2, tool: 2 }, tools: { tool: 0.15, pro: 0.15 },
};
export function createTaste(policy = 'usual') {
  const mood = new Map(), like = LIKE[policy];
  return (list) => { let best = null, b = Infinity; for (const o of list) { if (!mood.has(o.id)) mood.set(o.id, 0.75 + Math.random() * 0.6); const v = o.price * (like[o.kind] ?? 1) * mood.get(o.id); if (v < b) { b = v; best = o; } } return best; };
}
