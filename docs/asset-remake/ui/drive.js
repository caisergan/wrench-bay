// Drive the running game from the console, to look at any panel (dev server only; the game itself never loads this):
//   const d = await import('/docs/asset-remake/ui/drive.js'); await d.show('map')
// Names: build boost map fame shop pause pro academy welcome ferry gdone missions level perfect. show(null) closes everything.
const M = await import('/src/ui/index.js');
export const ui = M.ui, sl = (t) => new Promise((r) => setTimeout(r, t));
const $ = (s) => document.querySelector(s), G = () => window.__game;
const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, { key: k, code: k, bubbles: true }));

export async function closeAll() {
  ui.closeProGear(); ui.closeAcademy();
  for (const b of document.querySelectorAll('.backdrop.open')) (b.querySelector('.x-btn, .kit-head .x') || b.querySelector('.btn, .kit-body .kit-key'))?.click();
  if ($('.board.open')) $('.board .bd-x').click();
  await sl(450);
}
/** Walk onto the garage's board pad (it only opens under a walking player's feet). */
export async function board(tab = 'build', id = 'garage') {
  const at = [G().facilities].flatMap((f) => (Array.isArray(f) ? f : Object.values(f))).find((f) => f.id === id).def.board.at;
  G().teleport(at.x, at.z + 1.7);
  key('keydown', 'ArrowUp');
  for (let i = 0; i < 20 && G().player.pos.z > at.z + 0.55; i++) await sl(40);
  key('keyup', 'ArrowUp');
  for (let i = 0; i < 20 && !$('.board.open'); i++) await sl(100);
  await sl(500);
  $(`.bd-tab[data-t="${tab}"]`).click();
  await sl(300);
}
/** Set the purse (for the longest numbers, or "can't pay yet"). */
export async function cash(n) { G().state.cash = n; (await import('/src/core/events.js')).events.emit('cash:changed', { cash: n, delta: 0 }); await sl(80); }
const OPEN = {
  spray: () => board('build', 'paint'), sprayboost: () => board('boost', 'paint'),
  build: () => board('build'), boost: () => board('boost'), map: () => ui.openMap(), fame: () => ui.openFame(),
  shop: () => [...document.querySelectorAll('#ui button')].find((b) => b.textContent.trim() === 'Shop').click(),
  missions: () => [...document.querySelectorAll('#ui button')].find((b) => /Missions$/.test(b.textContent.trim())).click(),
  pause: () => key('keydown', 'Escape'), pro: () => ui.openProGear(), academy: () => ui.openAcademy(),
  welcome: () => ui.showWelcomeBack({ amount: 12345678, seconds: 20000 }), ferry: () => ui.showFerry(() => {}), gdone: () => ui.showGarageComplete(),
  level: () => ui.levelUp(12, [{ kind: 'car', label: 'Roadsters' }, { kind: 'property', label: 'Harbor Lounge', level: 2 }]), perfect: () => ui.perfect(1250000),
};
export async function show(name) { await closeAll(); if (name) { await OPEN[name](); await sl(700); } return name; }
/** A full hold on a hold key, as a finger does it. ms < 650 lets go too early. */
export async function hold(el, ms = 800) {
  const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  el.dispatchEvent(new PointerEvent('pointerdown', o)); await sl(ms); el.dispatchEvent(new PointerEvent('pointerup', o));
}
