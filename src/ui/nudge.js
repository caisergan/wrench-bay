// A stick that shows the thumb what to do, without a word: ui.nudge('pull') the knob is drawn up again and again, ui.nudge('let') it springs back and
// stays, ui.nudge(null) gone. Only for the first few times something new is asked of the thumb (fishing).
let el = null, shown = null;
export function nudge(what = null) {
  if (what === shown) return; shown = what;
  if (!el) { if (!what) return; el = document.createElement('div'); el.className = 'nudge'; el.innerHTML = '<i></i>'; document.getElementById('ui')?.appendChild(el); }
  if (what) el.dataset.k = what; el.classList.toggle('on', !!what);
}
