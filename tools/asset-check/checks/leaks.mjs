// leaks: build, use and drop 200 random assets of a kind, three times over the same list. Geometries and materials that
// are still alive afterwards must level off, and the update loop must not create geometries, materials or objects.
import { SETS, createAsset, kindOf, withRandom, seeded, CAR_STATES, POSES, activities, oneShots, lenient } from '../../../src/models/lab/registry.js';
import v8 from 'node:v8';
import vm from 'node:vm';

const N = 200, ROUNDS = +process.env.ROUNDS || 3;   // ROUNDS=8: does it level off?
let gc = null;
const collect = () => { if (!gc) { v8.setFlagsFromString('--expose-gc'); gc = vm.runInNewContext('gc'); } gc(); };
const tick = () => new Promise((r) => setTimeout(r, 0));

export default {
  id: 'leaks',
  kinds: ['car', 'person', 'vehicle', 'model'],
  /** Runs once per kind (and per `model` set), over all its assets. */
  async whole({ M, assets }) {
    const out = [], groups = new Map();
    for (const a of assets) { const k = a.kind === 'model' ? a.set : a.kind; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(a); }
    for (const [name, list] of groups) for (const f of await leakTest(M, name, list, (a) => createAsset(M, a.set, a.id))) out.push({ check: 'leaks', asset: `all ${name}`, ...f });
    return out;
  },
};

/** make(entry) builds one asset; entries come from `list`. */
export async function leakTest(M, name, list, make, { n = N } = {}) {
  const { THREE } = M, out = [], fail = (msg) => out.push({ level: 'fail', msg });
  const ids = () => [new THREE.BufferGeometry().id, new THREE.Material().id, new THREE.Object3D().id];
  const refs = { geometries: new Map(), materials: new Map() };
  // every geometry sets its position through setAttribute: note each one without keeping it alive
  const proto = THREE.BufferGeometry.prototype, setAttribute = proto.setAttribute;
  proto.setAttribute = function (...a) { if (!refs.geometries.has(this.id)) refs.geometries.set(this.id, new WeakRef(this)); return setAttribute.apply(this, a); };
  const note = (root) => root.traverse((o) => { for (const m of [].concat(o.material ?? [])) if (!refs.materials.has(m.id)) refs.materials.set(m.id, new WeakRef(m)); });
  const alive = async () => { for (let i = 0; i < 3; i++) { await tick(); collect(); } return Object.fromEntries(Object.entries(refs).map(([k, m]) => { let c = 0; for (const [id, r] of m) if (r.deref()) c++; else m.delete(id); return [k, c]; })); };
  const orig = Math.random, counts = [], perFrame = new Map();
  try {
    for (let round = 0; round < ROUNDS; round++) {
      const pick = seeded(5);
      Math.random = seeded(23);   // the same assets, states and dice in every round
      const scene = new THREE.Scene();
      for (let i = 0; i < n; i++) {
        const as = list[Math.floor(pick() * list.length)], a = make(as);
        scene.add(a.group);
        use(M, a, as, pick);
        note(a.group);
        if (i % 5 === 0) {   // in every round: what this builds for the first time (doors on the move) must not look like growth in the last one
          for (let f = 0; f < 60; f++) a.update(1 / 60, a.kind === 'person' ? 0.5 : 2);   // warm: everything it needs exists
          const b = ids();
          for (let f = 0; f < 240; f++) { a.update(1 / 60, a.kind === 'person' ? (f < 120 ? 0.5 : 0) : f < 120 ? 2 : 0); M.L?.updateLeaks(1 / 60); }
          const c = ids();
          ['geometries', 'materials', 'objects'].forEach((w, k) => { const d = c[k] - b[k] - 1; if (d > 3) perFrame.set(w, Math.max(perFrame.get(w)?.d ?? 0, d) === d ? { d, id: as.id } : perFrame.get(w)); });
        }
        scene.remove(a.group);
      }
      counts.push(await alive());
    }
  } finally { Math.random = orig; proto.setAttribute = setAttribute; }
  for (const k of ['geometries', 'materials']) {
    const c = counts.map((x) => x[k]), grow = c[ROUNDS - 1] - c[1];
    out.push({ level: 'info', msg: `${k} alive after each round of ${n}: ${c.join(', ')}` });
    if (grow > Math.max(2, n * 0.02)) fail(`${k} pile up: ${c.join(', ')} alive after each round of the same ${n} assets`);
  }
  for (const [w, { d, id }] of perFrame) fail(`the update loop creates ${w}: ${d} in 240 frames (${id})`);
  return out;
}

/** Put it through a few of its states, as a game would. */
function use(M, a, as, pick) {
  if (a.kind === 'car') {
    const names = Object.keys(CAR_STATES);
    for (let i = 0; i < 3; i++) { const s = CAR_STATES[names[Math.floor(pick() * names.length)]]; if (s.has?.(a.api) ?? true) s.run(lenient(a.api)); for (let f = 0; f < 20; f++) a.update(1 / 20, 0); }
    a.api.setDoor?.('L', true); for (let f = 0; f < 10; f++) a.update(1 / 20, 0); a.api.setDoor?.('L', false);
  } else if (a.kind === 'person') {
    const names = Object.keys(POSES), p = names[Math.floor(pick() * names.length)], acts = a.api.setActivity ? activities(M) : [], shots = a.api.play ? oneShots(M) : [];
    POSES[p](lenient(a.api), true); for (let f = 0; f < 20; f++) a.update(1 / 20, 0); POSES[p](lenient(a.api), false);
    if (acts.length) { a.api.setActivity(acts[Math.floor(pick() * acts.length)]); for (let f = 0; f < 10; f++) a.update(1 / 20, 0); a.api.setActivity(null); }
    if (shots.length) a.api.play(shots[Math.floor(pick() * shots.length)]);
    if (as.id?.startsWith('player')) { a.api.setSuit?.(true, M.H.paintSuitLook(a.api.look)); for (let f = 0; f < 30; f++) a.update(1 / 20, 0); a.api.setSuit?.(false); }
    a.api.cheer?.(); for (let f = 0; f < 20; f++) a.update(1 / 20, 0.5);
  } else {
    a.api.setBeacon?.(true); a.api.setBoom?.(pick()); a.api.setDoors?.(true); a.api.setRamp?.(pick());
    for (let f = 0; f < 20; f++) a.update(1 / 20, 2);
  }
}
