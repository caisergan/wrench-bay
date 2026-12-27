// The ferry's voyage (game/ferry-voyage.js): the game's own things leave the picture, the name of the next town comes over the mist.
//   film(on, 'skip')    on: HUD, labels, pointers fade out; 'skip' also shows how to go on faster      title({ name, mult }) | title('mult') | title(null)
import './voyage.css';

let el = null;
const ui = () => document.getElementById('ui');
function box() {
  if (el) return el; el = document.createElement('div'); el.className = 'vy'; el.innerHTML = '<div class="vy-card" role="status"></div><div class="vy-skip">Tap to skip</div>'; ui().append(el); return el;
}
export function film(on, how = '') {
  const u = ui(); if (!u) return; u.classList.toggle('film', !!on); if (on) { box().classList.toggle('skip', how === 'skip'); return; }
  u.classList.add('film-end'); setTimeout(() => u.classList.remove('film-end'), 900); if (el) { const e = el; el = null; e.classList.remove('skip'); e.classList.add('bye'); setTimeout(() => e.remove(), 700); }
}
export function title(o) {
  if (!ui()) return; if (o === null) { el?.classList.add('bye'); return; } const b = box(); if (o === 'mult') { b.classList.add('mult'); return; }
  const card = b.querySelector('.vy-card'), h = document.createElement('b'); let i = 0; card.replaceChildren(Object.assign(document.createElement('span'), { textContent: o.over || 'Good morning,' }), h, Object.assign(document.createElement('div'), { className: 'vy-mult', textContent: o.mult }));
  for (const word of o.name.split(' ')) { if (i) h.append(' '); const w = document.createElement('span'); w.style.cssText = 'display:inline-block;opacity:1;transform:none;font-size:inherit;font-weight:inherit;white-space:nowrap'; for (const c of word) { const q = document.createElement('i'); q.textContent = c; q.style.setProperty('--i', i++); w.append(q); } h.append(w); }
  void b.offsetWidth; b.classList.add('name');
}
