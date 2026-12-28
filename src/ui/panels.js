// Modal panels: missions, shop, upgrade board (board.js), pause menu, garage complete, welcome back.
import {
  state, save, resetSave, addCash, addGems, shopMult, progress, pendingOffline, claimOffline,
} from '../core/state.js';
import { events } from '../core/events.js';
import { missions as dailyMissions, claimMission } from '../core/missions.js';
import { BOOSTS, SHOP_NAMES, ECONOMY } from '../config.js';
import { ICON } from './icons.js';
import { fmt, html } from './format.js';
import { sfx, isMuted, setMuted, unlockAudio } from './audio.js';
import { toast } from './toast.js';
import { flags, pauseGame, refreshInput } from './uistate.js';
import { makeModal } from './modal.js';
import { barHtml, bindHold, burst, cancelHold, confettiHtml, holdHtml, makeKey, nudge, paintHold, setBar } from './kit.js';
import { pic } from './pics/index.js';
import { buildTownPanels } from './panels-town.js';
import { buildBoard } from './board.js';
import { buildViewPick } from './title.js';
import { canChooseView } from '../core/view.js';
import { canVibrate, vibrationOn, setVibration } from '../core/platform.js';

export function buildPanels(root, hud) {
  // ================= MISSIONS =================
  const missions = makeModal({ title: 'Daily Missions', icon: ICON.clipboard, cls: 'missions', tone: 'gold', sub: 'New every day. Rewards: gems.' });
  // Which missions, how far, claiming: core/missions.js. Here: their words and pictures.
  const MISSION = {
    repair: [pic('sedan') || ICON.car, (n) => `Repair ${n} cars`],
    earn: [ICON.cash, (n) => `Earn $${fmt(n)}`],
    unlock: [pic('lift') || ICON.lock, (n) => `Buy ${n} new things`],
    vip: [pic('vip') || ICON.crown, (n) => `Repair ${n} VIP cars`],
    streak: [ICON.flame, (n) => `Reach a streak of ${n}`],
    jobs: [ICON.wrench, (n) => `Finish ${n} repair jobs`],
    't-rescue': [ICON.tow, (n) => `Rescue ${n} stranded cars`],
    't-respray': [ICON.paintShop, (n) => `Respray ${n} cars`],
    't-wash': [ICON.wash, (n) => `Wash ${n} cars`],
    't-perfect': [ICON.starGold, (n) => `Give ${n} VIPs a perfect service`],
    't-tills': [ICON.coins, (n) => `Collect $${fmt(n)} from your tills`],
    't-classic': [ICON.junk, () => 'Restore a classic car'],
  };

  // Rows are built once and then only updated: the numbers move while the panel is open, and a row that is replaced under
  // the finger would swallow the tap on its Claim key.
  const rows = new Map();   // mission id -> { el, bar, num, state }
  function missionRow(d) {
    const el = html(`
      <div class="mi"><span class="mi-pic">${MISSION[d.id][0]}</span>
        <div class="mi-mid"><div class="mi-t"></div><div class="mi-p">${barHtml(0)}<span class="mi-n"></span></div></div>
        <div class="mi-r"></div></div>`);
    const q = (s) => el.querySelector(s);
    return { el, bar: q('.kit-bar'), num: q('.mi-n'), text: q('.mi-t'), right: q('.mi-r'), state: '' };
  }
  function claim(id) {
    const g = claimMission(id);
    if (!g) return;
    sfx('unlock');
    toast(`+${g} gems!`);
    renderMissions(); updateBadge();
    rows.get(id)?.el.classList.add('stamped');
  }
  function renderMissions() {
    const defs = dailyMissions();
    if (defs.length !== rows.size || defs.some((d) => !rows.has(d.id))) {
      rows.clear();
      for (const d of defs) rows.set(d.id, missionRow(d));
      missions.body.replaceChildren(...[...rows.values()].map((r) => r.el));
    }
    for (const d of defs) {
      const r = rows.get(d.id), p = d.progress, t = d.target, gems = d.gems, st = d.state;
      const num = `${fmt(p)}/${fmt(t)}`, text = MISSION[d.id][1](t);
      if (r.text.textContent !== text) r.text.textContent = text;
      if (r.num.textContent !== num) { r.num.textContent = num; setBar(r.bar, t ? p / t : 0); }
      if (r.state === st) continue;
      r.state = r.el.dataset.s = st;
      r.el.classList.remove('stamped');
      if (st === 'done') {
        const key = makeKey(`${ICON.gem}<b>${gems}</b>`, { tone: 'go', cls: 'claim', attr: `aria-label="Claim ${gems} gems"` });
        key.addEventListener('click', () => claim(d.id));
        r.right.replaceChildren(key);
      } else r.right.innerHTML = st === 'claimed' ? '<span class="mi-s">DONE</span>' : `<span class="mi-g">${ICON.gem}<b>${gems}</b></span>`;
    }
  }
  function updateBadge() {
    hud.setBadge(dailyMissions().some((d) => d.state === 'done'));
  }
  missions.onOpen = renderMissions;
  let mTimer = 0;
  const kickMissions = () => {
    if (mTimer) return;
    mTimer = setTimeout(() => { mTimer = 0; updateBadge(); if (missions.isOpen) renderMissions(); }, 250);
  };
  ['car:repaired', 'cash:changed', 'unlock', 'progress:changed', 'shop:changed', 'rescue:delivered', 'respray:done', 'vip:done', 'property:changed', 'town:opened', 'project:changed', 'streak:changed',
    'till:changed', 'upgrades:changed', 'townunlock', 'manager:hired', 'wash:done', 'missions:changed'].forEach((e) => events.on(e, kickMissions));
  updateBadge();

  // ================= SHOP: four packs on a rack, paid with gems =================
  const shop = makeModal({ title: 'Shop', icon: ICON.bag, cls: 'shop', extra: `<span class="sh-gems">${ICON.gem}<b></b></span>` });
  const shopGems = shop.el.querySelector('.sh-gems b');
  function giveBoost(kind) {
    const b = state.boosts, cfg = BOOSTS[kind], now = Date.now();
    const until = Math.max(now, b[kind + 'Until']) + cfg.duration * 1000;
    b[kind + 'Until'] = until;
    b[kind + 'ReadyAt'] = Math.max(b[kind + 'ReadyAt'], until);
    events.emit('boosts:changed', { ...b });
    save();
  }
  const SHOP = () => {
    const mult = shopMult();
    return [
      { icon: ICON.cash, name: `$${fmt(200 * mult)}`, sub: 'Pocket cash', cost: 10, give: () => addCash(200 * mult, undefined, { gift: true }), msg: `+$${fmt(200 * mult)}` },
      { icon: ICON.cash, name: `$${fmt(800 * mult)}`, sub: 'Cash bundle', cost: 30, give: () => addCash(800 * mult, undefined, { gift: true }), msg: `+$${fmt(800 * mult)}` },
      { icon: ICON.x2, name: '2x Income', sub: `Instant, ${Math.round(BOOSTS.income.duration / 60)} min`, cost: 15, give: () => giveBoost('income'), msg: '2x Income active!' },
      { icon: ICON.bolt, name: 'Speed boost', sub: `Instant, ${BOOSTS.speed.duration}s`, cost: 10, give: () => giveBoost('speed'), msg: 'Speed boost active!' },
    ];
  };
  const paintShop = () => {
    shopGems.textContent = fmt(state.gems);
    for (const c of shop.body.querySelectorAll('.sh-pack')) {
      paintHold(c.querySelector('.kit-hold'), +c.dataset.cost, state.gems, { sign: ICON.gem });
      c.toggleAttribute('data-can', state.gems >= +c.dataset.cost);
    }
  };
  // Built when it opens, after that only painted: a pack that is replaced under the finger would break the hold.
  function renderShop() {
    shop.body.replaceChildren(...SHOP().map((it) => {
      const c = html(`<div class="sh-pack kit-card" data-cost="${it.cost}"><span class="kit-blister">${it.icon}</span><b class="sh-name">${it.name}</b><span class="sh-sub">${it.sub}</span>${holdHtml()}</div>`);
      bindHold(c.querySelector('.kit-hold'), (key) => {
        if (state.gems < it.cost) { sfx('error'); nudge(key); return; }
        addGems(-it.cost); it.give(); sfx('cash'); toast(it.msg); save();
        burst(shop.fx, key, 18);
        c.classList.remove('bought'); void c.offsetWidth; c.classList.add('bought');
        key.style.setProperty('--h2', 0); delete key.dataset.sig;
        paintShop();
      });
      return c;
    }));
    paintShop();
  }
  shop.fx = html('<div class="kit-fx"></div>');
  shop.el.querySelector('.kit-panel').append(shop.fx);
  shop.onOpen = renderShop;
  shop.onClose = cancelHold;
  events.on('gems:changed', () => { if (shop.isOpen) paintShop(); });

  // ================= UPGRADE BOARD (Wrench Bay's teal pad, the Spray Bay office: game/board.js) =================
  const board = buildBoard(root);

  // ================= PAUSE =================
  const pause = makeModal({ title: 'Paused', icon: ICON.pause, cls: 'pause', tone: 'shell' });
  pause.keep = true;
  let confirming = false;
  let viewPick = null;
  const big = (inner, tone, onClick, size = 'l') => { const k = makeKey(inner, { tone, size }); k.addEventListener('click', onClick); return k; };
  /** A setting: a key with a switch on it. */
  const toggle = (icon, name, on, onClick) => {
    const k = makeKey(`${icon}<b>${name}</b><i class="sw${on ? ' on' : ''}"></i>`, { tone: 'paper', cls: 'pz-set', attr: `role="switch" aria-checked="${on}" aria-label="${name}: ${on ? 'On' : 'Off'}"` });
    k.addEventListener('click', onClick);
    return k;
  };
  function renderPause() {
    viewPick?.dispose(); viewPick = null;
    if (confirming) {
      pause.body.replaceChildren(html('<p class="confirm-q">Erase all progress and start over?</p>'),
        big('Yes, reset', 'hot', () => { resetSave(); save(); location.reload(); }),
        big('Keep playing', 'go', () => { confirming = false; renderPause(); }));
      return;
    }
    const out = [big(`${ICON.play}Resume`, 'go', () => pause.close())];
    out.push(toggle(isMuted() ? ICON.mute : ICON.sound, 'Sound', !isMuted(), () => { setMuted(!isMuted()); unlockAudio(); sfx('click'); renderPause(); }));
    if (canVibrate) {                       // vibration only exists in the iOS app
      const on = vibrationOn();
      out.push(toggle(on ? ICON.vibrate : ICON.vibrateOff, 'Vibration', on, () => { setVibration(!vibrationOn()); sfx('click'); renderPause(); }));
    }
    // Mobile / Browser view (browser only; the iOS app is always the phone view)
    if (canChooseView) { viewPick = buildViewPick({ compact: true }); out.push(viewPick.el); }
    out.push(big('Reset progress', 'paper', () => { confirming = true; renderPause(); }, ''));
    out.at(-1).classList.add('pz-reset');
    pause.body.replaceChildren(...out);
  }
  pause.onOpen = () => { confirming = false; renderPause(); pauseGame(true); };
  pause.onClose = () => pauseGame(false);

  // ================= GARAGE COMPLETE =================
  const done = makeModal({ title: 'Garage complete!', icon: ICON.trophy, cls: 'complete', tone: 'gold', sticky: true });
  done.keep = true;
  let onNextCb = null;
  function showComplete(onNext) {
    onNextCb = onNext;
    const p = progress();
    const nextName = SHOP_NAMES[(p.level + 1) % SHOP_NAMES.length];
    const ratio = ECONOMY.shopMultiplier;
    const body = html(`
      <div class="celebrate">${confettiHtml()}
        <div class="big-star">${ICON.starGold}</div>
        <p class="c-name">${p.name}</p>
        <p class="c-sub">Everything is unlocked. Next up:</p>
        <p class="c-next">${nextName}</p>
        <p class="c-mult">Prices and income x${ratio}</p>
      </div>`);
    const go = big('Open next garage', 'go', () => {
      done.close();
      const cb = onNextCb; onNextCb = null;
      sfx('unlock');
      try { cb && cb(); } finally { events.emit('ui:nextShop'); }
    });
    done.body.replaceChildren(body, go);
    done.open();
    sfx('unlock');
  }
  done.onOpen = () => { flags.complete = true; refreshInput(); };
  done.onClose = () => { flags.complete = false; refreshInput(); };
  // ================= WELCOME BACK (offline earnings) =================
  const welcome = makeModal({ title: 'Welcome back!', icon: pic('valet') || ICON.wrench, cls: 'welcome', sticky: true });
  welcome.keep = true;
  const DOUBLE_GEMS = 10;
  const away = (sec) => {
    const h = Math.floor(sec / 3600), m = Math.max(1, Math.round((sec % 3600) / 60));
    return h ? `${h}h ${m}m` : `${m} min`;
  };
  /** info = { amount, seconds }; omit to use pendingOffline(). A passed-in info is a preview (pays cash directly). */
  function showWelcome(info) {
    const preview = !!info;
    info = info || pendingOffline();
    if (!info || welcome.isOpen) return false;
    const body = html(`
      <div class="wb">
        <p class="wb-sub">Your crew kept the garage running while you were away</p>
        <div class="wb-amt">${ICON.cash}<b>$${fmt(info.amount)}</b></div>
        <p class="wb-away">Away for ${away(info.seconds)}</p>
      </div>`);
    const pay = (mult) => {
      const amt = preview ? (addCash(Math.round(info.amount * mult)), Math.round(info.amount * mult)) : claimOffline(mult);
      welcome.close();
      sfx('cash'); toast(`+$${fmt(amt)}`);
    };
    const take = big(`${ICON.cash}Collect`, 'go', () => pay(1));
    const dbl = html(holdHtml('wb-dbl'));
    const paintDbl = () => {
      paintHold(dbl, DOUBLE_GEMS, state.gems, { sign: ICON.gem });
      dbl.querySelector('.p').innerHTML = `Double for ${ICON.gem}${DOUBLE_GEMS}`;
    };
    paintDbl();
    bindHold(dbl, () => {
      if (state.gems < DOUBLE_GEMS) { sfx('error'); return; }
      addGems(-DOUBLE_GEMS); pay(2);
    });
    welcome.body.replaceChildren(body, take, dbl);
    welcome.open();
    sfx('unlock');
    return true;
  }
  welcome.onOpen = () => { flags.welcome = true; refreshInput(); };
  welcome.onClose = () => { flags.welcome = false; refreshInput(); };
  // shown once after the title is dismissed (or right away for returning players: index.js emits ui:play)
  let welcomeShown = false;
  events.on('ui:play', () => {
    if (welcomeShown) return;
    welcomeShown = true;
    if (pendingOffline()) setTimeout(() => showWelcome(), 350);
  });
  // back from the background with offline earnings (main.js). Before the first ui:play the handler above shows it.
  events.on('app:resume', () => { if (welcomeShown) setTimeout(() => showWelcome(), 350); });

  const town = buildTownPanels(hud);
  // Escape hatch for the pause menu: close town panels when the game is paused
  return {
    ...town,
    showWelcome,
    openMissions() { sfx('click'); missions.open(); },
    openShop() { sfx('click'); shop.open(); },
    openPause() { pause.open(); },
    /** The board opens itself while you stand on a board pad; there is nothing to open from elsewhere. */
    openUpgrades: () => {},
    closeUpgrades: () => board.close(),
    showComplete,
    isPauseOpen: () => pause.isOpen,
    closePause: () => pause.close(),
  };
}
