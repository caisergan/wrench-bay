// Drive the running game from the console, to look at any panel (dev server only; the game itself never loads this):
//   const d = await import('/docs/asset-remake/ui/drive.js'); await d.show('map')
// Names: build boost map fame shop pause pro academy welcome ferry gdone missions level perfect. show(null) closes everything.
const M = await import('/src/ui/index.js');
export const ui = M.ui, sl = (t) => new Promise((r) => setTimeout(r, t));
const $ = (s) => document.querySelector(s), G = () => window.__game;
const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, { key: k, code: k, bubbles: true }));

export async function closeAll() {
  ui.closeProGear(); ui.closeAcademy();
  for (const b of document.querySelectorAll('.backdrop.open')) (b.querySelector(".x-btn, .kit-head .x") || b.querySelector(".btn, .kit-body .kit-key"))?.click();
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
/** Script + style + layout cost of 10 job bubbles and 12 pad tags that all change every step, in ms per step (no painting). */
export async function cost({ steps = 240, runs = 9 } = {}) {
  const L = [], TYPES = ['tire', 'oil', 'battery', 'engine', 'paint'];
  const at = (i, y) => ({ x: -5 + (i % 6) * 2, y, z: -6 + Math.floor(i / 6) * 4 });
  for (let i = 0; i < 10; i++) { const l = ui.label({ kind: 'job', worldPos: at(i, 2.4) }); l.setJobs([{ type: TYPES[i % 5], state: 'ready' }, { type: TYPES[(i + 1) % 5], state: 'need' }]); L.push(l); }
  for (let i = 0; i < 12; i++) { const l = ui.label({ kind: 'tag', worldPos: at(i, 0) }); l.setInfo({ name: 'Harbor Lounge', icon: 'lounge', price: 3500 + i, fame: 3, level: 1 + (i % 3) }); l.setCan(i % 2 === 0); L.push(l); }
  await sl(600);
  const layer = $('.layer.labels'), out = [];
  for (let r = 0; r < runs; r++) {
    const t0 = performance.now();
    for (let s = 0; s < steps; s++) {
      const p = (s % 100) / 100;
      for (let i = 0; i < 10; i++) { L[i].setProgress(p); L[i].setPatience(1 - p); L[i].el.style.transform = `translate3d(${s % 7}px,${i}px,0) translate(-50%,-100%)`; }
      for (let i = 10; i < 22; i++) { L[i].setProgress(p); if (s % 40 === 0) L[i].setNear(s % 80 === 0); L[i].el.style.transform = `translate3d(${s % 7}px,${i}px,0) translate(-50%,-50%)`; }
      void layer.offsetHeight; void L[21].el.getBoundingClientRect().width;
    }
    out.push((performance.now() - t0) / steps);
    await sl(30);
  }
  L.forEach((l) => l.remove());
  out.sort((a, b) => a - b);
  return `best ${out[0].toFixed(3)} median ${out[runs >> 1].toFixed(3)} worst ${out[runs - 1].toFixed(3)} ms per step`;
}
/** Every world label in every state, in rows on the ground (use with ?nogame; put the camera's hall out of the way first). */
let sheetLabels = [];
export function labels() {
  sheetLabels.forEach((l) => l.remove()); sheetLabels = [];
  const V = (x, z) => ({ x, y: 0, z }), put = (kind, x, z, text) => { const l = ui.label({ kind, worldPos: V(x, z), text }); sheetLabels.push(l); return l; };
  const tag = (x, z, info, near, can, p = 0) => put('tag', x, z).setInfo(info).setNear(near).setCan(can).setProgress(p);
  const wash = { name: 'Car Wash', icon: 'wash', price: 3500, level: 1 }, lounge = { name: 'Harbor Lounge', icon: 'lounge', price: 6000, level: 1 };
  const club = { name: 'Platinum Club', icon: 'crown', price: 60000, fame: 8, locked: true, reason: 'fame' }, tow = { name: 'Tow Truck', icon: 'tow', price: 15000, level: 3 };
  const pay = { name: 'Lime paint', icon: 'spray', color: '#8fc93a', price: 1500, pic: true }, lamp = { name: 'Infra-red lamps', icon: 'irlamp', price: 125000, pic: true, up: true };
  const ferry = { name: 'Ferry Ticket', icon: 'ferry', price: 2e6, locked: true, reason: 'all' }, board = { name: 'Upgrades', icon: 'arrowUp', up: true, board: true, count: 5 };
  tag(-4.6, -9.5, wash, false, true); tag(-1.4, -9.5, lounge, false, false, .4); tag(1.9, -9.5, club, false, null); tag(4.7, -9.5, board, false, null);
  tag(-4.4, -7.6, tow, false, true, .7); tag(-1.1, -7.6, pay, false, true); tag(2.2, -7.6, lamp, false, false); tag(5, -7.6, { ...board, count: 0 }, false, null);
  tag(-3, -5.7, lounge, true, true, .62); tag(3.2, -5.7, club, true, null);
  tag(-2.6, -3.8, tow, true, false, .25); tag(3.8, -3.8, board, true, null);
  tag(-3, -1.9, lamp, true, true); tag(3.2, -1.9, ferry, true, null);
  ['tire', 'oil', 'battery'].forEach((k, i) => { put('station', -5 + i * 2, .9, String([3, 12, 0][i])).setIcon(k); });
  put('station', 1, .9, 'FULL').setIcon('engine'); put('max', 3, 1); put('info', 5, 1, 'No free lift!');
  ['happy', 'angry', 'wait', 'star'].forEach((e, i) => put('emote', -5 + i * 1.6, 3.2, e));
  put('price', 1.6, 2.8, 950).setProgress(.4); put('price', 4.4, 2.8, 1.25e6).setProgress(.9);
  put('till', -4.6, 5.4, 1240).setProgress(.45); put('till', -1.8, 5.4, 5600).setProgress(1); put('till', 1, 5.4, 125e4).setProgress(.1);
  put('call', 4.3, 5.8).setProgress(.7);
  put('timer', -5, 7.6, '12').setProgress(.8); put('timer', -3.2, 7.6).setIcon('paint').setProgress(.4); put('timer', -1.4, 7.6, '3').setProgress(.12);
  put('timer', .4, 7.6).setIcon('spray').setTint('#e63946').setProgress(.55).setMood(.8); put('timer', 2.2, 7.6).setIcon('clock').setTint('#f0a23a').setProgress(.3).setMood(.1); put('call', 4.6, 8.4).setProgress(.15);
  [[], [true, null, null], [true, false, true], [true, true, true]].forEach((a, i) => put('stars', -4.4 + i * 3, 10.8).setStars(a));
}
/** The pay dock in each state. */
export const DOCKS = {
  buy: [{ kind: 'buy', icon: 'wash', name: 'Car Wash', rib: 'FOR SALE', what: 'Every car leaving the garage pays for a wash', levels: 3, owned: 0, price: 3500 }, { price: 3500, remaining: 3500 }],
  up: [{ kind: 'up', icon: 'tow', name: 'Tow Truck', rib: 'UPGRADE · LV 2', title: 'Heavy wrecker', what: 'faster, better paid rescues', levels: 3, owned: 1, price: 1250000, fame: 6, fameOk: true }, { price: 1250000, remaining: 480000, paying: true }],
  broke: [{ kind: 'buy', icon: 'paintShop', name: 'Spray Bay', rib: 'FOR SALE', what: 'Paint shop: respray cars in the colour they ask for', levels: 1, owned: 0, price: 12000, fame: 13, fameOk: false, change: [{ icon: 'spray', color: '#8fc93a', label: 'Colours', from: 3, to: 4 }, { icon: 'coins', label: 'Stripe jobs pay', to: 'x1.5' }] }, { price: 12000, remaining: 7400, broke: true }],
  lock: [{ kind: 'lock', icon: 'crown', name: 'Platinum Club', rib: 'LOCKED', what: 'VIP area: luxury cars, white-glove service, big money', levels: 1, owned: 0, price: 60000, fame: 8, lockText: 'Fame 4 / 8', lockLeft: '4 more levels', lockP: .5 }, null],
  pic: [{ kind: 'buy', icon: 'lift', pic: true, name: 'Lift 4', rib: 'NEW LIFT', what: 'One more car in repair at the same time.', levels: 0, owned: 0, price: 1600, change: [{ icon: 'lift', label: 'Lifts', from: 3, to: 4 }] }, { price: 1600, remaining: 900, paying: true }],
};
export async function dock(name) { const [i, s] = DOCKS[name]; ui.payDock.show('dev', i); if (s) ui.payDock.update('dev', s); await sl(600); }
/** Opens every panel and lists text that is cut off or runs out of its panel. */
export async function overflow(names = ['shop', 'pause', 'welcome', 'gdone', 'ferry', 'pro', 'academy', 'fame', 'map', 'missions', 'build', 'boost']) {
  const out = [];
  for (const n of names) {
    await show(n);
    const p = $('.backdrop.open .kit-panel, .sheet.open, .board.open');
    if (!p) { out.push(`${n}: not open`); continue; }
    const r = p.getBoundingClientRect();
    const bad = [...p.querySelectorAll('*')].filter((e) => {
      if (e.closest('svg, .confetti, .kit-fx') || !e.textContent.trim()) return false;
      const q = e.getBoundingClientRect(), cs = getComputedStyle(e);
      return q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1 || (cs.overflow === 'hidden' && e.scrollWidth > e.clientWidth + 1));
    });
    const small = [...p.querySelectorAll('*')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11);
    out.push(`${n}: ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}${bad.length ? ` CUT ${bad.slice(0, 5).map((e) => `${e.className}:${e.textContent.trim().slice(0, 30)}`).join(' | ')}` : ''}${small.length ? ` SMALL ${small.length} ${small[0].className}` : ''}`);
  }
  await closeAll();
  return out.join('\n');
}
