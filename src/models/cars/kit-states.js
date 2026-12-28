// The town states of one car: wash (dirt, foam, water), paint shop (masking, new colour, stripes), gloss, restoration.
// They set numbers in the car's Town object (kit-town.js draws them), foam and paper are layers on the skin, wheel bags take
// the place of the wheels. build.js owns the meshes; this file only gets the few functions it needs from there.
import { KIND, Town, townMat } from './kit-town.js';
import { foamJob } from './kit-foam.js';
import { maskSheets, wheelBag } from './kit-mask.js';
import { sparkle } from './kit-fx.js';
import { waterDrop } from '../leak.js';

const WET_TIME = 4.5, DRY_FAST = 0.6;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/**
 * c: { s, T, look, group, chassis, wheels, town, layer, setLayer,
 *      wear() put the right material on every mesh, showWheel(w), recolour(hex), setWheels(style, allFlat) }
 */
export function townStates(c) {
  const { s, T, look, group, chassis, wheels, town } = c;

  // ---- dirt: comes at once, goes in a moment (brushes, water)
  let dirtGoal = 0;
  function setDirt(v = 0) {
    dirtGoal = v > 0.04 ? clamp01(v) : 0;
    if (dirtGoal > town.dirt) { town.dirt = dirtGoal; c.wear(); }
  }

  // ---- foam (0..1): swells on from nose to tail, rinsed off it slides down the flanks
  let foam = null, foamGoal = 0;
  function setFoam(v = 0, opts) {
    foamGoal = clamp01(v);
    if (opts && typeof opts === 'object' && 'tri' in opts) town.foam.z = opts.tri ? 1 : 0;
  }
  // the sheet of a type is made once, a slice per frame, as soon as a dirty car of it turns up: ready long before the wash
  function foamReady() {
    const j = T.get('foam', (on, sp) => ({ job: foamJob(T.up ?? on, sp), skin: null }));
    if (!j.skin) { const r = j.job.next(); if (r.done) { j.skin = r.value; j.job = null; } }
    return j.skin;
  }
  function updateFoam(dt) {
    const f = town.foam, d = foamGoal - f.x, skin = !foam && (foamGoal > 0 || town.dirt > 0) ? foamReady() : null;
    if (!d || (!foam && !skin)) return;
    f.y = d < 0 ? 1 : 0;
    f.x += Math.sign(d) * Math.min(Math.abs(d), dt * (d > 0 ? 1.5 : 0.95));
    f.w = d < 0 ? (1 - f.x) * 0.2 : 0;
    if (!foam && f.x > 0) foam = c.layer(skin, { mat: townMat, kind: KIND.foam });
    if (foam) c.setLayer(foam, f.x > 0);
  }

  // ---- water: a film with running drops, and drips on the floor under the sills, for a few seconds
  let wetT = 0, dripT = 0;
  const dripKey = {};
  function setWet(on) {
    if (on) { if (wetT <= 0) town.water.y = 0; wetT = WET_TIME; } else if (wetT > DRY_FAST) wetT = DRY_FAST;      // blown dry
  }
  function updateWet(dt) {
    const w = town.water;
    if (wetT <= 0 && w.x === 0) return;
    const was = w.x;
    wetT = Math.max(0, wetT - dt);
    w.y += dt;
    w.x += (Math.min(1, wetT / DRY_FAST) - w.x) * Math.min(1, dt * 7);
    if (wetT <= 0 && w.x < 0.02) w.x = 0;
    if ((w.x > 0) !== (was > 0)) c.wear();
    dripT -= dt;
    if (wetT <= 0 || dripT > 0 || !group.parent) return;
    dripT = (wetT > WET_TIME * 0.5 ? 0.05 : 0.14) + Math.random() * 0.06;
    // off the outside of the doors and bumpers, so the damp spots peek out; they stay on the road when the car drives on
    const side = Math.random() < 0.5 ? -1 : 1, edge = Math.random() < 0.75, g = group.position, yaw = group.rotation.y, cy = Math.cos(yaw), sy = Math.sin(yaw);
    const lx = edge ? side * (s.W / 2 + 0.05) : (Math.random() - 0.5) * s.W * 0.8, lz = edge ? (Math.random() - 0.5) * (s.L - 0.3) : side * (s.L / 2 + 0.03);
    waterDrop(group.parent, g.x + lx * cy + lz * sy, g.y + s.sill, g.z - lx * sy + lz * cy, dripKey);
  }

  // ---- masking for the paint booth
  let sheets = null, covered = false;       // covered: the whole car has its new colour, only the paper still shows overspray
  function setMasked(on) {
    on = !!on;
    if (on === !!town.mask) return;
    town.mask = on ? 1 : 0;
    if (on && !sheets) sheets = c.layer(T.get('mask', (o) => maskSheets(T.up ?? o)), { mat: townMat, kind: KIND.paper });
    if (sheets) c.setLayer(sheets, on);
    if (!on && covered) { covered = false; town.sweep = Town.NOWHERE; }
    for (const w of wheels) {
      if (on && !w.bag) {
        const skin = T.get(`bag${w.front}${w.sx}`, () => wheelBag(w.x, w.z, w.r, w.wr, w.sx));
        w.bag = c.add(w.hold, skin.geometry({}, ['body']), townMat, KIND.paper);
        w.bag.position.set(-w.x, -w.r, -w.z);
      }
      c.showWheel(w);
    }
    c.wear();
  }

  // ---- colour: setColor(hex, k) spreads the new paint from nose to tail; k = the share already painted
  function setColor(hex, k = 1) {
    if (typeof hex !== 'number') return;
    k = clamp01(k);
    if (k <= 0 && town.sweep >= Town.NOWHERE) return;
    town.paint.set(hex);
    if (k < 1) { covered = false; town.sweep = s.L / 2 + 0.1 - k * (s.L + 0.2); c.wear(); return; }
    covered = !!town.mask;
    town.sweep = covered ? -s.L : Town.NOWHERE;
    town.wear = 0;                          // a full respray also covers primer and rust
    if (hex !== look.color || c.bare()) c.recolour(hex);
    c.wear();
  }
  function setStripe(hex = null) {
    town.striped = hex == null ? 0 : 1;
    if (hex != null) town.stripe.set(hex);
    c.wear();
  }

  // ---- gloss per side [front, +x, back, -x]: 0 dull .. 0.5 normal .. 1 mirror. Mirror finish glints now and then
  const gloss = [0.5, 0.5, 0.5, 0.5], glints = [];
  let twinkleT = 0, show = false;
  const sideOf = (p) => (Math.abs(p[0]) / 0.7 > Math.abs(p[2]) / (s.L / 2) ? (p[0] > 0 ? 1 : 3) : p[2] > 0 ? 0 : 2);
  function setGloss(arr) {
    if (!arr) return;
    for (let i = 0; i < 4; i++) gloss[i] = Number.isFinite(arr[i]) ? clamp01(arr[i]) : 0.5;
    town.gloss.set(...gloss);
    c.wear();
  }
  function updateGlints(dt) {
    let mirror = false;
    for (let i = 0; i < 4; i++) if (gloss[i] >= 0.92) mirror = true;
    if (!mirror && !glints.length) return;
    twinkleT -= dt;
    if (mirror && twinkleT <= 0) {
      twinkleT = show ? 0.45 + Math.random() * 0.4 : 0.8 + Math.random() * 0.8;
      const p = s.glints[Math.floor(Math.random() * s.glints.length)];
      let q = glints.find((x) => x.age >= 1);
      if (!q && glints.length < 2) { q = { m: sparkle(), age: 1, p }; chassis.add(q.m); glints.push(q); }
      if (q && gloss[sideOf(p)] >= 0.92) { q.age = 0; q.p = p; }
    }
    for (const q of glints) {
      if (q.age < 1) q.age += dt * 2.2;
      const k = Math.sin(Math.min(1, q.age) * Math.PI) * 0.65;
      q.m.visible = q.age < 1 && k > 0.02;
      if (!q.m.visible) continue;
      q.m.scale.setScalar(k); q.m.position.set(q.p[0], q.p[1] + 0.06, q.p[2]); q.m.rotation.set(0, q.age * 2, q.age);
    }
  }

  // ---- restoration: 0 wreck, 1 runs, dull and patched, 2 painted, 3 show car
  let stage = -1;
  function setRestore(v = 3) {
    v = Math.max(0, Math.min(3, Math.round(v)));
    if (v === stage) return;
    stage = v; show = v === 3;
    town.wear = v === 0 ? 1 : v === 1 ? 0.5 : 0;
    if (town.sweep < Town.NOWHERE) { covered = false; town.sweep = Town.NOWHERE; }
    const R = s.restore;                    // a classic: its own parts, wheels, wear and gloss for every stage
    if (R) {
      c.setStage(v); town.wear = R.wear?.[v] ?? [1, 0.3, 0, 0][v];
      c.setWheels(R.wheels?.[v] ?? null, v === 0);
      setGloss(Array(4).fill((R.gloss ?? [0, 0.2, 0.42, 1])[v]));
      return;
    }
    c.setWheels(v === 0 ? { rim: 'steel', hub: 0x75665a } : null, v === 0);
    setGloss([[0, 0, 0, 0], [0.25, 0.25, 0.25, 0.25], [0.5, 0.5, 0.5, 0.5], [1, 1, 1, 1]][v]);
  }

  function update(dt) {
    if (town.dirt !== dirtGoal) { town.dirt = Math.max(dirtGoal, town.dirt - dt * 1.8); if (town.dirt === 0) c.wear(); }
    updateFoam(dt); updateWet(dt); updateGlints(dt);
  }
  return { setDirt, setFoam, setWet, setMasked, setColor, setStripe, setGloss, setRestore, update };
}
