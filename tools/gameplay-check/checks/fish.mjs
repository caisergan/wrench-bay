// Fishing off the pier (src/game/fishing.js): it begins only for somebody who stands there, ends when the stick leads away, a good player catches nearly
// everything, a slow one most, a greedy one loses only the fish, an absent one costs nothing; what hangs where; saved and loaded in every phase; what it brings.
import { bootGame, src } from '../lib/world.mjs';
import { stageSave } from './specials.mjs';

const DT = 1 / 30;
async function load(G, save) { for (const k in G.state) delete G.state[k]; localStorage.setItem('wrench-bay-save-v1', JSON.stringify(save)); G.S.load(); G.stick.mag = 0; G.game.rebuild(); G.step(0.2); }
const push = (G, x, z, mag = 1) => { G.stick.x = x; G.stick.z = z; G.stick.mag = mag; }, rest = (G) => push(G, 0, 0, 0);
/** Plays with the stick alone. lag: seconds until the thumb moves; greedy: never gives line; miss: how often it is not looking; dir: where "away" is for this thumb. */
export function fisher(G, { lag = 0.3, greedy = false, miss = 0, dir = [0, -1], spread = 0 } = {}) {
  let last = '', since = 0, late = lag, blind = false, want = 0;
  return (dt) => {
    const f = G.ctx.fishing, key = f.phase + (f.fight?.phase || ''); since += dt; if (key !== last) { last = key; since = 0; late = lag * (1 + spread * (Math.random() * 2 - 1)); blind = Math.random() < miss; }
    if (f.phase === 'bite') want = !blind && since > late ? 1 : 0; else if (f.phase === 'fight') { if (since > late && !blind) want = greedy || f.fight.phase === 'calm' ? 1 : f.fight.phase === 'sign' ? want : 0; } else want = 0;
    push(G, dir[0], dir[1], want);
  };
}
/** Every frame: rod in the hand, float and fish on the water, the line between them, the boss on the planks. */
function watch(G) {
  const bad = {}, say = (k, s) => { (bad[k] ||= []).push(`${G.time.toFixed(1)} s ${G.ctx.fishing.phase} ${s}`); };
  const V = G.ctx.player.pos.constructor, a = new V(), b = new V();
  return { bad, look() {
    const f = G.ctx.fishing, P = f.props, p = G.ctx.player.pos; if (!P) return;
    if (f.busy) {
      if (Math.hypot(p.x - G.C.FISHING.stand.x, p.z - G.C.FISHING.stand.z) > 0.8) say('stand', `at ${p.x.toFixed(2)},${p.z.toFixed(2)}`); if (P.rod.group.parent !== G.ctx.player.ch.sockets.handR) say('rod', 'not in the hand');
      if (P.float.state !== 'off' && !P.float.flying) { const g = P.float.group.position; if (Math.abs(g.x) < 0.95 && g.z < 26.5) say('float', `over the pier ${g.x.toFixed(2)},${g.z.toFixed(2)}`); if (g.x > 5.2 || g.z > 31 || g.z < 25) say('float', `out of the picture ${g.x.toFixed(2)},${g.z.toFixed(2)}`); }
      if (P.line.mesh.visible) { P.rod.tip(a); const q = P.line.mesh.geometry.attributes.position; b.set(q.getX(0), q.getY(0), q.getZ(0)); if (a.distanceTo(b) > 0.25) say('line', `${a.distanceTo(b).toFixed(2)} m from the tip`); }
    } else if (P.line.mesh.visible) say('line', 'left in the air');
    if (f.busy) { for (const c of G.ctx.root.children) if (c.name.startsWith('catch-') && c.visible && Math.hypot(c.position.x - 1, c.position.z - 27) > 6) say('stray', `${c.name} at ${c.position.x.toFixed(1)},${c.position.z.toFixed(1)}`); if (f.phase === 'bite' && P.shade.on && Math.hypot(P.shade.x - P.float.group.position.x, P.shade.z - P.float.group.position.z) > 0.7) say('shade', `${Math.hypot(P.shade.x - P.float.group.position.x, P.shade.z - P.float.group.position.z).toFixed(1)} m from the float`); }
    if (p.y > 0.1) say('deck', `y ${p.y}`);
  }, judge(t, what) { for (const k of ['stand', 'rod', 'float', 'line', 'deck', 'stray', 'shade']) t.ok(`${what}: ${{ stand: 'the boss stays on his place', rod: 'the rod is in his hand', float: 'the float is on the water, in the picture', line: 'the line runs from the tip of the rod', deck: 'his feet are on the planks', stray: 'a catch goes from the water to the hand to the bucket, nowhere else', shade: 'what bites is at the float' }[k]}`, !bad[k], (bad[k] || []).length + ' ' + (bad[k] || []).slice(0, 2).join(' | ')); } };
}
async function pier(stage = 'garage', fish = {}) { const save = await stageSave(stage); save.fish = { best: {}, n: 0, dry: 0, bucket: [], cap: false, ...fish }; const G = await bootGame(save, { env: true }), S = G.C.FISHING.stand; rest(G); G.ctx.player.teleport(S.x, S.z - 0.2); G.step(0.2); return G; }
const settle = (G) => { rest(G); const S = G.C.FISHING.stand; G.ctx.player.teleport(S.x, S.z - 0.2); };

/** n bites for one kind of player: how many are landed, how long each takes. */
function play(G, w, n, opts, max = 60) {
  const go = fisher(G, opts), log = []; let got = 0, lost = 0, missed = 0, last = '', t0 = G.time, bit = 0; const off = G.events.on('fishing:catch', (e) => { got++; log.push({ id: e.id, s: G.time - t0, tussle: G.time - bit }); t0 = G.time; });
  G.step(n * max, DT, (dt) => { go(dt); w?.look(); const p = G.ctx.fishing.phase; if (p !== last) { if (p === 'lost') lost++; if (last === 'bite' && p === 'wait') missed++; if (p === 'fight') bit = G.time; last = p; } return got + lost + missed >= n; }); off(); rest(G); return { got, lost, missed, log, mean: log.reduce((a, b) => a + b.s, 0) / Math.max(1, log.length), tussle: log.reduce((a, b) => a + b.tussle, 0) / Math.max(1, log.length) };
}
const show = (r) => `${r.got} caught, ${r.lost} got off, ${r.missed} missed, ${r.mean.toFixed(1)} s each, ${r.tussle.toFixed(1)} s of it on the hook`;

export async function fishGood(t) {
  const G = await pier(), f = () => G.ctx.fishing, w = watch(G);
  G.step(2, DT, () => { w.look(); return f().phase === 'cast'; }); t.ok('standing at the rest is enough: the line goes out', f().phase === 'cast', f().phase);
  const first = play(G, w, 1, { lag: 2.2 }); t.ok('the first fish waits even for a slow thumb', first.got === 1, show(first)); t.ok('... and is on the board', Object.keys(G.state.fish.best).join() === 'perch');
  const r = play(G, w, 60, { lag: 0.3, spread: 0.3 }); t.ok('somebody who plays well catches nearly every fish', r.got >= 56, show(r)); t.ok('one fish takes 14 to 26 s, cast to cast', r.mean > 14 && r.mean < 26, show(r)); if (process.env.LONG) { const by = {}; for (const l of r.log) (by[l.id] ||= []).push(l.tussle); console.log('     (times) ' + Object.entries(by).map(([k, v]) => `${k} ${v.length} x ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)} s`).join(', ') + ' ' + show(r)); }
  const n = G.ctx.fishing.props.board ? Object.keys(G.state.fish.best).length : 0; t.ok('the board fills: 9 to 14 of 14 after sixty', n >= 9, `${n} of 14`); w.judge(t, 'well');
}
export async function fishClumsy(t) {
  const G = await pier('garage', { n: 5, best: { perch: 20 } }), w = watch(G);
  const slow = play(G, w, 40, { lag: 0.62, spread: 0.35 }); t.ok('a slow thumb still catches two of three', slow.got >= 26, show(slow));
  const side = play(G, w, 12, { lag: 0.3, dir: [-1, 0] }); t.ok('pulling to the left works', side.got >= 10, show(side)); const right = play(G, w, 12, { lag: 0.3, dir: [0.5, -0.87] }); t.ok('... and up to the right', right.got >= 10, show(right));
  const greedy = play(G, w, 30, { lag: 0.3, greedy: true }); t.ok('who never gives line gets the small ones and loses the strong ones', greedy.got >= 6 && greedy.lost >= 6, show(greedy)); t.ok('nothing is lost with a fish but the fish', !Object.keys(G.state.fish).includes('lost') && G.state.fish.bucket.length > 0);
  const cash = G.state.cash, n = G.state.fish.n; rest(G); G.step(120, DT, () => { w.look(); return false; }); t.ok('nobody at the glass: he goes on standing there, nothing is caught, nothing is lost', G.ctx.fishing.busy && G.state.fish.n === n && G.state.cash >= cash, G.ctx.fishing.phase); w.judge(t, 'clumsily');
  // pulling before the bite
  G.step(30, DT, () => G.ctx.fishing.phase === 'wait' && G.ctx.fishing.step === 'look'); push(G, 0, -1); G.step(0.2, DT); rest(G); G.step(0.3, DT); t.ok('a pull too early: that fish is off, the line stays out', G.ctx.fishing.phase === 'wait', G.ctx.fishing.phase); t.ok('... and the next one comes', (() => { let hit = false; G.step(20, DT, () => (hit = G.ctx.fishing.phase === 'bite')); return hit; })());
}
export async function fishLeave(t) {
  const G = await pier('garage', { n: 5, best: { perch: 20 } }), f = () => G.ctx.fishing, w = watch(G), S = G.C.FISHING.stand, pl = G.ctx.player, out = [];
  for (const phase of ['take', 'cast', 'wait', 'bite', 'show', 'lost']) {
    rest(G); pl.teleport(0, 20); G.step(1.5, DT); settle(G); const go = fisher(G, { lag: 0.3, greedy: phase === 'lost' }); f().fish(phase === 'lost' ? 'pike' : 'perch'); let there = false; G.step(150, DT, (dt) => { if (phase !== 'take' && f().phase !== phase) go(dt); w.look(); return (there = f().phase === phase); }); rest(G); G.step(0.1, DT);
    if (phase === 'bite') { G.step(3, DT, () => f().phase === 'wait'); }
    push(G, 0, -1); let s = 0; G.step(3, DT, (dt) => { s += dt; w.look(); return !f().busy; }); const free = !f().busy; G.step(0.6, DT, () => { w.look(); return false; }); const moved = Math.hypot(pl.pos.x - S.x, pl.pos.z - S.z); out.push(`${phase} ${there ? s.toFixed(2) : 'not reached'}`); if (!there || !free || s > 0.7 || moved < 0.8) t.ok(`leading away during "${phase}"`, false, `${there} ${free} ${s.toFixed(2)} s, ${moved.toFixed(2)} m on`);
  }
  t.ok('the stick leads away: he walks within 0.7 s, in every phase', true, out.join(', ')); t.ok('the rod lies in its rest again', f().props.rod.group.parent === f().props.rest.seat && !f().props.line.mesh.visible);
  // on the hook: towards the water for a while lets it swim
  rest(G); G.step(1.5, DT); settle(G); f().fish('pike'); const go = fisher(G, { lag: 0.3 }); G.step(60, DT, (dt) => { go(dt); return f().phase === 'fight'; }); push(G, 0.7, 0.7); G.step(2, DT, () => !f().busy); t.ok('on the hook, towards the water: the fish is let go', !f().busy, f().phase);
  // ---- somebody who only walks by is never caught by it
  rest(G); G.step(1, DT); let caught = 0; for (const [x0, z0, x1, z1] of [[-8, 16.1, 8, 16.1], [0, 16.2, 0, 25.9], [0, 25.6, 0, 16.2]]) { pl.teleport(x0, z0); G.step(4, DT, () => { const d = Math.hypot(x1 - pl.pos.x, z1 - pl.pos.z); if (f().busy) caught++; if (d < 0.35) return true; push(G, (x1 - pl.pos.x) / d, (z1 - pl.pos.z) / d); return false; }); }
  t.ok('walking past, out and back again never starts it', !caught, `${caught} frames`); rest(G);
  // ---- with parts in the hands
  const { makePart } = await src('game/stack.js'); pl.teleport(0, 20); pl.stack.add(makePart('oil'), pl.pos.clone()); settle(G); G.step(3, DT); t.ok('with parts in his hands he does not fish', !f().busy); w.judge(t, 'leaving');
}
export async function fishBucket(t) {
  const G = await pier('garage', { n: 5, best: { perch: 20 } }), f = () => G.ctx.fishing, pl = G.ctx.player, C = G.C.FISHING.crate, w = watch(G); play(G, w, 6, { lag: 0.3 }); const n = G.state.fish.bucket.length; t.ok('what is caught stands in the bucket', n >= 4, `${n}`);
  G.step(3, DT, () => f().phase === 'cast' || f().phase === 'wait'); push(G, 0, -1); G.step(1.2, DT); t.ok('leaving, the bucket is in his hand', f().bucketAt === 'hand', f().bucketAt); const cash = G.state.cash; let sold = 0; const off = G.events.on('cash:changed', (e) => { if (!e.worldPos && e.delta > 0) sold += e.delta; });
  G.step(6, DT, () => { w.look(); return pl.pos.z < 14; }); rest(G); G.step(2, DT); off(); t.ok('walking past the fish box empties it, the cook pays', !G.state.fish.bucket.length && G.state.cash > cash && sold > 0, `$${sold} for ${n}, ${G.state.fish.bucket.length} left`); t.ok('the empty bucket waits beside the box', f().bucketAt === 'crate');
  pl.teleport(0, 16.4); push(G, 0, 1); G.step(5, DT, () => pl.pos.z > 25.2); rest(G); G.step(1.2, DT); t.ok('... and comes along on the way out', f().bucketAt === 'rest' && f().busy, f().bucketAt); t.ok('nobody is paid twice', !G.state.fish.bucket.length); void C;
  // ---- a hungry cat: one stays in the bucket, the bowl is filled with it for nothing
  const say = [], B = (await src('config.js')).CAT_LIFE.bowl; for (const bowl of [true, false]) {
    G.state.cat = { stage: 4, t: 0, coat: 'ginger', name: 1, met: 1, told: 1, fed: 60, bowl: false, gift: '' }; G.state.fish.bucket = ['perch', 'boot', 'pike']; rest(G); G.ctx.player.teleport(0, 10); G.game.rebuild(); G.step(0.5, DT); settle(G); G.step(1.4, DT); push(G, 0, -1); G.step(6, DT, () => G.ctx.player.pos.z < 15); rest(G); G.step(1, DT);
    const kept = f().treat; if (G.state.fish.bucket.join() !== kept) say.push(`a reload now would lose it: ${G.state.fish.bucket.join()}`); if (!kept || f().bucketAt !== 'hand') { say.push(`nothing kept: ${kept} ${f().bucketAt} ${JSON.stringify(G.state.cat)}`); continue; }
    if (bowl) { G.ctx.player.teleport(B.x + 0.75, B.z - 0.3); let spent = 0; const o2 = G.events.on('cash:changed', (e) => { if (e.delta < 0) spent -= e.delta; }); G.step(3, DT, () => G.state.cat.bowl); o2(); if (!G.state.cat.bowl || spent || f().treat) say.push(`bowl ${G.state.cat.bowl}, spent ${spent}, still ${f().treat}`); }
    else { let got = 0; const o2 = G.events.on('cash:changed', (e) => { if (!e.worldPos && e.delta > 0) got += e.delta; }); G.step(G.C.FISHING.treat + 1, DT); o2(); if (f().treat || f().bucketAt !== 'crate' || !got) say.push(`kept too long: ${f().treat} ${f().bucketAt} ${got}`); }
  }
  t.ok('a hungry cat gets one of them for nothing, or the cook has it after all', !say.length, say.join(' | '));
}
/** All fourteen: once, with gems and the cap; and the two surprises, a shoal and the big one that takes the small one. */
export async function fishAll(t) {
  const best = {}; for (const id of ['sprat', 'perch', 'flounder', 'pike', 'puffer', 'eel', 'moonfish', 'catfish', 'goldfish', 'boot', 'hubcap', 'bottle', 'steering']) best[id] = 20; const G = await pier('garage', { n: 20, best }), f = () => G.ctx.fishing, w = watch(G), gems = G.state.gems; f().fish('duck');
  play(G, w, 1, { lag: 0.3 }); G.step(1, DT); t.ok('the last one on the board brings the cap and gems', G.state.fish.cap === true && G.state.gems === gems + G.C.FISHING.gems.all && !!G.state.fish.best.duck, `${G.state.gems - gems} gems`); const g2 = G.state.gems; f().fish('duck'); play(G, w, 1, { lag: 0.3 }); G.step(1, DT); t.ok('... once', G.state.gems === g2);
  const seen = { shoal: 0, gulp: 0 }; let on = false, small = null; const go = fisher(G, { lag: 0.3 }), log = []; const off = G.events.on('fishing:catch', (e) => log.push(e)); let last = null, spoiled = 0;
  G.step(1500, DT, (dt) => { go(dt); w.look(); const P = f().props; if (P.shoal.on && !on) seen.shoal++; on = P.shoal.on; if (f().phase === 'fight') { if (last && f().kind !== last) { seen.gulp++; if (!['pike', 'catfish'].includes(f().kind)) spoiled++; } last = f().kind; } else last = null; return false; }); off(); void small;
  t.ok('in 25 minutes shoals come by and a big one takes a small one', seen.shoal >= 4 && seen.gulp >= 2 && !spoiled, `${log.length} fish, ${seen.shoal} shoals, ${seen.gulp} swallowed`); w.judge(t, '25 minutes');
}

/** Saved in each moment, loaded into a new world: nothing caught is lost, nobody stands there with a rod in the air. */
export async function fishReload(t) {
  const G = await pier('garage', { n: 5, best: { perch: 20 }, bucket: ['perch'] }), f = () => G.ctx.fishing, bad = []; let k = 0;
  for (const phase of ['take', 'cast', 'wait', 'bite', 'fight', 'land', 'show', 'lost']) {
    settle(G); const go = fisher(G, { lag: 0.3, greedy: phase === 'lost' }); if (phase === 'lost') f().fish('catfish'); G.step(150, DT, (dt) => { go(dt); return f().phase === phase; }); const s = JSON.parse(JSON.stringify(G.state)), n = s.fish.bucket.length, was = f().phase; await load(G, s); G.ctx.player.teleport(0, 20); G.step(1, DT); k++;
    if (was !== phase || f().busy || G.state.fish.bucket.length !== n || !f().props || f().props.rod.group.parent !== f().props.rest.seat) bad.push(`${phase} (${was}) ${JSON.stringify(f().state())}`);
  }
  for (const fish of [undefined, {}, { best: null, bucket: 7 }, { n: 3 }]) { const s = await stageSave('garage'); s.fish = fish; if (!fish) delete s.fish; await load(G, s); G.step(1, DT); k++; if (!f().props || !Array.isArray(G.state.fish.bucket) || !G.state.fish.best) bad.push('odd save ' + JSON.stringify(fish)); }
  t.ok(`${k} saves, each comes back sound`, !bad.length, bad.slice(0, 3).join(' | '));
  G.ctx.player.teleport(0, 2.4); const early = await stageSave('early'); await load(G, early); G.step(2, DT); t.ok('before the town is open there is nothing', !f().props && !f().busy, `open ${G.state.town.open}`);
}
/** What it brings against special jobs in the same time; the golden one; what a year of fishing looks like. */
export async function fishWorth(t) {
  const G = await pier('garage', { n: 5, best: { perch: 20 } }), { pickCatch, catchPay } = await src('game/fishing.js'), { rewardFor } = await src('game/specials.js'), r = play(G, null, 40, { lag: 0.3, spread: 0.3 }), X = G.C.SPECIALS, every = (X.every[0] + X.every[1]) / 2 + 45;
  const ids = Object.keys(G.C.FISHING.kinds), all = Object.fromEntries(ids.map((i) => [i, 1])); let sum = 0; const N = 4000; for (let i = 0; i < N; i++) sum += catchPay(pickCatch({ n: 9, dry: 0, best: all })); const per = (sum / N) * (60 / r.mean), job = ['express', 'mystery'].reduce((a, k) => a + rewardFor(X[k].mult), 0) / 2 * (60 / every);
  t.ok('fishing brings a third to two thirds of what special jobs bring in the same time', per / job > 0.33 && per / job < 0.67, `$${per.toFixed(0)} against $${job.toFixed(0)} a minute: ${(per / job).toFixed(2)}`);
  const full = [], gold = []; for (let k = 0; k < 200; k++) { const s = { n: 0, dry: 0, best: {} }; let n = 0, g = 0; while (Object.keys(s.best).length < ids.length && n < 500) { const id = pickCatch(s); n++; s.n++; s.dry = id === 'goldfish' ? 0 : s.dry + 1; s.best[id] = 1; if (id === 'goldfish' && !g) g = n; } full.push(n); gold.push(g); } full.sort((a, b) => a - b); gold.sort((a, b) => a - b);
  t.ok('all fourteen after 25 to 70 catches (middle of 200 players)', full[100] >= 25 && full[100] <= 70, `half of them after ${full[100]}, nine of ten after ${full[180]}, golden one: half after ${gold[100]}, last ${gold[199]}`); t.ok('the golden one comes for everybody', gold[199] <= G.C.FISHING.gold + 2, `${gold[199]}`);
}
