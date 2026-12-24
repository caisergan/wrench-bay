// fit: every car in every state inside 1.5 x 2.8 m with its doors shut and not below the floor; traffic inside its
// config size; people within 0.45 m of their axis while idle (warns over 0.35) and at most 1.75 m tall, both without the hat.
import { CAR_STATES, settleCar } from '../../../src/models/lab/registry.js';
import { parts, boxOf, effectParts, keyOf, worldVerts } from '../lib/mesh.mjs';
import { findWheels, ofWheel } from '../lib/wheels.mjs';

const EPS = 0.003, FLOOR = 0.005, TREAD = 0.02;   // a tyre may press its tread up to 2 cm into the floor (invisible)
// a tall car leans back with its nose in the cradle: the old van reached 14.1 cm behind the box, the old camper 23.7
const TOW_REAR = { camper: 0.25 }, TOW_REAR_MAX = 0.15;
const cm = (m) => (m * 100).toFixed(1) + ' cm';

export default {
  id: 'fit',
  kinds: ['car', 'person', 'vehicle'],
  run(ctx) {
    if (ctx.kind === 'person') return person(ctx);
    const size = ctx.kind === 'car' ? [ctx.M.cfg.CAR.width, ctx.M.cfg.CAR.length] : ctx.M.cfg.TRAFFIC_TYPES[ctx.id]?.size;
    const states = ctx.kind === 'car' ? Object.keys(CAR_STATES).filter((s) => CAR_STATES[s].has?.(ctx.make().api) ?? true) : ['ok'];
    const seen = new Map();   // the same overhang in many states is one finding, with its worst value
    const say = (level, state, d, msg) => { const o = seen.get(level + msg) ?? { level, msg, d: 0, states: [] }; o.states.push(d > o.d ? `${state} ${cm(o.d = d)}` : state); seen.set(level + msg, o); };
    for (const state of states) {
      const a = ctx.make(), wheels = ctx.id === 'ferry' ? [] : findWheels(a);
      if (ctx.kind === 'car') settleCar(a, state);
      const fx = effectParts(a);
      a.group.updateMatrixWorld(true);
      const solid = parts(a.group).filter((p) => !fx.has(keyOf(p)) || a.kind === 'vehicle');
      const b = boxOf(solid);
      if (size && ctx.kind === 'car') {
        const over = [['right (-x)', -b.min[0] - size[0] / 2], ['left (+x)', b.max[0] - size[0] / 2], ['rear', -b.min[2] - size[1] / 2], ['front', b.max[2] - size[1] / 2]];
        for (const [side, d] of over) if (d > (side === 'rear' && /towed/i.test(state) ? TOW_REAR[ctx.id] ?? TOW_REAR_MAX : EPS)) say('fail', state, d, `sticks out of the 1.5 x 2.8 m box at the ${side}`);
      } else if (size && ctx.base) {
        // traffic boxes were never exact: not bigger than before the remake, or than the config size
        const was = ctx.base.box;
        for (const [i, half, name] of [[0, size[0] / 2, 'side'], [2, size[1] / 2, 'end']]) {
          const max = Math.max(half, was.max[i], -was.min[i]) + EPS + 0.01, d = Math.max(b.max[i], -b.min[i]) - max;
          if (d > 0) say('fail', state, d, `is longer or wider than before the remake at the ${name}`);
        }
      }
      if (ctx.id !== 'ferry') {
        const own = solid.filter((p) => ofWheel(p, wheels)), rest = solid.filter((p) => !ofWheel(p, wheels));
        const w = own.length ? -boxOf(own).min[1] : 0, r = rest.length ? -boxOf(rest).min[1] : 0;
        if (r > FLOOR) say('fail', state, r, 'the body reaches below the floor');
        if (w > TREAD) say('fail', state, w, 'a wheel reaches below the floor');
        else if (w > FLOOR) say('info', state, w, 'the tread presses into the floor');
      }
      if (state === 'ok' && ctx.base?.box && ctx.kind === 'car') {
        const d = b.max[1] - ctx.base.box.max[1];
        if (Math.abs(d) > 0.02) ctx.warn(`is ${cm(Math.abs(d))} ${d > 0 ? 'taller' : 'lower'} than before the remake (${b.max[1].toFixed(2)} m)`);
      }
    }
    for (const { level, msg, d, states: st } of seen.values()) ctx[level](`${msg}, ${cm(d)} at worst [${st.length > 6 ? st.slice(0, 5).join(', ') + `, +${st.length - 5}` : st.join(', ')}]`);
  },
};

function person(ctx) {
  const a = ctx.make(), h = ctx.make({ look: { hat: 'none' } });
  let r = 0, low = Infinity, tall = 0;
  for (let i = 0; i < 60 * 12; i++) {
    a.update(1 / 60, 0); h.update(1 / 60, 0);
    if (i % 12) continue;
    a.group.updateMatrixWorld(true); h.group.updateMatrixWorld(true);
    low = Math.min(low, boxOf(parts(a.group)).min[1]);
    for (const p of parts(h.group)) { const v = worldVerts(p.mesh, p.instance); for (let k = 0; k < v.length; k += 3) r = Math.max(r, Math.hypot(v[k], v[k + 2])); }
    tall = Math.max(tall, boxOf(parts(h.group)).max[1]);
  }
  ctx.info(`${r.toFixed(3)} m around its axis while idle, ${tall.toFixed(2)} m tall (both without a hat)`);
  // 0.35 m is the collision circle. A hand in a fidget or a ponytail may pass it a little; 0.45 m would reach into a neighbour.
  if (r > 0.45 + EPS) ctx.fail(`reaches ${r.toFixed(3)} m from its axis while idle, limit 0.45 m`);
  else if (r > 0.35 + EPS) ctx.warn(`reaches ${r.toFixed(3)} m from its axis while idle, the collision circle is 0.35 m`);
  if (tall > 1.75 + EPS) ctx.fail(`is ${tall.toFixed(2)} m tall without a hat, limit 1.75 m`);
  if (low < -0.01) ctx.fail(`stands ${cm(-low)} below the floor`);
}
