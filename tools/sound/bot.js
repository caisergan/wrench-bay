// Plays the garage by itself, for sound tests: in the game's console
//   const bot = (await import('/tools/sound/bot.js')).start(__game)   ... bot.stop()
// It uses the arrow keys like a player: fetch parts, repair, collect, drive cars onto free lifts, pay pads.
const KEYS = { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown' }, held = new Set();
const key = (k, down) => { if (held.has(k) === down) return; down ? held.add(k) : held.delete(k); window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: KEYS[k], code: KEYS[k], bubbles: true })); };
const AISLES = [-8.2, -4.2, 0, 4.2, 8.2];                    // ways between the lifts
/** Take the title and every open panel away, as taps would (nothing is bought). */
export async function clear() { for (let i = 0; i < 12; i++) { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled && (x.classList.contains('play') || x.closest('[class*=modal], [class*=panel], [class*=sheet], [class*=title]')) && /play|explore|nice|great|ok|continue|close|collect|got it|awesome|let/i.test(x.textContent + (x.ariaLabel || ''))); if (!b.length) return true; b[0].click(); await new Promise((r) => setTimeout(r, 500)); } return false; }
/** Play and note every frame; finish(name) sends the log to tools/sound/receive.mjs. A tab nobody looks at stops drawing after a minute: keep it busy. */
export function record(game, opts) {
  const S = window.__sound, from = S.ctx.currentTime, bot = start(game, opts), ft = []; let last = performance.now(), on = true;
  const tick = (n) => { ft.push(+(n - last).toFixed(1)); last = n; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  bot.finish = async (name) => { on = false; const body = JSON.stringify({ from, to: S.ctx.currentTime, log: S.log, state: S.state(), dbg: game.world.soundscape.debug(), bot: bot.log, ft }); bot.stop(); return (await fetch('http://127.0.0.1:52130/' + name, { method: 'POST', body })).text(); };
  return bot;
}
export function start(game, { pads = true } = {}) {
  const log = { cars: 0, why: '' }; let near = null, stuck = 0, lx = 0, lz = 0;
  function go(p, close = 0.25) {
    const pl = game.player, a = pl.pos; let x = p.x, z = p.z;
    const lo = -4.9, hi = -0.6, inside = (q) => q > lo && q < hi;                         // the row of lifts: cross it in an aisle
    if ((a.z > hi && z < hi) || (a.z < lo && z > lo) || inside(a.z)) { const gate = near ?? (near = AISLES.slice(1, 4).reduce((m, v) => (Math.abs(v - a.x) + Math.abs(v - x) < Math.abs(m - a.x) + Math.abs(m - x) ? v : m))); if (Math.abs(a.x - gate) > 0.3) { x = gate; z = inside(a.z) ? a.z : a.z; } else { x = gate; z = p.z > hi ? hi + 0.8 : lo - 0.7; } } else near = null;
    const dx = x - a.x, dz = z - a.z, d = Math.hypot(p.x - a.x, p.z - a.z);
    if (Math.hypot(a.x - lx, a.z - lz) < 0.01) stuck++; else stuck = 0; lx = a.x; lz = a.z;
    const jig = stuck > 12 ? (stuck % 40 < 20 ? 1 : -1) : 0;
    if (d < close) { stop(); return true; }
    const m = Math.max(Math.abs(dx), Math.abs(dz)); key('l', dx < -0.38 * m && dx < -0.1 || jig < 0); key('r', dx > 0.38 * m && dx > 0.1 || jig > 0); key('u', dz < -0.38 * m && dz < -0.1); key('d', dz > 0.38 * m && dz > 0.1);
    return false;
  }
  const stop = () => { for (const k of ['l', 'r', 'u', 'd']) key(k, false); };
  function think() {
    const w = game.world, pl = w.player, bays = w.lifts.list.filter(Boolean);
    if (pl.mode === 'driving') { const free = bays.filter((b) => b.canCapture).sort((a, b) => Math.abs(a.x - pl.car.pos.x) - Math.abs(b.x - pl.car.pos.x))[0]; if (!free) return stop(); const c = pl.car.pos, dx = free.x - c.x; key('l', dx < -0.3); key('r', dx > 0.3); key('u', c.z > 1.6 || Math.abs(dx) < 0.5); key('d', false); log.why = 'drive'; return; }
    if (pl.mode !== 'foot') return stop();
    const busy = bays.filter((b) => b.car && (b.phase === 'up' || b.phase === 'raise')).sort((a, b) => Math.abs(a.x - pl.pos.x) - Math.abs(b.x - pl.pos.x));
    const ready = busy.find((b) => b.car.firstReady()); if (ready) { log.why = 'work'; return go(ready.workPos, 0.2); }
    const types = pl.stack.items.map((i) => i.userData.partType), carry = busy.find((b) => types.some((t) => b.car.findNeed(t, null, true))); const wants = busy.flatMap((b) => b.car.jobs.filter((j) => j.state === 'need' && !j.incoming).map((j) => j.type)), more = wants.filter((t) => !types.includes(t)), full = pl.stack.count >= pl.capacity();
    const st = !full && (types.length === 0 || more.length) ? w.stations.list.find((s) => s && more.includes(s.type) && s.stack.ready > 0) : null;
    if (st) { log.why = 'fetch ' + st.type; return go(st.zonePos, 0.3); }
    if (carry) { log.why = 'deliver'; return go(carry.workPos, 0.2); }
    if (types.length && full && !carry) { log.why = 'bin'; return go({ x: 7.4, z: -6.4 }, 0.3); }
    const pile = w.piles.filter((p) => p.amount > 0 && Math.abs(p.trigger.x) < 10 && Math.abs(p.trigger.z) < 11).sort((a, b) => Math.hypot(a.trigger.x - pl.pos.x, a.trigger.z - pl.pos.z) - Math.hypot(b.trigger.x - pl.pos.x, b.trigger.z - pl.pos.z))[0]; if (pile) { log.why = 'cash'; return go(pile.trigger, 0.3); }
    if (bays.some((b) => b.canCapture)) { const c = w.cars.lane.find((k) => w.cars.isWaiting(k)); if (c) { log.why = 'car'; return go({ x: c.pos.x, z: c.pos.z - 1.55 }, 0.3); } }
    if (pads) { const p = w.pads.list.find((q) => q.pos && !q.locked && game.state.cash > 5); if (p) { log.why = 'pad'; return go(p.pos, 0.2); } }
    log.why = 'wait'; stop();
  }
  const id = setInterval(() => { try { think(); } catch (e) { log.err = String(e); stop(); } }, 60);
  return { log, stop() { clearInterval(id); stop(); } };
}
