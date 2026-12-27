// Three people who play the real game from any save: busy (perfect hands, always at something), normal (half of the time idle or walking, slow hands),
// idle (buys, collects, otherwise stands; until the garage runs without them they work like the normal one).
import { createBot } from '../../gameplay-check/lib/bot.mjs';
import { createProjectBot } from '../../gameplay-check/lib/project-bot.mjs';
import { createDinerBot } from '../../gameplay-check/lib/diner-bot.mjs';
import { createGasBot, createPitBot } from '../../gameplay-check/lib/places-bot.mjs';
import { createClubBot } from '../../gameplay-check/lib/club-bot.mjs';

const HAS_LOT = { garage: 1, rescue: 1, project: 1 };
export const DT = 1 / 20;
const SLOW = 1.5, PUT = +(process.env.PUT || 0.2),          // slower hands; seconds the phone rests for every second of play
   HOME = { garage: [0, 2.4], rescue: [0, 2.4], project: [0, 2.4], club: [38.4, 1.6], plates: [-1.6, -25.4], pump: [-52.6, 6.6], pitstop: [52.6, 7.4] };
/** Toys there are now. garage: cars, special jobs and perfect turns; rescue: the same and the calls. */
export function toysOf(G) {
  const { S } = G, t = ['garage'];
  if (S.owns('tow') && S.propLevel('tow') < 3) t.push('rescue'); if (S.owns('vip')) t.push('club'); if (S.owns('diner')) t.push('plates'); if (S.owns('gas')) t.push('pump'); if (S.owns('quickfit')) t.push('pitstop');
  if (S.owns('junkyard') && G.C.UNLOCKS.every((u) => S.isUnlocked(u.id))) t.push('project');
  return t;
}
export async function createPlayer(G, who) {
  // the hired tow driver on his way to h5 and the cars leaving Pump & Go stand in front of each other for ever (jam.mjs): not a matter of money, so nobody calls from there
  const R = G.C.RESCUE.spots, h5 = R.findIndex((q) => q.id === 'h5'); if (h5 >= 0) R.splice(h5, 1);
  const slow = who === 'busy' ? 1 : SLOW, lazy = who === 'busy' ? 0 : 1, { stick, S } = G, me = { who, toy: 'garage', t: 0, gave: {}, blocks: {}, log: [], idle: 0 };
  const garage = createBot(G, { work: true, specials: true, turn: who === 'busy' ? 0.7 : 0.35, react: who === 'busy' ? 0.35 : 0.8 });
  const person = who !== 'busy', bots = {
    plates: await createDinerBot(G, person ? { load: 3, patience: 2 } : {}), pump: await createGasBot(G, person ? { miss: 0.2, late: 0.15 } : {}), pitstop: await createPitBot(G, { slow: person ? 0.45 : 0 }),
    club: createClubBot(G, { react: person ? 1 : 0.3 }), project: createProjectBot(G, garage, { sell: true, paint: 'red' }),
  };
  let pause = 0, debt = 0, script = null, left = 0, stuckT = 0, stuckN = 0, stuckKey = '';
  const halt = () => { stick.x = stick.z = stick.mag = 0; }, pl = () => G.ctx.player;
  /** The garage cannot do without the player yet. */
  const needed = () => !S.isUnlocked('valet') || !S.mechanicCount();

  /** A rescue: the ways take as long as the streets are, hook and drop are the game's own (the bot does not steer the truck). */
  function* rescue(call) {
    const R = G.ctx.rescue, T = G.ctx.vehicles.get('tow'), v = G.C.RESCUE.truck.speed[S.propLevel('tow') - 1] * (1 + S.proValue('truck')) * 0.7 / Math.sqrt(slow), P = pl();
    const from = T.pos.clone(), len = (a, b) => { const w = G.findWay(G.ctx, a, b); if (!w) return Math.hypot(a.x - b.x, a.z - b.z) * 1.4; let s = 0, q = a; for (const p of w) { s += Math.hypot(p.x - q.x, p.z - q.z); q = p; } return s; };
    yield Math.hypot(P.pos.x - from.x, P.pos.z - from.z) / 4.8 * slow + 1;
    if (T.mode !== 'parked' || call.state !== 'waiting' || !G.game.drive('tow')) return;
    let w = 0; while (P.mode !== 'vehicle' && w < 5) { yield 0.2; w += 0.2; }
    const H = R.hookPose(call) || call.spot, D = G.C.RESCUE.drop;
    yield len(from, H) / v + 2 * slow;
    if (P.mode !== 'vehicle') return;
    const put = (x, z, yaw) => { T.pos.set(x, 0, z); T.yaw = P.drive.vYaw = yaw; P.drive.dSpeed = 0; T.wasMoving = true; };
    const yaw = call.spot.yaw, f = { x: Math.sin(yaw), z: Math.cos(yaw) };
    for (const back of [3.6, 3.9, 4.2, 4.6, 5]) { if (call.state !== 'waiting') break; put(H === call.spot ? H.x + f.x * back : H.x, H === call.spot ? H.z + f.z * back : H.z, yaw); yield 1.2; }
    w = 0; while (call.state !== 'towing' && w < 20) { yield 0.5; w += 0.5; }
    if (call.state === 'towing') { yield len(H, D) / v + 3 * slow; put(D.x, D.z, D.yaw); call.tow?.snap?.(); T.wasMoving = true; w = 0; while (R.calls.includes(call) && w < 20) { yield 0.5; w += 0.5; } me.rescues = (me.rescues || 0) + 1; }
    w = 0; while (['towing', 'dropping'].includes(call.state) && R.calls.includes(call) && w < 25) { yield 0.5; w += 0.5; }
    const b = G.C.TOWN.parking.find((x) => x.id === 'home'); w = 0; while (!P.onFoot && w < 60) { if (P.mode === 'vehicle' && w % 6 === 0) put(b.x, b.z, 0); yield 1; w++; }
    if (!P.onFoot) me.log.push(`rescue: still in the truck, call ${call.state}`);
    if (P.onFoot) P.teleport(0, 2.4);
  }
  function* bringHome(call) {
    const R = G.ctx.rescue, T = pl().vehicle, D = G.C.RESCUE.drop, b = G.C.TOWN.parking.find((x) => x.id === 'home'), P = pl(), put = (x, z, yaw) => { T.pos.set(x, 0, z); T.yaw = P.drive.vYaw = yaw; P.drive.dSpeed = 0; T.wasMoving = true; };
    yield 16 * slow; put(D.x, D.z, D.yaw); call.tow?.snap?.(); let w = 0; while (['towing', 'dropping'].includes(call.state) && R.calls.includes(call) && w < 60) { yield 0.5; w += 0.5; } me.rescues = (me.rescues || 0) + 1;
    w = 0; while (!P.onFoot && w < 60) { if (P.mode === 'vehicle' && w % 6 === 0) put(b.x, b.z, 0); yield 1; w++; } if (P.onFoot) P.teleport(0, 2.4);
  }
  /** The truck does not get on with the wreck: home with it, something else for a while. */
  function* giveUp() {
    const b = G.C.TOWN.parking.find((x) => x.id === 'home'), P = pl(), T = P.vehicle; let w = 0; yield 20 * slow;
    while (!P.onFoot && w < 60) { if (T && P.mode === 'vehicle' && w % 6 === 0) { T.pos.set(b.x, 0, b.z); T.yaw = P.drive.vYaw = 0; P.drive.dSpeed = 0; T.wasMoving = true; } yield 1; w++; } if (P.onFoot) P.teleport(0, 2.4);
  }
  // The garage bot serves the nearest lift: half way between two it can turn back and forth for ever. Then it sticks to one of them for a while.
  let hx = 0, hz = 0, ht = 0, bay = null, bayT = 0, dT = 0;
  function work(dt) {
    const p = pl().pos;
    if (bay && (bayT -= dt) > 0 && pl().onFoot && bay.isWorkable() && garage.serveBay(bay)) return; bay = null;
    // at the wheel it can circle in front of a lift for ever, and everybody waits for it: after 15 s it is in
    const c = pl().driving && !pl().car.ownWay && !pl().car.special ? pl().car : null; dT = c ? dT + dt : 0;
    if (dT > 15) { const l = G.ctx.facilities.garage.bays.active.filter((b) => b.canCapture).sort((a, b) => Math.abs(a.x - c.pos.x) - Math.abs(b.x - c.pos.x))[0]; if (l) { c.pos.set(l.x, 0, l.z); dT = 0; me.helped = (me.helped || 0) + 1; } }
    garage.step(dt); if (!pl().onFoot || garage.mode !== 'work') { ht = 0; return; }
    if (Math.hypot(p.x - hx, p.z - hz) > 0.9) { hx = p.x; hz = p.z; ht = 0; } else if (stick.mag > 0.05 && (ht += dt) > 2.5) { ht = 0; const l = G.ctx.facilities.garage.bays.active.filter((b) => b.isWorkable()); bay = l[Math.floor(Math.random() * l.length)] || null; bayT = 9; }
  }
  /** Is this a moment one can put the phone down? */
  const calm = () => { const p = pl(); if (!p.onFoot || p.stack.count || script) return false; if (G.ctx.gas?.now || G.ctx.gas?.playing || G.ctx.quickfit?.goal) return false; return !G.ctx.specials?.current || !HAS_LOT[me.toy]; };      // (an offer on the lot catches the eye)
  /** Change the toy: on foot, the way there takes its time. */
  me.go = (toy) => {
    if (toy === me.toy) return true; if (!calm()) return false; const a = HOME[me.toy], b = HOME[toy]; me.toy = toy; stuckT = 0; left = 0;
    pause += Math.hypot(a[0] - b[0], a[1] - b[1]) / 6 * slow; pl().teleport(...b); return true;
  };
  /** Things that take time but no skill: walking to a pad, round the heaps of cash. */
  me.chores = (s) => { pause += s * slow; };
  Object.defineProperty(me, 'script', { get: () => (script ? `script ${left.toFixed(1)} s left, truck ${G.ctx.vehicles.get('tow')?.mode} calls ${G.ctx.rescue?.calls.map((c) => c.state + ' ' + c.spot.id + ' ' + c.claimedBy)}` : '') });
  me.step = (dt) => {
    me.t += dt; if (stick.mag > 0.05) me.walk = (me.walk || 0) + dt; me.blocks[me.toy] = (me.blocks[me.toy] || 0) + dt;
    if (me.away) { halt(); return; }                       // (fishing, racing: pastimes.mjs)
    if (script) { halt(); if ((left -= dt) > 0) return; const n = script.next(); if (n.done) { script = null; left = 0; } else left = n.value; return; }
    if (who === 'idle' && !needed()) { halt(); if (pl().onFoot && !me.stood && calm()) { me.stood = true; pl().teleport(0, 2.4); } if (me.stood) return; }
    if (pause > 0 && calm()) { pause -= dt; halt(); me.idle += dt; return; }
    if (lazy && calm()) { if (me.off) { debt -= dt; me.idle += dt; halt(); if (debt <= 0) me.off = false; return; } if (debt > 25 * PUT) { me.off = true; halt(); return; } }
    if (lazy) debt += dt * PUT;
    if (me.toy === 'rescue' && pl().onFoot) { const c = G.ctx.rescue?.calls.find((q) => q.state === 'waiting' && q.claimedBy !== 'dispatcher'); if (c && calm() && G.ctx.vehicles.get('tow')?.mode === 'parked') { script = rescue(c); left = 0; return; } }
    if (me.toy === 'garage' || me.toy === 'rescue') { if (pl().onFoot && (Math.abs(pl().pos.x) > 9 || pl().pos.z < -11.2 || pl().pos.z > 10.5)) pl().teleport(0, 2.4); work(dt); }
    else if (me.toy === 'project' && pl().mode === 'vehicle' && G.ctx.rescue?.calls.some((c) => c.state === 'towing' && c.truck === pl().vehicle)) { script = bringHome(G.ctx.rescue.calls.find((c) => c.state === 'towing' && c.truck === pl().vehicle)); left = 0; return; }      // (somebody waited for help where the wreck stands: home with him first)
    else if (me.toy === 'project') {
      for (const r of G.state.town.show?.cars || []) if (!r.sell) { r.sell = true; r.t = G.C.PROJECT.sellTime[0] + Math.random() * (G.C.PROJECT.sellTime[1] - G.C.PROJECT.sellTime[0]); pause += 4 * slow; }      // (the sign in front of it: for sale)
      if (!bots.project.step(dt)) { const p = pl().pos; if (pl().onFoot && (Math.abs(p.x) > 9 || p.z < -11.2 || p.z > 10.5)) { pause += Math.hypot(p.x, p.z) / 6 * slow; pl().teleport(0, 2.4); } work(dt); }      // (the hired driver has the truck: back to the garage meanwhile)
      const q = G.ctx.project?.state(), p = pl(), k = JSON.stringify([q?.next, q?.haul, q?.rec?.jobs, q?.rec?.gloss, q?.car?.mode, q?.v?.mode, p.mode]);      // nothing has changed for a minute: another toy
      if (k !== stuckKey) { stuckKey = k; stuckT = 0; } else if (p.onFoot && stuckT < 14 && stuckT + dt >= 14 && bots.project.path?.length && bots.project.key) { stuckT += dt; const e = bots.project.path[bots.project.path.length - 1]; pl().teleport(e.x, e.z); me.helped = (me.helped || 0) + 1; }
      else if (p.mode === 'vehicle' && (bots.project.key === 'hook' && q?.haul === 'waiting' || bots.project.key === 'home' || bots.project.key === 'sale') && stuckT > 14 && Math.floor(stuckT) % 5 === 0 && stuckT % 1 < dt) { stuckT += dt; const T = p.vehicle, home = bots.project.key === 'home', H = home ? G.C.PROJECT.lot : bots.project.key === 'sale' ? { x: G.C.PROJECT.kerb.x, z: G.C.PROJECT.kerb.z + 0.4 } : G.ctx.rescue.hookPose(G.ctx.project.haul); T.pos.set(H.x, 0, H.z); T.yaw = p.drive.vYaw = home ? H.yaw : bots.project.key === 'hook' ? G.ctx.project.haul.yaw : G.C.PROJECT.kerb.yaw; p.drive.dSpeed = 0; T.wasMoving = true; me.helped = (me.helped || 0) + 1; }      // (the bot walked against a corner: a person goes round it)
      else if ((stuckT += dt) > 75) { me.log.push(`project stuck: ${q?.next} | ${p.mode} ${p.pos.x.toFixed(1)} ${p.pos.z.toFixed(1)}`); stuckT = 0; me.block = 'project'; if (p.mode === 'vehicle' && ++stuckN > 1) { stuckN = 0; script = giveUp(); left = 0; } }
    } else bots[me.toy].step(dt);
    if (person && pl().onFoot && me.toy !== 'club') stick.mag /= SLOW; else if (person && pl().onFoot && !G.ctx.facilities.vip?.table?.car) stick.mag /= SLOW;
  };
  me.garage = garage; me.bots = bots; me.needed = needed;
  return me;
}
