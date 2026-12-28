// Rules: what may be sold, what the goals and missions may ask for, and that every save still loads.
import { bootCore, bootGame, presetSave, src, SAVE_KEY } from '../lib/world.mjs';

const PRESETS = ['start', 'early', 'garage', 'town', 'late', 'max'];
const clone = (o) => JSON.parse(JSON.stringify(o));

/** The "opening soon" flags match the code, and such a place cannot be bought in any way the player has. */
export async function places(t) {
  const s = await presetSave('town');
  s.town.fameXp = 1e6; s.cash = 1e9;
  const G = await bootGame(s), { S, C, registry, ctx } = G;
  const soon = Object.keys(C.PROPERTIES).filter(S.isSoon);
  t.ok('flags match the code', !registry.auditPlaces(C.PROPERTIES).length, registry.auditPlaces(C.PROPERTIES).join('; '));
  const flip = (id, v) => registry.auditPlaces({ ...C.PROPERTIES, [id]: { ...C.PROPERTIES[id], soon: v } }).length;
  t.ok('a place without gameplay and without the flag is reported', !soon.length || flip(soon[0], false) === 1);
  t.ok('a working place with the flag is reported', flip('wash', true) === 1);
  G.step(1);
  for (const id of soon) {
    const rec = ctx.town.prop(id);
    t.ok(id + ' has no pay pad, no price tag, but a sign', !rec.pad && !rec.label && !!rec.sign);
    t.ok(id + ' has no next level to buy', S.nextPropLevel(id) === null);
  }
  for (const id of ['wash', 'lounge']) t.ok(id + ' still has its pay pad', !!ctx.town.prop(id).pad);
  for (const id in C.MANAGERS) if (S.isSoon(C.MANAGERS[id].property)) t.ok(id + ' manager cannot be hired', !S.managerAvailable(id) && !S.buyManager(id));
  // stand on the old pad position with all the money in the world
  const before = clone(G.state.town.props), cash = G.state.cash;
  for (const id of soon) { const p = C.PROPERTIES[id].pad; ctx.player.teleport(p.x, p.z); G.step(3); }
  t.ok('standing where the pad was buys nothing', JSON.stringify(before) === JSON.stringify(G.state.town.props) && G.state.cash >= cash);
  // the dev tool can still give them
  for (const id of soon) { G.game.buy(id); t.ok('dev tool gives ' + id, S.owns(id) && !S.placeWorks(id)); }
  G.step(2);
  t.ok('all six given: still nothing to buy there', soon.every((id) => !ctx.town.prop(id).pad));
}

/** Buy whatever the top card proposes until nothing is left: never a "soon" place, and the ferry sails. */
export async function goals(t) {
  const { S, C, state } = await bootCore('garage');
  state.cash = 1e12;
  const seen = [];
  for (let fame = 0; fame <= C.FAME.maxLevel; fame++) {
    for (const u of S.fameUnlocksAt(fame)) t.ok(`fame ${fame} does not announce a place that opens soon`, !S.isSoon(u.id), u.id);
  }
  state.town.fameXp = 1e6;
  for (const d of ['main']) S.openDistrict(d);
  for (let i = 0; i < 60; i++) {
    const p = S.townProgress();
    t.ok('levels owned are within the total', p.done >= 0 && p.done <= p.total, `${p.done}/${p.total}`);
    if (!p.next) break;
    seen.push(p.next.id);
    if (p.next.id === 'ferry') break;
    S.buyPropLevel(p.next.id);
  }
  const n = S.nextPropLevel('ferry');
  t.ok('no goal is a place that opens soon', !seen.some(S.isSoon), seen.join(' '));
  t.ok('the ferry is the last goal and can be bought', seen.at(-1) === 'ferry' && n && !n.locked, JSON.stringify(n));
  const p = S.townProgress(), all = Object.keys(C.PROPERTIES).filter((id) => !S.isSoon(id));
  t.ok('only the ferry is missing from the count', p.done === p.total - 1 && p.total === all.reduce((k, id) => k + C.PROPERTIES[id].levels.length, 0), `${p.done}/${p.total}`);
  delete state.town.props.lounge;
  t.ok('the ferry still needs the open places', S.nextPropLevel('ferry').reason === 'all');
  // the flags go: the six are back everywhere
  const soon = Object.keys(C.PROPERTIES).filter(S.isSoon);
  for (const id of soon) delete C.PROPERTIES[id].soon;
  t.ok('without the flags all of it is back', S.townProgress().total === 28 && S.ferryPlaces().length === 10 && soon.every((id) => S.nextPropLevel(id)), S.townProgress().total);
}

/** Missions can be finished, count what they say, and impossible ones are swapped without touching the others. */
export async function missions(t) {
  const { S, C, state, events } = await bootCore('max');
  const M = await src('core/missions.js');
  const get = (id) => M.missions().find((m) => m.id === id);
  const reset = async (preset, edit) => { const s = await presetSave(preset); edit?.(s); for (const k in state) delete state[k]; Object.assign(state, s); localStorage.setItem(SAVE_KEY, JSON.stringify(s)); S.load(); };
  const NEEDS = { 't-perfect': ['vip'], 't-classic': ['junkyard'], 't-tills': ['diner', 'gas', 'quickfit'] };       // the places a mission is about
  const soonIds = Object.keys(NEEDS).filter((k) => NEEDS[k].every((id) => C.PROPERTIES[id].soon));
  const everyDay = (fn) => { for (let d = 0; d < 12; d++) { state.missions = { day: '', claimed: [] }; const real = Date.prototype.getDate; Date.prototype.getDate = () => d + 1; try { fn(M.missions()); } finally { Date.prototype.getDate = real; } } };
  for (const p of PRESETS) {
    await reset(p);
    everyDay((list) => {
      t.ok(`${p}: no mission for a place that opens soon`, !list.some((m) => soonIds.includes(m.id)), list.map((m) => m.id).join(' '));
      t.ok(`${p}: five garage missions, up to three town ones`, list.filter((m) => !m.town).length === 5 && list.filter((m) => m.town).length <= 3);
      const u = list.find((m) => m.id === 'unlock');
      t.ok(`${p}: "Buy 2" only with two things left to buy`, !u || M.purchasesLeft() >= 2, M.purchasesLeft());
    });
  }
  await reset('max');
  t.ok('everything bought: "Buy 2" is not given', M.purchasesLeft() === 0 && !get('unlock') && !!get('jobs'));

  // every kind of purchase counts
  const buys = {
    'garage unlock': () => S.markUnlocked('station_oil'),
    'garage upgrade': () => S.buyUpgrade('speed'),
    'building level': () => S.buyPropLevel('wash'),
    'paint shop chain': () => S.markTownUnlocked('paint_lime'),
    'Pro Gear': () => S.buyPro('stock'),
    'floor manager': () => S.buyManager('garage'),
  };
  for (const k in buys) {
    await reset('town', (s) => { s.unlocked = []; s.cash = 1e9; s.upgrades.speed = 0; s.town.managers = []; });
    const a = get('unlock').progress;
    buys[k]();
    t.ok(`"Buy 2" counts a ${k}`, a === 0 && get('unlock').progress === 1, get('unlock').progress);
  }

  // an old save in the middle of its day: impossible missions given, others half done. Which town missions come instead depends on the date: two weeks of days
  const RealDate = Date;
  for (let d = 0; d < 14; d++) {
    const now = new RealDate(2026, 11, 20 + d, 12), day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(now.getTime()); } static now() { return now.getTime(); } };
    try {
      await reset('max', (s) => {
        delete s.stats.purchases; delete s.stats.cashWorked; delete s.income;
        s.stats.repaired = 109; s.stats.cashEarned = 5300; s.stats.unlocks = 13; s.stats.vips = 4;
        s.town.stats.resprays = 23; s.town.stats.vipPerfect = 0;
        s.missions = { day, claimed: ['streak'], base: { repaired: 100, cashEarned: 5000, unlocks: 13, vips: 3 }, dayStreak: 6, tpick: ['t-perfect', 't-respray', 't-classic'], tbase: { 't-perfect': 0, 't-respray': 20, 't-classic': 0 }, tillSum: 0 };
      });
      const all = M.missions(), ids = all.map((m) => m.id), text = all.map((m) => `${m.id} ${m.progress}/${m.target}`).join(', ');
      const fresh = all.filter((m) => !['repair', 'earn', 'vip', 'streak', 't-respray'].includes(m.id));
      t.ok(`old day ${day}: impossible missions are swapped`, !ids.includes('unlock') && !ids.some((id) => soonIds.includes(id)) && ids.length === 8, ids.join(' '));
      t.ok(`old day ${day}: the others keep their progress`, get('repair').progress === 9 && get('earn').progress === 300 && get('earn').target === 500 && get('vip').progress === 1 && get('t-respray').progress === 3 && get('streak').state === 'claimed', text);
      t.ok(`old day ${day}: the new missions start at 0`, fresh.length === 3 && fresh.some((m) => m.id === 'jobs') && fresh.every((m) => m.progress === 0), text);
    } finally { globalThis.Date = RealDate; }
  }

  // "Earn": the size of the target
  for (const [rate, want] of [[0, 500], [40, 500], [1000, 7000], [23456, 160000]]) {
    await reset('start', (s) => { s.missions = { day: '', claimed: [] }; s.income = { rate, t: 0, from: 0 }; });
    M.trackIncome(0.1);
    t.ok(`earning $${rate} a minute asks for $${want}`, get('earn').target === want, get('earn').target);
  }
  await reset('start', (s) => { s.income = { rate: 1000, t: 0, from: 0 }; });
  M.trackIncome(0.1);
  S.addCash(1e6, undefined, { gift: true });
  t.ok('offline earnings and gem packs are not "earned"', get('earn').progress === 0);
  S.addCash(7000);
  t.ok('cash from work is', get('earn').state === 'done');
  const gems = state.gems;
  t.ok('a finished mission pays once', M.claimMission('earn') === 10 && M.claimMission('earn') === 0 && state.gems === gems + 10 && get('earn').state === 'claimed');

  // the ferry in the middle of the day: the target fits the new town
  await reset('max'); M.trackIncome(0.1);
  const big = get('earn').target;
  S.nextShop(); M.trackIncome(0.1);
  t.ok('after the ferry "Earn" starts small again', big > 10000 && get('earn').target === 500 * C.ECONOMY.shopMultiplier, `${big} -> ${get('earn').target}`);
  t.ok('after the ferry there is plenty to buy', !!M.missions().length && M.purchasesLeft() > 10);
  void events;
}

/** Saves of every preset, with and without the six places, new and in older formats, load into a running world. */
export async function saves(t) {
  const G = await bootGame(null), { S, C, state } = G;
  const soon = Object.keys(C.PROPERTIES).filter(S.isSoon);
  const cases = [];
  for (const p of PRESETS) {
    const s = await presetSave(p);
    cases.push([p, s]);
    if (s.town.open) {
      const own = clone(s); own.town.districts = ['harbor', 'main'];
      soon.forEach((id, i) => { own.town.props[id] = 1 + (i % C.PROPERTIES[id].levels.length); });
      own.town.tills = { diner: 120, gas: 3000 }; own.town.managers = ['vip', 'garage']; own.town.unlocked = [...own.town.unlocked, 'vip_bar'];
      cases.push([p + ' + the six places', own]);
      const none = clone(s); for (const id of soon) delete none.town.props[id];
      cases.push([p + ' without them', none]);
    }
    const old = clone(s);
    delete old.stats.purchases; delete old.stats.cashWorked; delete old.income; delete old.town.safes;
    cases.push([p + ', older format', old]);
  }
  const pre = await presetSave('garage'); delete pre.town;
  cases.push(['before the town existed', pre]);
  for (const flags of ['with the flags', 'after the flags go']) {
    if (flags !== 'with the flags') for (const id of soon) delete C.PROPERTIES[id].soon;
    for (const [name, s] of cases) {
      for (const k in state) delete state[k];
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
      S.load();
      G.game.rebuild();
      G.step(3, 1 / 20);
      S.save();
      const back = JSON.parse(localStorage.getItem(SAVE_KEY)), at = `${name}, ${flags}`;
      const kept = Object.entries(s.town?.props || {}).every(([id, l]) => back.town.props[id] === l);
      const more = ['managers', 'unlocked', 'classics'].every((k) => (s.town?.[k] || []).every((x) => back.town[k].includes(x)));
      t.ok(at + ': nothing is lost from the save', kept && more && s.unlocked.every((u) => back.unlocked.includes(u)) && Object.entries(s.town?.tills || {}).every(([id, v]) => back.town.tills[id] >= v - 0.5));      // (a place that works earns on)
      const bad = [];
      (function walk(o, path) { for (const k in o) { const v = o[k]; if (typeof v === 'number' && (!Number.isFinite(v) || v < 0) && !/yaw|base/.test(path + k)) bad.push(path + k + '=' + v); else if (v === null && !/project|pick|earnTarget|rescue/.test(path + k)) bad.push(path + k + '=null'); else if (v && typeof v === 'object') walk(v, path + k + '.'); } })(back, '');
      const tp = S.townProgress();
      t.ok(at + ': no broken or negative numbers', !bad.length && tp.done <= tp.total, bad.join(' '));
      if (flags === 'after the flags go' && s.town?.open) t.ok(at + ': owned places count again', soon.every((id) => S.placeWorks(id) === (s.town.props[id] > 0)) && tp.total === 28);
    }
  }
}
