// Fishing in the page: const f = await import('/tools/gameplay-check/browser/page-fish.mjs'); await f.ready();   f.bot('good' | 'late' | 'greedy' | 'off')
// drives the real stick object; f.say() what goes on. For films: page-strip.mjs. For a play by hand use real pointer events (f.thumb), nothing else.
const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n, g = () => window.__game, F = () => g().world.fishing;
export const stick = { x: 0, z: 0, mag: 0 };
let mode = 'off', log = [];
export async function ready() { [...document.querySelectorAll('button')].filter((b) => /collect|explore/i.test(b.textContent)).forEach((b) => b.click()); const { events } = await import(/* @vite-ignore */ url('/src/core/events.js')); events.on('fishing:catch', (e) => log.push(e)); }
/** The stick belongs to the script from now on (steer) or to the thumb again. */
export async function steer(on = true) { const { input } = await import(/* @vite-ignore */ url('/src/core/input.js')); if (on) Object.defineProperty(input, 'vector', { get: () => stick, configurable: true }); else delete input.vector; }
export const caught = () => log, say = () => F().state();
/** A finger on the glass: down at (x, y), dragged by (dx, dy), up after `hold` ms. */
export async function thumb(x, y, dx, dy, hold = 300) {
  const c = document.elementFromPoint(x, y), ev = (t, X, Y) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: X, clientY: Y, isPrimary: true })); ev('pointerdown', x, y);
  for (let i = 1; i <= 4; i++) { await new Promise((r) => setTimeout(r, 16)); ev('pointermove', x + (dx * i) / 4, y + (dy * i) / 4); } await new Promise((r) => setTimeout(r, hold)); ev('pointerup', x + dx, y + dy);
}
/** Somebody who plays: reacts after `lag` s, gives line when it runs (greedy: never), strikes late (late). */
export function bot(kind = 'good', lag = 0.28) { mode = kind; let seen = 0, last = '', want = 0; const step = () => { if (mode !== kind) return; const f = F(), now = performance.now() / 1000, key = f.phase + (f.fight?.phase || ''); if (key !== last) { last = key; seen = now; } const d = now - seen;
  if (f.phase === 'bite') want = d > (kind === 'late' ? 2 : lag) ? 1 : 0; else if (f.phase === 'fight') { if (d > lag) want = kind === 'greedy' ? 1 : f.fight.phase === 'run' ? 0 : 1; } else want = 0; stick.z = -want; stick.mag = want; requestAnimationFrame(step); }; if (kind !== 'off') step(); else stick.mag = 0; }
/** Fresh page, player on the pier, the clock in our hands (page-strip.mjs): const ps = await f.stage(5314); then f.bot('good'), f.next('pike'), ps.strip(...) */
export async function stage(port) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); await ready(); await steer(); g().teleport(0.1, 25.3); ps.hold(); await new Promise((r) => setTimeout(r, 200)); await ps.run(0.5); return ps; }
/** The next one that bites is a ... (the first of a life is always slow: past it). */
export function next(id) { const s = g().state.fish; if (!s.n) { s.n = 1; s.best.perch = 20; } F().fish(id); }
export const until = async (ps, phase, max = 40) => { let ok = false; await ps.runTo(() => (ok = F().phase === phase), max); return ok; };
/** Sheet of the whole picture, what lies between the HUD and the thumb. */
export const sheet = (ps, name, o = {}) => ps.strip(name, { every: 0.2, n: 12, cols: 6, at: () => ({ x: 1.0, z: 26.6 }), k: 1, tall: 1.05, cell: 300, ...o });
/** Plays with a finger on the glass, at places all over the screen, as quick as a person (lag s, +-30 %). f.hands(20): goes on by itself; f.diary() what happened, second by second. */
let on = false; const diary_ = [];
export const diary = () => diary_;
export function hands(n = 20, { lag = 0.33, slip = 0.05 } = {}) {
  const real = window.__realTime?.now || performance.now.bind(performance), c = document.querySelector('canvas'), ev = (t, x, y) => (t === 'pointerdown' ? document.elementFromPoint(x, y) || c : window).dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
  let down = null, want = 0, key = '', since = 0, late = lag, asleep = false, phase = '', from = real(), done = 0, start = real(), fight0 = 0, runs = 0; on = true;
  const step = () => {
    const f = F(), t = real(); if (!on || (done >= n && f.phase === 'cast')) { if (down) ev('pointerup', down.x, down.y); return; }
    const k = f.phase + (f.fight?.phase || ''); if (k !== key) { key = k; since = t; late = lag * (0.7 + 0.6 * Math.random()); asleep = Math.random() < slip; } const d = (t - since) / 1000;
    if (f.phase !== phase) { if (f.phase === 'fight') { fight0 = t; } if (phase === 'fight') { diary_.push(`${f.kind}: ${((fight0 - from) / 1000).toFixed(1)} s to the strike, ${((t - fight0) / 1000).toFixed(1)} s on the hook, ${runs} runs, ${f.phase}`); done++; from = t; } if (phase === 'bite' && f.phase === 'wait') { diary_.push('missed'); done++; } phase = f.phase; } runs = f.fight?.runs ?? runs;
    if (d > late && !asleep) want = f.phase === 'bite' ? 1 : f.phase === 'fight' ? (f.fight.phase === 'calm' ? 1 : f.fight.phase === 'run' ? 0 : want) : 0; else if (f.phase !== 'fight' && f.phase !== 'bite') want = 0;
    if (want && !down) { const x = 60 + Math.random() * 310, y = 480 + Math.random() * 380; down = { x, y, a: Math.PI / 2 + (Math.random() - 0.35) * 0.9, r: 0 }; ev('pointerdown', x, y); } else if (!want && down) { ev('pointerup', down.x, down.y); down = null; }
    if (down && down.r < 55) { down.r = Math.min(55, down.r + 11); ev('pointermove', down.x + Math.cos(down.a) * down.r, down.y - Math.sin(down.a) * down.r); }
    requestAnimationFrame(step);
  }; step(); return start;
}
/** The film, scene after scene (page fresh, after stage(port)): await f.film(ps, 'out' | 'first' | 'fight' | 'gulp' | 'shoal' | 'gold' | 'back'). Labels and the white stick are drawn in by hand. */
function over(k, w) {
  const root = document.getElementById('ui').getBoundingClientRect(), q = w / root.width, tagEl = [...document.querySelectorAll('#ui *')].filter((e) => !e.children.length && /cm$|Boot|Hubcap|Gem$|Wheel$|Duck$/.test(e.textContent) && e.getBoundingClientRect().width)[0];
  if (tagEl && F().phase === 'show') { const r = tagEl.getBoundingClientRect(), x = (r.left + r.width / 2 - root.left) * q, y = (r.top + r.height / 2 - root.top) * q; k.font = '700 15px Fredoka, sans-serif'; const m = k.measureText(tagEl.textContent).width / 2 + 11; k.fillStyle = '#24384a'; k.beginPath(); k.roundRect(x - m, y - 14, m * 2, 28, 10); k.fill(); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(tagEl.textContent, x, y + 1); k.textAlign = 'left'; k.textBaseline = 'alphabetic'; }
  const n = stick.mag, X = 300 * (w / 430), Y = 745 * (w / 430); if (F().busy && (F().phase === 'fight' || F().phase === 'bite' || n)) { k.strokeStyle = 'rgba(255,255,255,.7)'; k.lineWidth = 3; k.beginPath(); k.arc(X, Y, 52, 0, 7); k.stroke(); if (n) { k.fillStyle = 'rgba(255,255,255,.95)'; k.beginPath(); k.arc(X + stick.x * 40 * n, Y + stick.z * 40 * n, 23, 0, 7); k.fill(); } }
}
const say_ = (id) => { const s = g().state.fish; s.n = Math.max(s.n, 9); s.best.perch ||= 20; F().fish(id); };
const SCENES = {
  async out(ps) { F().props; bot('off'); g().teleport(0, 15.4); await ps.run(1.5); let go = true; return ps.film('fish', { from: 0, max: 5.2, text: 'The pier opposite the garage', over, until: () => { const p = g().player.pos; go = go && p.z < 25.2; stick.x = go ? 0.02 : 0; stick.z = go ? 1 : 0; stick.mag = go ? 0.75 : 0; return F().phase === 'cast' && F().state().t > 0.2; } }); },
  async first(ps) { const s = g().state.fish; s.n = 0; F().fish('perch'); bot('good', 0.7); await ps.film('fish', { max: 9, text: 'A shadow, a nibble ...', over, until: () => F().phase === 'bite' }); await ps.film('fish', { max: 7, text: '... the float goes under: pull!', over, until: () => F().phase === 'land' }); return ps.film('fish', { max: 3.4, text: 'New on the board', over, until: () => F().phase === 'cast' }); },
  async fight(ps) { say_('pike'); bot('good', 0.3); await until(ps, 'bite'); await ps.film('fish', { max: 16, text: 'When it runs, give it line', over, until: () => F().phase === 'show' }); return ps.film('fish', { max: 2.6, text: 'Then pull again', over, until: () => F().phase === 'cast' }); },
  async gulp(ps) { let hit = false; for (let i = 0; i < 40 && !hit; i++) { say_('perch'); await until(ps, 'fight', 60); await ps.runTo(() => (hit = F().props.other.on && F().fight?.left > 0.5) || F().phase !== 'fight', 30); } return hit && ps.film('fish', { max: 9, text: 'A bigger one was hungry too', over, until: () => F().phase === 'land' || F().phase === 'lost' }); },
  async shoal(ps) { await ps.runTo(() => F().props.shoal.on && F().phase === 'wait', 500); return ps.film('fish', { max: 9, speed: 1.2, text: 'A shoal comes by', over }); },
  async gold(ps) { await ps.runTo(() => !F().props.shoal.on && F().phase === 'cast', 200); say_('goldfish'); await until(ps, 'fight', 60); await ps.runTo(() => !F().fight || F().fight.left < 0.25, 30); await ps.film('fish', { max: 4, text: 'The rare one', over, until: () => F().phase === 'show' }); return ps.film('fish', { max: 3, text: 'The rare one', over, until: () => F().phase === 'cast' }); },
  async back(ps) { bot('off'); await until(ps, 'wait', 20); return ps.film('fish', { max: 3.4, text: 'The cook buys what is in the bucket', over, until: () => { const p = g().player.pos, on = p.z > 14; stick.x = on ? -Math.sign(p.x) * Math.min(0.3, Math.abs(p.x)) : 0; stick.z = on ? -1 : 0; stick.mag = on ? 0.62 : 0; return false; } }); },
};
export const film = (ps, name) => SCENES[name](ps);
