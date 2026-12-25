// Daily missions: which ones today has, how far each is, claiming. No interface here: the words and icons are in
// ui/panels.js, the numbers in config.js (MISSIONS). Rules:
//   - five garage missions a day, and up to three town missions once the town is open;
//   - a mission is only given if it can be finished: its place works (placeWorks), or enough is left to buy;
//   - a mission that was given and has become impossible is swapped for another one. The others keep their progress, and so
//     does the swapped one if it comes back the same day (its starting count is kept);
//   - "earn" asks for about MISSIONS.earnMinutes of what this player really earns, measured while playing (trackIncome).
import { events } from './events.js';
import {
  state, save, shopMult, addGems, townOpen, placeWorks, districtOpen, isUnlocked, townUnlocked, nextPropLevel, propLevel,
  fameLevel, proLevel, hasManager, managerAvailable, offlineRate, incomeBoostActive,
} from './state.js';
import {
  MISSIONS as CFG, ECONOMY, UNLOCKS, UPGRADES, PROPERTIES, PAINT_UNLOCKS, VIP_UNLOCKS, PRO_UPGRADES, MANAGERS, BUSINESS,
} from '../config.js';

const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
const earnFloor = () => CFG.earnMin * shopMult();

// ---------------------------------------------------------------- what is left to buy
/**
 * Everything that could be bought right now if money were no object: garage unlocks and upgrades, building levels (fame
 * permitting; the ferry is not a purchase of that kind), workshop chains of places that work, Pro Gear, floor managers.
 */
export function purchasesLeft() {
  const left = (list, has) => list.reduce((n, u) => n + (has(u.id) ? 0 : 1), 0);
  let n = left(UNLOCKS, isUnlocked);
  for (const k in UPGRADES) n += Math.max(0, UPGRADES[k].max - (state.upgrades[k] || 0));
  if (!townOpen()) return n;
  const fame = fameLevel();
  for (const id in PROPERTIES) {
    const p = PROPERTIES[id];
    if (p.requiresAll || !districtOpen(p.district) || !nextPropLevel(id)) continue;
    for (let i = propLevel(id); i < p.levels.length && (p.levels[i].fame || 0) <= fame; i++) n++;
  }
  if (placeWorks('paint')) n += left(PAINT_UNLOCKS, townUnlocked);
  if (placeWorks('vip')) n += left(VIP_UNLOCKS, townUnlocked);
  if (districtOpen('main')) {
    for (const k in PRO_UPGRADES) n += Math.max(0, PRO_UPGRADES[k].max - proLevel(k));
    for (const id in MANAGERS) if (!hasManager(id) && managerAvailable(id) && fame >= (MANAGERS[id].fame || 0)) n++;
  }
  return n;
}

// ---------------------------------------------------------------- what the player earns
/** First guess for a save that was never measured: what the crews make by themselves, with the usual Speedy bonus. */
function guessIncome() {
  return offlineRate() / ECONOMY.offlineEfficiency * 60 * (1 + ECONOMY.speedyBonus) * (1 + ECONOMY.streakStep * ECONOMY.streakMax / 2);
}
/** $ per minute of play, averaged over the last CFG.incomeMemory seconds or so. */
export const incomeRate = () => state.income.rate || guessIncome();
/** 2 significant digits (23,487 -> 23,000), at least the floor. */
function earnTarget() {
  const v = Math.max(earnFloor(), incomeRate() * CFG.earnMinutes);
  const p = Math.pow(10, Math.max(1, Math.floor(Math.log10(v)) - 1));
  return Math.round(v / p) * p;
}
/** Called with the simulated time by game/missions.js. Looks at whole minutes that brought in cash. */
export function trackIncome(dt) {
  const inc = state.income, m = today();
  if (m.earnTarget == null || (m.earnShop !== state.shopLevel && !isClaimed(m, 'earn') && !isDone(m, DEFS.earn))) {
    m.earnTarget = earnTarget(); m.earnShop = state.shopLevel;
    events.emit('missions:changed');
  }
  inc.t += dt; if (incomeBoostActive()) inc.boost += dt;
  if (inc.t < 60) return;
  const got = state.stats.cashWorked - inc.from;
  if (got <= 0) return;                       // nothing collected yet: the cash on the floor belongs to a longer stretch
  const rate = got / inc.t * 60, before = incomeRate(), k = 1 - Math.exp(-inc.t / CFG.incomeMemory);
  inc.rate = before > 0 ? before + (rate - before) * k : rate;
  const own = Math.max(0, got - inc.lumps) / inc.t * 60 / (1 + Math.min(1, inc.boost / inc.t));
  inc.town = inc.town > 0 ? inc.town + (own - inc.town) * k : own;
  inc.lumps = Math.max(0, inc.lumps - got);   // (not picked up yet)
  inc.t = inc.boost = 0; inc.from = state.stats.cashWorked;
}
/**
 * $ a minute that the town brings by itself: what was measured without the boost and without what comes in one piece for the player's own
 * hands (special jobs, sold classics: they tell it with countLump). The yardstick of the special jobs' pay: they must not feed themselves.
 */
export const townIncome = () => state.income.town || state.income.rate || guessIncome();
export function countLump(sum) { state.income.lumps += Math.max(0, sum || 0); }

// ---------------------------------------------------------------- the missions
// stat: a counter of state.stats (garage) or state.town.stats (town), or one of the day's own ('dayStreak', 'tillSum').
const DEFS = {
  repair: { stat: 'repaired', target: () => CFG.repair },
  earn: { stat: 'cashWorked', target: (m) => m.earnTarget ?? earnTarget() },
  unlock: { stat: 'purchases', target: () => CFG.buy, can: (m, d) => purchasesLeft() >= CFG.buy - progress(m, d) },
  vip: { stat: 'vips', target: () => CFG.vip },
  streak: { stat: 'dayStreak', target: () => CFG.streak },
  jobs: { stat: 'jobsDone', target: () => CFG.jobs },                                    // stands in for the ones above
  't-rescue': { stat: 'rescues', target: () => CFG.rescue, can: () => placeWorks('tow') },
  't-respray': { stat: 'resprays', target: () => CFG.respray, can: () => placeWorks('paint') },
  't-wash': { stat: 'washes', target: () => CFG.wash, can: () => placeWorks('wash') },
  't-perfect': { stat: 'vipPerfect', target: () => CFG.perfect, can: () => placeWorks('vip') },
  't-tills': { stat: 'tillSum', target: () => Math.round(CFG.tills * shopMult()), can: () => Object.keys(BUSINESS).some(placeWorks) },
  't-classic': { stat: 'restored', target: () => CFG.classic, can: () => placeWorks('junkyard') },
};
for (const id in DEFS) { DEFS[id].id = id; DEFS[id].town = id.startsWith('t-'); }
const GARAGE = ['repair', 'earn', 'unlock', 'vip', 'streak'], SPARE = ['jobs'];
const TOWN_IDS = Object.keys(DEFS).filter((id) => DEFS[id].town);
export const MISSION_IDS = Object.keys(DEFS);

/** Today's record in the save (state.missions); a new day starts it afresh, an older save's day goes on. */
function today() {
  const m = state.missions, st = state.stats;
  if (m.day !== dayKey()) {
    Object.assign(m, { day: dayKey(), claimed: [], base: {}, pick: null, dayStreak: 0, tpick: [], tbase: {}, tillSum: 0, earnTarget: null, earnShop: state.shopLevel });
    for (const id of [...GARAGE, ...SPARE]) if (DEFS[id].stat !== 'dayStreak') m.base[DEFS[id].stat] = st[DEFS[id].stat] || 0;
    save();
  }
  m.claimed ||= []; m.base ||= {}; m.tpick ||= []; m.tbase ||= {};
  if (m.base.purchases === undefined) {
    // a day that began before these counters existed: carry over what was done, and keep its "Earn $500"
    const did = (key) => Math.max(0, (st[key] || 0) - (m.base[key] ?? st[key] ?? 0));
    m.base.purchases = (st.purchases || 0) - did('unlocks');
    m.base.cashWorked = (st.cashWorked || 0) - did('cashEarned');
    m.earnTarget = earnFloor(); m.earnShop = state.shopLevel;
  }
  return m;
}
const count = (m, d) => (d.stat === 'dayStreak' || d.stat === 'tillSum' ? m[d.stat] : d.town ? state.town.stats[d.stat] : state.stats[d.stat]) || 0;
function progress(m, d) {
  const from = d.stat === 'dayStreak' ? 0 : d.town ? m.tbase[d.id] ?? count(m, d) : m.base[d.stat] ?? count(m, d);
  return Math.max(0, Math.min(d.target(m), count(m, d) - from));
}
const isClaimed = (m, id) => m.claimed.includes(id);
const isDone = (m, d) => progress(m, d) >= d.target(m);
/** Claimed or finished missions stay; an open one only while it can still be finished. */
const keeps = (m, d) => isClaimed(m, d.id) || isDone(m, d) || !d.can || d.can(m, d);

/** Ids of today's missions, impossible ones swapped. */
function picks() {
  const m = today();
  let changed = false;
  /** A mission joins today's list: it counts from now, unless it was already counting today. */
  const start = (id) => {
    const d = DEFS[id];
    if (d.town) m.tbase[id] ??= count(m, d); else if (d.stat !== 'dayStreak') m.base[d.stat] ??= count(m, d);
    changed = true;
    return id;
  };
  m.pick = (m.pick || GARAGE).map((id) => {
    if (DEFS[id] && keeps(m, DEFS[id])) return id;
    changed = true;
    return null;
  });
  for (let i = 0; i < m.pick.length; i++) {
    if (m.pick[i]) continue;
    const id = [...GARAGE, ...SPARE].find((k) => !m.pick.includes(k) && keeps(m, DEFS[k]));
    if (id) m.pick[i] = start(id);
  }
  m.pick = m.pick.filter(Boolean);
  if (townOpen()) {
    const kept = m.tpick.filter((id) => DEFS[id] && keeps(m, DEFS[id]));
    if (kept.length !== m.tpick.length) { m.tpick = kept; changed = true; }
    const avail = TOWN_IDS.filter((id) => DEFS[id].can(m, DEFS[id]));
    const rot = Math.abs(hash(m.day)) % Math.max(1, avail.length);
    for (const id of [...avail.slice(rot), ...avail.slice(0, rot)]) {
      if (m.tpick.length >= CFG.townPerDay) break;
      if (!m.tpick.includes(id)) m.tpick.push(start(id));
    }
  }
  if (changed) save();
  return townOpen() ? [...m.pick, ...m.tpick] : m.pick;
}

/** Today's missions: [{ id, town, target, progress, gems, state: 'open' | 'done' | 'claimed' }]. */
export function missions() {
  const ids = picks(), m = state.missions;
  return ids.map((id) => {
    const d = DEFS[id], target = d.target(m), done = progress(m, d);
    return { id, town: d.town, target, progress: done, gems: d.town ? CFG.townGems : CFG.gems, state: isClaimed(m, id) ? 'claimed' : done >= target ? 'done' : 'open' };
  });
}
/** Pays out a finished mission. Returns the gems, 0 if there is nothing to claim. */
export function claimMission(id) {
  const it = missions().find((x) => x.id === id);
  if (!it || it.state !== 'done') return 0;
  state.missions.claimed.push(id);
  addGems(it.gems);
  save();
  return it.gems;
}
/** Dev tool: every mission of today ready to claim. */
export function finishMissions() {
  const BIG = -1e15;
  for (const id of picks()) {
    const m = state.missions, d = DEFS[id];
    if (d.stat === 'dayStreak') m.dayStreak = Math.max(m.dayStreak || 0, d.target(m));
    else if (d.town) m.tbase[id] = BIG; else m.base[d.stat] = BIG;
  }
  save();
}

// ---- the day's own counters
events.on('streak:changed', (e) => { const m = today(); m.dayStreak = Math.max(m.dayStreak || 0, e.streak); });
events.on('till:changed', (e) => { if (e.taken) { const m = today(); m.tillSum = (m.tillSum || 0) + e.taken; } });
