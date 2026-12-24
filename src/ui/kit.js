// The small parts of the interface that need more than a class name (their look is in theme.css).
import { fmt, html } from './format.js';
import { sfx } from './audio.js';

/** The hang tab on top of a panel, with a real hole in it. */
export const TAB = '<svg class="kit-tab" viewBox="0 0 116 31" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" ' +
  'd="M0 31C13 31 10 3 27 3h62c17 0 14 28 27 28zM40 13a4.2 4.2 0 0 0 0 8.4h36a4.2 4.2 0 0 0 0-8.4H64.5a6.7 6.7 0 0 0-13 0z"/></svg>';

/** A key. tone: go | hot | gold | paper | shell; size: '' | l (full width) | i (icon only). inner is HTML. */
export const keyHtml = (inner, { tone = 'go', size = '', cls = '', attr = '' } = {}) =>
  `<button class="kit-key ${cls}" data-ui data-tone="${tone}"${size ? ` data-size="${size}"` : ''} ${attr}><span>${inner}</span></button>`;
export const makeKey = (inner, opts) => html(keyHtml(inner, opts));

/** A progress bar; set it with setBar(el, 0..1), where el is the .kit-bar. */
export const barHtml = (p = 0, cls = '') => `<span class="kit-bar ${cls}"><i style="transform:${rod(p)}"></i></span>`;
const rod = (p) => `translateX(${((Math.max(0, Math.min(1, p || 0)) - 1) * 100 - (p > 0 ? 0 : 1)).toFixed(2)}%)`;
export function setBar(el, p) { el.firstElementChild.style.transform = rod(p); }

/**
 * A number that rolls to its new value: const set = counter(el, fmt); set(1200); set(0, true) = at once. Writes only when
 * the printed text changes, and several changes in a row simply move the goal.
 */
export function counter(el, fmt = String, ms = 420) {
  let shown = 0, from = 0, to = 0, t0 = 0, raf = 0, text = null;
  const print = (v) => { const s = fmt(v); if (s !== text) el.textContent = text = s; };
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    shown = k < 1 ? from + (to - from) * (1 - (1 - k) ** 3) : to;
    print(shown);
    raf = k < 1 ? requestAnimationFrame(step) : 0;
  };
  return (v, instant) => {
    v = Number(v) || 0;
    if (instant || document.hidden || fmt(v) === text) { cancelAnimationFrame(raf); raf = 0; shown = to = v; print(v); return; }
    from = shown; to = v; t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(step);
  };
}

/* ---------- the hold key: every purchase in a menu. Press and keep pressed until it is full (HOLD_MS); letting go earlier or
   sliding off cancels, a quick tap only nudges it. One finger, so one hold at a time. */
export const HOLD_MS = 650;
/** "$1,250" up to 10K, then "12K" / "1.5M" (format.js fmt); without the "$". */
export const money = (n) => (n >= 1e4 ? fmt(n) : Math.round(n).toLocaleString('en-US'));
export const holdHtml = (cls = '') => `<button class="kit-key kit-hold ${cls}" data-ui data-nosfx><span><i class="fill"></i><b class="p"></b><b class="l"></b></span></button>`;
let hold = null;

/** Paint a hold key: price and purse in the same money. sign = '$' or an icon. maxed: no price, it says so.
 *  can = coral; cant = grey, filling with yellow as the purse gets closer, and it says what is missing. */
export function paintHold(key, price, have, { maxed = false, sign = '$', word = 'HOLD TO BUY' } = {}) {
  if (key.dataset.s === 'done') return;
  const s = maxed ? 'max' : have >= price ? 'can' : 'cant', sig = `${s}|${price}|${s === 'cant' ? have : ''}`;
  if (key.dataset.sig === sig) return;
  key.dataset.sig = sig;
  if (key.dataset.s !== s) { key.dataset.s = s; if (s !== 'can' && hold?.key === key) cancelHold(); if (s !== 'cant') key.style.setProperty('--h2', 0); }
  const p = key.querySelector('.p'), l = key.querySelector('.l');
  if (s === 'max') { p.textContent = 'MAX'; l.textContent = ''; return; }
  p.innerHTML = sign + money(price);
  if (s === 'can') { l.textContent = word; return; }
  l.innerHTML = `${sign}${money(price - have)} to go`;
  key.style.setProperty('--h2', Math.max(0, Math.min(1, have / price)).toFixed(3));
}
/** onDone(key) once it is full. ready(): false = not now (a reveal is running). */
export function bindHold(key, onDone, ready = () => true) {
  key.addEventListener('pointerdown', (e) => {
    if (key.dataset.s === 'cant') { sfx('error'); nudge(key); return; }
    if (key.dataset.s !== 'can' || hold || !ready()) return;
    e.preventDefault();
    try { key.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    hold = { key, onDone, t0: performance.now(), tick: 0, raf: 0, rect: key.getBoundingClientRect() };
    key.classList.add('holding', 'down');
    holdLoop();
  });
  key.addEventListener('pointermove', (e) => {
    if (hold?.key !== key) return;
    const r = hold.rect, m = 16;            // sliding the finger off the key cancels
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) cancelHold();
  });
  const end = () => { if (hold?.key === key) cancelHold(); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => key.addEventListener(t, end));
}
function holdLoop() {
  const h = hold;
  if (!h) return;
  if (!h.key.isConnected) { hold = null; return; }                       // its panel was drawn again under the finger
  const k = Math.min(1, (performance.now() - h.t0) / HOLD_MS);
  h.key.style.setProperty('--h2', k.toFixed(3));
  if (k >= h.tick) { sfx('charge'); h.tick += 0.25; }
  if (k >= 1) { hold = null; h.key.classList.remove('holding', 'down'); h.onDone(h.key); return; }
  h.raf = requestAnimationFrame(holdLoop);
}
export function cancelHold() {
  const h = hold;
  if (!h) return;
  hold = null;
  cancelAnimationFrame(h.raf);
  h.key.classList.remove('holding', 'down');
  h.key.style.setProperty('--h2', 0);
  if (performance.now() - h.t0 < 200) nudge(h.key);      // a tap: the label says HOLD TO BUY, wiggle it
}
export function nudge(key) { key.classList.remove('nudge'); void key.offsetWidth; key.classList.add('nudge'); }

/** Confetti bits flying out of a key into layer `fx` (a .kit-fx that covers the panel and is never clipped by a list). */
export function burst(fx, key, n) {
  const kr = key.getBoundingClientRect(), br = fx.getBoundingClientRect();
  const cx = kr.left + kr.width / 2 - br.left, cy = kr.top + kr.height / 2 - br.top;
  const cols = ['#f6c453', '#de5443', '#2a9d8f', '#4cc0b0', '#fffdf8'];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = 40 + Math.random() * 52;
    const b = document.createElement('i');
    b.style.cssText = `left:${cx}px;top:${cy}px;background:${cols[i % cols.length]};--dx:${(Math.cos(a) * d).toFixed(1)}px;--dy:${(Math.sin(a) * d - 18).toFixed(1)}px;--r:${Math.round(Math.random() * 540 - 270)}deg`;
    fx.appendChild(b);
    setTimeout(() => b.remove(), 800);
  }
}
/** A word that rises from a key: "Lv 3!". */
export function popWord(fx, key, text) {
  const kr = key.getBoundingClientRect(), br = fx.getBoundingClientRect(), pop = html(`<b>${text}</b>`);
  pop.style.left = `${kr.left + kr.width / 2 - br.left}px`;
  pop.style.top = `${kr.top - br.top}px`;
  fx.appendChild(pop);
  setTimeout(() => pop.remove(), 1000);
}
/** Falling confetti for a panel or a moment (moments.css). */
export const confettiHtml = (n = 26) => `<div class="confetti">${Array.from({ length: n }, (_, i) => `<s style="left:${(Math.random() * 100).toFixed(1)}%;background:${
  ['#de5443', '#f6c453', '#2a9d8f', '#fffdf8'][i % 4]};animation-delay:${(Math.random() * 1.2).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.5).toFixed(2)}s"></s>`).join('')}</div>`;
