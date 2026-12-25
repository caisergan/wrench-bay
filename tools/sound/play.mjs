// Plays a place of the real game in Node with the real sound code (lib/node-game.mjs) and says what was heard: how many sounds a minute, which were
// cut off or dropped, what ran at once, which names are missing. No browser, no noise, a minute of play in a second or two.
//   node tools/sound/play.mjs garage 120          scenes: garage drive rough star turns rod
//   node tools/sound/play.mjs garage 60 --seed 2   another minute (run two side by side instead of a long one)
//   node tools/sound/play.mjs drive 60 --out /tmp/drive.json     also writes the log, for docs/sound-overhaul/mixdown.html
import { writeFileSync } from 'node:fs';
import { boot } from './lib/node-game.mjs';

const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; }, out = opt('--out'), seed0 = +(opt('--seed') || 1), [scene = 'garage', sec = '60'] = args, SEC = +sec;
if (!['garage', 'drive', 'rough', 'star', 'turns', 'rod'].includes(scene) || !(SEC > 0)) { console.error('no such scene: ' + scene); process.exit(1); }
let seed = 20261224 + seed0; Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
console.warn = () => {}; const errors = []; console.error = (...a) => errors.push(a.map((x) => x?.stack || String(x)).join(' ').slice(0, 300));

const special = { drive: ['drive', { course: 'east' }, 'smooth'], rough: ['drive', { course: 'west' }, 'rough'], star: ['star', {}, 'smooth'] }[scene];
const G = await boot(scene === 'garage' ? 'max' : scene === 'rod' ? 'late' : 'town', { env: !!special }), { stageSave } = await import('../gameplay-check/checks/specials.mjs'), { createBot } = await import('../gameplay-check/lib/bot.mjs');
const { src } = await import('../gameplay-check/lib/world.mjs'), C = await src('config.js'); if (special) { C.SPECIALS.first = 1e9; C.SPECIALS.every = [1e9, 1e9]; }
const bot = createBot(G, { work: !special, specials: true, turn: scene === 'turns' ? 0.8 : 0.5 }), now = () => G.sound.ctx.currentTime, S = G.sound;
let from = 0;
if (special) {
  G.step(40, 1 / 30); G.ctx.player.teleport(0, 2.4); Object.assign(bot.opts, { drv: special[2], work: false }); G.game.special(special[0], special[1]); G.step(60, 1 / 45, (dt) => { bot.step(dt); return ['drive', 'star'].includes(G.ctx.specials.current?.car.special) && G.ctx.player.mode === 'driving'; });
  const hello = S.log.findLast((e) => e.k === 'play' && e.name === (special[0] === 'star' ? 'star-arrives' : 'offer')); from = Math.max(now() - 9, (hello?.t ?? now()) - 0.4);
} else {
  if (scene === 'turns') { const s = await stageSave('garage'); for (const k in s.upgrades) s.upgrades[k] = 1; for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(s)); G.S.load(); G.game.rebuild(); }
  G.step(30, 1 / 45, (dt) => bot.step(dt));
}
from ||= now(); const s0 = { ...S.player.stats };
if (scene === 'rod') {
  const { createCar } = await src('models/cars.js').catch(() => src('models/index.js')); const ctx = G.ctx, model = createCar({ type: 'hotrod', color: 0xd8342a }), car = { id: 'hotrod', pos: { x: ctx.player.pos.x + 2, z: ctx.player.pos.z + 3 }, mode: 'parked', speed: 0, model, classic: { id: 'hotrod' }, update() {}, dispose() {}, capsule: { ax: 99, az: 99, bx: 99, bz: 99, r: 0.1 } }; car.capsule.owner = car;
  ctx.vehicles.list.push(car); let t = 0; model.setDriver?.(null);
  G.step(SEC, 1 / 60, (dt) => { const was = t; t += dt; if (was < 1 && t >= 1) { model.rev(); ctx.sfxAt('flame-rev', car.pos); } const v = t < 6 ? 0 : t < 8 ? (t - 6) * 4.5 : t < 9 ? 9 : t < 9.6 ? 9 - (t - 9) * 13 : 1.2; if (t > 6) car.mode = 'driven'; car.speed = v; model.update(dt, v); });
} else if (special) { const end = { t: null }; G.step(SEC, 1 / 45, (dt) => { bot.step(dt); if (!G.ctx.specials.current) end.t ??= now(); }); if (end.t) console.log(`the job was over after ${(end.t - from).toFixed(0)} s`); }
else G.step(SEC, 1 / 45, (dt) => bot.step(dt));

const log = S.log, to = now(), T = (to - from) / 60, plays = log.filter((e) => e.k === 'play' && e.t >= from), per = {}, n = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / T).toFixed(1)}`).join(', '), st = S.player.stats;
for (const e of plays) per[e.name] = (per[e.name] || 0) + 1;
console.log(`${scene}, ${(T * 60).toFixed(0)} s. A minute: ${n(per)}`);
const cut = {}; for (const e of log) if (e.k === 'cut' && e.t >= from) { cut[e.name] = (cut[e.name] || 0) + 1; }
console.log(`at once: ${st.most} at most; a minute: ${((st.stolen - s0.stolen) / T).toFixed(1)} cut off${Object.keys(cut).length ? ` (${n(cut)})` : ''}, ${((st.dropped - s0.dropped) / T).toFixed(1)} not played`);
const early = log.filter((e) => e.k === 'cut' && e.t >= from), lost = {}; for (const e of log) if (e.k === 'drop' && e.t >= from) lost[e.name] = (lost[e.name] || 0) + 1;
if (early.length) console.log(`cut with more than a third still to come: ${(early.filter((e) => e.left > e.of / 3).length / T).toFixed(1)} a minute`); if (Object.keys(lost).length) console.log('not played: ' + n(lost));
const missing = [...new Set(log.filter((e) => e.k === 'missing').map((e) => e.name))]; if (missing.length) console.log('PROBLEM nothing plays for: ' + missing.join(', ')); if (errors.length) console.log('PROBLEM errors: ' + errors.slice(0, 3).join(' | '));
const dbg = { loops: [...S.player.loops].map((h) => h.id || 'engine_' + h.kind) }; console.log('running at the end: ' + (dbg.loops.join(' ') || 'nothing'));
if (scene !== 'garage') console.log(plays.filter((e) => !/^(step|coin|wrench|pay|drop|lift|wash|honk|engine|voice|fix|pickup|cash)$/.test(e.name)).map((e) => `${(e.t - from).toFixed(1)} ${e.name}${e.x?.gate !== undefined ? ' ' + e.x.gate : ''}${e.x?.row ? ' ' + e.x.row : ''}${e.x?.moving ? ' moving' : ''}`).join(', ').slice(0, 3000));
if (out) writeFileSync(out, JSON.stringify({ scene, log, from, to, state: { stats: st }, dbg, ft: [16.7], bot: { why: 'node' }, audit: [] }));
process.exit(missing.length || errors.length ? 1 : 0);
