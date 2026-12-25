// Somebody brings a car home that the player left standing in town (special jobs): a runner from the garage comes along the road, the
// player gets out, the runner takes the wheel and drives it back over the streets (DRIVE.roads in config.js), then walks off.
//   homeRoute(from, to = 'spot') -> [{ x, z }] along the streets        const f = fetchCar(ctx, car, { onHome, onCancel }); f.update(dt); f.dispose()
import { DRIVE, PLAYER } from '../config.js';
import { createCharacter, valetLook } from '../models/index.js';
import { getIn, getOut, beside, DOOR } from './getin.js';
import { Walker } from './walker.js';
import { detach } from './util.js';

const AT = DRIVE.roads.at, WAYS = [];
for (const w of DRIVE.roads.ways) { const [a, b, one] = w.split(' '); WAYS.push([a, b]); if (!one) WAYS.push([b, a]); }
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The nearest road(s) to a point: [{ a, b, k (0..1 along it), q }], both directions of a two-way street. */
function nearest(p) {
  let on = null;
  for (const [a, b] of WAYS) {
    const A = AT[a], B = AT[b], l = len(A, B), k = Math.max(0, Math.min(1, ((p[0] - A[0]) * (B[0] - A[0]) + (p[1] - A[1]) * (B[1] - A[1])) / (l * l))), q = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k], d = len(p, q);
    if (!on || d < on.d - 0.01) on = { d, list: [] };
    if (d < on.d + 0.01) on.list.push({ a, b, k, q });
  }
  return on.list;
}
/** The shortest way over the streets to a place of DRIVE.roads or any point { x, z }: [{ x, z }], the first one is where the road is reached. */
export function homeRoute(from, to = 'spot') {
  const start = nearest([from.x, from.z]), cost = Object.fromEntries(Object.keys(AT).map((k) => [k, Infinity])), next = {}, end = typeof to === 'string' ? null : nearest([to.x, to.z]);
  if (end) for (const e of end) { const c = len(AT[e.a], e.q); if (c < cost[e.a]) { cost[e.a] = c; next[e.a] = null; } } else { cost[to] = 0; next[to] = null; }
  for (let i = 0; i < 24; i++) { let any = false; for (const [a, b] of WAYS) { const c = cost[b] + len(AT[a], AT[b]); if (c < cost[a] - 1e-9) { cost[a] = c; next[a] = b; any = true; } } if (!any) break; }
  const pt = (q) => ({ x: q[0], z: q[1] }), last = end ? [{ x: to.x, z: to.z }] : [];
  if (end) for (const s of start) for (const e of end) if (s.a === e.a && s.b === e.b && s.k <= e.k) return [pt(s.q), ...last];      // further down the same road
  const s = start.reduce((m, q) => (len(q.q, AT[q.b]) + cost[q.b] < len(m.q, AT[m.b]) + cost[m.b] ? q : m)), out = [pt(s.q)];
  for (let k = s.b; k; k = next[k]) out.push(pt(AT[k]));
  return [...out, ...last];
}
/** The point `d` metres along a way and what comes before it, from there back to the start. */
function backFrom(route, d) {
  const out = []; let left = d;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i], l = Math.hypot(b.x - a.x, b.z - a.z);
    out.unshift(a);
    if (l >= left) { out.unshift({ x: a.x + (b.x - a.x) * left / l, z: a.z + (b.z - a.z) * left / l }); return out; }
    left -= l;
  }
  out.unshift(route[route.length - 1]); return out;
}

export function fetchCar(ctx, car, { onSeat = null, onHome, onCancel = null, to = 'spot' }) {
  const pl = ctx.player, route = homeRoute(car.pos, to), way = backFrom(route, 13), w = new Walker(createCharacter(valetLook()), 5.2), start = way.shift();
  w.pos.set(start.x, 0, start.z); ctx.root.add(w.group);
  const mover = { pos: w.pos, radius: 0.3, ped: true, ignore: car, hidden: false }; ctx.movers.push(mover);
  let state = 'run', done = false;
  const door = () => beside(car.pos, car.yaw, 1.15, 0);
  w.path = [...way.slice(0, -1), door()];
  function gone() { if (done) return; done = true; const i = ctx.movers.indexOf(mover); if (i >= 0) ctx.movers.splice(i, 1); detach(w.group); }
  const self = {
    get state() { return state; }, get done() { return done; },
    update(dt) {
      if (done) return;
      if (state === 'seat' || state === 'out') { w.ch.update(dt, 0); return; }
      if (state === 'drive') { w.pos.set(car.pos.x, 0, car.pos.z); return; }
      const idle = w.step(dt), d = door(), near = Math.hypot(w.pos.x - d.x, w.pos.z - d.z);
      mover.hidden = idle;
      if (state === 'run') {
        if (pl.car === car && car.speed > PLAYER.stillSpeed) { state = 'off'; w.speed = 2.6; w.path = [start]; onCancel?.(); return; }      // the player drives on after all
        if (near < 1.6 && pl.car === car) pl.stepOut('R');
        if (idle && pl.car !== car && pl.mode !== 'exiting') {
          state = 'seat'; car.mode = 'boarding'; car.claim = 'valet'; onSeat?.();
          getIn(w, car.model, { side: 'L', time: DOOR.staff, onDone: () => {
            state = 'drive'; mover.hidden = true; w.group.visible = false; car.mode = 'valet';
            car.setPath(homeRoute(car.pos, to), { restYaw: Math.PI, maxSpeed: 7 });
            car.onArrive = () => onHome(self);
            ctx.sfxAt('engine', car.pos);
          } });
        }
      } else if (state === 'off' && idle) gone();
    },
    /** The car stands: out by the right door and away along the pavement. */
    alight() {
      state = 'out'; w.group.visible = true;
      getOut(w, car.model, { side: 'R', time: DOOR.staffOut, onDone: () => { state = 'off'; w.speed = 3; w.path = [{ x: 5.4, z: 3.9 }, { x: 10.2, z: 3.9 }, { x: 10.2, z: 11.4 }, { x: 21, z: 11.4 }]; } });
    },
    dispose: gone,
  };
  return self;
}
