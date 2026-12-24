// The small parts of the interface that need more than a class name (their look is in theme.css).
import { html } from './format.js';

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
