// Reads a log of ?soundtest (tools/sound/bot.js record) and says what is wrong with it: node tools/sound/log.mjs <file.json> ...
import { readFileSync } from 'node:fs';
let fail = 0;
const OWN = new Set(['step', 'clickUp', 'voice', 'gull', 'farHorn', 'espresso']);             // played by the soundscape itself, not called by the game
for (const file of process.argv.slice(2)) {
  const { log, from, to, state, dbg, ft, bot, audit = [], scene = '' } = JSON.parse(readFileSync(file, 'utf8')), still = log.reduce((s, e, i) => (e.k === 'hush' ? s + Math.max(0, Math.min(to, log.slice(i).find((x) => x.k === 'wake')?.t ?? to) - Math.max(e.t, from)) : s), 0), T = to - from - still, bad = [], per = {}, old = {}, on = new Map(), lives = [], lastUse = {}; const voices = new Set(); let voiceEnd = 0, most = 0, repeat = 0, plays = 0, causeless = 0;
  const calls = log.filter((e) => e.k === 'call' && e.t >= from - 1), ends = [], hushed = [];
  for (const e of log) {
    if (e.t < from && ['play', 'old', 'call'].includes(e.k)) continue;
    if (e.k === 'play') {
      plays++; per[e.name] = (per[e.name] || 0) + 1;
      if (!OWN.has(e.name) && !calls.some((c) => c.name === e.name && Math.abs(c.t - e.t) < 0.03)) { causeless++; if (causeless < 4) bad.push(`${e.name} at ${e.t.toFixed(1)} s without a call`); }
      for (const u of e.used) { const [id, v] = u.split('#'); if (v !== undefined && !/kalimba|glock|marimba|coin|bell|voice|wreck_crank/.test(id) && e.name !== 'offer') { if (lastUse[id] === v) repeat++; lastUse[id] = v; } }
      ends.push(e.t + 0.6);
      if (e.name === 'voice') { const T0 = e.t + (e.x.wait || 0); if (T0 < voiceEnd) bad.push(`two voices at once at ${e.t.toFixed(1)} s`); voiceEnd = T0 + 0.45; voices.add(e.x.who); }
    } else if (e.k === 'missing') bad.push(`"${e.name}" is called and nothing plays`);
    else if (e.k === 'old') old[e.name] = (old[e.name] || 0) + 1;
    else if (e.k === 'loop' || e.k === 'engine') on.set(e.n, { ...e, last: e.t });
    else if (e.k === 'set') { const o = on.get(e.n); if (o) { o.last = e.t; o.vol = e.vol; } }
    else if (e.k === 'stop') { const o = on.get(e.n); if (o) { lives.push({ ...o, end: e.t }); on.delete(e.n); } }
    else if (e.k === 'hush' || e.k === 'wake') hushed.push(`${e.k} ${e.t.toFixed(1)}`);
    most = Math.max(most, on.size + ends.filter((x) => x > e.t).length);
  }
  // a loop nobody touches any more has lost its cause (engines and repairs get news every frame)
  for (const o of on.values()) if (o.k === 'engine' && to - o.last > 0.5 && !hushed.length) bad.push(`${o.id} (${o.o.key}) still runs ${(to - o.last).toFixed(1)} s after its last news`);
  if (on.size !== dbg.loops.length) bad.push(`${on.size} loops open in the log, ${dbg.loops.length} in the player`);
  const short = lives.filter((o) => o.end - o.t < 0.2), group = (id) => id.replace(/^engine_.*/, 'engines'), sum = {}; for (const o of [...lives, ...[...on.values()].map((x) => ({ ...x, end: to }))]) { const s = sum[group(o.id)] ||= { n: 0, sec: 0 }; s.n++; s.sec += o.end - o.t; }
  bad.push(...audit);
  if (repeat) bad.push(`${repeat} variations twice in a row`);
  if (state.stats.most > 16) bad.push(`${state.stats.most} sounds at once`);
  ft.sort((a, b) => a - b); const q = (p) => ft[Math.min(ft.length - 1, Math.floor(ft.length * p))];
  console.log(`${file.split('/').pop()}: ${scene} ${T.toFixed(0)} s of play, ${voices.size} voices, bot ${bot.why}${bot.err ? ' ERROR ' + bot.err : ''}`);
  console.log('  a minute: ' + Object.entries(per).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${(n / T * 60).toFixed(1)}`).join(', '));
  if (Object.keys(old).length) console.log('  still the old sound: ' + Object.entries(old).map(([k, n]) => `${k} ${(n / T * 60).toFixed(1)}`).join(', '));
  console.log('  running: ' + Object.entries(sum).map(([k, s]) => `${k} ${s.n}x ${s.sec.toFixed(0)} s`).join(', ') + `; ${short.length} shorter than 0.2 s${short.length ? ' (' + [...new Set(short.map((o) => `${o.id} ${o.o.key}`))].slice(0, 6).join(', ') + ')' : ''}`);
  console.log(`  at once: ${state.stats.most} at most; dropped ${state.stats.dropped}, cut off ${state.stats.stolen}; open at the end: ${dbg.loops.join(' ') || 'none'}`);
  console.log(`  frames: median ${q(0.5)} ms, 95 % ${q(0.95)}, 99 % ${q(0.99)}, worst ${q(1)}${hushed.length ? '; ' + hushed.join(', ') : ''}`);
  if (bad.length) { fail++; bad.slice(0, 8).forEach((b) => console.log('  PROBLEM ' + b)); } else console.log('  no problems');
}
process.exit(fail ? 1 : 0);
