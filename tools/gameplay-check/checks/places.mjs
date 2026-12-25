// Pump & Go (game/gas.js) and Quick-Fit (game/quickfit.js): staff alone, the toys by hand well and clumsily, walking off, reload and a new level in every phase, the first visit.
import { bootGame, presetSave } from '../lib/world.mjs';
import { createGasBot, createPitBot } from '../lib/places-bot.mjs';
import { watchPeople } from '../lib/people.mjs';

const AT = { gas: { x: -52.6, z: 6.6 }, quickfit: { x: 52.6, z: 7.4 } }, FAR = { x: 0, z: 2.4 }, LABEL = { gas: 'Pump & Go', quickfit: 'Quick-Fit' };
async function boot(id, level = 1, { edit = null } = {}) {
  const s = await presetSave('late'); delete s.town.props.gas; delete s.town.props.quickfit; s.town.props[id] = level; for (const k in s.town.hints) if (k.startsWith('gas_') || k.startsWith('quickfit_')) delete s.town.hints[k]; edit?.(s);
  const G = await bootGame(s, { env: true }); await 0; G.p = () => G.ctx[id]; return G;
}
const still = (G) => () => { G.stick.x = G.stick.z = G.stick.mag = 0; return false; }, go = (G, q) => G.ctx.player.teleport(q.x, q.z);
/** Plays for a while; watches people, cars inside each other, and visitors who do not get on. */
function watch(G, id, seconds, act) {
  const people = watchPeople(G), over = [], slow = [], seen = new Map(); let n = 0;
  G.step(seconds, 1 / 30, (dt) => {
    act(dt); people.look(dt); if (++n % 10) return false;
    for (const c of G.ctx.traffic.cars) {
      const q = seen.get(c), waits = c.stopped || !G.ctx.near(c.pos, 0); if (!q || waits || Math.hypot(q.x - c.pos.x, q.z - c.pos.z) > 0.5) seen.set(c, { x: c.pos.x, z: c.pos.z, t: G.time }); else if (G.time - q.t > 20) { slow.push(`leg ${c.leg} at ${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)} behind ${c.by?.constructor?.name}`); q.t = G.time; }
      for (const o of G.ctx.traffic.cars) if (o !== c && Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 1.4) over.push(`${c.pos.x.toFixed(0)},${c.pos.z.toFixed(0)}`);
    }
    return false;
  });
  return { people, over, slow };
}
const some = (l) => `${l.length}: ${[...new Set(l)].slice(0, 4).join(' | ')}`;
function judge(t, name, { people, over, slow }) { people.judge(t, name); t.ok(`${name}: no car in another, none stands about`, !over.length && !slow.length, some([...over, ...slow])); }
async function levels(t, id, seconds, extra, work = null) {
  let was = { rate: 0, cars: 0, takes: Infinity };
  for (let l = 1; l <= 5; l++) {
    const G = await boot(id, l); go(G, AT[id]); G.step(20, 1 / 30, still(G)); const c = G.p().counts.cars, w = work?.(G); G.step(seconds, 1 / 30, (dt) => { w?.look(dt); return still(G)(); });
    const q = { rate: Math.round(G.S.tillRate(id) * 60), cars: ((G.p().counts.cars - c) / seconds) * 60, takes: w ? w.takes() : 0 };
    // How many come in this time is luck: one car more or less; where the time for one car is measured as well (it must fall with every level), a quarter of them.
    const cars = q.cars > Math.min(was.cars - 60 / seconds - 0.01, w ? was.cars * 0.75 : Infinity), faster = !w || q.takes < was.takes - 0.1;
    t.row(`PROPERTIES.${id}.${l}`, G.C.PROPERTIES[id].levels[l - 1].label, `$${q.rate} a minute, ${q.cars.toFixed(1)} cars a minute by the staff, ${w ? `${q.takes.toFixed(1)} s to fill one, ` : ''}${extra(G)}`, q.rate > was.rate && cars && faster); was = q;
  }
}
/** Seconds an attendant holds the nozzle for one car, from what the attendants do. */
const fillTime = (G) => { const run = new Map(), took = []; return { look(dt) { for (const a of G.p().staff) { const n = run.get(a) ?? 0; if (a.state === 'fuel') run.set(a, n + dt); else if (n) { took.push(n); run.set(a, 0); } } }, takes: () => (took.length ? took.sort((a, b) => a - b)[took.length >> 1] : Infinity) }; };
export const gasLevels = (t) => levels(t, 'gas', 180, (G) => `${G.p().places.length} at once, the garage's customers come ${Math.round((1 / G.ctx.facilities.garage.mods.spawn.gas - 1) * 100)} % more often`, fillTime);
export const pitLevels = (t) => levels(t, 'quickfit', 150, (G) => `${G.p().bays.length} bays, ${G.p().crew.length} mechanics`);

export async function gasStaff(t) { for (const l of [1, 5]) { const G = await boot('gas', l); go(G, AT.gas); const w = watch(G, 'gas', 150, still(G)), c = G.p().counts; judge(t, `pumps, staff alone, level ${l}`, w); t.ok(`... they fill them all the same (level ${l})`, c.cars >= (l > 1 ? 9 : 5) && !c.hand && !c.tips, JSON.stringify(c)); } }
export async function pitStaff(t) { for (const l of [1, 5]) { const G = await boot('quickfit', l); go(G, AT.quickfit); const w = watch(G, 'quickfit', 200, still(G)), c = G.p().counts; judge(t, `Quick-Fit, crew alone, level ${l}`, w); t.ok(`... they do the cars all the same (level ${l})`, c.cars >= (l > 1 ? 6 : 3) && !c.runs && !c.tips, JSON.stringify(c)); } }
export async function gasHand(t) {
  let G = await boot('gas', 1), bot = await createGasBot(G); go(G, AT.gas); judge(t, 'pumps by hand', watch(G, 'gas', 240, (dt) => bot.step(dt))); let c = G.p().counts;
  t.ok('... a round number nearly every time, each pays a tip', c.hits > 20 && c.hits > c.hand * 0.9 && c.tips > 0, JSON.stringify(c)); t.ok('... three in a row light the globe', G.p().globe && G.p().row > 3, `${G.p().row}`);
  G = await boot('gas', 3); bot = await createGasBot(G, { miss: 0.35, late: 0.4 }); go(G, AT.gas); const cash = G.state.cash; judge(t, 'pumps, clumsily', watch(G, 'gas', 240, (dt) => bot.step(dt))); c = G.p().counts;
  t.ok('... too early and too late: every car is full in the end, nothing is lost', c.early > 2 && c.late > 2 && c.cars >= c.hand - 2 && G.state.cash >= cash, JSON.stringify(c));
}
export async function pitHand(t) {
  let G = await boot('quickfit', 1), bot = await createPitBot(G); go(G, AT.quickfit); const times = []; G.events.on('quickfit:pitstop', (e) => times.push(e.time)); judge(t, 'pit stops', watch(G, 'quickfit', 260, (dt) => bot.step(dt))); let c = G.p().counts;
  t.ok('... gold, a record that stays, a tip for each', c.gold >= 5 && G.state.town.pit.best === Math.min(...times) && c.tips > 0, `${times.join(' ')} s, ${JSON.stringify(c)}, ${JSON.stringify(G.game.quickfit().bays)}, calls ${G.ctx.rescue.calls.map((q) => q.spot.id)}, ${G.ctx.traffic.cars.filter((q) => !q.kind).map((q) => `${q.pos.x.toFixed(1)},${q.pos.z.toFixed(1)} wait ${q.wait.toFixed(0)} by ${q.by?.kind || q.by?.mode}`)}`);
  const s = JSON.parse(JSON.stringify(G.state)), best = s.town.pit.best; const Q = await bootGame(s); await 0; t.ok('... also after a reload', Q.ctx.quickfit.best === best, `${Q.ctx.quickfit.best}`);
  G = await boot('quickfit', 3, { edit: (q) => { q.town.pit = { best: 3 }; } }); bot = await createPitBot(G, { slow: 0.9 }); go(G, AT.quickfit); times.length = 0; G.events.on('quickfit:pitstop', (e) => times.push(e.time)); judge(t, 'pit stops, slowly', watch(G, 'quickfit', 200, (dt) => bot.step(dt))); c = G.p().counts;
  t.ok('... slower bands, still a tip, the record stays', times.length >= 4 && Math.min(...times) > 8 && G.p().best === 3 && c.tips > 0, `${times.join(' ')} s, ${JSON.stringify(c)}`);
}
/** Runs the toy until phase() says so, then does what `then` says; afterwards the place must go on by itself. */
async function phases(t, id, list, phase, make, ok) {
  for (const [name, how] of list.flatMap((n) => ['walk', 'reload', 'level'].map((h) => [n, h]))) {
    let G = await boot(id, 1); G.pass = name === 'staff'; const bot = await make(G); go(G, AT[id]); G.step(60, 1 / 30, (dt) => { bot.step(dt); return phase(G.p(), name); }); const at = phase(G.p(), name); G.stick.mag = 0;
    if (how === 'walk') { go(G, FAR); } else if (how === 'reload') { G = await bootGame(JSON.parse(JSON.stringify(G.state))); await 0; G.p = () => G.ctx[id]; go(G, FAR); } else G.game.buy(id);
    G.step(1, 1 / 30, still(G)); const P = G.ctx.player, clean = how === 'level' || (!G.p().playing && !G.p().run && P.ch.carryAnchor.children.length === 0 && P.ch.sockets.handR.children.every((o) => !o.hoseEnd)); go(G, AT[id]); const c = G.p().counts.cars; G.step(75, 1 / 30, still(G));
    t.ok(`${LABEL[id]}, ${how === 'walk' ? 'the player leaves' : how === 'reload' ? 'the game is closed' : 'a new level'} at "${name}": hands free, it goes on`, at && clean && G.p().counts.cars - c >= 1 && ok(G.p()), JSON.stringify([at, clean, G.p().counts.cars - c, G.game[id]()]).slice(0, 260));
  }
}
export const gasLeave = (t) => phases(t, 'gas', ['open', 'nozzle', 'flow', 'staff'], (g, n) => (n === 'open' ? g.cars.some((v) => v.state === 'open') : n === 'nozzle' ? !!g.playing && !g.now : n === 'flow' ? (g.now?.k || 0) > 0.4 : g.staff.some((a) => a.state === 'fuel')), async (G) => { const b = await createGasBot(G, { late: 1 }); return { step: (dt) => (G.ctx.gas.cars.some((v) => v.tried) || G.pass ? (G.stick.mag = 0) : b.step(dt)) }; }, (g) => g.places.every((s) => !s.gone || s.v));
export const pitLeave = (t) => phases(t, 'quickfit', ['offer', 'off', 'rack', 'back', 'gun'], (q, n) => (n === 'offer' ? q.bays[0].v?.state === 'offer' : q.run?.step === n), (G) => createPitBot(G), (q) => q.bays.every((b) => !b.v || b.v.off.size <= 4));
/** Every so many cars that have been filled drives on to the garage as its next customer, and the bonus is real. */
export async function gasGarage(t) {
  const G = await boot('gas', 5), bot = await createGasBot(G), cars = G.ctx.facilities.garage.cars, sp = G.ctx.facilities.garage; go(G, AT.gas); let twin = 0; const from = []; G.step(200, 1 / 30, (dt) => { bot.step(dt); for (const c of cars.queued) if (!c.seen0) { c.seen0 = 1; if (c.pos.x < -30 && c.pos.x > -49 && Math.abs(c.pos.z - 12.8) < 0.3) from.push(c); } for (const c of from) if (G.ctx.traffic.cars.some((o) => Math.hypot(o.pos.x - c.pos.x, o.pos.z - c.pos.z) < 0.5)) twin++; return false; });
  t.ok('some of the filled cars become the garage\'s customers, the same car once', G.p().counts.toGarage >= 2 && from.length === G.p().counts.toGarage && !twin, `${G.p().counts.toGarage} of ${G.p().counts.cars}, ${twin} doubles`);
  const w = sp.h('spawnInterval'), was = sp.mods.spawn.gas; sp.mods.spawn.gas = 1; t.near('customers come 20 % more often at level 5', sp.h('spawnInterval') / w, 1.2, 0.02); sp.mods.spawn.gas = was;
  t.ok('they get on a lift like everybody', from.some((c) => c.mode !== 'arriving'), from.map((c) => c.mode).join());
}
/** The first visit: each step of the guide once. */
export async function placesGuide(t) {
  for (const [id, make, want] of [['gas', createGasBot, ['fill']], ['quickfit', createPitBot, ['mat', 'off', 'swap', 'on']]]) {
    const G = await boot(id, 1), kinds = new Set(), g = G.ctx.guide, bot = await make(G, { slow: 0.7 }); go(G, AT[id]); let wait = id === 'gas' ? 1.5 : 0; G.step(60, 1 / 30, (dt) => { const k = g.target?.kind; if (k) kinds.add(k); if (k?.startsWith('gas-') && wait > 0) { wait -= dt; G.stick.mag = 0; } else if (id !== 'gas' || wait <= 0) bot.step(dt); return false; });
    t.ok(`${LABEL[id]}: ${want.join(', ')} are shown on the first visit`, want.every((k) => kinds.has(`${id}-${k}`)), [...kinds].join(' > ')); kinds.clear(); G.step(40, 1 / 30, (dt) => { bot.step(dt); const k = g.target?.kind; if (k?.startsWith(id + '-')) kinds.add(k); return false; }); t.ok('... and never again', !kinds.size, [...kinds].join(' > '));
  }
}
