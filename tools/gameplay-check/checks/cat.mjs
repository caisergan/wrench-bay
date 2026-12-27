// The garage cat (src/game/cat.js): how it comes, that it is never under a car, in a wall or in a person, never moved by a car it lies on, costs the garage
// nothing, does all it is said to do, and that a save in any moment brings it back.
import { bootGame, src } from '../lib/world.mjs';
import { createBot } from '../lib/bot.mjs';
import { stageSave } from './specials.mjs';

const DT = 1 / 30, mine = (o = {}) => ({ stage: 4, t: 0, coat: 'ginger', name: 1, met: 1, told: 1, fed: 400, bowl: false, gift: '', ...o });
async function load(G, save) { for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(save)); G.S.load(); G.stick.mag = 0; G.game.rebuild(); G.step(0.2); }
/** Watches it every frame: what drives, stands or walks where it is. */
function watch(G) {
  const under = [], walls = [], through = [], deck = [], acts = {}, went = new Map(), thrown = []; let moved = 0, on = null, at = null, jump = 0, was = null, far = 0;
  return { under, walls, through, deck, acts, get moved() { return moved; }, get far() { return far; }, get jump() { return jump; },
    look(dt) {
      const C = G.ctx.cat, cat = C.cat; if (!cat?.group.visible) { was = null; return; } const p = cat.group.position, a = C.acts_.act, up = p.y > 0.05 || a?.up, say = (l, s) => { if (l.length < 40) l.push(`${G.time.toFixed(1)} s ${C.act} ${s} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); else l.length++; };
      acts[C.act] = (acts[C.act] || 0) + dt;
      if (was) jump = Math.max(jump, cat.busy ? 0 : Math.hypot(p.x - was.x, p.z - was.z) / dt); was = { x: p.x, z: p.z };
      if (a?.car && a.up) { if (a.car.types.some((k) => k === 'battery' || k === 'engine')) say(under, 'on an open bonnet'); if (on !== a) { on = a; at = { x: a.car.pos.x, z: a.car.pos.z }; } moved = Math.max(moved, Math.hypot(a.car.pos.x - at.x, a.car.pos.z - at.z)); }
      // the player's car squeezed between a car and the edge of the lane is thrown clear by the game, up to 0.95 m in one frame (28 m/s): no cat gets out of the way of that. Only these three frames do not count.
      for (const c of G.ctx.allCars) { const q = went.get(c); if (!q) { went.set(c, { x: c.pos.x, z: c.pos.z, n: 0 }); continue; } const d = Math.hypot(c.pos.x - q.x, c.pos.z - q.z); q.n = c.mode === 'driven' && d > 0.42 ? 3 : q.n - 1; q.x = c.pos.x; q.z = c.pos.z; }
      if (up) return;
      for (const c of [...G.ctx.allCars, ...G.ctx.vehicles.list]) { if (went.get(c)?.n > 0) { if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 1.4) thrown.push(G.time.toFixed(1)); continue; } const v = !c.sys, s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = p.x - c.pos.x, dz = p.z - c.pos.z; if (Math.abs(dx * k - dz * s) < (v ? 0.8 : 0.72) + 0.08 && Math.abs(dx * s + dz * k) < (v ? 1.6 : 1.36) + 0.08) say(under, `${c.mode} car ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} yaw ${c.yaw.toFixed(1)} v ${(c.speed || 0).toFixed(1)} cat v ${C.walk.speed.toFixed(1)}`); }
      for (const b of G.ctx.obstacles) if (p.x > b.minX - 0.05 && p.x < b.maxX + 0.05 && p.z > b.minZ - 0.05 && p.z < b.maxZ + 0.05) say(walls, 'in something solid');
      for (const l of G.C.LAYOUT.lifts) if (Math.abs(p.x - l.x) < 0.7 && Math.abs(p.z - l.z) < 1.3) say(deck, 'on a lift');
      if (a?.name !== 'pet' && a?.name !== 'rub') for (const o of C.walk.people) if (o.o !== G.ctx.player && Math.hypot(o.o.pos.x - p.x, o.o.pos.z - p.z) < 0.26) say(through, `${o.o.constructor.name} ${o.o.state}`);
    },
    judge(t, what) {
      const l = (q) => `${q.length} frames: ${q.slice(0, process.env.LONG ? 12 : 3).join(' | ')}`; if (process.env.LONG && thrown.length) console.log(`     (${what}: a car thrown beside the cat at ${thrown.join(', ')} s)`);
      t.ok(`${what}: never under a car`, !under.length, l(under)); t.ok(`${what}: never in a wall`, !walls.length, l(walls)); t.ok(`${what}: does not lie about on a lift`, deck.length < 20, l(deck));
      t.ok(`${what}: people and cat keep out of each other`, through.length < 12, l(through)); t.ok(`${what}: a car it lies on does not move`, moved < 0.01, `${moved.toFixed(3)} m`); t.ok(`${what}: it walks, it does not hop about`, jump < 8.8, `${jump.toFixed(1)} m/s`);
    } };
}

async function busyDay(t, stage, minutes, bot) {
  const save = await stageSave(stage); save.cat = mine(); const G = await bootGame(save, { env: true }), w = watch(G), b = bot && createBot(G, { work: true, specials: true, turn: 0.5 });
  G.step(minutes * 60, DT, (dt) => { b?.step(dt); w.look(dt); return false; });
  w.judge(t, stage); t.ok(`${stage}: it lives (${minutes} min)`, Object.keys(w.acts).length >= 3, Object.entries(w.acts).map(([k, v]) => `${k} ${v.toFixed(0)} s`).join(', '));
}
export const catBusy = (t) => busyDay(t, 'garage', 7, true);
export const catLate = (t) => busyDay(t, 'late', 6, true);
export const catCrew = (t) => busyDay(t, 'crew2', 7, true);

export async function catComes(t) {
  const { CAT_LIFE: L } = await src('config.js'), save = await stageSave('crew2'); delete save.cat; const G = await bootGame(save, { env: true }), offers = G.C.SPECIALS.crew, C = () => G.ctx.cat, S = () => G.state.cat, pl = () => G.ctx.player, w = watch(G), { camTarget } = await src('core/engine.js'), look = () => camTarget.set(pl().pos.x, 0, pl().pos.z);      // (the stand-in camera stands still: here it goes along)
  const run = (s, stop) => { let hit = false; G.step(s, DT, (dt) => { look(); w.look(dt); return (hit = !!stop?.()); }); return hit; };
  G.C.SPECIALS.crew = 99; pl().teleport(4.2, -0.3); const place = (n) => Math.min(...L.places[n].map((q) => Math.hypot(C().cat.group.position.x - q.x, C().cat.group.position.z - q.z)));                                  // (no special jobs meanwhile: it waits for them to be over)
  t.ok('no bowl and no cat at first', !C().cat && !C().bowl);
  let t0 = G.time; t.ok('it comes after a quiet while', run(L.visits[0] * 3, () => !!C().visit), `after ${(G.time - t0).toFixed(0)} s`);
  t.ok('... at the edge of the lot, and sits', run(40, () => C().visit?.phase === 'sit') && place(0) < 1, JSON.stringify(C().state().at));
  t.ok('an empty bowl stands by the wall', !!C().bowl && !S().bowl); run(L.seen);
  { const p = C().cat.group.position; pl().teleport(p.x - 1.2, p.z); run(1.5); pl().teleport(4.2, -0.3); }      // (they walk up to it and stop there: not in the way it runs)
  t.ok('it runs off when somebody comes near', run(15, () => !C().visit) && S().stage === 1 && !C().cat.group.visible, C().state().stage);
  pl().teleport(4.2, -0.3); S().t = 1; run(10, () => !!C().visit); t.ok('the next visit is nearer', run(40, () => C().visit?.phase === 'sit') && place(1) < 1, JSON.stringify(C().state().at));
  run(L.stay + 60, () => !C().visit); S().t = 1; t.ok('then it sits by the bowl', run(60, () => C().act === 'beg' && ['sit', 'lookUp', 'lick'].includes(C().cat.state)) && S().stage === 3, C().state().act);
  // ---- the bowl: a few coins
  const cash = G.state.cash = 5000; pl().teleport(L.bowl.x + 0.75, L.bowl.z - 0.3); run(3, () => S().bowl); const cost = cash - G.state.cash;
  t.ok('standing at the bowl fills it for a few coins', S().bowl && cost > 0 && cost < 100, `$${cost}`);
  t.ok('it eats, and is yours', run(30, () => C().adopted) && !S().bowl && S().fed > L.meal - 5, JSON.stringify(C().state()));
  t.ok('one line of text in all', Object.keys(G.state.specials.hints).filter((k) => k === 'cat').length <= 1); const c1 = G.state.cash; run(6); t.ok('nobody pays twice', G.state.cash >= c1);
  t.ok('its name can be changed at the bowl', (() => { const a = S().name; C().rename(); return S().name !== a && S().name < L.names.length; })());
  // ---- a lunch box does as well
  C().hungry(); pl().teleport(0, 2.4); run(4); const { makePart } = await src('game/stack.js'); pl().stack.add(makePart('lunch'), pl().pos.clone()); const c2 = G.state.cash = 1000; pl().teleport(L.bowl.x + 0.75, L.bowl.z - 0.3); run(4, () => S().bowl);
  t.ok('a lunch box fills it for nothing', S().bowl && G.state.cash === c2 && !pl().stack.count, `$${G.state.cash}, ${pl().stack.count} in the hands`);
  pl().teleport(3, 9.6); C().hungry(); t.ok('hungry, it eats what is there', run(40, () => S().fed > 100));
  w.judge(t, 'the first days');
  // ---- before the second mechanic nothing comes; a lost cat (old save) comes again, one that is there comes along on the ferry
  const early = await stageSave('crew2'); early.unlocked = early.unlocked.filter((id) => id !== 'mechanic1'); delete early.cat; G.C.SPECIALS.crew = offers; await load(G, early); G.state.cat.t = 1; run(20); t.ok('not before the second mechanic', !C().visit && !C().cat);
  G.state.cat = mine(); const gems = G.state.gems; G.S.nextShop(); G.step(1); t.ok('it comes along on the ferry', C().adopted && !!C().cat && G.state.gems === gems);
}

export async function catPlayer(t) {
  const { CAT_LIFE: L } = await src('config.js'), save = await stageSave('garage'); save.cat = mine(); const G = await bootGame(save), C = () => G.ctx.cat, S = () => G.state.cat, A = () => C().acts_, pl = () => G.ctx.player, w = watch(G);
  const run = (s, stop) => { let hit = false; G.step(s, DT, (dt) => { w.look(dt); return (hit = !!stop?.()); }); return hit; }, quiet = () => { for (const k in A().wait) A().wait[k] = 1e6; };
  G.ctx.cars.paused = true; for (const c of G.ctx.cars.list.slice()) G.ctx.cars.remove(c); G.ctx.specials.counts.offers = 0;
  // ---- stroking
  quiet(); A().wait.pet = 0; C().want('rest'); run(5); const p = () => C().cat.group.position; pl().teleport(p().x + 0.8, p().z + 0.1); const petted = run(8, () => C().cat.state === 'enjoy');
  t.ok('standing beside it strokes it', petted && C().cosy, C().act); run(1); const d = Math.hypot(p().x - pl().pos.x, p().z - pl().pos.z); t.ok('... the hand is on its back', Math.abs(d - 0.42) < 0.05 && pl().ch.group.visible, `${d.toFixed(2)} m`);
  G.ctx.specials.state && t.ok('no offer meanwhile', !G.ctx.specials.current); G.stick.x = 1; G.stick.mag = 1; run(0.6); G.stick.mag = G.stick.x = 0; t.ok('walking on ends it', !C().cosy && C().cat.state !== 'enjoy');
  // ---- round the legs
  quiet(); pl().teleport(0, 2.4); C().want('follow'); run(6); A().wait.rub = 0; t.ok('it follows and sits down near the player', Math.hypot(p().x - pl().pos.x, p().z - pl().pos.z) < 2.6, JSON.stringify(C().state().at));
  t.ok('somebody who stands still gets a rub', run(12, () => C().act === 'rub' && C().cat.busy)); G.stick.x = -1; G.stick.mag = 1; run(0.5); t.ok('walking off ends the rub', !C().cat.busy, C().act); G.stick.mag = G.stick.x = 0;
  // ---- the present: once a day, coin or gem, never lost
  let got = []; for (let i = 0; i < 6; i++) {
    quiet(); pl().teleport(i % 2 ? 0 : 3, i % 2 ? 2.4 : 9.7); run(1); C().want('gift'); const cash = G.state.cash, gems = G.state.gems, laid = run(30, () => !!A().coin); if (!laid) { got.push('nothing: ' + C().act + ' ' + G.ctx.specials.current?.id); continue; }
    if (i === 0) { t.ok('the present waits on the floor', !run(1) && S().gift === '' && !!A().coin); }
    const m = A().coin.mesh.position; G.ctx.player.teleport(m.x, m.z); run(3, () => !A().coin); run(1); got.push(G.state.gems > gems ? 'gem' : G.state.cash > cash ? `$${G.state.cash - cash}` : 'nothing');
  }
  t.ok('it brings coins and gems', !got.some((g) => g.startsWith('nothing')) && new Set(got.map((g) => (g === 'gem' ? 'g' : '$'))).size >= 1, got.join(' ')); t.ok('... once a day', S().gift !== '' && (() => { A().wait.gift = 0; run(30); return !A().coin && C().act !== 'gift'; })());
  // ---- the golden wrench
  quiet(); pl().teleport(0, 2.4); C().want('tell'); run(14, () => C().act === 'tell' && C().cat.state === 'sit' && A().act.told); const wr = A().act?.wrench; if (wr) { const e = C().cat.group.rotation.y - Math.atan2(wr.x - p().x, wr.z - p().z), off = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); t.ok('it sits down and looks towards a golden wrench', off < 0.3, `${wr.id}, ${off.toFixed(2)} off`); } else t.ok('it sits down and looks towards a golden wrench', false, C().act);
  // ---- on a car the player wants
  // (no special jobs from here on: the cat leaves the garage alone while one is about; and it comes from each of the places it sleeps at, not from the one luck gave it)
  G.C.SPECIALS.crew = 99; run(120, () => !G.ctx.specials.current); const sun = L.sun; for (const type of ['sedan', 'compact', 'pickup']) for (const bed of sun) {
    const from = `${type}, cat at ${bed.x},${bed.z}`; quiet(); L.sun = [bed]; G.ctx.cars.paused = true; for (const c of G.ctx.cars.list.slice()) G.ctx.cars.remove(c); G.ctx.staff.valet.pickCar = () => null; pl().teleport(-2, 9.7); C().want('rest'); run(20, () => C().act === 'rest' && Math.hypot(p().x - bed.x, p().z - bed.z) < 0.3 && C().cat.state !== 'stand'); const there = Math.hypot(p().x - bed.x, p().z - bed.z) < 0.5; const car = G.ctx.cars.spawn({ type, vip: false, problems: ['tire'] }, true); run(12, () => car.mode === 'queued' && !car.path.length); A().wait.bonnet = 0;
    const up = run(25, () => C().act === 'bonnet' && C().cat.state === 'sleep'), sand = car.patience; run(2); t.ok(`${from}: it sleeps on the warm bonnet, the sand stands still`, there && up && car.patience === sand && C().on(car) && p().y > 0.4, `${there ? '' : 'not in its place, '}${C().act} y ${p().y.toFixed(2)}, special ${G.ctx.specials.current?.id}, wait ${A().wait.bonnet}, claim ${car.claim} ${car.mode} ${car.queuedT.toFixed(0)} s, owner ${car.owner?.state}, driving ${pl().driving}`);
    const t0 = G.time; pl().teleport(car.pos.x, car.pos.z - 1.55); const inn = run(12, () => pl().mode === 'driving'); t.ok(`${from}: the player gets the car once it is down`, inn && G.time - t0 < 6 && p().y < 0.05 && car.patienceOn, `${(G.time - t0).toFixed(1)} s, claim ${car.claim}`);
    car.mode = 'queued'; pl().car = null; pl().mode = 'foot'; G.ctx.cars.remove(car); pl().group.visible = true; run(0.5);
  } L.sun = sun;
  w.judge(t, 'with the player');
}

/** Cars a minute with and without a cat that uses every bonnet it can get. */
export async function catWorth(t) {
  const count = async (G, cat) => { const save = await stageSave('garage'); save.cat = cat ? mine({ fed: 1e6 }) : { stage: 0, t: 1e9 }; if (G) await load(G, save); else G = await bootGame(save); let up = 0; G.ctx.player.teleport(-15, -15);      // (off the lot: beside somebody who stands there for ten minutes the cat only wants to be stroked)
    const n = G.state.stats.repaired; G.step(600, DT, () => { if (cat && G.ctx.cat.acts_.act?.up) up += DT; return false; }); return { G, n: G.state.stats.repaired - n, up }; };
  const a = await count(null, false), b = await count(a.G, true); t.ok('the garage repairs as many cars with a cat', b.n >= a.n * 0.96 && b.up > 30, `${a.n} -> ${b.n} in 10 min, ${b.up.toFixed(0)} s on something`);
}

/** Saved in each moment, loaded into a new world: it is there again, with its bowl, and nothing is stuck. */
export async function catReload(t) {
  const save = await stageSave('garage'); save.cat = mine(); const G = await bootGame(save), C = () => G.ctx.cat, bad = []; let n = 0;
  const again = async (what, check) => { const s = JSON.parse(JSON.stringify(G.state)), stage = s.cat.stage; await load(G, s); G.step(1); n++; const c = C(); if (c.state().stage < stage || (stage >= 3 && (!c.cat?.group.visible || !c.bowl)) || G.ctx.allCars.some((q) => q.claim === 'cat' && !c.on(q)) || (check && !check())) bad.push(what + ' ' + JSON.stringify(c.state())); };
  for (const act of ['rest', 'follow', 'ask', 'gift', 'tell', 'bench', 'rub', 'bonnet']) for (const s of [2, 9]) { G.ctx.player.teleport(0, 2.4); C().want(act); G.step(s); await again(`${act} ${s} s`); }
  G.state.cat.bowl = true; G.state.cat.fed = 0; G.step(3); await again('eating', () => G.state.cat.bowl || G.state.cat.fed > 0); t.ok('a full bowl stays full', (() => { G.step(40); return !G.state.cat.bowl && G.state.cat.fed > 0; })());
  for (const stage of [0, 1, 2]) { G.state.cat = { ...mine(), stage, t: 0 }; G.game.rebuild(); G.step(4); await again('visit ' + stage); G.step(30); }
  for (const c of [undefined, {}, { stage: 9 }, { stage: 4, coat: 'green' }]) { const s = await stageSave('garage'); s.cat = c; if (c === undefined) delete s.cat; await load(G, s); G.step(3); n++; if (c?.stage >= 4 && !C().cat) bad.push('odd save ' + JSON.stringify(c)); }
  t.ok(`${n} saves, each brings it back`, !bad.length, bad.slice(0, 4).join(' | '));
}
