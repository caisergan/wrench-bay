// Harbor Town panels (TOWN.md section 9): Fame, Town map, Pro Gear sheet, Academy sheet, garage complete, ferry,
// and the two non-blocking moments (fame level-up, "Perfect!"). All state comes through townstate.js (core/state.js
// helpers with fallbacks), so these work before and after the core agent's helpers land.
import * as S from '../core/state.js';
import { events } from '../core/events.js';
import * as C from '../config.js';
import { root } from '../core/engine.js';
import { ICON } from './icons.js';
import { fmt, html } from './format.js';
import { sfx } from './audio.js';
import { toast } from './toast.js';
import { makeModal } from './modal.js';
import { T } from './townstate.js';
import { flags, refreshInput } from './uistate.js';
import { barHtml, bindHold, burst, cancelHold, confettiHtml, holdHtml, keyHtml, makeKey, nudge, paintHold, popWord } from './kit.js';
import { pic } from './pics/index.js';

const { state } = S;
const PLACE_ICON = {
  garage: 'wrench', tow: 'tow', wash: 'wash', lounge: 'lounge', paint: 'paintShop', vip: 'crown', junkyard: 'junk',
  diner: 'diner', showroom: 'showroom', gas: 'pump', quickfit: 'quickfit', ferry: 'ferry', depot: 'depot', academy: 'academy',
};
const ico = (id) => ICON[PLACE_ICON[id]] || ICON.mapPin;
/** A picture of the building once there is one (pics/, id b-<place>), its icon until then. */
const placePic = (id) => pic('b-' + id) || ico(id);
const mid = (r) => ({ x: (r.minX + r.maxX) / 2, z: (r.minZ + r.maxZ) / 2 });
const money = (n) => '$' + fmt(n);

// ------------------------------------------------------------------ what is a place right now?
// s: 'owned' | 'sale' | 'locked' | 'soon' (not for sale yet). Used by the map pins, the plots and the list.
// soon: true on an owned place too: an older save bought it before it had anything to do.
function placeInfo(id) {
  if (id === 'garage') return { id, s: 'owned', name: 'Your garage', blurb: 'Home. Customers wait here, cash piles up at the lifts.', level: 1, max: 1, next: null, c: mid(C.LAYOUT.bounds) };
  const svc = C.SERVICES[id];
  if (svc) {
    const open = T.districtOpen('main');
    return {
      id, s: open ? 'owned' : 'locked', name: svc.name, c: mid(svc.plot), level: open ? 1 : 0, max: 1, next: null,
      blurb: id === 'depot' ? 'Pro Gear: permanent upgrades for the whole town.' : 'Hire floor managers who collect cash and keep a facility running while you are away.',
      reason: open ? '' : 'Opens with the Main Street gate', short: 'Gate',
    };
  }
  const p = C.PROPERTIES[id];
  const level = T.propLevel(id), max = p.levels.length;
  const next = T.nextPropLevel(id);
  const open = T.districtOpen(p.district);
  const info = { id, name: p.name, blurb: p.blurb, level, max, next, c: mid(p.plot), kind: p.kind };
  if (p.soon) {
    if (level > 0) return { ...info, s: 'owned', soon: true, reason: 'Yours, opening soon', short: '' };
    return { ...info, s: 'soon', soon: true, reason: 'Opening soon', short: 'Soon' };
  }
  if (!open) {
    const d = C.DISTRICTS[p.district];
    return { ...info, s: 'locked', reason: `Needs the ${d.label} gate (${money(Math.round(d.price * (S.shopMult ? S.shopMult() : 1)))}, fame ${d.fame})`, short: 'Gate' };
  }
  if (level > 0) {
    const up = next && !next.locked;
    if (p.kind === 'goal') return { ...info, s: 'owned', reason: 'You have the ticket: step on the pad to sail', short: '' };
    return { ...info, s: 'owned', up, reason: next ? (next.locked ? lockReason(next) : `Level ${next.level} for ${money(next.price)}`) : 'Fully upgraded', short: '' };
  }
  if (next && next.locked) return { ...info, s: 'locked', reason: lockReason(next), short: next.reason === 'all' ? 'Last' : 'Fame ' + next.fame };
  return { ...info, s: 'sale', reason: next ? `${money(next.price)}${next.fame ? ', fame ' + next.fame : ''}` : '', short: next ? money(next.price) : '' };
}
function lockReason(n) {
  return n.reason === 'all' ? 'Own every open building and finish the garage first' : `Reach fame level ${n.fame} (you are ${T.fameLevel()})`;
}
const PLACE_IDS = () => ['garage', ...Object.keys(C.PROPERTIES), ...Object.keys(C.SERVICES)];

// ------------------------------------------------------------------ bottom sheets (Pro Gear, Academy): the Upgrades board's
// material (board.css). build() makes the rows; paint() only moves numbers and colours, so a hold survives a cash tick.
function makeSheet(title, icon, cls, tone) {
  const el = html(`
    <div class="sheet ${cls}" data-ui data-tone="${tone}">
      <div class="bd-head"><i class="bd-grab"></i><span class="bd-ph">${icon}</span><div class="bd-ttl"><h2>${title}</h2></div>
        ${keyHtml(ICON.x, { tone: 'hot', size: 'i', cls: 'x', attr: 'aria-label="Close" style="--ico:#fffaf0"' })}</div>
      <div class="sheet-body"></div><div class="kit-fx"></div>
    </div>`);
  document.getElementById('ui').appendChild(el);
  const ctl = {
    el, body: el.querySelector('.sheet-body'), fx: el.querySelector('.kit-fx'), build: () => {}, paint: () => {},
    render() { ctl.build(); ctl.paint(); },
    open() { ctl.render(); el.classList.add('open'); },
    close() { cancelHold(); el.classList.remove('open'); },
    get isOpen() { return el.classList.contains('open'); },
  };
  el.querySelector('.kit-key.x').addEventListener('click', () => ctl.close());
  return ctl;
}

export function buildTownPanels(hud) {
  // ================= FAME =================
  const fame = makeModal({ title: 'Fame', icon: `<span class="fm-star">${ICON.star}<b></b></span>`, cls: 'fame', tone: 'gold', sub: ' ' });
  const fameHead = { lv: fame.el.querySelector('.fm-star b'), h2: fame.el.querySelector('.kit-head h2').firstChild, sub: fame.el.querySelector('.kit-head small') };
  /** What the next levels bring: [{ L, items: [{ text, art }] }], at most three levels. */
  function upcoming(level) {
    const out = [];
    const at = S.fameUnlocksAt ? S.fameUnlocksAt : () => [];
    for (let L = level + 1; L <= (C.FAME.maxLevel || 25) && out.length < 3; L++) {
      const items = at(L).map((u) => (u.kind === 'car' ? { text: `New cars: ${u.label}`, art: pic(u.id) || ICON.car }
        : u.kind === 'district' ? { text: `${u.label} opens`, art: ICON.map }
          : { text: u.level > 1 ? `${u.label} upgrade` : u.label, art: placePic(u.id) }));
      if (items.length) out.push({ L, items });
    }
    return out;
  }
  function renderFame() {
    const f = T.fameProgress(), maxed = !f.need;
    const frac = Math.max(0, Math.min(1, f.frac ?? 0));
    const pct = Math.round((T.fameMult() - 1) * 100), extra = Math.round((T.collectionMult() - 1) * 100);
    fameHead.lv.textContent = f.level;
    fameHead.h2.textContent = `Fame level ${f.level}`;
    fameHead.sub.textContent = `+${pct}% on every payout${state.town && T.collectionMult() > 1.0001 ? `, +${extra}% collection` : ''}`;
    const frag = document.createDocumentFragment();
    frag.appendChild(html(`<div class="fm-xp"><span>${maxed ? 'Max level!' : 'To the next level'}</span><b>${maxed ? '' : `${fmt(Math.floor(f.xp))} / ${fmt(f.need)} XP`}</b>${barHtml(maxed ? 1 : frac)}</div>`));
    frag.appendChild(html(`<div class="fm-perk">${ICON.gem}<span>Every level: <b>+${Math.round(C.FAME.pricePerLevel * 100)}%</b> payouts and <b>+${C.FAME.gemsPerLevel}</b> gems</span></div>`));
    // what the next levels bring
    const up = upcoming(f.level);
    const sec = html('<div class="fm-sec"><h3>Coming up</h3><div class="fm-road"></div></div>');
    if (!up.length) sec.lastChild.replaceWith(html('<p class="fm-hint">Nothing new is waiting at higher levels. Keep going for the payout bonus!</p>'));
    else sec.lastChild.append(...up.map((u) => html(`<div class="fm-next"><span class="fm-star">${ICON.star}<b>${u.L}</b></span><div class="fm-items">${
      u.items.map((t) => `<div><span>${t.text}</span><i>${t.art}</i></div>`).join('')}</div></div>`)));
    frag.appendChild(sec);
    // collection wall: only while classics can be restored (the salvage yard is open), or once there are some.
    // The same picture twice: in colour in its blister, or as a dark outline until it is restored.
    const have = T.classics();
    const wall = html(`<div class="fm-sec"><h3>Collection <em>${have.length}/${C.CLASSICS.length}</em></h3><div class="fm-wall"></div>
      <p class="fm-hint">Restore each classic once: +${Math.round(C.PROJECT.collectionBonus * 100)}% on every payout, forever.</p></div>`);
    const grid = wall.querySelector('.fm-wall');
    for (const c of C.CLASSICS) {
      const got = have.includes(c.id);
      grid.appendChild(html(`<div class="fm-car ${got ? 'got' : ''}"><span class="kit-blister">${pic(c.id) || ICON.car}</span><b>${got ? c.name : '???'}</b></div>`));
    }
    if (have.length || !C.PROPERTIES.junkyard.soon) frag.appendChild(wall);
    // golden wrenches (game/wrenches.js): nobody says that there are any, so the row comes with the first one that was found
    const found = T.wrenches(), total = C.TOWN.wrenches.length;
    const wr = html(`<div class="fm-sec"><h3>Golden wrenches <em>${found.length}/${total}</em></h3><div class="fm-wr"></div></div>`);
    const dots = wr.querySelector('.fm-wr');
    for (let i = 0; i < total; i++) dots.appendChild(html(`<i class="${i < found.length ? 'on' : ''}">${ICON.wrench}</i>`));
    if (found.length) frag.appendChild(wr);
    fame.body.replaceChildren(frag);
  }
  fame.onOpen = renderFame;
  ['fame:changed', 'wrench:found', 'project:changed'].forEach((e) => events.on(e, () => { if (fame.isOpen) renderFame(); }));

  // ================= TOWN MAP =================
  // The map that lies folded in the box: printed paper with creases, the plots inked by state, a pin on every place.
  const map = makeModal({ title: 'Harbor Town', icon: ICON.map, cls: 'mapp', tone: 'shell', sub: ' ' });
  const mapSub = map.el.querySelector('.kit-head small');
  const B = C.TOWN.bounds, MW = B.maxX - B.minX, MH = B.maxZ - B.minZ;
  const TALL = 1.26;           // like every tourist map not quite to scale: a little taller, so the pins have room
  const sx = (x) => +(x - B.minX).toFixed(2), sz = (z) => +(z - B.minZ).toFixed(2);
  const pctX = (x) => ((x - B.minX) / MW * 100).toFixed(2) + '%', pctZ = (z) => ((z - B.minZ) / MH * 100).toFixed(2) + '%';
  const rect = (r, cls, extra = '') => `<rect class="${cls}" x="${sx(r.minX)}" y="${sz(r.minZ)}" width="${+(r.maxX - r.minX).toFixed(2)}" height="${+(r.maxZ - r.minZ).toFixed(2)}" ${extra}/>`;
  const tri = (x, z, dir, axis) => {   // a small one-way arrow on a road
    const a = 1.1, X = sx(x), Z = sz(z);
    const pts = axis === 'x' ? `${X + dir * a},${Z} ${X - dir * a * .7},${Z - a * .8} ${X - dir * a * .7},${Z + a * .8}` : `${X},${Z + dir * a} ${X - a * .8},${Z - dir * a * .7} ${X + a * .8},${Z - dir * a * .7}`;
    return `<polygon class="mp-arrow" points="${pts}"/>`;
  };
  function baseSvg() {
    const R = C.TOWN.roads, G = C.TOWN.garden;
    let s = `<svg class="mp-svg" viewBox="0 0 ${MW} ${+MH.toFixed(2)}" preserveAspectRatio="none" aria-hidden="true">`;
    s += '<defs><pattern id="mp-hatch" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width=".9" height="2.4" fill="rgba(31,51,64,.2)"/></pattern></defs>';
    s += `<rect class="mp-land" width="${MW}" height="${MH}"/>`;
    s += rect(C.TOWN.homeBlock, 'mp-block', 'rx="1"');
    for (const f of C.TOWN.fillers) s += rect(f, 'mp-filler', 'rx=".6"');
    s += rect(G, 'mp-garden', 'rx="1"');
    for (const [x, z] of [[.14, .8], [.32, .9], [.86, .62], [.9, .88]]) s += `<circle class="mp-tree" cx="${sx(G.minX + (G.maxX - G.minX) * x)}" cy="${sz(G.minZ + (G.maxZ - G.minZ) * z)}" r=".95"/>`;
    for (const k in C.TOWN.alleys) s += rect(C.TOWN.alleys[k], 'mp-alley');
    // roads in two passes, their edge line first, so nothing crosses a junction
    const road = (r, e) => (r.axis === 'x' ? { minX: B.minX, maxX: B.maxX, minZ: r.z - r.halfWidth - e, maxZ: r.z + r.halfWidth + e } : { minX: r.x - r.halfWidth - e, maxX: r.x + r.halfWidth + e, minZ: r.from, maxZ: r.to });
    for (const [cls, e] of [['mp-kerb', .55], ['mp-road', 0]]) for (const k in R) s += rect(road(R[k], e), cls);
    for (let x = -52; x <= 56; x += 21) { s += tri(x, R.harbor.z, 1, 'x'); s += tri(x + 8, R.main.z, -1, 'x'); }
    s += tri(R.west.x, -12, 1, 'z') + tri(R.west.x, 2, 1, 'z') + tri(R.east.x, -12, -1, 'z') + tri(R.east.x, 2, -1, 'z');
    for (const w of C.TOWN.water) {
      s += rect(w, 'mp-water');
      for (let i = 0; i < 9; i++) { const X = sx(w.minX) + 5 + i * 12.4, Z = sz(w.minZ) + (i % 2 ? 1.7 : 4.9); s += `<path class="mp-wave" d="M${X} ${Z}q1-1 2 0t2 0"/>`; }
    }
    s += rect(C.TOWN.ferryPlaza, 'mp-plaza');
    s += rect(C.LAYOUT.bounds, 'mp-lot', 'rx=".6"');
    for (const id of PLACE_IDS()) if (id !== 'garage') s += rect((C.PROPERTIES[id] || C.SERVICES[id]).plot, 'mp-plot', `data-p="${id}" rx=".8"`);
    if (!T.districtOpen('main')) s += rect(C.DISTRICTS.main.noGo, 'mp-locked', 'fill="url(#mp-hatch)"');
    const name = (x, z, t, cls = '') => `<span class="mp-t ${cls}" style="left:${pctX(x)};top:${pctZ(z)}">${t}</span>`;
    return s + '</svg>' + name(-24, R.harbor.z, 'HARBOR STREET') + name(40, R.main.z, 'MAIN STREET') + name(-36, 20.4, 'THE HARBOR', 'w')
      + `<svg class="mp-rose" style="left:${pctX(33)};top:${pctZ(20.3)}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.600-8.400L1 12l8.400-2.600z" fill="#fffdf8"/><path d="M12 1l2.600 8.400L12 12zM23 12l-8.400 2.600L12 12zM12 23l-2.600-8.400L12 12zM1 12l8.400-2.600L12 12z" fill="#2f7b98"/></svg>`;
  }

  let sel = null, guide = null, callSpot = null, drawn = '';
  const youEl = html('<i class="mp-you" hidden></i>');
  function playerPos() {
    try { const p = window.__game && window.__game.player; const q = p && (p.pos || (p.group && p.group.position)); return q && Number.isFinite(q.x) ? q : null; } catch { return null; }
  }
  function placeYou() {
    const q = playerPos();
    youEl.hidden = !q;
    if (!q) return;
    youEl.style.left = pctX(Math.min(B.maxX, Math.max(B.minX, q.x))); youEl.style.top = pctZ(Math.min(B.maxZ, Math.max(B.minZ, q.z)));
  }
  const canPay = (p) => (p.s === 'sale' || p.up) && !!p.next && state.cash >= p.next.price;
  function statusChip(p) {
    const st = (k, t) => `<span class="mp-st" data-s="${k}">${t}</span>`;
    if (p.s === 'soon') return st('soon', `${ICON.clock}Soon`);
    if (p.soon) return st('own', 'Yours, soon');
    if (p.s === 'owned') return p.up ? st(canPay(p) ? 'can' : 'sale', `${ICON.arrowUp}${money(p.next.price)}`) : st('own', p.max > 1 ? `Lv ${p.level}/${p.max}` : 'Yours');
    if (p.s === 'sale') return st(canPay(p) ? 'can' : 'sale', `${ICON.cash}${money(p.next.price)}`);
    return st('lock', `${ICON.lock}${p.short || 'Locked'}`);
  }
  function select(id, emit) {
    sel = id;
    if (emit) {
      guide = id;
      events.emit('ui:mapTarget', { id });
      sfx('click');
    }
    renderMap();
  }
  function renderMap() {
    const infos = PLACE_IDS().map(placeInfo), tills = T.tills();
    const tp = T.townProgress();
    const sub = `${tp.done}/${tp.total} levels owned · Fame ${T.fameLevel()}`;
    if (mapSub.textContent !== sub) mapSub.textContent = sub;
    // cash moves all the time: draw again only when something on the map is different (a row that is replaced under the
    // finger would swallow the tap)
    const key = JSON.stringify([infos.map((p) => [p.s, p.up, p.level, p.reason, canPay(p), (tills[p.id] || 0) >= 1]), sel, guide, callSpot]);
    if (key === drawn && map.body.firstChild) return;
    drawn = key;
    const frag = document.createDocumentFragment();
    const wrap = html(`<div class="mp-wrap" style="aspect-ratio:${MW} / ${(MH * TALL).toFixed(2)}"><div class="mp-sheet">${baseSvg()}<i class="mp-fold"></i></div></div>`);
    // plot colours by state
    wrap.querySelectorAll('.mp-plot').forEach((r) => { const p = infos.find((i) => i.id === r.dataset.p); r.dataset.s = p.s; if (p.id === sel) r.classList.add('sel'); });
    for (const p of infos) {
      const [k, mark] = p.s === 'locked' ? ['lk', ICON.lock] : p.s === 'soon' ? ['lk', ICON.clock] : p.up ? ['up', ICON.arrowUp] : p.s === 'owned' ? ['ok', ICON.check] : ['sl', '$'];
      const pin = html(`<button class="mp-pin" data-ui data-s="${p.s}" data-id="${p.id}" aria-label="${p.name}"><span class="mp-d">${ico(p.id)}</span><s class="pb ${k}">${mark}</s></button>`);
      pin.style.left = pctX(p.c.x); pin.style.top = pctZ(p.c.z);
      if (p.id === sel) pin.classList.add('sel');
      if (p.id === guide) pin.append(html(`<s class="mp-flag">${ICON.flag}</s>`));
      else if (!p.soon && (tills[p.id] || 0) >= 1) pin.append(html(`<s class="mp-till">${ICON.coins}</s>`));
      pin.addEventListener('click', () => select(p.id, true));
      wrap.appendChild(pin);
    }
    if (callSpot) {
      const sp = C.RESCUE.spots.find((s) => s.id === callSpot);
      if (sp) { const c = html(`<i class="mp-call">${ICON.phone}</i>`); c.style.left = pctX(sp.x); c.style.top = pctZ(sp.z); wrap.appendChild(c); }
    }
    wrap.appendChild(youEl);
    placeYou();
    frag.appendChild(wrap);
    const leg = (k, t) => `<span><i class="lg ${k}"></i>${t}</span>`;
    frag.appendChild(html(`<div class="mp-legend">${leg('own', 'Yours')}${leg('sale', 'For sale')}${leg('lock', 'Locked')}${infos.some((p) => p.s === 'soon') ? leg('soon', 'Soon') : ''}${leg('you', 'You')}</div>`));
    // selected place
    const cur = infos.find((p) => p.id === sel);
    if (cur) {
      const card = html(`<div class="mp-card kit-card" data-s="${cur.s}"${canPay(cur) ? ' data-can' : ''}><span class="mp-pic kit-blister">${placePic(cur.id)}</span>
        <div class="mp-mid"><div class="mp-name">${cur.name}</div><div class="mp-what">${cur.blurb || ''}</div>
          <div class="mp-why">${cur.s === 'locked' ? ICON.lock : cur.s === 'sale' ? ICON.tag : cur.soon ? ICON.clock : ICON.check}<span>${cur.s === 'owned' && cur.max > 1 ? `Level ${cur.level} of ${cur.max}. ` : ''}${cur.reason || 'Yours'}</span></div></div>
        ${guide === cur.id ? keyHtml(`${ICON.flag}Clear`, { tone: 'paper', cls: 'mp-clear' }) : ''}</div>`);
      const clr = card.querySelector('.mp-clear');
      if (clr) clr.addEventListener('click', () => { guide = null; events.emit('ui:mapTarget', { id: null }); renderMap(); });
      frag.appendChild(card);
    } else {
      frag.appendChild(html('<p class="mp-hint">Tap a place to see what it is. The guide arrow will lead you there.</p>'));
    }
    // list: what you can buy now first, then for sale, then locked, then owned, then what opens soon
    const order = { sale: 0, locked: 1, owned: 2, soon: 3 };
    const list = infos.filter((p) => p.id !== 'garage').sort((a, b) => {
      const aa = canPay(a) ? -1 : 0, bb = canPay(b) ? -1 : 0;
      return aa - bb || order[a.s] - order[b.s] || ((a.next ? a.next.price : 0) - (b.next ? b.next.price : 0));
    });
    const lst = html('<div class="mp-list"></div>');
    for (const p of list) {
      const row = html(`<button class="mp-row" data-ui data-s="${p.s}"${canPay(p) ? ' data-can' : ''}><span class="mp-ri">${ico(p.id)}</span><span class="mr-name">${p.name}</span>${statusChip(p)}</button>`);
      row.addEventListener('click', () => select(p.id, true));
      lst.appendChild(row);
    }
    frag.appendChild(lst);
    map.body.replaceChildren(frag);
  }
  map.onOpen = () => { drawn = ''; renderMap(); placeYou(); youTimer = setInterval(placeYou, 400); };
  let youTimer = 0;
  map.onClose = () => { clearInterval(youTimer); youTimer = 0; };
  let mapDirty = 0;
  const kickMap = () => { if (mapDirty || !map.isOpen) return; mapDirty = setTimeout(() => { mapDirty = 0; if (map.isOpen) renderMap(); }, 250); };
  ['property:changed', 'district:opened', 'fame:changed', 'till:changed', 'town:opened', 'manager:hired'].forEach((e) => events.on(e, kickMap));
  events.on('cash:changed', kickMap);
  events.on('rescue:call', (e) => { callSpot = e && e.spot; kickMap(); });
  ['rescue:hooked', 'rescue:delivered', 'shop:changed'].forEach((e) => events.on(e, () => { callSpot = null; kickMap(); }));

  // ================= PRO GEAR sheet =================
  const pro = makeSheet('Pro Gear', ICON.depot, 'pro', 'go');
  const PRO_ICON = { stock: ICON.crate, crew: ICON.wrench, tips: ICON.coins, truck: ICON.tow, renown: ICON.star };
  const PRO_SUB = {
    stock: 'more parts on each shelf and paint tank', crew: 'your crew works and walks faster', tips: 'on every payout',
    truck: 'tow truck speed when you drive', renown: 'fame from everything you do',
  };
  const proEffect = (key, l) => {
    const u = C.PRO_UPGRADES[key];
    return key === 'stock' ? `+${l * u.per} per shelf` : `+${Math.round(l * u.per * 100)}%`;
  };
  function buyPro(k) {
    const key = k.closest('.bst').dataset.k;
    if (!T.buyPro(key)) { sfx('error'); nudge(k); return; }
    sfx('upgrade');
    burst(pro.fx, k, 14);
    pro.render();
    const row = pro.body.querySelector(`.bst[data-k="${key}"]`), l = T.proLevel(key);
    row.classList.add('flash');
    row.querySelectorAll('.kit-pips i')[l - 1]?.classList.add('pop');
    popWord(pro.fx, row.querySelector('.kit-hold'), `Lv ${l}!`);
  }
  pro.build = () => {
    pro.body.replaceChildren(...Object.keys(C.PRO_UPGRADES).map((key) => {
      const u = C.PRO_UPGRADES[key], l = T.proLevel(key), maxed = l >= u.max;
      const row = html(`
        <div class="bst kit-card${maxed ? ' maxed' : ''}" data-k="${key}"><span class="bst-ic kit-blister">${PRO_ICON[key] || ICON.star}</span>
          <div class="bst-mid"><div class="bst-name">${u.label}</div>
            <div class="kit-pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>
            <div class="bst-fx">${maxed ? `<b>${proEffect(key, l)}</b> (max)` : `<s>${proEffect(key, l)}</s> → <b>${proEffect(key, l + 1)}</b>`}</div>
            <div class="bst-sub">${PRO_SUB[key] || ''}</div></div>${holdHtml('bkey')}</div>`);
      bindHold(row.querySelector('.kit-hold'), buyPro);
      return row;
    }));
  };
  pro.paint = () => {
    for (const row of pro.body.children) {
      const key = row.dataset.k, maxed = T.proLevel(key) >= C.PRO_UPGRADES[key].max, cost = T.proCost(key);
      paintHold(row.querySelector('.kit-hold'), cost, state.cash, { maxed });
      row.toggleAttribute('data-can', !maxed && state.cash >= cost);
    }
  };
  events.on('cash:changed', () => { if (pro.isOpen) pro.paint(); });
  ['upgrades:changed', 'shop:changed'].forEach((e) => events.on(e, () => { if (pro.isOpen) pro.render(); }));
  events.on('townpad:enter', (e) => { if (e && e.kind === 'pro') pro.open(); });
  events.on('townpad:exit', (e) => { if (e && e.kind === 'pro') pro.close(); });

  // ================= ACADEMY sheet (floor managers) =================
  const academy = makeSheet('Wrench Academy', ICON.academy, 'academy', 'shell');
  const MGR = {
    garage: { name: 'Garage manager', sub: 'Carries the cash from every lift to one safe by the back wall' },
    paint: { name: 'Spray Bay manager', sub: 'Carries the cash from both booths to one safe. Full income while you are away (half without)' },
    vip: { name: 'Club manager', sub: 'Runs the Platinum Club, safe by the door' },
  };
  const mgrPrice = (id) => Math.round(C.MANAGERS[id].price * (S.shopMult ? S.shopMult() : 1));
  let stamping = 0;                         // while the "Hired!" stamp is up the rows stay as they are
  function hire(k) {
    const row = k.closest('.ac-row'), id = row.dataset.id;
    if (!T.hireManager(id)) { sfx('error'); nudge(k); return; }
    sfx('unlock');
    toast(C.MANAGERS[id].label || 'Manager hired!');
    burst(academy.fx, k, 22);
    k.dataset.s = 'done'; k.firstElementChild.innerHTML = ICON.check;
    row.removeAttribute('data-can');
    row.classList.add('stamp');
    clearTimeout(stamping);
    stamping = setTimeout(() => { stamping = 0; if (academy.isOpen) academy.render(); }, 1500);
  }
  academy.build = () => {
    if (stamping) return;
    const rows = [], hired = T.managers(), lvl = T.fameLevel();
    for (const id of Object.keys(C.MANAGERS)) {
      const m = C.MANAGERS[id], d = MGR[id] || { name: id, sub: '' }, place = C.PROPERTIES[m.property];
      if (place?.soon && !hired.includes(id)) continue;          // their place opens soon: nobody to hire yet
      const isHired = hired.includes(id), missing = place && !T.owns(m.property);
      const why = isHired ? '' : missing ? `Build ${place.name} first` : lvl < m.fame ? `Fame ${m.fame} needed` : '';
      const row = html(`
        <div class="ac-row bc kit-card${isHired ? ' hired' : ''}" data-id="${id}" data-done="Hired!"><span class="bc-pic kit-blister">${pic('mgr-' + id) || ICON.academy}</span>
          <div class="bc-mid"><div class="bc-name">${d.name}</div>
            <div class="bc-what">${why ? `<b class="ac-why">${why}</b>` : place?.soon ? `Starts when ${place.name} opens` : d.sub}</div></div>
          ${isHired ? `<span class="mp-st" data-s="own">${ICON.check}Hired</span>` : why ? `<span class="mp-st" data-s="lock">${ICON.lock}${missing ? 'Locked' : 'Fame ' + m.fame}</span>` : holdHtml('bkey')}</div>`);
      const k = row.querySelector('.kit-hold');
      if (k) bindHold(k, hire);
      rows.push(row);
    }
    academy.body.replaceChildren(html('<p class="ac-note">A manager walks the floor and brings the cash to one safe. You collect it there, all at once.</p>'), ...rows);
  };
  academy.paint = () => {
    for (const row of academy.body.querySelectorAll('.ac-row')) {
      const k = row.querySelector('.kit-hold'), price = mgrPrice(row.dataset.id);
      if (!k || k.dataset.s === 'done') continue;
      paintHold(k, price, state.cash, { word: 'HOLD TO HIRE' });
      row.toggleAttribute('data-can', state.cash >= price);
    }
  };
  events.on('cash:changed', () => { if (academy.isOpen) academy.paint(); });
  ['fame:changed', 'manager:hired', 'shop:changed'].forEach((e) => events.on(e, () => { if (academy.isOpen) setTimeout(academy.render); }));
  events.on('townpad:enter', (e) => { if (e && e.kind === 'academy') academy.open(); });
  events.on('townpad:exit', (e) => { if (e && e.kind === 'academy') academy.close(); });

  // ================= GARAGE COMPLETE (celebration, nothing resets) =================
  const gdone = makeModal({ title: 'Garage complete!', icon: ICON.trophy, cls: 'complete garage-done', tone: 'gold', sticky: true });
  gdone.keep = true;
  function showGarageComplete() {
    if (gdone.isOpen) return;
    const tp = T.townProgress();
    const nx = tp.next && tp.next.name;
    const body = html(`
      <div class="celebrate">${confettiHtml()}
        <div class="big-star">${ICON.starGold}</div>
        <p class="c-name">${S.shopName ? S.shopName() : 'Your garage'}</p>
        <p class="c-sub">Every bay is open and your crew runs the shop.</p>
        <p class="c-next">Harbor Town is waiting</p>
        <p class="c-mult">${nx ? `Next goal: ${nx}` : 'Buy buildings, earn fame, sail to the next town'}</p>
      </div>`);
    const go = makeKey(`${ICON.map}Explore the town`, { size: 'l' });
    go.addEventListener('click', () => { gdone.close(); sfx('unlock'); events.emit('ui:garageCompleteClosed'); });
    gdone.body.replaceChildren(body, go);
    gdone.open();
    sfx('unlock');
  }
  gdone.onOpen = () => { flags.complete = true; refreshInput(); };
  gdone.onClose = () => { flags.complete = false; refreshInput(); };

  // ================= FERRY (confirm, then the next town) =================
  const ferry = makeModal({ title: 'The ferry', icon: ICON.ferry, cls: 'ferry', tone: 'shell' });
  function showFerry(onSail) {
    const n = C.SHOP_NAMES;
    const nextName = n[((state.shopLevel || 0) + 1) % n.length];
    const cat = state.cat?.stage >= 4 ? C.CAT_LIFE.names[state.cat.name] : null, show = state.town.show?.cars?.length || 0;
    const keep = [`${ICON.tow}<span>Your tow truck${cat ? ` and <b>${cat}</b>, the cat` : ''}</span>`, `${ICON.gem}<span>Your <b>${fmt(state.gems)}</b> gems</span>`,
      ...(T.classics().length || !C.PROPERTIES.junkyard.soon ? [`${ICON.car}<span>The classics collection (<b>${T.classics().length}/${C.CLASSICS.length}</b>, +${Math.round((T.collectionMult() - 1) * 100)}% payouts)</span>`] : []), ...(show ? [`${ICON.showroom || ICON.car}<span>${show > 1 ? `The <b>${show}</b> classics` : 'The classic'} in your showroom</span>`] : []),
      `${ICON.bolt}<span>Everything there pays <b>x${C.ECONOMY.shopMultiplier}</b></span>`];      // (the truck waits under its tarpaulin until there is a shed for it, classics until there is a showroom)
    const lose = [`${ICON.lock}<span>Buildings, fame and Pro Gear</span>`, `${ICON.cash}<span>Cash, garage unlocks and upgrades</span>`];
    const body = html(`
      <div class="fy">
        <div class="fy-ticket"><span>Next stop</span><b>${nextName}</b></div>
        <div class="fy-col keep"><h3>Comes along</h3>${keep.map((t) => `<div>${t}</div>`).join('')}</div>
        <div class="fy-col lose"><h3>Stays behind</h3>${lose.map((t) => `<div>${t}</div>`).join('')}</div>
      </div>`);
    const go = makeKey(`${ICON.ferry}Set sail!`, { size: 'l' }), no = makeKey('Not yet', { tone: 'paper', size: 'l' });
    go.addEventListener('click', () => { ferry.close(); sfx('ferry'); try { onSail && onSail(); } finally { events.emit('ui:sail'); } });
    no.addEventListener('click', () => ferry.close());
    ferry.body.replaceChildren(body, go, no);
    ferry.open();
    sfx('click');
  }

  // ================= MOMENTS (non-blocking: fame level-up, "Perfect!") =================
  const momentQueue = [];
  let momentBusy = false;
  const lastAt = {};
  function moment(kind, el, ms, sound) {
    momentQueue.push({ kind, el, ms, sound });
    if (!momentBusy) nextMoment();
  }
  function nextMoment() {
    const m = momentQueue.shift();
    if (!m) { momentBusy = false; return; }
    momentBusy = true;
    document.getElementById('ui').appendChild(m.el);
    if (m.sound) sfx(m.sound);
    setTimeout(() => { m.el.classList.add('out'); setTimeout(() => { m.el.remove(); nextMoment(); }, 420); }, m.ms);
  }
  const dedupe = (k) => { const n = performance.now(); if (n - (lastAt[k] || -1e9) < 1200) return true; lastAt[k] = n; return false; };
  function levelUp(level, unlocks = []) {
    if (dedupe('lvl' + level)) return;
    const lines = unlocks.map((u) => {
      if (typeof u === 'string') return u;
      if (u.kind === 'car') return `New in town: ${u.label}!${pic(u.id)}`;
      if (u.kind === 'district') return `${u.label} can be opened`;
      if (u.kind === 'property') return u.level > 1 ? `${u.label} upgrade available` : `${u.label} can be bought`;
      return u.label || u.text || u.name || '';
    }).filter(Boolean).slice(0, 4);
    lines.push(`+${Math.round(C.FAME.pricePerLevel * 100)}% payouts, +${C.FAME.gemsPerLevel} gems`);
    const el = html(`
      <div class="moment lvlup"><div class="mm-rays"></div>${confettiHtml(30)}
        <div class="mm-star">${ICON.star}<b>${level}</b></div>
        <div class="mm-title">Fame level ${level}!</div>
        <div class="mm-lines">${lines.map((t) => `<span>${t}</span>`).join('')}</div>
      </div>`);
    moment('lvl', el, 3300, 'fame');
  }
  function perfect(total) {
    if (dedupe('perfect')) return;
    const el = html(`
      <div class="moment perfect"><div class="mm-rays gold"></div>
        <div class="mm-stars"><i>${ICON.starGold}</i><i>${ICON.starGold}</i><i>${ICON.starGold}</i></div>
        <div class="mm-title big">Perfect!</div>
        ${total ? `<div class="mm-lines"><span>${ICON.cash}+${money(total)}</span></div>` : ''}
      </div>`);
    moment('perfect', el, 2300, 'perfect');
  }
  events.on('fame:levelup', (e) => e && levelUp(e.level, e.unlocks || []));
  events.on('vip:done', (e) => { if (e && e.stars >= 3 && !(e.perfect > 1)) perfect(e.total); });      // only the first one ever: afterwards the club itself shows it

  return {
    openFame() { sfx('click'); fame.open(); },
    openMap() { sfx('click'); map.open(); },
    openProGear: () => pro.open(), closeProGear: () => pro.close(),
    openAcademy: () => academy.open(), closeAcademy: () => academy.close(),
    showGarageComplete, showFerry, levelUp, perfect,
    closeAll() { fame.close(); map.close(); pro.close(); academy.close(); },
  };
}
