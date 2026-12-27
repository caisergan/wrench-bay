// What people do beside the work: fish off the pier, drive a lap, find a golden wrench. The time it takes and how well it goes are measured
// (tools/balance/toys.mjs, checks fish and trialRules), what it pays is the game's own: catchPay, pickCatch, TRIAL.prize, TOWN.wrenchGems.
import { src } from '../../gameplay-check/lib/world.mjs';

/** every: minutes between two pastimes. catches: seconds for one that is landed (missed ones included) and how many at a time. laps: seconds for three with the way there. medal: chance of gold, silver, bronze. */
export const WHO = {
  busy: { every: 14, fish: { s: 20, n: 8 }, laps: 110, medal: [0.6, 0.35, 0.05], wrench: 20 },
  normal: { every: 18, fish: { s: 27, n: 6 }, laps: 125, medal: [0.1, 0.4, 0.4], wrench: 35 },
  idle: { every: 1e9 },
};
export async function createPastimes(G, L, who, on) {
  const { pickCatch, catchPay } = await src('game/fishing.js'), { townIncome } = await src('core/missions.js'), R = { pickCatch, catchPay, townIncome };
  const { state, C, S } = G, W = WHO[who], T = C.TRIAL, F = C.FISHING, done = { fish: 0, catches: 0, laps: 0, wrench: 0 }; let last = null, turn = 0, paidH = -1, paid = 0;
  const fish = () => ({ time: W.fish.s * W.fish.n + 25, end() {
    let cash = 0, gems = 0; const s = state.fish;
    for (let i = 0; i < W.fish.n; i++) { const id = R.pickCatch(s); cash += R.catchPay(id); s.n++; s.dry = id === 'goldfish' ? 0 : s.dry + 1; s.best[id] ||= 20; if (id === 'bottle') gems += F.gems.bottle; }
    if (!s.cap && Object.keys(F.kinds).every((k) => s.best[k])) { s.cap = true; gems += F.gems.all; } done.fish++; done.catches += W.fish.n; L.gift('fishing', { cash, gems });
  } });
  // the prize comes once a day: whoever plays an hour a day has a new day every hour of this curve
  const laps = (t) => ({ time: W.laps, end() {
    const h = Math.floor(t / 3600); if (h !== paidH) { paidH = h; paid = 0; } let r = Math.random(), n = 0; for (let i = 0; i < 3; i++) if ((r -= W.medal[i]) < 0) { n = 3 - i; break; }
    done.laps += 3; if (n <= paid) return; const min = T.prize.minutes[n - 1] - (paid ? T.prize.minutes[paid - 1] : 0); paid = n; L.gift('laps', { cash: Math.round(Math.max(T.prize.least, R.townIncome() * min)), gems: n === 3 ? T.prize.gems : 0 });
  } });
  const wrench = () => ({ time: W.wrench, end() {
    const w = C.TOWN.wrenches.find((q) => !state.town.wrenches.includes(q.id) && S.districtOpen(q.d)); if (!w) return; state.town.wrenches.push(w.id); done.wrench++; const all = state.town.wrenches.length >= C.TOWN.wrenches.length;
    L.gift('wrenches', { gems: C.TOWN.wrenchGems + (all ? C.TOWN.wrenchSetGems : 0), fame: C.FAME.xp.wrench });
  } });
  return { done, next(t) {
    if (!on || !S.townOpen()) return null; last ??= t; if (t - last < W.every * 60) return null; last = t; const k = turn++ % 3;      // in turn; a wrench is found on the way to either
    const a = k === 0 ? fish() : k === 1 ? laps(t) : fish(), w = wrench(); return { time: a.time + w.time, end() { a.end(); w.end(); } };
  } };
}
