// api: whatever the old factories returned is still there with the same type; sizes gameplay relies on (dims, wheel
// centres, hitch path, ramp, carry anchor) stay within 2 cm. New contract functions are tested when they exist.
import { findWheels, ofWheel } from '../lib/wheels.mjs';
import { parts, boxOf, worldVerts, keyOf } from '../lib/mesh.mjs';

const TOL = 0.02;
export const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
export const apiTypes = (api) => Object.fromEntries(Object.getOwnPropertyNames(api).map((k) => [k, typeOf(api[k])]));

const near = (a, b) => Math.abs(a - b) <= TOL + 1e-9;
const NEW_CAR = ['setDoor', 'doorSpot', 'seatSpot', 'setDriver'];
const NEW_PERSON = ['setActivity', 'play', 'lookAt', 'setMood', 'sockets'];
const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head', 'headTop', 'upperArmL', 'foreArmL', 'handL', 'upperArmR', 'foreArmR',
  'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'];

export default {
  id: 'api',
  kinds: ['car', 'person', 'vehicle'],
  run(ctx) {
    const { base, kind, id, M } = ctx, a = ctx.make(), api = a.api;
    if (!base) { ctx.warn('no baseline entry: add it with make-baseline.mjs'); return; }
    for (const [k, t] of Object.entries(base.api)) {
      if (!(k in api)) ctx.fail(`${k} is gone (was ${t})`);
      else if (typeOf(api[k]) !== t && !(t === 'undefined')) ctx.fail(`${k} is ${typeOf(api[k])}, was ${t}`);
    }
    if (base.dims && api.dims) for (const [k, v] of Object.entries(base.dims)) {
      const now = api.dims?.[k];
      if (typeof now !== 'number') ctx.fail(`dims.${k} is ${typeOf(now)}, was ${v}`);
      else if (!near(now, v)) ctx.fail(`dims.${k} is ${now}, was ${v} (more than 2 cm off)`);
    }
    if (base.hitch) for (const [k, want] of Object.entries(base.hitch)) {
      api.setBoom(+k); a.group.updateMatrixWorld(true);
      const p = api.hitch.getWorldPosition(new M.THREE.Vector3()).toArray();
      if (!p.every((x, i) => near(x, want[i]))) ctx.fail(`hitch at setBoom(${k}) is ${p.map((x) => x.toFixed(3))}, was ${want.map((x) => x.toFixed(3))}`);
    }
    if (base.ramp) {
      const r = api.ramp, now = [r.tipLocal.x, r.tipLocal.y, r.tipLocal.z, r.width, api.dock.x, api.dock.z, api.dock.yaw, api.deckY];
      now.forEach((x, i) => { if (!near(x, base.ramp[i])) ctx.fail(`ferry ramp / dock / deck numbers moved: ${now.map((v) => v.toFixed(3))}, were ${base.ramp.map((v) => v.toFixed(3))} (#${i})`); });
    }
    if (base.anchor) {
      const p = api.carryAnchor.position;
      if (![p.x, p.y, p.z].every((x, i) => near(x, base.anchor[i]))) ctx.fail(`carryAnchor rests at ${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}, was ${base.anchor}`);
    }
    if (kind !== 'person' && base.wheels) wheelsSame(ctx, base);
    if (kind === 'car') carContract(ctx);
    if (kind === 'person') personContract(ctx);
    if (base.exports) for (const [mod, list] of Object.entries(base.exports)) for (const [k, t] of Object.entries(list)) {
      if (typeOf(M[mod]?.[k]) !== t) ctx.fail(`module export ${k} is ${typeOf(M[mod]?.[k])}, was ${t}`);
    }
  },
};

function wheelsSame(ctx, base) {
  const now = findWheels(ctx.make());
  if (now.length !== base.wheels.length) { ctx.fail(`${now.length} rolling wheels found, there were ${base.wheels.length}`); return; }
  for (const w of base.wheels) {
    const n = now.reduce((b, x) => (dist(x.centre, w.centre) < dist(b.centre, w.centre) ? x : b));
    const off = n.centre.map((x, i) => x - w.centre[i]);
    // the old wheels stand 2.5 cm outside the 1.5 m box, so inwards is allowed up to 5 cm
    const inward = -off[0] * Math.sign(w.centre[0]);
    if (inward > 0.05 || inward < -TOL - 0.0015 || Math.max(Math.abs(off[1]), Math.abs(off[2])) > TOL + 0.0015) ctx.fail(`${w.front ? 'front' : 'rear'} ${w.side} axle end is ${off.map((d) => (d * 100).toFixed(1))} cm (x, y, z) from where it was`);
    if (Math.abs(n.r - w.r) > TOL + 0.0015) ctx.fail(`${w.front ? 'front' : 'rear'} ${w.side} wheel radius is ${n.r.toFixed(3)}, was ${w.r.toFixed(3)} (tread included)`);
  }
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** DESIGN.md section 4: doors, spots, driver. Left is the car's own left: local +x. */
function carContract(ctx) {
  const a = ctx.make(), c = a.api, { Vector3 } = ctx.M.THREE;
  const missing = NEW_CAR.filter((k) => !(k in c));
  if (missing.length) ctx.info(`new contract not there yet: ${missing.join(', ')}`);
  for (const [k, sx] of [['L', 1], ['R', -1]]) {
    if (c.doorSpot) {
      const p = c.doorSpot(k, new Vector3());
      if (!p?.isVector3) ctx.fail(`doorSpot('${k}', out) must return the position`);
      else if (!(p.x * sx > 0.5 && p.x * sx < 1.8) || Math.abs(p.y) > 0.06 || Math.abs(p.z) > 1.4) ctx.fail(`doorSpot('${k}') is ${p.toArray().map((x) => x.toFixed(2))}: expected on the ground beside the car at local ${sx > 0 ? '+x' : '-x'}`);
    }
    if (c.setDoor) {
      const d = ctx.make();
      const snap = () => { d.group.updateMatrixWorld(true); return boxOf(parts(d.group).filter((p) => !p.mesh.isSkinnedMesh)); };
      const b0 = snap();
      d.api.setDoor(k, true);
      const widths = [];
      for (let i = 0; i < 45; i++) { d.update(1 / 60, 0); const b = snap(); widths.push(sx > 0 ? b.max[0] : -b.min[0]); }
      const end = widths[44], steps = widths.findIndex((w) => Math.abs(w - end) < 0.01);
      const b1 = snap(), out = sx > 0 ? b1.max[0] - b0.max[0] : b0.min[0] - b1.min[0], wrong = sx > 0 ? b0.min[0] - b1.min[0] : b1.max[0] - b0.max[0];
      if (wrong > 0.1) ctx.fail(`setDoor('${k}', true) opens the door on the wrong side: left is local +x`);
      else if (out < 0.1) ctx.warn(`setDoor('${k}', true) moves nothing outwards (fine only for a car without that door)`);
      if (steps > 30) ctx.warn(`setDoor('${k}') takes ${(steps / 60).toFixed(2)} s, about 0.18 s is asked`);
      const n0 = parts(ctx.make().group).length;
      d.api.setDoor(k, false);
      for (let i = 0; i < 60; i++) d.update(1 / 60, 0);
      const b2 = snap(), n = parts(d.group).length;
      if (Math.abs(b2.max[0] - b0.max[0]) + Math.abs(b2.min[0] - b0.min[0]) > 0.02) ctx.fail(`setDoor('${k}', false) does not close the door fully`);
      if (n > n0) ctx.fail(`after closing the ${k} door the car keeps ${n - n0} extra mesh(es): shut doors belong in the merged body`);
    }
  }
  if (c.seatSpot) {
    const p = c.seatSpot(new Vector3());
    if (!p?.isVector3) ctx.fail('seatSpot(out) must return the position');
    else if (!(p.x > 0 && p.x < 0.6 && p.y > 0.1 && p.y < 1.3)) ctx.fail(`seatSpot() is ${p.toArray().map((x) => x.toFixed(2))}: the driver sits on the left, local +x`);
  }
}

/** DESIGN.md section 5: bones, sockets and names of the new people. */
function personContract(ctx) {
  const a = ctx.make(), p = a.api, { M } = ctx;
  const missing = NEW_PERSON.filter((k) => !(k in p));
  if (missing.length) ctx.info(`new contract not there yet: ${missing.join(', ')}`);
  const lists = ['ACTIVITIES', 'ONE_SHOTS'].filter((k) => !Array.isArray(M.H.createCharacter?.[k]));
  if (p.setActivity && lists.length) ctx.fail(`createCharacter.${lists.join(' and .')} must list the names`);
  a.group.updateMatrixWorld(true);
  const bones = new Map();
  a.group.traverse((o) => { if (o.isBone) bones.set(o.name, o); });
  if (!bones.size) return;
  const gone = BONES.filter((b) => !bones.has(b));
  if (gone.length) ctx.fail(`bones missing or named differently: ${gone.join(', ')}`);
  const at = (o) => o.getWorldPosition(new M.THREE.Vector3());
  for (const [n, sx] of [['handR', -1], ['handL', 1], ['footR', -1], ['footL', 1]]) {
    const b = bones.get(n);
    if (b && at(b).x * sx < 0.02) ctx.fail(`bone ${n} is on the wrong side (x = ${at(b).x.toFixed(2)}): right is anatomical, local -x`);
  }
  for (const [n, sx] of [['handR', -1], ['handL', 1]]) {
    const s = p.sockets?.[n];
    if (p.sockets && !s?.isObject3D) ctx.fail(`sockets.${n} is not an Object3D`);
    else if (s && at(s).x * sx < 0.02) ctx.fail(`sockets.${n} is on the wrong side`);
  }
}
