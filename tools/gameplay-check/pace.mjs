// From "garage complete" to the ferry: worked out from the income and fame a minute that project-income.mjs measured at each stage, not played.
// The ferry asks for every place, fame 20 and its price. An active player also buys the upgrades on the way (levels like the stages have).
import { src } from './lib/world.mjs';

export async function pace(rows) {
  const C = await src('config.js');
  const F = C.PROPERTIES.ferry.levels[0], xpOf = (L) => { let x = 0; for (let i = 0; i < L; i++) x += Math.round(C.FAME.base * (i + 1) ** C.FAME.exp); return x; };
  const levels = (U, to, from = 0) => Object.values(U).reduce((a, u) => { for (let l = from; l < Math.min(u.max, to); l++) a += u.base * u.growth ** l; return a; }, 0);
  const chain = [...C.PAINT_UNLOCKS, ...C.VIP_UNLOCKS].reduce((a, u) => a + u.price, 0), more = levels(C.UPGRADES, 9, 4) + levels(C.PRO_UPGRADES, 5) + chain;
  const stages = [...new Map(rows.map((r) => [r.fame, rows.filter((q) => q.fame === r.fame)])).entries()].sort((a, b) => a[0] - b[0]).map(([fame, l]) => ({ fame, ...Object.fromEntries(['base', 'xp', 'both', 'xpAll'].map((k) => [k, l.reduce((a, r) => a + r[k], 0) / l.length])) }));
  const at = (k, f) => { if (f <= stages[0].fame) return stages[0][k]; for (let i = 1; i < stages.length; i++) if (f <= stages[i].fame) { const a = stages[i - 1], b = stages[i]; return a[k] + (b[k] - a[k]) * (f - a.fame) / (b.fame - a.fame); } return stages[stages.length - 1][k]; };
  const places = (skip) => Object.entries(C.PROPERTIES).filter(([id, p]) => !p.requiresAll && !skip.includes(id)).reduce((a, [, p]) => a + p.levels[0].price, 0);
  const run = (share, skip) => {                              // share: how much of the time (from fame 6 on) goes into projects
    const need = places(skip) + more + F.price; let t = 0, xp = xpOf(2), earned = 0, tFame = 0, tCash = 0, L = 2;
    while ((!tFame || !tCash) && t < 6000) {
      while (L < C.FAME.maxLevel && xp >= xpOf(L + 1)) L++;
      const f = Math.min(C.FAME.maxLevel, L), k = f >= C.PROPERTIES.junkyard.levels[0].fame ? share : 0;
      xp += at('xp', f) * (1 - k) + at('xpAll', f) * k; earned += at('base', f) * (1 - k) + at('both', f) * k; t++;
      if (!tFame && L >= F.fame) tFame = t; if (!tCash && earned >= need) tCash = t;
    }
    return { t: Math.max(tFame, tCash), tFame, tCash, need };
  };
  const h = (m) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
  console.log('\nfrom "garage complete" to the ferry (worked out, active player)');
  for (const [name, share, skip] of [['before: without yard and showroom', 0, ['junkyard', 'showroom']], ['now, but never touching a project', 0, []], ['now, a third of the time on projects', 1 / 3, []], ['now, one project after the other', 1, []]]) {
    const r = run(share, skip); console.log(`  ${name.padEnd(38)} ${h(r.t)}   (fame ${F.fame} after ${h(r.tFame)}, $${(r.need / 1e6).toFixed(1)}M after ${h(r.tCash)})`);
  }
}
