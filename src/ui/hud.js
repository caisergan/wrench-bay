// HUD: pause + cash pill, gems pill, garage / town card, fame badge + map button (once the town is open), streak chip,
// hint + status chips, boost buttons, mission/shop buttons.
import { state, activateBoost, progress, shopName, streakMult } from '../core/state.js';
import { events } from '../core/events.js';
import { BOOSTS } from '../config.js';
import { ICON } from './icons.js';
import { fmt, mmss, html } from './format.js';
import { barHtml, setBar, counter } from './kit.js';
import { sfx } from './audio.js';
import { toast } from './toast.js';
import { T } from './townstate.js';
import { setDefaultHint } from './guidance.js';

function bump(el) {
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(.97)' }, { transform: 'scale(1)' }],
    { duration: 320, easing: 'ease-out' });
}

export function buildHud(root, api) {
  const ic = (key) => `<span class="hud-ic">${ICON[key]}</span>`;
  const side = (cls, attr, key, name, extra = '') => `
      <button class="${cls} tabbed" data-ui ${attr}><span class="kit-sticker">${extra}${ic(key)}</span>${name}</button>`;
  const boost = (kind, key, name) => side('side-btn boost', `data-boost="${kind}"`, key, `<span><b>${name}</b><em></em></span>`, '<i class="lvl"><i></i></i>');
  const hud = html(`
  <div class="hud">
    <div class="hud-top">
      <button class="sq kit-sticker" data-ui data-act="pause" aria-label="Pause">${ic('pause')}</button>
      <div class="money cash-pill kit-sticker" data-ui>${ic('cash')}<b class="kit-count">0</b></div>
      <span class="spacer"></span>
      <button class="money gem-pill kit-sticker" data-ui data-act="gems" aria-label="Shop">${ic('gem')}<b class="kit-count">0</b><em></em></button>
    </div>
    <div class="goal">
      <button class="fame-badge kit-sticker" data-ui data-act="fame" hidden aria-label="Fame">
        <svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="23.5"/><circle class="fb-fg" cx="28" cy="28" r="23.5" pathLength="100"/></svg>
        <span class="fb-star">${ICON.star}</span><b>0</b>
      </button>
      <div class="card kit-sticker on-shell" data-ui>
        <div class="card-row"><span class="card-name"></span><span class="card-count"></span></div>
        ${barHtml(0)}
      </div>
      <button class="map-btn tabbed" data-ui data-act="map" hidden aria-label="Town map"><span class="kit-sticker">${ic('map')}</span><span>Map</span></button>
    </div>
    <div class="stack">
      <div class="streak kit-sticker" data-ui>${ic('flame')}<b>x1</b><small></small></div>
      <div class="hint-pill kit-sticker">${ic('arrowUp')}<span class="hint-t"></span></div>
    </div>
    <div class="col col-left">${side('side-btn', 'data-act="missions"', 'clipboard', '<span>Missions</span>', '<u class="kit-badge">!</u>')}${side('side-btn', 'data-act="shop"', 'bag', '<span>Shop</span>')}
    </div>
    <div class="col col-right">${boost('income', 'x2', '2x Income')}${boost('speed', 'bolt', 'Speed')}
    </div>
  </div>`);
  root.appendChild(hud);

  const $ = (s) => hud.querySelector(s);
  const cashB = $('.cash-pill b'), cashPill = $('.cash-pill');
  const gemB = $('.gem-pill b'), gemPill = $('.gem-pill');
  const cardName = $('.card-name'), cardCount = $('.card-count'), cardBar = $('.card .kit-bar');
  const fameBtn = $('.fame-badge'), mapBtn = $('.map-btn');
  const fameNum = fameBtn.querySelector('b'), fameRing = fameBtn.querySelector('.fb-fg');

  const setCash = counter(cashB, fmt), setGems = counter(gemB, fmt);
  setCash(state.cash, true); setGems(state.gems, true);

  events.on('cash:changed', (e) => { setCash(e.cash); if (e.delta) bump(cashPill); });
  events.on('gems:changed', (e) => { setGems(e.gems); if (e.delta) bump(gemPill); });

  let garageP = progress();
  // The card shows garage progress; once the garage is complete it switches to town progress (owned levels / all levels
  // and the cheapest next goal).
  function renderCard() {
    let name, done, total;
    if (T.garageDone() && T.townOpen()) {
      const tp = T.townProgress();
      const nx = tp.next && (tp.next.name || tp.next.label);
      name = nx ? 'Next: ' + nx : 'Harbor Town';
      done = tp.done; total = tp.total;
      hud.classList.add('town-card');
    } else {
      name = garageP.name || shopName(); done = garageP.done; total = garageP.total;
      hud.classList.remove('town-card');
    }
    if (cardName.textContent !== name) cardName.textContent = name;
    cardCount.textContent = `${done}/${total}`;
    setBar(cardBar, total ? done / total : 0);
  }
  function setProgress(p) { garageP = p || progress(); renderCard(); }
  setProgress(progress());
  events.on('progress:changed', setProgress);
  events.on('shop:changed', () => { setProgress(progress()); refreshTown(); });
  ['garage:complete', 'property:changed', 'townunlock', 'town:opened'].forEach((e) => events.on(e, renderCard));

  // ---- fame badge + map button: hidden until the town is open ----
  function renderFame(e) {
    const f = T.fameProgress();
    const frac = Math.max(0, Math.min(1, f.frac != null ? f.frac : f.need ? f.xp / f.need : 0));
    fameNum.textContent = f.level;
    fameRing.style.strokeDashoffset = String(100 - frac * 100);
    if (e && e.delta > 0) {
      fameBtn.querySelector('.fb-star').animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-14deg) scale(1.3)' }, { transform: 'rotate(0) scale(1)' }], { duration: 360, easing: 'ease-out' });
    }
  }
  let townShown = false;
  function refreshTown(pop) {
    const open = T.townOpen();
    if (open !== townShown) {
      townShown = open;
      fameBtn.hidden = mapBtn.hidden = !open;
      hud.classList.toggle('town-open', open);
      if (open && pop) for (const b of [fameBtn, mapBtn]) b.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
    }
    if (open) renderFame();
    renderCard();
  }
  refreshTown();
  events.on('town:opened', () => refreshTown(true));
  events.on('fame:changed', (e) => { if (townShown) renderFame(e); });
  events.on('fame:levelup', () => { if (townShown) renderFame(); });

  // ---- streak chip: hidden at 0, bumps up, visibly breaks on reset ----
  const chip = $('.streak'), chipB = chip.querySelector('b'), chipS = chip.querySelector('small');
  let lastStreak = 0, lastMult = 1, breakAnim = null, calmT = 0;
  const multTxt = (m) => 'x' + +m.toFixed(2);
  function onStreak(e) {
    const n = e.streak | 0, mult = e.mult || 1;
    if (breakAnim) { breakAnim.cancel(); breakAnim = null; chip.classList.remove('breaking'); }
    if (n <= 0) {
      if (lastStreak > 0) {
        // break: grey out, shake, drop away
        chipB.textContent = multTxt(lastMult);
        chip.classList.add('breaking', 'on');
        sfx('error');
        breakAnim = chip.animate([
          { transform: 'translateX(0) rotate(0)', opacity: 1, offset: 0 },
          { transform: 'translateX(-7px) rotate(-6deg)', offset: .1 },
          { transform: 'translateX(7px) rotate(6deg)', offset: .22 },
          { transform: 'translateX(-5px) rotate(-4deg)', offset: .34 },
          { transform: 'translateX(4px) rotate(3deg)', offset: .46 },
          { transform: 'translateY(0) rotate(0)', opacity: 1, offset: .55 },
          { transform: 'translateY(26px) rotate(14deg) scale(.7)', opacity: 0, offset: 1 },
        ], { duration: 900, easing: 'ease-in' });
        breakAnim.onfinish = () => { breakAnim = null; chip.classList.remove('breaking', 'on', 'hot'); };
      } else chip.classList.remove('on', 'hot');
      lastStreak = 0; lastMult = 1;
      return;
    }
    chipB.textContent = multTxt(mult);
    chipS.textContent = n >= 2 ? n + ' in a row' : '';
    chip.classList.add('on');
    chip.classList.remove('calm'); clearTimeout(calmT); calmT = setTimeout(() => chip.classList.add('calm'), 3500);      // the words only while it is news
    chip.classList.toggle('hot', n >= 5);
    if (n > lastStreak) {
      chip.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3) rotate(-4deg)' }, { transform: 'scale(.96)' }, { transform: 'scale(1)' }],
        { duration: 380, easing: 'ease-out' });
    }
    lastStreak = n; lastMult = mult;
  }
  events.on('streak:changed', onStreak);
  if (state.streak > 0) onStreak({ streak: state.streak, mult: streakMult() });

  // ---- driving hint: the default text of the hint pill while a customer's car is driven (ui.hint() overrides it) ----
  const whereTo = (e) => (e?.facility === 'vip' ? (e.free === false ? 'No free gold lift' : 'To a gold lift, gently!') : e?.facility === 'paint' ? (e.free === false ? 'All booths are busy' : 'Drive into a free spray booth!') : e?.free === false ? 'All lifts are busy' : 'Drive to a free lift!');
  events.on('drive:start', (e) => setDefaultHint(e?.own ? null : whereTo(e)));
  events.on('drive:bays', (e) => setDefaultHint(whereTo(e)));      // a lift became free, or the last one was taken
  events.on('drive:end', () => setDefaultHint(null));

  // ---- boosts ----
  const boostEls = {};
  hud.querySelectorAll('[data-boost]').forEach((b) => { boostEls[b.dataset.boost] = b; });
  function refreshBoosts() {
    const now = Date.now();
    for (const kind of ['income', 'speed']) {
      const el = boostEls[kind], em = el.querySelector('em'), cfg = BOOSTS[kind];
      const until = state.boosts[kind + 'Until'], ready = state.boosts[kind + 'ReadyAt'];
      let st = 'ready', txt = '', p = 0;
      if (now < until) { st = 'active'; txt = mmss((until - now) / 1000); p = (until - now) / 1000 / cfg.duration; }
      else if (now < ready) { st = 'cooldown'; txt = mmss((ready - now) / 1000); p = 1 - (ready - now) / 1000 / cfg.cooldown; }
      if (el.dataset.state !== st) el.dataset.state = st;
      if (em.textContent !== txt) em.textContent = txt;
      const lvl = Math.round((1 - Math.max(0, Math.min(1, p))) * 100);
      if (el.lvl !== lvl) { el.lvl = lvl; el.querySelector('.lvl i').style.transform = `translateY(${lvl}%)`; }
    }
  }
  refreshBoosts();
  setInterval(refreshBoosts, 500);
  events.on('boosts:changed', refreshBoosts);

  hud.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.boost) {
      const kind = t.dataset.boost;
      if (activateBoost(kind)) {
        sfx('upgrade');
        toast(kind === 'income' ? `2x Income for ${mmss(BOOSTS.income.duration)}!` : `Speed boost for ${mmss(BOOSTS.speed.duration)}!`);
      } else sfx('error');
      refreshBoosts();
      return;
    }
    const act = t.dataset.act;
    if (act === 'fame') api.openFame && api.openFame();
    else if (act === 'map') api.openMap && api.openMap();
    else if (act === 'pause') api.openPause();
    else if (act === 'missions') api.openMissions();
    else if (act === 'shop' || act === 'gems') api.openShop();
  });

  return {
    el: hud,
    setBadge(on) { hud.querySelector('.kit-badge').classList.toggle('on', !!on); },
    setHidden(h) { hud.classList.toggle('away', h); },
  };
}
