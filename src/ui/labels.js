// Pooled world-anchored HTML labels + floating texts. All positions are updated in ONE onUpdate callback.
import * as THREE from 'three';
import { onUpdate, worldToScreen } from '../core/engine.js';
import { ICON } from './icons.js';
import { fmt, html } from './format.js';
import { MOODS, addJobApi, jobHtml } from './label-job.js';

let layer = null, floatLayer = null;
const active = new Set();
const pools = {};   // kind -> [label]
const _p = new THREE.Vector3();

function ensureLayers() {
  if (layer) return;
  const ui = document.getElementById('ui');
  layer = html('<div class="layer labels"></div>');
  floatLayer = html('<div class="layer floats"></div>');
  ui.append(layer, floatLayer);
  onUpdate(update);
}

const ANCHOR = {
  price: 'translate(-50%,-50%)',
  job: 'translate(-50%,-100%)',
  max: 'translate(-50%,-100%)',
  info: 'translate(-50%,-100%)',
  station: 'translate(-50%,-100%)',
  emote: 'translate(-50%,-100%)',
  tag: 'translate(-50%,-50%)',
  till: 'translate(-50%,-100%)',
  timer: 'translate(-50%,-50%)',
  stars: 'translate(-50%,-100%)',
  call: 'translate(-50%,-100%)',
};
const BAR_KINDS = new Set(['price', 'till', 'tag', 'call']);
// Bubbles that float over cars and stations go see-through while they cover the player's character on screen (see
// seeThrough). Not the player's own tags (max, info) and not the pad / till labels the player stands on to pay.
const SEE_KINDS = new Set(['job', 'stars', 'call', 'emote', 'station', 'timer']);
const EMOTES = { happy: ICON.happy, angry: ICON.angry, wait: ICON.wait, star: ICON.star };

function build(kind) {
  switch (kind) {
    case 'price':
      return html(`<div class="wl wl-price"><div class="wl-cash">${ICON.cash}<b></b><div class="bar"><i></i></div></div></div>`);
    case 'job':
      return html(jobHtml());
    case 'max':
      return html('<div class="wl wl-max"><b>MAX</b></div>');
    case 'station':
      return html('<div class="wl wl-station"><div class="pill"><span class="st-i"></span><b></b></div></div>');
    case 'emote':
      return html('<div class="wl wl-emote"><div class="bubble"></div></div>');
    case 'tag':
      // building pad tag: lies ON the pay pad (never above it, where the building is). Icon + price; close by it also
      // shows the name (+ level). The details are in the pay dock (paydock.js) while the player stands on the pad.
      return html('<div class="wl wl-tag" data-k="buy"><div class="gt"><span class="gt-i"><span class="gt-ic"></span><span class="gt-badge"></span></span>' +
        '<span class="gt-name"><b></b><span class="gt-lv"></span></span><span class="gt-sep"></span><span class="gt-p"><em></em></span><span class="gt-n"></span>' +
        `<span class="gt-fame">${ICON.star}<em></em></span><span class="bar"><i></i></span></div></div>`);
    case 'till':
      return html(`<div class="wl wl-till"><div class="wl-cash"><s class="tl-i">${ICON.coins}</s><b></b><div class="bar"><i></i></div></div></div>`);
    case 'timer':
      return html('<div class="wl wl-timer"><div class="ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="tr-bg" cx="20" cy="20" r="16"/>' +
        '<circle class="tr-fg" cx="20" cy="20" r="16" pathLength="100"/></svg><s class="tr-i"></s><b></b><s class="tr-m" hidden></s></div></div>');
    case 'fill':                                       // the counter of the pump, the time of a pit stop: a bare number
      return html('<div class="wl wl-fill"><b></b></div>');
    case 'stars':
      return html('<div class="wl wl-stars"><div class="bubble"><i></i><i></i><i></i></div></div>');
    case 'call':
      return html(`<div class="wl wl-call"><div class="bubble"><span class="cc"><s class="ci">${ICON.phone}</s></span><div class="cm"><b>Rescue call</b><div class="bar"><i></i></div></div></div></div>`);
    default:
      return html('<div class="wl wl-info"><b></b></div>');
  }
}

function makeLabel(kind) {
  const el = build(kind);
  const txt = kind === 'emote' || kind === 'stars' || kind === 'tag' ? null : el.querySelector('b');
  // price / till / tag / call: fill bar (job bubbles show work progress inside the active part tile, see addJobApi)
  const bar = BAR_KINDS.has(kind) ? el.querySelector('.bar i') : null;
  const L = {
    kind, el, txt, bar, anchor: ANCHOR[kind] || ANCHOR.info,
    pos: new THREE.Vector3(), has: false, wantVisible: true, shown: false,
    lx: NaN, ly: NaN, text: null, prog: -1, icon: null,
    setText(s) {
      if (typeof s === 'number') s = kind === 'price' || kind === 'till' ? '$' + fmt(s) : String(s);
      s = String(s ?? '');
      if (s === L.text) return L;
      L.text = s;
      if (kind === 'max' || kind === 'job' || kind === 'stars' || kind === 'tag') return L;
      if (kind === 'call') { txt.textContent = s || 'Rescue call'; return L; }
      if (kind === 'emote') { bubbleEl.innerHTML = EMOTES[s] || EMOTES.happy; bubbleEl.dataset.e = EMOTES[s] ? s : 'happy'; return L; }
      if (kind === 'station') {      // a full shelf is good news: the quietest state; an empty one says so
        const full = s.toUpperCase() === 'FULL', n = full ? 9 : parseInt(s, 10);
        txt.textContent = full ? 'Full' : s;
        el.classList.toggle('full', full); el.classList.toggle('none', n === 0); el.classList.toggle('low', n === 1);
        return L;
      }
      txt.textContent = s;
      return L;
    },
    setIcon(name) {
      if (name === L.icon) return L;
      if (kind === 'station') { L.icon = name; stIcon.innerHTML = ICON[name] || ''; }
      else if (kind === 'timer' || kind === 'till' || kind === 'call') {
        L.icon = name;
        const host = el.querySelector(kind === 'timer' ? '.tr-i' : kind === 'till' ? '.tl-i' : '.ci');
        host.innerHTML = ICON[name] || '';
        if (kind === 'timer') el.classList.toggle('has-i', !!ICON[name]);
      }
      return L;
    },
    setPos(v) { if (v) { L.pos.set(v.x, v.y, v.z); L.has = true; } return L; },
    setVisible(b) { L.wantVisible = !!b; if (!b) L.hide(); return L; },
    setProgress(p) {
      if (kind === 'job') return L.setWork(p);
      p = Math.max(0, Math.min(1, p || 0));
      if (Math.abs(p - L.prog) < 0.002 && !(p === 0 && L.prog !== 0)) return L;
      L.prog = p;
      if (kind === 'timer') { ringFg.style.strokeDashoffset = String(100 - p * 100); el.dataset.b = p < 0.2 ? 'low' : p < 0.5 ? 'mid' : 'hi'; return L; }
      if (!bar) return L;
      bar.style.transform = `scaleX(${p})`;
      if (kind === 'till') el.classList.toggle('full', p >= 0.999);
      else if (kind === 'tag') el.classList.toggle('part', p > 0.001 && p < 0.999);
      else if (kind === 'call') { el.dataset.b = p < 0.25 ? 'low' : p < 0.55 ? 'mid' : 'hi'; }
      return L;
    },
    hide() { if (L.shown) { L.shown = false; el.classList.remove('on'); } },
    remove() {
      if (!active.delete(L)) return;
      L.hide();
      if (L.see) { L.see = false; el.classList.remove('see'); }
      L.solid = false;
      L.lx = L.ly = NaN; L.has = false; L.text = null; L.prog = -1; L.icon = null;
      if (bar) bar.style.transform = 'scaleX(0)';
      if (kind === 'job') L.resetJob();
      if (L.resetKind) L.resetKind();
      if (kind === 'station') { el.classList.remove('full', 'none', 'low'); stIcon.innerHTML = ''; }
      if (kind === 'timer' || kind === 'till' || kind === 'call') {
        el.querySelector(kind === 'timer' ? '.tr-i' : kind === 'till' ? '.tl-i' : '.ci').innerHTML = kind === 'till' ? ICON.coins : kind === 'call' ? ICON.phone : '';
        el.classList.remove('has-i', 'full'); delete el.dataset.b;
      }
      pools[kind].push(L);
    },
  };
  const bubbleEl = kind === 'emote' ? el.querySelector('.bubble') : null;
  const ringFg = kind === 'timer' ? el.querySelector('.tr-fg') : null;
  const stIcon = kind === 'station' ? el.querySelector('.st-i') : null;
  if (kind === 'job') addJobApi(L, el);
  else if (kind === 'timer') addTimerApi(L, el);
  else if (kind === 'tag') addTagApi(L, el);
  else if (kind === 'stars') addStarsApi(L, el);
  // every label answers every setter, so a caller never has to know which kind it holds (unknown kinds must not throw)
  for (const m of ['setJobs', 'setPatience', 'setVip', 'setBonus', 'setStars', 'setInfo', 'setWork', 'setNear', 'setSolid', 'setCan', 'setTint', 'setMood', 'setExpress', 'setMystery']) if (!L[m]) L[m] = () => L;
  layer.appendChild(el);
  // box size (see-through test, labelBoxes): measured by a ResizeObserver, so nothing here ever forces a layout
  L.w = 0; L.h = 0;
  L.ay = L.anchor.includes('-100%') ? 1 : 0.5;   // how much of the box sits above the anchor point
  byEl.set(el, L);
  sizes.observe(el);
  if (SEE_KINDS.has(kind)) {
    L.see = false;
    // solid: stays opaque even over the player (a job bubble while that car is being repaired: watch the progress)
    L.solid = false;
    L.setSolid = (v) => { L.solid = !!v; return L; };
  }
  return L;
}

// ---- timer ring extras: a tint (the ring + an icon painted with var(--c)) and an owner mood badge on its corner ----
// tinted: the ring is that colour instead of green / amber / coral by level and never pulses for being low (a work
// progress ring starts empty, it is not running out); the mood badge pulses instead once patience is low.
function addTimerApi(L, el) {
  const badge = el.querySelector('.tr-m');
  let tint = null, band = '';
  L.setTint = (css) => {
    css = css || null;
    if (css === tint) return L;
    tint = css;
    el.classList.toggle('tinted', !!css);
    if (css) el.style.setProperty('--c', css); else el.style.removeProperty('--c');
    return L;
  };
  /** p = patience 0..1, or -1 / null to hide the badge. */
  L.setMood = (p) => {
    const b = p == null || p < 0 ? '' : p <= 0 ? 'zero' : p < 0.25 ? 'low' : p < 0.55 ? 'mid' : 'hi';
    if (b === band) return L;
    band = b;
    badge.hidden = !b;
    badge.innerHTML = b ? MOODS[b] : '';
    if (b) el.dataset.m = b; else delete el.dataset.m;
    return L;
  };
  L.resetKind = () => { L.setTint(null); L.setMood(-1); };
}

// ---- see-through: a bubble covering the player's character fades, so you can always see yourself move ----
const SEE_H = 1.65;    // character height (top of the head, measured 1.63), world units
const SEE_R = 0.38;    // character half width / depth
const SEE_GAP = 6;     // px a faded bubble must clear the character by before it comes back (no flicker on the edge)
const byEl = new WeakMap();
const sizes = new ResizeObserver((entries) => {
  for (const e of entries) {
    const L = byEl.get(e.target);
    const b = e.borderBoxSize?.[0];
    if (L) { L.w = b ? b.inlineSize : e.contentRect.width; L.h = b ? b.blockSize : e.contentRect.height; }
  }
});
let seeObj = null;
const seeBox = { x0: 0, y0: 0, x1: 0, y1: 0, on: false };

/** Fade SEE_KINDS bubbles while they cover this Object3D (the player's character) on screen. null switches it off. */
export function seeThrough(obj) { seeObj = obj || null; }

// the character's screen box: feet at the front edge to the top of the head at the back edge, one radius each side
function updateSeeBox() {
  seeBox.on = false;
  if (!seeObj || !seeObj.visible) return;
  const p = seeObj.position;
  const feet = worldToScreen(_p.set(p.x, p.y, p.z + SEE_R));
  if (!feet.visible) return;
  const fy = feet.y;
  const head = worldToScreen(_p.set(p.x, p.y + SEE_H, p.z - SEE_R));
  const hy = head.y, cx = head.x;
  const side = worldToScreen(_p.set(p.x + SEE_R, p.y + SEE_H * 0.5, p.z));
  const hw = Math.abs(side.x - cx);
  seeBox.x0 = cx - hw; seeBox.x1 = cx + hw;
  seeBox.y0 = Math.min(hy, fy); seeBox.y1 = Math.max(hy, fy);
  seeBox.on = true;
}

function coversPlayer(L, x, y) {
  if (!seeBox.on || !L.w) return false;
  const g = L.see ? SEE_GAP : 0;
  const x0 = x - L.w * 0.5, y0 = y - L.h * L.ay;
  return x0 - g < seeBox.x1 && x0 + L.w + g > seeBox.x0 && y0 - g < seeBox.y1 && y0 + L.h + g > seeBox.y0;
}

// ---- pad tag: icon + price on the pad; close by (setNear) also the name and the level ----
// info = { name, icon (ICON key), price, fame, locked, level, reason, up?, pic?, color? }. level > 1 = an upgrade
// (arrow badge, "Lv n"); up = an upgrade without levels (unlock-chain pads). pic: the icon is a picture of what you buy;
// color = var(--c) for icons that use it (the paint canister). locked: grey with a padlock badge; for reason 'fame' it
// shows the fame level it needs in a gold star (like the HUD badge) instead of the price. The gold line at the foot shows a
// part payment (setProgress), kept while you are away. setCan(true | false | null): gold rim and cell, and it hops now and
// then (you can pay the rest now) / the price is dimmed (you can't yet) / neither. board: an upgrade board's tag
// (game/board.js): no price; a coral count (how many things you can afford there) when > 0; the name only close by, as on
// every tag. Look: labels.css.
function addTagApi(L, el) {
  const ic = el.querySelector('.gt-ic'), badge = el.querySelector('.gt-badge'), name = el.querySelector('.gt-name b');
  const lv = el.querySelector('.gt-lv'), price = el.querySelector('.gt-p em'), fame = el.querySelector('.gt-fame em');
  const cnt = el.querySelector('.gt-n');
  let last = '', near = false, can = null;
  L.setInfo = (info) => {
    info = info || {};
    const key = JSON.stringify([info.name, info.icon, info.price, info.fame, !!info.locked, info.level, info.reason, !!info.up, !!info.pic, info.color, !!info.board, info.count]);
    if (key === last) return L;
    last = key;
    el.dataset.m = info.board ? 'board' : '';
    cnt.textContent = info.board && info.count > 0 ? String(info.count) : '';
    const lvUp = (info.level | 0) > 1, up = lvUp || !!info.up, k = info.locked ? 'lock' : up ? 'up' : 'buy';
    if (el.dataset.k !== k) { el.dataset.k = k; badge.innerHTML = k === 'lock' ? ICON.lock : k === 'up' ? ICON.arrowUp : ''; }
    el.dataset.r = info.locked ? info.reason || 'fame' : '';
    el.classList.toggle('pic', !!info.pic);
    ic.innerHTML = ICON[info.icon] || ICON.tag;
    if (info.color) ic.style.setProperty('--c', info.color); else ic.style.removeProperty('--c');
    name.textContent = info.name || '';
    lv.textContent = lvUp ? 'Lv ' + info.level : '';
    lv.hidden = !lvUp;
    price.textContent = '$' + fmt(info.price || 0);
    fame.textContent = info.fame ? String(info.fame) : '';
    return L;
  };
  L.setNear = (b) => { b = !!b; if (b !== near) { near = b; el.classList.toggle('near', b); } return L; };
  L.setCan = (b) => {
    b = b == null ? null : !!b;
    if (b !== can) { can = b; el.classList.toggle('can', b === true); el.classList.toggle('cant', b === false); }
    return L;
  };
  L.resetKind = () => {
    last = ''; near = false; can = null; L.ax = L.dy = 0; L.off = L.back = false;
    el.classList.remove('back', 'near', 'part', 'pic', 'can', 'cant'); el.dataset.k = 'buy'; el.dataset.r = ''; el.dataset.m = ''; badge.innerHTML = ''; name.textContent = '';
    cnt.textContent = '';
    ic.style.removeProperty('--c');
  };
}

// ---- three-star judge for a VIP job: [careful, fast, spotless], each true (earned) | false (lost) | null (pending) ----
function addStarsApi(L, el) {
  const cells = [...el.querySelectorAll('.bubble i')];
  const NAMES = ['Careful', 'Fast', 'Spotless'];
  const cur = [undefined, undefined, undefined];
  cells.forEach((c, i) => { c.title = NAMES[i]; });
  L.setStars = (arr) => {
    arr = arr || [];
    for (let i = 0; i < 3; i++) {
      const v = arr[i] === true ? true : arr[i] === false ? false : null;
      if (v === cur[i]) continue;
      const was = cur[i];
      cur[i] = v;
      cells[i].innerHTML = v === true ? ICON.starGold : v === false ? ICON.starLost : ICON.starEmpty;
      cells[i].dataset.s = v === true ? 'yes' : v === false ? 'no' : 'wait';
      if (was !== undefined) { cells[i].classList.remove('pop', 'lose'); void cells[i].offsetWidth; cells[i].classList.add(v === true ? 'pop' : 'lose'); }
    }
    el.classList.toggle('perfect', cur[0] === true && cur[1] === true && cur[2] === true);
    return L;
  };
  L.resetKind = () => { cur[0] = cur[1] = cur[2] = undefined; L.setStars([]); cells.forEach((c) => c.classList.remove('pop', 'lose')); };
  L.setStars([]);
}

export function label(opts = {}) {
  ensureLayers();
  const kind = opts.kind || 'info';
  const pool = (pools[kind] ||= []);
  const L = pool.pop() || makeLabel(kind);
  L.wantVisible = true;
  L.setText(opts.text ?? '');
  if (opts.worldPos) L.setPos(opts.worldPos);
  if (opts.icon && L.setIcon) L.setIcon(opts.icon);
  L.setProgress(0);
  active.add(L);
  return L;
}

// ---- a job bubble always wins: the tag of a pay pad beside it (icon and price, near: the name) moves out from under it, up to ASIDE px to the
// side or down; where that is not enough it steps back until the car has gone ----
const ASIDE = 46, CLEAR = 4;
const jobs = [];
function aside(L, x, y, now) {
  const w = L.w / 2 + CLEAR, h = L.h / 2 + CLEAR, k = Math.min(1, (now - (L.asideT || now)) / 90); L.asideT = now;
  let dx = 0, dy = 0, back = false;
  for (const J of jobs) {
    const x0 = J.lx - J.w / 2, x1 = x0 + J.w, y0 = J.ly - J.h, y1 = J.ly, g = L.off ? 0 : 1;      // (one pixel more to begin than to stay)
    if (x + dx + w - g <= x0 || x + dx - w + g >= x1 || y + dy + h - g <= y0 || y + dy - h + g >= y1) continue;
    const right = x1 - (x + dx - w), left = x + dx + w - x0, down = y1 - (y + dy - h);
    const side = Math.min(right, left), d = Math.min(side, down);
    if (d > ASIDE) { back = true; break; }
    if (d === down) dy += down; else dx += right < left ? right : -left;
    if (Math.abs(dx) > ASIDE || Math.abs(dy) > ASIDE) { back = true; break; }
  }
  L.off = back || dx !== 0 || dy !== 0;
  if (back) dx = dy = 0;
  L.ax = (L.ax || 0) + (dx - (L.ax || 0)) * k; L.dy = (L.dy || 0) + (dy - (L.dy || 0)) * k;
  if (Math.abs(L.ax - dx) < 0.3) L.ax = dx; if (Math.abs(L.dy - dy) < 0.3) L.dy = dy;
  if (back !== !!L.back) { L.back = back; L.el.classList.toggle('back', back); }
}

function update() {
  updateSeeBox();
  const now = performance.now(); jobs.length = 0;
  for (const L of active) if (L.kind === 'job' && L.shown && L.w) jobs.push(L);
  for (const L of active) {
    if (!L.wantVisible || !L.has) continue;
    const s = worldToScreen(L.pos);
    if (!s.visible) { L.hide(); continue; }
    let x = Math.round(s.x * 10) / 10, y = Math.round(s.y * 10) / 10;
    if (L.kind === 'tag' && L.w) { aside(L, x, y, now); x = Math.round((x + L.ax) * 10) / 10; y = Math.round((y + L.dy) * 10) / 10; }
    if (x !== L.lx || y !== L.ly) {
      L.lx = x; L.ly = y;
      L.el.style.transform = `translate3d(${x}px,${y}px,0) ${L.anchor}`;
    }
    if (!L.shown) { L.shown = true; L.el.classList.add('on'); }
    if (L.see !== undefined) {
      const see = !L.solid && coversPlayer(L, x, y);
      if (see !== L.see) { L.see = see; L.el.classList.toggle('see', see); }
    }
  }
}

/**
 * The labels on screen near (x, y), in pixels: the guide's pin leans out of their way (game/guide-show.js). Writes x0, y0, x1, y1 of
 * each into `out` and returns how many.
 */
export function labelBoxes(x, y, reach, out) {
  let n = 0;
  for (const L of active) {
    if (!L.shown || !L.w || (n + 2) * 4 > out.length || (L.kind === 'station' && L.el.classList.contains('full'))) continue;
    const x0 = L.lx - L.w / 2, y0 = L.ly - L.h * L.ay;
    if (x0 > x + reach || x0 + L.w < x - reach || y0 > y + reach || y0 + L.h < y - reach) continue;
    out[n * 4] = x0; out[n * 4 + 1] = y0; out[n * 4 + 2] = x0 + L.w; out[n * 4 + 3] = y0 + L.h; n++;
  }
  return n;
}

// ---- floating texts ----
const floatPool = [], floats = [];      // floats: what has just come up { x, y, w, t }
const FT = { h: 34, stay: 750 };        // px a line needs; ms after which it has risen out of the way
export function floatText(worldPos, text, kind = 'cash') {
  ensureLayers();
  if (!worldPos) return;
  const s = worldToScreen(_p.set(worldPos.x, worldPos.y, worldPos.z));
  if (!s.visible) return;
  let el = floatPool.pop();
  if (!el) {
    el = html('<div class="ft"><span></span></div>');
    el.addEventListener('animationend', () => { el.classList.remove('go'); el.remove(); floatPool.push(el); });
  }
  const span = el.firstChild;
  span.className = 'ft-' + kind;
  span.textContent = text;
  // several in one moment (a tip, "All served!", the till): one below the other, never on top of each other
  const now = performance.now(), w = text.length * 14 + 12; let y = s.y;
  for (let i = floats.length - 1; i >= 0; i--) if (now - floats[i].t > FT.stay || floats.length > 12) floats.splice(i, 1);
  floats.sort((a, b) => a.y - b.y); for (const f of floats) if (Math.abs(f.x - s.x) < (f.w + w) / 2 && Math.abs(f.y - y) < FT.h) y = f.y + FT.h;      // (from top to bottom, once)
  floats.push({ x: s.x, y, w, t: now });
  el.style.transform = `translate3d(${s.x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`;
  floatLayer.appendChild(el);
  el.classList.remove('go');
  void el.offsetWidth;   // restart animation (rare, once per spawn)
  el.classList.add('go');
}
