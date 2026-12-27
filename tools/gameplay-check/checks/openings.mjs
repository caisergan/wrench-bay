// Nothing stops when a building opens: it is made while its site stands (town.js), the yard's wrecks come one a frame (yard.js). And what a special job pays (specials.js).
import { bootGame, src } from '../lib/world.mjs';
import { stageSave } from './specials.mjs';

export async function openings(t) {
  const save = await stageSave('town'); delete save.town.props.junkyard; const G = await bootGame(save), rec = () => G.ctx.town.prop('junkyard'); G.step(2); G.S.addCash(1e7); G.game.giveFame(20); G.step(1); G.engine.camTarget.set(-34, 0, -33); G.game.buy('junkyard');      // (he looks at it: where nobody looks the wrecks take their time)
  let ready = null; G.step(20, 1 / 30, () => { ready = rec().site?.ready || ready; return !rec().site; }); t.ok('the building is made while its site stands', !!ready && rec().building === ready, `site ${!!rec().site}`);
  t.ok('the first wrecks are chosen by then', G.state.town.yard.stands.filter(Boolean).length === 3); let most = 0, had = G.ctx.yard.stands.filter((s) => s.id).length; const seen = [had];
  G.step(1, 1 / 30, () => { const n = G.ctx.yard.stands.filter((s) => s.id).length; most = Math.max(most, n - had); had = n; seen.push(n); return false; }); t.ok('the yard fills one stand a frame', had === 3 && most <= 1, seen.slice(0, 6).join(' '));
  G.S.save(); const again = JSON.parse(JSON.stringify(G.state)); const ids = again.town.yard.stands.map((s) => s.id).join(); G.game.rebuild(); G.engine.camTarget.set(0, 0, 0); G.step(3); t.ok('after a load the same three stand there, looked at or not', G.ctx.yard.stands.map((s) => s.id).join() === ids && G.ctx.yard.stands.every((s) => s.pad), ids);
}

/** Special jobs: never less than by average cars, about two minutes of a big town, the kinds in their order, and no pay that feeds itself. */
export async function specialPay(t) {
  const G = await bootGame(await stageSave('late')), { rewardFor } = await src('game/specials.js'), M = await src('core/missions.js'), X = G.C.SPECIALS, kinds = { star: G.C.STAR.mult.map((m) => m * 3), express: X.express.mult, drive: G.C.DRIVE.mult, mystery: X.mystery.mult }, inc = G.state.income;
  const pay = (town) => { inc.town = town; return Object.values(kinds).map(rewardFor); }, car = G.S.averagePayout(), small = pay(1000), big = pay(90000);
  t.ok('a small town: by average cars, as ever', small.every((p, i) => Math.abs(p / (car * Object.values(kinds)[i][1]) - 1) < 0.06), small.join(' ')); t.ok('a big town: one and a half to three minutes of it', big.every((p) => p > 90000 * 1.4 && p < 90000 * 3), big.join(' '));
  t.ok('star, express, test drive, mystery, in this order', [small, big].every((l) => l.every((p, i) => !i || l[i - 1] > p))); t.ok('a round sum', big.every((p) => p % 1000 === 0));
  inc.town = 60000; inc.t = 0; inc.lumps = 0; inc.from = G.state.stats.cashWorked; for (let m = 0; m < 30; m++) { G.state.stats.cashWorked += 60000 + 150000; M.countLump(150000); M.trackIncome(60); } t.ok('special jobs and sold classics do not raise their own yardstick', Math.abs(inc.town / 60000 - 1) < 0.02, Math.round(inc.town));
  G.state.boosts.incomeUntil = Date.now() + 1e9; for (let m = 0; m < 30; m++) { G.state.stats.cashWorked += 120000; M.trackIncome(60); } t.ok('nor does the boost', Math.abs(inc.town / 60000 - 1) < 0.02, Math.round(inc.town));
}
