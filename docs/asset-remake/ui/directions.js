// The direction page: the same content in two materials. Static markup, nothing here is used by the game.
import '/node_modules/@fontsource/fredoka/latin-500.css';
import '/node_modules/@fontsource/fredoka/latin-600.css';
import '/node_modules/@fontsource/fredoka/latin-700.css';
import { TOY as I } from '/src/ui/icons-toy.js';
import { TAB, keyHtml, barHtml } from '/src/ui/kit.js';
import { pic } from '/src/ui/pics/index.js';
const $ = (id) => document.getElementById(id);

// ------------------------------------------------------------------ A: dashboard
const gauge = (p, n) => {
  const ticks = Array.from({ length: 11 }, (_, i) => { const a = (-220 + i * 26) * Math.PI / 180, on = i / 10 <= p; return `<path d="M${42 + Math.cos(a) * 30} ${42 + Math.sin(a) * 30}L${42 + Math.cos(a) * 36} ${42 + Math.sin(a) * 36}" stroke="${on ? '#f6c453' : '#5f7c8c'}" stroke-width="3.600" stroke-linecap="round"/>`; }).join('');
  return `<div class="dial"><svg viewBox="0 0 84 84">${ticks}<path d="M42 42 64 24" stroke="#f26b5b" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="42" r="19" fill="#fff6e6"/></svg><span>${I.star}</span><b>${n}</b></div>`;
};
const sw = (icon, label, lamp = '', time = '') => `<button class="sw ${lamp}">${icon}<span>${label}</span><i></i>${time ? `<em>${time}</em>` : ''}</button>`;
$('a').innerHTML = `<div class="dash">
  <div class="cluster">${gauge(0.6, 8)}
    <div class="wins"><div class="win">${I.cash}<b>250K</b></div><div class="win g">${I.gem}<b>400</b><em>+</em></div><button class="knob">${I.pause}</button></div>
    <div class="fuel"><div><span>Next: Rust & Gold Salvage</span><b>6/28</b></div><div class="lane"><i style="width:21%"></i></div></div>
    <button class="knob mapk">${I.map}</button>
  </div>
  <div class="sws l">${sw(I.clipboard, 'Missions', 'lit')}${sw(I.bag, 'Shop')}</div><div class="sws r">${sw(I.x2, '2x Income', 'run', '4:12')}${sw(I.bolt, 'Speed')}</div>
  <div class="plate"><s></s><s></s><s></s><s></s><div class="view">${pic('lift')}</div>
    <div class="ptx"><small>NEW LIFT</small><h3>Lift 3</h3><p>Repair one more car at the same time.</p></div>
    <button class="push"><b>$1,600</b><span>HOLD TO BUY</span></button></div>
</div>`;
$('as').innerHTML = [['', 'Rest'], ['down', 'Pressed'], ['hold', 'Holding'], ['no', 'Not yet']].map(([c, t]) => `<div><button class="push ${c}"><i></i><b>$1,600</b><span>${c === 'no' ? '$420 TO GO' : 'HOLD TO BUY'}</span></button><small>${t}</small></div>`).join('');

// ------------------------------------------------------------------ B: the box
const st = (icon, label, o = {}) => `<button class="side ${o.cls || ''}"><span class="kit-sticker">${icon}${o.badge ? '<u class="kit-badge on">!</u>' : ''}</span><b>${label}</b></button>`;
const hold = (s, h, p, l, down) => `<button class="kit-key kit-hold ${down ? 'down' : ''}" data-s="${s}" style="--h2:${h}"><span><i class="fill"></i><b class="p">${p}</b><b class="l">${l}</b></span></button>`;
$('b').innerHTML = `<div class="box">
  <div class="row"><button class="kit-sticker sq" style="--ico:#fff6e6">${I.pause}</button><div class="kit-sticker money">${I.cash}<b>250K</b></div><span></span><div class="kit-sticker money gems">${I.gem}<b>400</b><em>+</em></div></div>
  <div class="goal"><div class="medal kit-sticker"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="24.500" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="5"/><circle cx="30" cy="30" r="24.500" fill="none" stroke="#f6c453" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="60 100" transform="rotate(-90 30 30)"/></svg>${I.star}<b>8</b></div>
    <div class="kit-sticker on-shell gb"><div><span>Next: Rust & Gold Salvage</span><b>6/28</b></div>${barHtml(0.21)}</div><button class="kit-sticker sq">${I.map}</button></div>
  <div class="sides l">${st(I.clipboard, 'Missions', { badge: true })}${st(I.bag, 'Shop')}</div><div class="sides r">${st(I.x2, '4:12', { cls: 'run' })}${st(I.bolt, 'Speed')}</div>
  <div class="demo kit-panel">${TAB}<div class="kit-head"><span class="art">${I.car}</span><h2>Upgrades<small>4 of 13 built</small></h2>${keyHtml(I.x, { tone: 'hot', size: 'i', attr: 'style="--ico:#fffaf0"' })}</div>
    <div class="kit-body"><div class="kit-card item" data-can><div class="kit-blister">${pic('lift')}</div><div class="tx"><small>NEW LIFT</small><h3>Lift 3</h3><p>Repair one more car at the same time.</p></div>${hold('can', 0, '$1,600', 'HOLD TO BUY')}</div></div></div>
</div>`;
$('bs').innerHTML = [['can', 0, '$1,600', 'HOLD TO BUY', 0, 'Rest'], ['can', 0, '$1,600', 'HOLD TO BUY', 1, 'Pressed'], ['can', 0.6, '$1,600', 'HOLD TO BUY', 1, 'Holding'], ['cant', 0.74, '$1,600', '$420 TO GO', 0, 'Not yet']].map(([s, h, p, l, d, t]) => `<div>${hold(s, h, p, l, d)}<small>${t}</small></div>`).join('') +
  [['Claim', 'go'], ['Reset', 'hot'], ['Gold', 'gold'], ['Sound', 'paper']].map(([t, tone]) => `<div>${keyHtml(t, { tone })}<small>${tone}</small></div>`).join('');
