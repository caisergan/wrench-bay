// What each place and each piece of it brings by staff alone, measured in saves a normal player had when they could buy it, and when it has paid for itself.
// The same save is played twice (without / with the piece, player idle, no boost) and only the sources it can touch are compared. About a minute.
//   node tools/balance/places.mjs [dir=tools/balance/saves] [min=8] [seeds=1] [only=club|spray|wash ...]     small pieces need seeds=4: a few limousines more or less hide them
import { fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const A = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.split('='); return [k, v ?? true]; })), MIN = +(A.min || 8), SEEDS = +(A.seeds || 1);
if (A.one) {
  const { bootGame } = await import('../gameplay-check/lib/world.mjs'), { createLedger, fakeClock, seeded } = await import('./lib/ledger.mjs'), { createPlayer, DT } = await import('./lib/player.mjs');
  const clock = fakeClock(), save = JSON.parse(readFileSync(A.save, 'utf8')), E = JSON.parse(A.edit); seeded(A.seed || 1);
  for (const k in E.props || {}) if (E.props[k]) save.town.props[k] = E.props[k]; else delete save.town.props[k];
  if (E.drop) save.town.unlocked = save.town.unlocked.filter((u) => !u.startsWith(E.drop) && !(E.drop === 'paint' && !u.startsWith('vip'))); if (E.add) save.town.unlocked.push(...E.add);
  save.boosts = {}; save.cash = 0; const G = await bootGame(save, { env: true }), L = createLedger(G), me = await createPlayer(G, 'idle'); let acc = 0; G.ctx.player.teleport(0, 2.4); await (await import('./lib/light.mjs')).light();
  const step = (s) => G.step(s, DT, (dt) => { clock.t += dt; me.step(dt); if ((acc += dt) >= 1) { L.sweep(); L.tick(acc); acc = 0; } return false; });
  step(90); const a = { ...L.sums }, f = G.state.town.fameXp, g = G.state.gems; step(MIN * 60); L.sweep(); const r = {}; for (const k in L.sums) r[k] = (L.sums[k] - (a[k] || 0)) / MIN;
  process.send({ r, fame: (G.state.town.fameXp - f) / MIN, gems: (G.state.gems - g) / MIN, all: Object.values(r).reduce((x, y) => x + y, 0) }, () => process.exit(0));
} else {
  const { src } = await import('../gameplay-check/lib/world.mjs'), C = await src('config.js'), dir = A.dir || fileURLToPath(new URL('./saves', import.meta.url)), t0 = Date.now(), usd = (n) => (Math.abs(n) >= 1e4 ? '$' + Math.round(n / 1e3) + 'K' : Math.abs(n) >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n));
  const P = (id, l) => C.PROPERTIES[id].levels[l - 1].price, chain = (list, to) => list.slice(0, to).map((u) => u.id), sum = (list, a, b) => list.slice(a, b).reduce((q, u) => q + u.price, 0), PU = C.PAINT_UNLOCKS, VU = C.VIP_UNLOCKS, at = (list, id) => list.findIndex((u) => u.id === id) + 1;
  // place, piece, price, save, sources, without, with
  const L = [];
  const lv = (id, l, save, src) => L.push([C.PROPERTIES[id].name, `level ${l}`, P(id, l), save, src, { props: { [id]: l - 1 } }, { props: { [id]: l } }]);
  lv('wash', 1, 'garage', ['wash']); lv('wash', 2, 'fame07', ['wash']); lv('wash', 3, 'fame11', ['wash']); lv('lounge', 1, 'garage', ['lounge', 'garage']); lv('lounge', 2, 'fame07', ['lounge']); lv('tow', 3, 'fame13', ['rescue']);
  const p1 = at(PU, 'preptech'), p2 = at(PU, 'painter1');
  L.push(['Spray Bay', 'place to prep tech', P('paint', 1) + sum(PU, 0, p1), 'fame07', ['paint'], { props: { paint: 0 } }, { props: { paint: 1 }, drop: 'paint', add: chain(PU, p1) }], ['', 'lamps, painter 2', sum(PU, p1, p2), 'fame07', ['paint'], { drop: 'paint', add: chain(PU, p1) }, { drop: 'paint', add: chain(PU, p2) }], ['', 'gold, purple, stripes', sum(PU, p2, 99), 'fame09', ['paint'], { drop: 'paint', add: chain(PU, p2) }, { drop: 'paint', add: chain(PU, 99) }]);
  const h = at(VU, 'vip_host'), w = at(VU, 'vip_paparazzi'), b = at(VU, 'vip_bay1'); let last = null;
  for (const [name, from, to] of [['place, bar, tech, host', -1, h], ['paparazzi wall', h, w], ['second lift', w, b], ['detailer', b, 99]]) { L.push([last ? '' : 'Platinum Club', name, (from < 0 ? P('vip', 1) : 0) + sum(VU, Math.max(0, from), to), 'fame11', ['club'], from < 0 ? { props: { vip: 0 }, drop: 'vip' } : { props: { vip: 1 }, drop: 'vip', add: chain(VU, from) }, { props: { vip: 1 }, drop: 'vip', add: chain(VU, to) }]); last = name; }
  const rows = L.filter((r) => !A.only || r[0].toLowerCase().includes(A.only) || (r[0] === '' && r[4][0] === { club: 'club', spray: 'paint' }[A.only])), runs = new Map(); for (const r of rows) for (const e of [r[5], r[6]]) for (let i = 1; i <= SEEDS; i++) runs.set(r[3] + JSON.stringify(e) + i, [r[3], JSON.stringify(e), i, r[3] + JSON.stringify(e)]);
  const jobs = [...runs.entries()], res = {}; const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await new Promise((done) => { const p = fork(fileURLToPath(import.meta.url), ['one', `save=${dir}/${j[1][0]}.json`, `edit=${j[1][1]}`, `min=${MIN}`, `seed=${j[1][2]}`], { execArgv: ['--no-warnings'], silent: true }); let e = ''; p.stderr.on('data', (d) => { e += d; }); let got = false; p.on('message', (m) => { got = true; const q = res[j[1][3]] ||= { r: {}, fame: 0, gems: 0 }; for (const k in m.r) q.r[k] = (q.r[k] || 0) + m.r[k] / SEEDS; q.fame += m.fame / SEEDS; q.gems += m.gems / SEEDS; }); p.on('exit', (c) => { if (c || !got) console.log(j[1].join(' '), 'FAILED', e.slice(0, 300)); done(); }); }); };
  await Promise.all(Array.from({ length: +process.env.WORKERS || 3 }, work));
  console.log('| Place | Piece | Price | Save | Brings a minute by staff | Pays itself back | Fame, gems a minute more |\n|---|---|---|---|---|---|---|');
  for (const r of rows) { const a = res[r[3] + JSON.stringify(r[5])], q = res[r[3] + JSON.stringify(r[6])]; if (!a || !q) continue; const d = r[4].reduce((x, k) => x + (q.r[k] || 0) - (a.r[k] || 0), 0); console.log(`| ${r[0]} | ${r[1]} | ${usd(r[2])} | ${r[3]} | ${usd(d)} | ${d > 0 ? Math.round(r[2] / d) + ' min' : '-'} | ${(q.fame - a.fame).toFixed(1)}, ${(q.gems - a.gems).toFixed(2)} |`); }
  if (!A.only) for (const id of ['diner', 'gas', 'quickfit']) { const B = C.BUSINESS[id].income; C.PROPERTIES[id].levels.forEach((l, i) => { const d = (B[i] - (B[i - 1] || 0)) * (1 + C.FAME.pricePerLevel * l.fame); console.log(`| ${i ? '' : C.PROPERTIES[id].name} | level ${i + 1} | ${usd(l.price)} | fame ${l.fame} | ${usd(d)} | ${Math.round(l.price / d)} min | |`); }); }
  console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
