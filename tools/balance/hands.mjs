// What one's own hands are worth: from saves a normal player had on the way (curve.mjs writes them), the same town idle and with each toy that is there,
// by perfect hands and by slow ones. No income boost, nothing is bought. Per run `MIN` minutes for real.
//   node tools/balance/hands.mjs [dir=tools/balance/saves] [min=6] [only=fame11,fame15] [who=busy] [toys=pump,plates] [seeds=1]      SET='DINER.tip:1.2' before it: what if (lib/whatif.mjs)
import { fork } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, v ?? true]; })), MIN = +(A.min || 6);
if (A.one) {
  const { bootGame, src } = await import('../gameplay-check/lib/world.mjs'), { createLedger, fakeClock, seeded, HAND } = await import('./lib/ledger.mjs'), { createPlayer, DT } = await import('./lib/player.mjs');
  const clock = fakeClock(); seeded(A.seed || 1); const save = JSON.parse(readFileSync(A.save, 'utf8')); if (A.edit) { const [k, v] = A.edit.split(':'); if (+v) save.town.props[k] = +v; else delete save.town.props[k]; }
  if (A.toy === 'pump' || A.toy === 'pitstop') { save.town.props.tow = Math.min(2, save.town.props.tow || 0); delete save.town.rescue; }      // (the hired tow driver and the visitors' cars block each other for good: jam.mjs)
  if (process.env.SET) (await import('./lib/whatif.mjs')).apply(await src('config.js'), process.env.SET);
  if (A.town) save.income = { rate: +A.town, town: +A.town, t: 0, from: save.stats.cashWorked, lumps: 0, boost: 0 };      // (the saves come from a player who also sold classics)
  save.boosts = {}; save.cash = A.toy === 'project' ? (save.town.managers.length ? 400000 : 60000) : 0;      // (what somebody at that stage has put by)
  if (A.toy === 'project') save.town.project = null;
  const G = await bootGame(save, { env: true }), { C } = G, L = createLedger(G), me = await createPlayer(G, A.who); let acc = 0; const cars = [];
  G.events.on('project:bought', (e) => cars.push({ id: e.id, price: C.CLASSICS.find((c) => c.id === e.id).price })); G.events.on('classic:sold', (e) => { const c = cars.find((q) => q.id === e.id && !q.value); if (c) { c.value = e.value; c.t = clock.t; } }); G.ctx.player.teleport(0, 2.4); await (await import('./lib/light.mjs')).light();
  const step = (s) => G.step(s, DT, (dt) => { clock.t += dt; me.step(dt); if ((acc += dt) >= 1) { L.sweep(); L.tick(acc); acc = 0; if (me.block) me.block = null; } return false; });
  if (A.who !== 'idle' && A.toy !== 'garage') { step(1); for (let i = 0; i < 60 && !me.go(A.toy); i++) step(2); }
  step(60); const a = { ...L.sums }, f = G.state.town.fameXp, g = G.state.gems, b = { ...G.ctx.specials?.counts }; step(MIN * 60); L.sweep();
  const r = {}; for (const k in L.sums) { const v = (L.sums[k] - (a[k] || 0)) / MIN; if (v) r[k] = Math.round(v); }
  if (A.toy === 'project') { const sold = cars.filter((c) => c.value); r.project = sold.length ? Math.round(sold.reduce((x, c) => x + c.value - c.price, 0) / Math.max(...sold.map((c) => c.t)) * 60) : 0; me.log.push(sold.map((c) => `${c.id} ${Math.round((c.value - c.price) / 1000)}K`).join(' ')); }      // only cars that were sold count: bought and sold
  let hand = 0; for (const k of HAND) hand += r[k] || 0;
  process.send({ all: Object.values(r).reduce((x, y) => x + y, 0), hand, r, fame: (G.state.town.fameXp - f) / MIN, gems: (G.state.gems - g) / MIN, rescues: me.rescues || 0, classics: G.state.town.classics.length, special: { ...G.ctx.specials?.counts, was: b }, notes: me.log.slice(0, 3), helped: me.helped, level: G.S.fameLevel() }, () => process.exit(0));
} else {
  const dir = A.dir || fileURLToPath(new URL('./saves', import.meta.url)), files = readdirSync(dir).filter((f) => f.endsWith('.json') && (!A.only || A.only.split(',').includes(f.slice(0, -5)))).sort((a, b) => (a === 'garage.json' ? -1 : b === 'garage.json' ? 1 : a < b ? -1 : 1)), list = [], first = [], res = {}, t0 = Date.now(), seeds = +(A.seeds || 1);
  for (const f of files) {
    const s = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')), P = s.town.props, toys = ['garage', ...(P.tow && P.tow < 3 ? ['rescue'] : []), ...(P.vip ? ['club'] : []), ...(P.diner ? ['plates'] : []), ...(P.gas ? ['pump'] : []), ...(P.quickfit ? ['pitstop'] : []), ...(P.junkyard && s.unlocked.length >= 13 ? ['project'] : [])].filter((k) => !A.toys || A.toys.split(',').includes(k));
    for (let i = 1; i <= seeds; i++) { first.push([f, 'idle', 'none', i]); for (const w of A.who ? A.who.split(',') : ['busy', 'normal']) for (const k of toys) list.push([f, w, k, i]); }
  }
  const work = async (list) => { for (let j = list.shift(); j; j = list.shift()) await new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['one', `save=${dir}/${j[0]}`, `who=${j[1]}`, `toy=${j[2]}`, `seed=${j[3]}`, `min=${j[2] === 'project' ? MIN * 2 : MIN}`, ...(j[1] === 'idle' ? [] : [`town=${Math.round(avg(res[`${j[0]} idle none`], 'all'))}`])], { execArgv: ['--no-warnings'], silent: true }); let e = ''; p.stderr.on('data', (d) => { e += d; }); p.on('message', (m) => (res[j.slice(0, 3).join(' ')] ||= []).push(m)); p.on('exit', (c) => { if (c) console.log(j.join(' '), 'FAILED', e.slice(0, 300)); done(); }); }); };
  const avg = (l, k) => l.reduce((a, b) => a + b[k], 0) / l.length, all = (l) => Promise.all(Array.from({ length: +process.env.WORKERS || 3 }, () => work(l)));
  await all(first); await all(list);
  const usd = (n) => (Math.abs(n) >= 1e4 ? Math.round(n / 1e3) + 'K' : Math.abs(n) >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : Math.round(n));
  console.log('stage     fame  who     toy        $/min   by staff    by hand   = x idle   fame/min  gems/min');      // by hand: the toy\'s own money and what its place earns more than by staff (steadier than the whole sum)
  const OWN = { club: ['club'], garage: ['garage', 'special', 'turn'], rescue: ['garage', 'special', 'turn', 'rescue'] }, src = (l, k) => l.reduce((a, q) => a + (q.r[k] || 0), 0) / l.length;
  for (const f of files) { const I = res[`${f} idle none`], base = avg(I, 'all'); for (const k in res) { if (!k.startsWith(f + ' ')) continue; const [, w, toy] = k.split(' '), r = res[k], g = toy === 'none' ? 0 : OWN[toy] ? OWN[toy].reduce((a, k) => a + src(r, k) - src(I, k), 0) : src(r, toy); console.log(`${f.slice(0, -5).padEnd(9)} ${String(r[0].level).padStart(3)}  ${w.padEnd(7)} ${toy.padEnd(9)} ${String(usd(avg(r, 'all'))).padStart(6)}   ${String(usd(base)).padStart(6)}   ${String(usd(g)).padStart(8)}   ${(1 + g / base).toFixed(2).padStart(7)}   ${avg(r, 'fame').toFixed(1).padStart(8)}   ${avg(r, 'gems').toFixed(2).padStart(6)}   ${r.map((q) => (q.rescues ? `${q.rescues} rescues ` : '') + (toy === 'garage' ? `special won ${q.special.won} of ${q.special.offers} ` : '') + (toy === 'project' ? `project ${q.r.project || 0} ` : '') + q.notes.join('/')).join('|').slice(0, 110)}`); } }
  if (A.json) (await import('node:fs')).writeFileSync(A.json, JSON.stringify(res));
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
