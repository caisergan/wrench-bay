// Plays a place of the real game in Node with the real sound code (lib/node-game.mjs) and says what was heard: how many sounds a minute, which were
// cut off or dropped, what ran at once, which names are missing. No browser, no noise, a minute of play in a second or two.
//   node tools/sound/play.mjs garage 120          scenes: garage drive rough star turns rod (400) club (170: a car with three stars, then one with a bump)
//                                                 diner (full terrace, plates by hand); pit pumps fishing trial cat: not in the game yet, from lib/plays.mjs
//   node tools/sound/play.mjs garage 60 --seed 2   another minute (run two side by side instead of a long one)
//   node tools/sound/play.mjs drive 60 --out /tmp/drive.json     also writes the log, for docs/sound-overhaul/mixdown.html
import { writeFileSync } from 'node:fs';
import { boot } from './lib/node-game.mjs';
import { PLAYS, createPlay } from './lib/plays.mjs';

const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; }, out = opt('--out'), seed0 = +(opt('--seed') || 1), [scene = 'garage', sec = '60'] = args, SEC = +sec;
if (!['garage', 'drive', 'rough', 'star', 'turns', 'rod', 'club', 'diner', ...Object.keys(PLAYS)].includes(scene) || !(SEC > 0)) { console.error('no such scene: ' + scene); process.exit(1); }
let seed = 20261224 + seed0; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
console.warn = () => {}; const errors = []; console.error = (...a) => errors.push(a.map((x) => x?.stack || String(x)).join(' ').slice(0, 300));

const special = { drive: ['drive', { course: 'east' }, 'smooth'], rough: ['drive', { course: 'west' }, 'rough'], star: ['star', {}, 'smooth'] }[scene];
const { presetSave } = await import('../gameplay-check/lib/world.mjs');
let save = scene === 'garage' ? 'max' : 'town';
if (scene === 'rod') { save = await presetSave('late'); Object.assign(save.town, { props: { wash: save.town.props.wash, lounge: save.town.props.lounge, junkyard: 1, tow: 2, paint: 1, showroom: 1 }, classics: [], project: null, show: null, vehicles: {}, yard: { stands: [{ id: 'hotrod', hex: 0x7fa6a8 }, null, null], t: 300 } }); save.cash = 5e6; }
const listed = PLAYS[scene]; if (scene === 'diner' || listed) { save = await presetSave('town'); Object.assign(save.town.props, { diner: 5, gas: 3, quickfit: 3 }); }
const club = scene === 'club' ? await import('../gameplay-check/lib/club-bot.mjs') : null; if (club) save = await club.clubSave(presetSave);
const G = await boot(save, { env: !!special }), { stageSave } = await import('../gameplay-check/checks/specials.mjs'), { createBot } = await import('../gameplay-check/lib/bot.mjs');
const { src } = await import('../gameplay-check/lib/world.mjs'), C = await src('config.js'); if (special) { C.SPECIALS.first = 1e9; C.SPECIALS.every = [1e9, 1e9]; }
const bot = createBot(G, { work: !special, specials: true, turn: scene === 'turns' ? 0.8 : 0.5 }), now = () => G.sound.ctx.currentTime, S = G.sound;
let from = 0;
if (special) {
  G.step(40, 1 / 30); G.ctx.player.teleport(0, 2.4); Object.assign(bot.opts, { drv: special[2], work: false }); G.game.special(special[0], special[1]); G.step(60, 1 / 45, (dt) => { bot.step(dt); return ['drive', 'star'].includes(G.ctx.specials.current?.car.special) && G.ctx.player.mode === 'driving'; });
  const hello = S.log.findLast((e) => e.k === 'play' && e.name === (special[0] === 'star' ? 'star-arrives' : 'offer')); from = Math.max(now() - 9, (hello?.t ?? now()) - 0.4);
} else {
  if (scene === 'turns') { const s = await stageSave('garage'); for (const k in s.upgrades) s.upgrades[k] = 1; for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.game.rebuild(); }
  if (scene === 'diner') { const { createDinerBot } = await import('../gameplay-check/lib/diner-bot.mjs'), d = await createDinerBot(G); await 0; bot.step = d.step; G.ctx.player.teleport(-1.6, -25.4); }
  if (listed) { const p = { quickfit: [53.4, 6.6], gas: [-52.6, 4.6], quay: [6, 15.6], street: [2, 12.4], yard: [5, 9.6] }[listed.place]; G.ctx.player.teleport(p[0], p[1]); bot.step = () => { G.stick.x = G.stick.z = G.stick.mag = 0; }; }
  if (scene !== 'rod' && !club) G.step(30, 1 / 45, (dt) => bot.step(dt));
}
from ||= now(); const s0 = { ...S.player.stats };
if (scene === 'rod') {
  // the real way of the Flame Rod: bought as a wreck, repaired, painted (without paint it never burns), polished, shown, sold, driven out of town. Runs until that is over, at most SEC
  const { createProjectBot } = await import('../gameplay-check/lib/project-bot.mjs'), P = () => G.ctx.project, pb = createProjectBot(G, createBot(G), { sell: false }); pb.want = 'hotrod'; let done = 0, sold = 0;
  G.events.on('classic:sold', () => { sold = now(); });
  G.step(SEC, 1 / 45, (dt) => {
    if (!done) { if (!pb.step(dt)) G.stick.mag = 0; if (G.ctx.showroom?.cars.length) { done = now(); const s = G.ctx.showroom.slots[0]; G.ctx.player.teleport(s.x, s.z + 3); } return false; }
    G.stick.mag = 0; return sold > 0 && now() - sold > 25;
  });
  console.log(`on the turntable after ${(done - from).toFixed(0)} s, sold after ${(sold - from).toFixed(0)} s`);
  for (const e of S.log) if (e.k === 'play' && /^(flame|classic)/.test(e.name)) (S.fire ||= []).push(`${(e.t - from).toFixed(1)} ${e.name}${e.x?.moving ? ' moving' : ''} ${e.vol.toFixed(2)} ${e.bus}`); console.log((S.fire || []).join(', ').slice(0, 2500));
  console.log('its engine: ' + S.log.filter((e) => e.k === 'engine' && /^hotrod/.test(e.o.key)).map((e) => { const z = S.log.find((q) => q.k === 'stop' && q.n === e.n); return `${(e.t - from).toFixed(1)}-${z ? (z.t - from).toFixed(1) : '...'} ${e.o.key}`; }).join(', '));
} else if (club) {
  const f = () => G.ctx.facilities.vip, cb = club.createClubBot(G); for (const q of G.ctx.facilityList) q.cars.paused = true; let gone = 0;
  for (const bump of [false, true]) { cb.opts.bump = bump; cb.bumped = null; const n0 = now(), car = f().cars.spawn({ jobs: 3 }, true); G.ctx.player.teleport(38.4, 1.6); G.step(SEC / 2, 1 / 45, (dt) => { cb.step(dt); return now() - n0 > 5 && (car.mode === 'gone' || !G.ctx.allCars.includes(car)); }); gone = now(); console.log(`${bump ? 'bumped' : 'careful'}: ${JSON.stringify(car.stars)}, ${(gone - n0).toFixed(0)} s`); }
} else if (special) { const end = { t: null }; G.step(SEC, 1 / 45, (dt) => { bot.step(dt); if (!G.ctx.specials.current) end.t ??= now(); }); if (end.t) console.log(`the job was over after ${(end.t - from).toFixed(0)} s`); }
else if (listed) {
  // visitors' cars come and go meanwhile, as they will
  const play = createPlay(G, scene), cars = await src('models/index.js'); let next = 0, seen = 0; G.step(SEC, 1 / 45, (dt) => { bot.step(dt); play(now() - from); if (listed.street && (next -= dt) <= 0) { next = 7; const z = G.C.TOWN.roads.harbor.lanes[seen % 2], type = ['compact', 'van', 'sedan', 'bus'][seen++ % 4]; G.ctx.traffic.drive({ look: { ...cars.randomCarLook({ vip: false }), type }, legs: [{ pts: [{ x: G.ctx.player.pos.x - 27, z }, { x: 72, z }], out: true }] }); } if (listed.visit && (next -= dt) <= 0) { next = 14; if (G.ctx.traffic.visit(listed.visit, { onStop: (c) => { c.leaveT = 6; } })) seen++; } for (const c of G.ctx.traffic.cars) if (c.stopped && c.leaveT !== undefined && (c.leaveT -= dt) <= 0) { c.leaveT = undefined; c.go(); } });
  if (seen) console.log(`${seen} cars ${listed.visit ? 'came to the place' : 'passed in the street'}`);
} else G.step(SEC, 1 / 45, (dt) => bot.step(dt));

const log = S.log, to = now(), T = (to - from) / 60, plays = log.filter((e) => e.k === 'play' && e.t >= from), per = {}, n = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / T).toFixed(1)}`).join(', '), st = S.player.stats;
for (const e of plays) per[e.name] = (per[e.name] || 0) + 1;
console.log(`${scene}, ${(T * 60).toFixed(0)} s. A minute: ${n(per)}`);
const cut = {}; for (const e of log) if (e.k === 'cut' && e.t >= from) { cut[e.name] = (cut[e.name] || 0) + 1; }
console.log(`at once: ${st.most} at most; a minute: ${((st.stolen - s0.stolen) / T).toFixed(1)} cut off${Object.keys(cut).length ? ` (${n(cut)})` : ''}, ${((st.dropped - s0.dropped) / T).toFixed(1)} not played`);
const early = log.filter((e) => e.k === 'cut' && e.t >= from), lost = {}; for (const e of log) if (e.k === 'drop' && e.t >= from) lost[e.name] = (lost[e.name] || 0) + 1;
if (early.length) console.log(`cut with more than a third still to come: ${(early.filter((e) => e.left > e.of / 3).length / T).toFixed(1)} a minute`); if (Object.keys(lost).length) console.log('not played: ' + n(lost));
const missing = [...new Set(log.filter((e) => e.k === 'missing').map((e) => e.name))]; if (missing.length) console.log('PROBLEM nothing plays for: ' + missing.join(', ')); if (errors.length) console.log('PROBLEM errors: ' + errors.slice(0, 3).join(' | '));
const runs = {}; for (const e of log) if ((e.k === 'loop' || e.k === 'engine') && e.t >= from) { const z = log.find((q) => q.k === 'stop' && q.n === e.n && q.t >= e.t); (runs[e.o.key && /^(pump|reel|cat|car-by|terrace)/.test(e.o.key) ? e.o.key : e.id] ||= []).push((z ? z.t : to) - e.t); }
if (scene !== 'garage') console.log('loops, seconds each: ' + Object.entries(runs).map(([k, l]) => `${k} ${l.slice(0, 8).map((s) => s.toFixed(1)).join(' ')}${l.length > 8 ? ' ...' : ''}`).join(', '));
const dbg = { loops: [...S.player.loops].map((h) => h.id || 'engine_' + h.kind) }; console.log('running at the end: ' + (dbg.loops.join(' ') || 'nothing'));
if (scene !== 'garage' && scene !== 'rod') console.log(plays.filter((e) => !/^(step|coin|wrench|pay|drop|lift|wash|honk|engine|voice|fix|pickup|cash)$/.test(e.name)).map((e) => `${(e.t - from).toFixed(1)} ${e.name}${e.x?.gate !== undefined ? ' ' + e.x.gate : ''}${e.x?.row ? ' ' + e.x.row : ''}${e.x?.n ? ' ' + e.x.n : ''}${e.x?.moving ? ' moving' : ''}`).join(', ').slice(0, 3000));
if (out) writeFileSync(out, JSON.stringify({ scene, log, from, to, state: { stats: st }, dbg, ft: [16.7], bot: { why: 'node' }, audit: [] }));
process.exit(missing.length || errors.length ? 1 : 0);
