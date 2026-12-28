// The clock and the books of a played game: whatever is earned lands in the purse within a second, and every dollar, fame point and gem has a source.
// The way to the heaps costs time instead (player.mjs `chores`), so no run depends on how cleverly a bot collects.

/** Date.now() of the game follows the game's own time (boosts and rescue calls look at it). */
export function fakeClock() { const c = { t: 0, base: Date.UTC(2026, 11, 25, 8) }; Date.now = () => c.base + c.t * 1000; return c; }

export function seeded(seed) {
  let s = +seed * 7919 + 20261225;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** What a player does not earn by standing there. */
export const HAND = ['special', 'turn', 'rescue', 'plates', 'pump', 'pitstop', 'project'];
const TAU = +(process.env.TAU || 130);                 // s of play: the rates look back about this long

export function createLedger(G) {
  const S = G.S, st = G.state, sums = {}, rate = {}, live = {}, L = { sums, gems: {}, played: 0, out: 0, in: 0, wrecks: 0 };
  const mult = () => S.payoutMult() / (S.incomeBoostActive() ? 2 : 1);                      // (the boost is a tap, not a rate: counted on its own)
  const book = (src, v) => { if (!v) return; const b = S.incomeBoostActive() && src !== 'project' && !['diner', 'gas', 'quickfit'].includes(src) ? 2 : 1; add(src, v / b); if (b > 1) add('boost', v / 2); };
  const add = (src, v) => { sums[src] = (sums[src] || 0) + v; (live[src] ||= { v: 0 }).v += v / mult(); };
  const ev = G.events;
  ev.on('car:repaired', (e) => { const c = e.car; book(c.special ? 'special' : c.rescue ? 'rescue' : e.facility === 'garage' ? 'garage' : e.facility, e.total); });
  ev.on('respray:done', (e) => book('paint', e.cash));
  ev.on('vip:done', (e) => book('club', e.total));
  ev.on('wash:done', (e) => book('wash', e.total));
  ev.on('turn:perfect', (e) => book('turn', e.tip));
  ev.on('classic:sold', (e) => book('project', e.value));
  ev.on('project:bought', (e) => { const p = G.C.CLASSICS.find((c) => c.id === e.id).price * S.shopMult(); L.wrecks += p; book('project', -p); });
  ev.on('fame:levelup', () => { L.gems.fame = (L.gems.fame || 0) + G.C.FAME.gemsPerLevel; L.fameGems = (L.fameGems || 0) + G.C.FAME.gemsPerLevel; });
  let lastTips = 0, counts = {}, lastFame = st.town.fameXp, lastGems = st.gems;
  // what goes out: by the shop (shop.mjs), for wrecks, and `leak` = pads somebody stood on by chance
  ev.on('cash:changed', (e) => { if (e.delta < 0) L.out += -e.delta; else L.in += e.delta || 0; });
  /** Everything lying about goes into the purse. */
  function sweep() {
    for (const id of ['diner', 'gas', 'quickfit']) if ((st.town.tills[id] || 0) >= 1) { const v = S.takeTill(id); S.addCash(v); book(id, v); }
    for (const p of G.ctx.piles) { if (p.quiet) continue; const got = p.take(); if (!got) continue; for (const b of got.bundles) b.parent?.remove(b); if (got.value) S.addCash(got.value); }
    const t = st.town.stats.tips || 0; if (t > lastTips) book('lounge', t - lastTips); lastTips = t;
    for (const [k, src] of [['diner', 'plates'], ['gas', 'pump'], ['quickfit', 'pitstop']]) { const c = G.ctx[k]?.counts; if (!c) continue; if (counts[k]?.c !== c) counts[k] = { c, v: 0 }; if (c.tips > counts[k].v) { book(src, c.tips - counts[k].v); counts[k].v = c.tips; } }
  }
  /** After dt of played time: fold what came in into the rates (all of them in $ per payoutMult and second). */
  function tick(dt) {
    L.played += dt; const k = Math.exp(-dt / TAU);
    for (const s in live) { const r = rate[s] ||= { v: 0, w: 0 }; r.v = r.v * k + live[s].v; r.w = r.w * k + dt; live[s].v = 0; }
    const f = st.town.fameXp, r = rate['~fame'] ||= { v: 0, w: 0 }; r.v = r.v * k + (f - lastFame); r.w = r.w * k + dt; lastFame = f;
    const g = st.gems, q = rate['~gems'] ||= { v: 0, w: 0 }; q.v = q.v * k + Math.max(0, g - lastGems - (L.fameGems || 0)); q.w = q.w * k + dt; lastGems = g; L.fameGems = 0;
  }
  /** $ a second by source now. */
  function rates() {
    const m = mult(), out = {}, T = st.town;
    for (const s in rate) { if (s[0] === '~') continue; if (['diner', 'gas', 'quickfit'].includes(s)) continue; out[s] = rate[s].v / Math.max(60, rate[s].w) * m; }
    for (const id of ['diner', 'gas', 'quickfit']) if (T.props[id]) out[id] = S.tillRate(id);
    delete out.boost; delete out.project;                   // (a wreck is bought and sold once: lumps, not a rate)
    return out;
  }
  /** Something in one piece (a bucket of fish, a prize, a golden wrench): counted, but no rate that goes on. */
  function gift(src, { cash = 0, gems = 0, fame = 0 } = {}) {
    if (cash) { sums[src] = (sums[src] || 0) + cash; S.addCash(cash, null, { gift: true }); }
    if (gems) { S.addGems(gems); lastGems += gems; (L.gems[src] ||= 0); L.gems[src] += gems; }
    if (fame) { const was = st.town.fameXp, g = st.gems, a = L.fameGems || 0; S.addFame(fame); lastFame += st.town.fameXp - was; lastGems += st.gems - g; L.fameGems = a; }
  }
  const per = (k) => (rate[k] ? rate[k].v / Math.max(60, rate[k].w) : 0);
  /** T seconds pass without being played: the same rates go on (hands = false: without what one does oneself). boost = share of the time the income boost runs. */
  function skip(T, boost = 0, hands = true) {
    const r = rates(); if (!hands) for (const k of HAND) delete r[k]; let sum = 0;
    for (const s in r) { const v = r[s] * T; sums[s] = (sums[s] || 0) + v; sum += v; }
    const tills = ['diner', 'gas', 'quickfit'].reduce((a, id) => a + (r[id] || 0), 0) * T, b = Math.max(0, (sum - tills)) * boost; if (b) { sums.boost = (sums.boost || 0) + b; sum += b; }
    if (sum > 0) S.addCash(sum, null, { gift: true });       // (not as earned by work: the game measures what the town brings by its own clock, and that stands still here. Special jobs, fish and prizes are paid by it)
    const g = per('~gems') * T; if (g > 0) { st.gems += g; }
    const x = per('~fame') * T; if (x > 0) S.addFame(x / (1 + S.proValue('renown')));
    lastFame = st.town.fameXp; lastGems = st.gems;
  }
  return Object.assign(L, { sweep, tick, rates, skip, gift, fameRate: () => per('~fame'), gemRate: () => per('~gems'), total: () => Object.values(rates()).reduce((a, b) => a + b, 0) });
}
