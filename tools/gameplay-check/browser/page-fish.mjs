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
