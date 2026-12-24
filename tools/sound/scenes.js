// Long runs of one place of a late town, for sound tests (page side):
//   (await import('/tools/sound/scenes.js')).run('wash', 90, 'wash-1.json')     with tools/sound/receive.mjs running, the page on a late save:
//   node tools/sound/chrome.mjs 'http://127.0.0.1:5213/?autoplay&soundtest&save=wash' run.js --save late
// Scenes: garage, wash, booth, harbour, lounge, project (yard to polished car), faults (all clues and an express job). Five times a second an
// audit asks the world, not the soundscape, whether each running loop still has something that makes it.
import { record, clear } from './bot.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop();
/** Title and panels away, a tap for the sound, all files loaded. */
export async function ready() {
  await clear(); window.__game.start?.(); window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); document.body.click(); const A = await import(url('/src/ui/audio.js') || '/src/ui/audio.js'); A.unlockAudio();
  for (let i = 0; i < 200 && !window.__sound?.state().done; i++) { await wait(100); A.unlockAudio(); } await clear(); return window.__sound.state();
}
const walk = (keys) => { for (const [k, on] of Object.entries(keys)) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k, bubbles: true })); };
const STOP = { ArrowLeft: 0, ArrowRight: 0, ArrowUp: 0, ArrowDown: 0 };

function audit(G) {
  const found = new Set(), since = {}, S = window.__sound;
  const id = setInterval(() => {
    const w = G.world, cars = w.allCars, wash = cars.filter((c) => c.wash?.phase === 'tunnel' || c.wash?.phase === 'pay'), bays = w.facilityList.flatMap((f) => f.bays?.list || []).filter(Boolean), on = S.player ? [...S.player.loops] : [], now = performance.now();
    const cause = { wash_water: () => wash.length, wash_brush: () => wash.some((c) => c.pos.x > 17.9), wash_blow: () => wash.some((c) => c.pos.x > 20.2), work_spray: () => bays.some((b) => b.sprayHex != null), booth_fan: () => bays.some((b) => b.lamp === 'spray' || b.lamp === 'cure'), murmur: () => w.facilities.garage.owners.list.filter((o) => o.sitting).length > 1,
      work_tire: () => job('tire'), work_oil: () => job('oil'), work_battery: () => job('battery'), work_engine: () => job('engine'), work_paint: () => job('paint'), tyres: () => w.player.mode !== 'foot' };
    const job = (t) => bays.some((b) => b.car?.firstReady?.()?.type === t);
    const open = {}; for (const h of on) { const n = h.id || 'engine_' + h.kind; open[n] = (open[n] || 0) + 1; }
    for (const n in open) { const ok = !cause[n] || cause[n](); if (ok) { since[n] = 0; continue; } since[n] ||= now; if (now - since[n] > 800) found.add(`${n} runs without its cause`); }
    const engines = on.filter((h) => h.kind).length, alive = [...cars, ...w.vehicles.list].filter((c) => Math.abs(c.speed || 0) > 0.01 || !['parked', 'lift', 'snap', 'gone'].includes(c.mode)).length; if (engines > alive + 1) { since.eng ||= now; if (now - since.eng > 1200) found.add(`${engines} engines, ${alive} cars awake`); } else since.eng = 0;
    if (S.player && S.player.count() > 16) found.add('more than 16 at once');
  }, 200);
  return () => { clearInterval(id); return [...found]; };
}

export async function run(scene, sec, name, opts = {}) {
  await ready(); const G = window.__game, S = window.__sound; let timer = null, stop = () => {}, bot = null;
  if (scene === 'garage') bot = record(G, opts);
  else {
    // no bot: this scene moves the player itself
    const from = S.ctx.currentTime, ft = []; let last = performance.now(), on = true; const tick = (n) => { ft.push(+(n - last).toFixed(1)); last = n; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    bot = { log: { why: scene }, finish: async (file, extra) => { on = false; const body = JSON.stringify({ from, to: S.ctx.currentTime, log: S.log, state: S.state(), dbg: G.world.soundscape.debug(), bot: bot.log, ft, ...extra }); return (await fetch('http://127.0.0.1:52130/' + file, { method: 'POST', body })).text(); } };
    if (scene === 'wash') { G.teleport(20.4, 8.4); timer = setInterval(() => { if (G.wash?.list.length < 3) G.wash.send(); }, 4500); }
    if (scene === 'harbour') { G.teleport(-20, 15.6); let k = 0; timer = setInterval(() => { walk(STOP); k++; if (k % 5 !== 4) walk({ [k % 24 < 12 ? 'ArrowRight' : 'ArrowLeft']: 1 }); }, 1500); }
    if (scene === 'lounge') { G.teleport(13.4, -0.2); timer = setInterval(() => { if (G.cars.length < 9) G.spawnCar(); }, 5000); }
    if (scene === 'booth') {
      const f = G.facilities.paint, go = () => { const b = f.bays.list.filter(Boolean).find((x) => x.car && x.car.firstReady?.()) || f.bays.list.filter(Boolean).find((x) => x.car), p = b ? b.workPos : f.bays.list.find(Boolean).workPos; if (Math.hypot(G.player.pos.x - p.x, G.player.pos.z - p.z) > 0.5) G.teleport(p.x, p.z); };
      go(); timer = setInterval(() => { if (f.cars.list.length < 4) f.cars.spawn({}, true); go(); }, 2500);
    }
    if (scene === 'faults') {
      const w0 = G.world, seq = opts.list || ['tick', 'knock', 'click', 'wobble', 'sag', 'blueSmoke', 'blackSmoke', 'flicker', 'drips'], { createSymptoms } = await import('/src/models/special/fx.js'); G.teleport(-2, 1.6);
      const car = w0.cars.spawn({ type: 'sedan' }, true) || w0.allCars.find((c) => c.model); let sy = null, i = -1, last2 = performance.now(), on2 = true, spare = 0; await wait(300); sy = createSymptoms(car.model); sy.beat = (n) => w0.sfxAt('fault-' + n, w0.player.pos);
      const loop = (t) => { const dt = Math.min(0.05, (t - last2) / 1000); last2 = t; spare -= dt; if (spare < 0) { i = (i + 1) % seq.length; sy.show(seq[i], 'nose'); spare = 5; } sy.update(dt); if (on2) requestAnimationFrame(loop); }; requestAnimationFrame(loop); stop = () => { on2 = false; };
      let n = 0; const calls = ['offer', 'siren', 'express-go', 'express-beat', 'express-late', 'special-won', 'check-found', 'check-fine', 'mystery-right', 'mystery-wrong', 'honour', 'applause', 'offer-bye']; timer = setInterval(() => w0.sfxAt(calls[n++ % calls.length], w0.player.pos, true), 3100);
    }
    if (scene === 'project') { const P = await import('/tools/gameplay-check/browser/page-project.mjs'); await P.ready({ paint: 'blue' }); P.on(true); stop = () => P.on(false); }
  }
  const end = audit(G); await wait(sec * 1000); clearInterval(timer); stop(); walk(STOP); const problems = end();
  if (scene === 'garage') { const plain = window.fetch; window.fetch = (u, o) => plain(u, String(u).includes(':52130/') ? { ...o, body: JSON.stringify({ ...JSON.parse(o.body), audit: problems, scene }) } : o); await bot.finish(name); window.fetch = plain; } else await bot.finish(name, { audit: problems, scene, project: G.project?.() });
  return `${scene}: ${sec} s, ${problems.length} without a cause${problems.length ? ': ' + problems.join('; ') : ''}`;
}
