// Setting sail (src/game/ferry-board.js, ferry-voyage.js, ferry-arrival.js, TOWN.md 4.15). ferrySail: the ticket, "Set sail!", on foot aboard, the voyage, the next town, and from there once more.
// ferrySailTruck: at the wheel of his own truck. ferrySailLeave: he walks away in every stage: ticket, truck and town are as before. ferrySailReload: the game is closed at every stage:
// either the old town with the ticket or the new one, never anything between. ferrySailSkip: a touch, early, twice, at every second.
import { bootGame, src } from '../lib/world.mjs';
import { stageSave } from './specials.mjs';

const DT = 1 / 30;
async function late(edit = null) { const s = await stageSave('late'); Object.assign(s.town, { fameXp: 1e6, managers: [], show: { cars: [{ uid: 1, id: 'bubble', hex: 0x7fb8d8, done: true, slot: 0, t: 0 }], desk: 0 } }); s.town.props.ferry = 1; s.cat = { ...(s.cat || {}), stage: 4, coat: 'ginger', name: 0, fed: 500, bowl: false, gift: '' }; edit?.(s); return s; }
async function boot(edit = null) { const G = await bootGame(await late(edit), { env: true }), Y = await src('game/ferry-voyage.js'); G.C.SPECIALS.crew = 99; if (G.ctx.specials) G.ctx.specials.counts.offers = 0; G.sailing = Y.sailing; G.T = Y.T; G.step(0.5, DT); G.ctx.player.teleport(57.4, 19.9); return G; }
const eyes = (G) => { const p = (G.ctx.player.vehicle || G.ctx.player).pos; if (!G.sailing()) G.engine.camTarget.set(Math.max(-57, Math.min(52, p.x)), 0, Math.max(-33, Math.min(24, p.z))); };
const walk = (G, way) => { let i = 0; return () => { const p = (G.ctx.player.vehicle || G.ctx.player).pos, w = way[i]; if (!w) { G.stick.mag = 0; return true; } const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.3) i++; G.stick.mag = 0.7; G.stick.x = dx / (d || 1); G.stick.z = dz / (d || 1); return false; }; };
const until = (G, sec, fn) => { let hit = false; const t = G.time; G.step(sec, DT, (dt) => { eyes(G); return (hit = !!fn(dt)); }); return hit ? G.time - t : 0; };
const saved = (G) => JSON.parse([...G.store.entries()].find(([k]) => k.startsWith('wrench-bay-save'))[1]);
const ABOARD = [[55.9, 20.9], [52.6, 20.9], [50, 20.9], [47.4, 21.3]];
/** Metres two capsules stand in each other. */
const deep = (a, b) => { let m = -9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) { const x = a.ax + ((a.bx - a.ax) * i) / 6, z = a.az + ((a.bz - a.az) * i) / 6, u = b.ax + ((b.bx - b.ax) * j) / 6, v = b.az + ((b.bz - b.az) * j) / 6; m = Math.max(m, a.r + b.r - Math.hypot(x - u, z - v)); } return m; };

/** From "Set sail!" to the moment the voyage begins; watches the convoy and him. */
function aboard(t, G, name, { steer = null } = {}) {
  const F = G.ctx.ferry, bad = new Set(); G.ctx.ferry.board(); const look = () => { for (const c of F.trip?.convoy || []) if (!c.landed && !c.gone) for (const o of G.ctx.capsules) if (o.owner !== c && Math.hypot(o.ax - c.pos.x, o.az - c.pos.z) < 6) { const d = deep(c.capsule, o); if (d > 0.1) bad.add(`${o.owner?.kind || o.owner?.id || 'car'} ${d.toFixed(2)} at ${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`); } const p = G.ctx.player; if (!G.sailing() && p.mode === 'foot' && p.pos.x < 50 && p.pos.z > 17.2 && (F.ramp < 1 && !F.trip?.aboard)) bad.add('he is on the ship without a ramp'); };
  const open = until(G, 120, () => { look(); return F.trip?.stage === 'open'; }); t.ok(`${name}: the deck opens for him`, open > 0 && open < 75, `${open.toFixed(0)} s, ${JSON.stringify(F.state())}`); const near = F.phase === 'quay'; const go = steer || walk(G, ABOARD);
  let top = 0, low = 9; const s = until(G, 30, () => { look(); go(); const p = G.ctx.player; if (p.mode === 'foot' && p.pos.x < 49) { top = Math.max(top, p.group.position.y); low = Math.min(low, p.group.position.y); } return G.sailing(); });
  G.stick.mag = 0; t.ok(`${name}: he is aboard, the ship leaves`, near && s > 3 && s < 25, `${s.toFixed(1)} s, ${F.trip?.stage}`); if (!steer) t.ok(`${name}: he stands on the deck, not in it`, low > 0.2 && top < 0.42, `${low.toFixed(2)} to ${top.toFixed(2)}`); t.ok(`${name}: nobody in anybody, nobody on the water`, !bad.size, [...bad].slice(0, 4).join(' | ')); return open + s;
}
/** The voyage and the arrival. */
function voyage(t, G, name, classic = true) {
  const V = G.sailing(), lv = G.S.state.shopLevel, gems = G.S.state.gems, parts = [], far = []; let was = null; t.ok(`${name}: truck, classic and cat are on the ship`, V?.cargo.truck?.group.parent === V.ship.deck && (V.cargo.classic || !classic) && V.cargo.cat?.group.parent === V.ship.deck, `${!!V?.cargo.truck} ${!!V?.cargo.classic} ${!!V?.cargo.cat}`);
  const s = until(G, 60, () => { const k = V.then ? V.then.part : 'out'; if (parts.at(-1) !== k) parts.push(k); if (k === 'out') { const p = V.hero.group.position; if (Math.abs(p.x) > 2.4 || p.z < -5.3) far.push(`${p.x.toFixed(1)},${p.z.toFixed(1)}`); } was = V; return !G.sailing(); });
  const P = G.ctx.player, S = G.S.state; t.ok(`${name}: out, sea, quay, home, in 25 to 34 s`, parts.join() === 'out,sea,quay,home' && s > 25 && s < 34, `${parts.join()} ${s.toFixed(1)} s`); t.ok(`${name}: he stays on the deck`, !far.length, far[0]); t.ok(`${name}: the next town, everything x3, gems and cat with him`, S.shopLevel === lv + 1 && S.gems === gems && S.cat.stage === 4 && !S.town.open && !S.town.props.ferry, `${S.shopLevel} ${S.gems} ${S.cat.stage}`);
  t.ok(`${name}: he stands on his lot and walks`, P.mode === 'foot' && P.group.visible && Math.abs(P.pos.x) < 8.7 && P.pos.z < 10.4, `${P.mode} ${P.pos.x.toFixed(1)},${P.pos.z.toFixed(1)}`); const x = P.pos.x; G.stick.x = 1; G.stick.z = 0; G.stick.mag = 1; G.step(1, DT, () => { eyes(G); }); G.stick.mag = 0; t.ok(`${name}: the stick is his`, P.pos.x > x + 1.5, (P.pos.x - x).toFixed(1)); t.ok(`${name}: nothing is left behind in the scene`, !G.engine.scene.children.some((o) => o.name === 'voyage') && !G.engine.inShot(), ''); void was;
}
export async function ferrySail(t) {
  const G = await boot(); t.ok('first town: a truck is for sale', G.C.PROPERTIES.tow.name === 'Tow Truck', G.C.PROPERTIES.tow.name); G.ctx.ferry.skip('away'); const w = aboard(t, G, 'first town'); t.ok('from "Set sail!" to the horn in about a minute', w < 90, w.toFixed(0)); voyage(t, G, 'first town');
  // the second town: built up in one go, and on
  const keep = { shop: G.S.state.shopLevel, cat: G.S.state.cat, gems: G.S.state.gems }, s = await late(); Object.assign(G.S.state, { unlocked: s.unlocked, upgrades: s.upgrades, town: { ...G.S.state.town, ...s.town }, cash: 5e6 }); const E = await src('core/events.js'); E.events.emit('shop:changed'); G.step(1, DT); t.ok('second town: still his cat', G.S.state.cat === keep.cat); G.ctx.player.teleport(57.4, 19.9); G.ctx.ferry.skip('away'); aboard(t, G, 'second town'); voyage(t, G, 'second town'); t.ok('two towns later', G.S.state.shopLevel === 2, G.S.state.shopLevel); t.ok('the truck came along: its shed is for sale here', G.C.PROPERTIES.tow.name === 'Tow Shed', G.C.PROPERTIES.tow.name);
}
export async function ferrySailTruck(t) {
  const G = await boot((s) => { s.town.props.tow = 2; }), pl = G.ctx.player; G.ctx.ferry.skip('away'); G.ctx.ferry.board(); G.step(1.5, DT, () => { eyes(G); }); const v = G.ctx.vehicles.get('tow'); if (v.mode === 'away') { t.ok('his truck is already on its way', false); return; }
  G.game.drive('tow'); until(G, 4, () => pl.vehicle?.mode === 'driven'); t.ok('he sits in it', pl.vehicle === v); v.pos.set(57.2, 0, 21.2); v.yaw = pl.drive.vYaw = -Math.PI / 2; const way = walk(G, [[52.4, 21.2], [50.4, 20.6], [46, 20.2]]); let hold = false;
  aboard(t, G, 'at the wheel', { steer: () => { if (G.ctx.ferry.trip?.stage === 'open' && !hold) { if (way() || v.pos.x < 47.9) hold = true; } if (hold) G.stick.mag = 0; } }); voyage(t, G, 'at the wheel', false);
}
export async function ferrySailLeave(t) {
  for (const [name, wait] of [['while it comes', (F) => F.phase === 'in'], ['while they load', (F) => F.trip?.convoy.some((c) => c.landed)], ['with the deck open', (F) => F.trip?.stage === 'open']]) {
    const G = await boot(), F = G.ctx.ferry, v = G.ctx.vehicles.get('tow'), at = { x: v.pos.x, z: v.pos.z }, boxes = G.ctx.obstacles.length; F.skip('away'); F.board(); t.ok(`${name}: it comes to that`, until(G, 90, () => wait(F)) > 0); G.ctx.player.teleport(10, 11.4); G.step(3, DT, () => { eyes(G); });
    t.ok(`${name}: he walks away: no trip any more`, !F.trip && !G.sailing()); t.ok(`${name}: the truck stands where it stood`, v.mode === 'parked' && v.group.visible && Math.hypot(v.pos.x - at.x, v.pos.z - at.z) < 0.1, `${v.mode} ${v.pos.x.toFixed(1)},${v.pos.z.toFixed(1)}`); t.ok(`${name}: ticket and town are his`, G.S.owns('ferry') && G.S.state.shopLevel === 0 && G.S.state.town.open);
    G.step(30, DT, () => { eyes(G); }); G.ctx.player.teleport(57.4, 19.9); t.ok(`${name}: he may ask again`, F.board() === true || !!F.trip); void boxes; break_: { const r = until(G, 120, () => F.trip?.stage === 'open'); t.ok(`${name}: and it comes again`, r > 0, JSON.stringify(F.state())); break break_; }
  }
}
export async function ferrySailReload(t) {
  const G = await boot(), F = G.ctx.ferry, seen = []; const keep = (name, shop) => { G.S.save(); const s = saved(G); seen.push([name, shop, s]); }; F.skip('away'); F.board();
  until(G, 60, () => F.phase === 'in'); keep('it comes', 0); until(G, 90, () => F.trip?.convoy.some((c) => c.landed)); keep('they load', 0); until(G, 60, () => F.trip?.stage === 'open'); keep('the deck is open', 0); const go = walk(G, ABOARD); until(G, 20, () => { go(); return F.trip?.aboard; }); keep('he is aboard', 0); G.stick.mag = 0; until(G, 20, () => G.sailing());
  const V = G.sailing(); for (const [name, at, shop] of [['the voyage begins', 0.5, 0], ['among the lights', 8, 0], ['the last second of the old town', G.T.change - 0.1, 0], ['the first of the new one', G.T.change + 0.1, 1], ['at the quay', G.T.change + 6, 1], ['at the garage', G.T.change + 9.5, 1]]) { until(G, 40, () => V.t >= at); keep(name, shop); }
  for (const [name, shop, s] of seen) { t.ok(`closed when ${name}: ${shop ? 'the new town' : 'the old town with the ticket'}`, s.shopLevel === shop && (shop ? !s.town.open && !s.town.props.ferry : s.town.open && s.town.props.ferry === 1 && s.town.props.vip > 0) && s.cat.stage === 4, `${s.shopLevel} ${JSON.stringify(s.town.props)}`); t.ok(`closed when ${name}: his truck is kept`, shop === 1 || (s.town.props.tow > 0 && !/-300/.test(JSON.stringify(s.town.vehicles || {}))), JSON.stringify(s.town.vehicles)); }
}
export async function ferrySailSkip(t) {
  const G = await boot(); G.ctx.ferry.skip('quay'); G.ctx.ferry.board(); aboard(t, G, 'skip'); const V = G.sailing(); V.skip(); t.ok('a touch in the first two seconds does nothing', V.t < 1); until(G, 5, () => V.t > 2.4); V.skip(); t.ok('then it goes to the mist', V.t > G.T.change - 0.6 && G.S.state.shopLevel === 0, V.t.toFixed(1)); const s = until(G, 3, () => V.then); t.ok('... and the next town', s > 0 && G.S.state.shopLevel === 1); G.step(0.8, DT); V.skip(); G.step(0.1, DT); t.ok('again: the quay', V.then.part === 'quay', V.then.part); V.skip(); G.step(0.1, DT); t.ok('again: his garage, the stick is his', !G.sailing() && G.ctx.player.mode === 'foot' && G.ctx.player.group.visible);
  G.step(5, DT); t.ok('customers come', G.ctx.cars.paused === false);
}
