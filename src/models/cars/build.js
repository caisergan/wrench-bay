// createCar for the new cars: one spec (types/<id>.js) -> shared skins, one car object with every state gameplay uses.
//
// Scene graph (gameplay and the tests rely on it):  group > tow > [ chassis > (body, hood, doors, overlays, fx), 4 wheel
// pivots ];  pivot (place, sinks when flat, turns to steer) > hold > spin (the wheel or just its rim), flat tyre, spare.
// At rest a car is 5 draw calls: the body with hood and doors inside it, and the wheels. A panel that opens leaves the
// body's index list and becomes its own mesh for as long as it is open.
import { stepwise } from './stepwise.js';
import * as THREE from 'three';
import { crowd } from '../crowd.js';
import { figure } from '../sleep.js';
import { Kit, shadowMesh } from './kit-mesh.js';
import { Shape } from './kit-body.js';
import { Sampler } from './kit-skin.js';
import { carMat, lampMat } from './kit-mat.js';
import { wheelGeo, rimGeo, hubGeo, ownFlat, squashTyre, SPARE_K, FLAT_DROP } from './kit-wheel.js';
import { HOOD_OPEN, bust } from './kit-inside.js';
import { openBust } from './kit-open.js';
import { damageJob } from './kit-damage.js';
import { Motion } from './kit-motion.js';
import { Smoke, zap, sparkle, WARN } from './kit-fx.js';
import { turnTo, turning, doorPlan } from './kit-door.js';
import { KIND, Town, townMat, dress, warm } from './kit-town.js';
import { townStates } from './kit-states.js';
import { beaconLit } from './kit-parts.js';
import { Fire } from './kit-fire.js';
import { leakDrop } from '../leak.js';

/** Tyre-contact height of a towed car's front wheels at setTowed(1). */
const TOW_LIFT = 0.42;
const OUTER = new Set(['body', 'hood', 'doorL', 'doorR']);
const LEAN_GIVE = 0.005;       // a corner may settle this much lower than its own flat wheel
const TIRE_ORDER = [2, 0, 3, 1];   // the rear wheel on local -x goes first: it faces the camera in the lane and on a lift
const DOOR_TIME = 0.18, SHINE_TIME = 3.2, PARKED = 0.6, CRANK = 0.55;
const TOP_TIME = 0.45;            // an open car's soft top goes up or down
const SPARE_RIM = 0xf6c453;

/** Everything one type shares between all its cars: shape, skins, sampler. Overlay skins are made when first needed. */
const kits = stepwise(function* (spec) {
  const k = new Kit(), shape = new Shape(spec), outer = (x) => OUTER.has(x.part);
  spec.build(k, shape); yield;
  const bare = k.tris.length, plain = k.finish(); yield;
  spec.details?.(k, shape, new Sampler(plain.tris, outer)); yield;
  for (let i = bare; i < k.tris.length; i++) k.tris[i].fit = true;      // fittings: what foam and paper leave out
  const whole = k.finish(); yield;
  const skin = whole.setShadow(shape.shadowKit()); yield;
  // parts that only some restore stages show: 'body@0' (the wreck), 'doorL@23' (painted and finished) ... per base part
  const staged = {};
  for (const p of skin.index.keys()) { const [n, d] = p.split('@'); if (d) (staged[n] ??= []).push([p, d]); }
  const lazy = new Map();
  const t = { spec, shape, skin, staged, on: new Sampler(skin.tris, (x) => outer(x) && !x.lay),      // overlays are cut from the bare skin, not from its stripes
    /** A skin made on first use: get('paint', (on, spec, shape) => Skin). */
    get(key, fn) { let v = lazy.get(key); if (!v) lazy.set(key, v = fn(t.on, spec, shape)); return v; } };
  // an open car with its top up: what foam and masking paper lie on
  if (spec.open) t.up = new Sampler(skin.tris.map((x) => (x.part === 'top' ? { ...x, part: 'body' } : x)), (x) => outer(x) && !x.lay);
  return t;
});
export const typeKit = kits.get;
const damages = new WeakMap();
/** The scratches of a type, from where the steps before have come to: one step more, or (all) the rest of them. The skin when it is done. */
function damageOf(T, all = true) {
  let j = damages.get(T); if (!j) damages.set(T, j = { job: damageJob(T.on, T.spec), skin: null });
  while (!j.skin) { const r = j.job.next(); if (r.done) { j.skin = r.value; j.job = null; } else if (!all) return null; }
  return j.skin;
}
/** One step of the work for the first car of a type, its scratches last; true when there is nothing left to do. */
export const warmType = (spec) => kits.step(spec) && !!damageOf(kits.get(spec), false);
/** Lowest point of the drawn body straight above (x, +/-z). */
function underside(tris, x, z) {
  let y = Infinity;
  for (const t of tris) {
    if (!OUTER.has(t.part.split('@')[0]) || t.lay) continue;
    const [A, B, C] = t.p, d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]);
    if (Math.abs(d) < 1e-9) continue;
    for (const v of [z, -z]) { const i = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (v - C[2])) / d, j = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (v - C[2])) / d; if (i >= 0 && j >= 0 && i + j <= 1) y = Math.min(y, A[1] * i + B[1] * j + C[1] * (1 - i - j)); }
  }
  return Number.isFinite(y) ? y : null;
}
const lampSkin = (list) => (on, s, shape) => { const k = new Kit(); k.surf = 'glow'; list(k, on, shape); return k.finish(); };

const _v = new THREE.Vector3(), _roll = new THREE.Vector3();

export function createCar(spec, look) {
  const s = spec, T = typeKit(spec), M = new Motion(s);
  if (typeof look.color !== 'number') look.color = 0xf26b5b;
  let stage = 3, raw = false, pal = s.palette(look, stage, raw);      // restore stage of a classic; raw: its panels still show what the stage says about their paint
  const withStage = (list) => list.flatMap((n) => [n, ...(T.staged[n] ?? []).filter((p) => p[1].includes(stage)).map((p) => p[0])]);
  const rf = s.rf ?? s.r, wrf = s.wrf ?? s.wr;

  const group = figure(new THREE.Group(), 7), tow = new THREE.Group(), chassis = new THREE.Group();
  group.add(tow); tow.add(chassis);
  const add = (parent, geo, mat = carMat, cast = false) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; parent.add(m); return m; };
  const town = new Town(s);
  const addDressed = (parent, geo, mat, kind, cast = false) => dress(add(parent, geo, mat, cast), town, kind);
  const opener = !warm.claimed;      // the first car of the game is drawn in townMat until its program is compiled
  let cold = warm.claimed = true;
  /** Put the material on every mesh that the car's states ask for: carMat, or townMat while there is something to show. */
  function wear() {
    const m = town.skin || (opener && cold) ? townMat : carMat, mw = town.wheels ? townMat : carMat;
    body.material = m;
    for (const n in panels) if (panels[n].mesh) panels[n].mesh.material = m;
    if (topG) topG.m.material = m;
    for (const l of layers) if (l.kind === KIND.damage) for (const n in l.meshes) l.meshes[n].material = m;
    for (const w of wheels) { w.spin.material = mw; if (w.flat) w.flat.m.material = mw; if (w.spare) w.spare.material = mw; }
  }

  // ---- the body and its moving panels
  const body = shadowMesh(addDressed(chassis, T.skin.geometry(pal, withStage(['body'])), carMat, KIND.skin, true));
  body.receiveShadow = true;
  const layers = [];      // everything drawn on the skin: { skin, mat (null: like the body), kind, on, meshes: { body, hood, doorL, doorR } }
  const pivotOf = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); chassis.add(g); return g; };
  const hingeY = T.shape.lid(0, s.hood.z0) - 0.01, [dx, dz] = s.door.hinge;
  const panels = {
    hood: { pivot: pivotOf(0, hingeY, s.hood.z0), at: [0, hingeY, s.hood.z0], extra: 'hoodX', open: 0, moving: false },
    doorL: { pivot: pivotOf(dx, 0, dz), at: [dx, 0, dz], extra: 'doorLX', open: 0, goal: 0, from: 0, k: 1, moving: false },
    doorR: { pivot: pivotOf(-dx, 0, dz), at: [-dx, 0, dz], extra: 'doorRX', open: 0, goal: 0, from: 0, k: 1, moving: false },
  };
  const { hood, doorL, doorR } = panels;
  let rodUp = false, topK = 0, topG = null, bagged = false;      // topK: the soft top of an open car, 0 folded .. 1 up
  /** Body index list and panel meshes for what is open right now (all lists and geometries are cached). */
  function compose() {
    const parts = ['body'], doors = doorL.moving || doorR.moving;
    for (const n in panels) if (!panels[n].moving) parts.push(n);
    if (hood.moving) { parts.push('bay'); if (rodUp) parts.push('rod'); }
    if (doors) parts.push('cabin', doorL.moving ? 'frameL' : 'trimL', doorR.moving ? 'frameR' : 'trimR');
    if (bagged) parts.push('cover');      // the bag over an engine that stands in the open
    if (s.open) {
      parts.push('tub', topK === 1 ? 'top' : 'fold');
      const moving = topK > 0 && topK < 1;
      if (moving && !topG) { const e = s.cabin.cols[s.cabin.cols.length - 1].base[1]; topG = pivotOf(0, s.belt, e); topG.m = addDressed(topG, T.skin.geometry(pal, ['top']), body.material, KIND.skin, true); topG.m.position.set(0, -s.belt, -e); }
      if (topG) { topG.visible = moving; if (moving) topG.m.geometry = T.skin.geometry(pal, ['top']); }
    }
    body.geometry = T.skin.geometry(pal, withStage(parts));
    for (const n in panels) {
      const p = panels[n];
      if (p.moving && !p.mesh) { p.mesh = addDressed(p.pivot, T.skin.geometry(pal, withStage([n, p.extra])), body.material, KIND.skin, true); p.mesh.position.set(-p.at[0], -p.at[1], -p.at[2]); }
      if (p.mesh) { p.mesh.visible = p.moving; if (p.moving) p.mesh.geometry = T.skin.geometry(pal, withStage([n, p.extra])); }
    }
    for (const l of layers) layout(l);
    if (driver) placeDriver();
  }
  function layout(l) {
    const still = [];
    for (const n of OUTER) if (l.skin.has(n) && !(panels[n]?.moving)) still.push(n);
    show(l, 'body', still, chassis);
    for (const n in panels) if (l.skin.has(n)) show(l, n, panels[n].moving ? [n] : [], panels[n].pivot);
  }
  function show(l, name, parts, parent) {
    let m = l.meshes[name];
    const on = l.on && parts.length > 0;
    if (on && !m) { m = l.meshes[name] = addDressed(parent, l.skin.geometry(pal, parts), l.mat ?? body.material, l.kind); if (parent !== chassis) { const a = panels[name].at; m.position.set(-a[0], -a[1], -a[2]); } }
    if (!m) return;
    m.visible = on;
    if (on) m.geometry = l.skin.geometry(pal, parts);
  }
  /** An overlay lying on the skin; it follows the hood and the doors. */
  function layer(skin, { mat = null, kind = KIND.damage } = {}) { const l = { skin, mat, kind, on: false, meshes: {} }; layers.push(l); return l; }
  function setLayer(l, on) { if (l && l.on !== on) { l.on = on; layout(l); } }

  // ---- wheels
  const hubOf = (h) => (h === 'paint' ? pal.hub ?? look.color : h);      // rims in the colour of the body
  const wheels = [];
  for (const [sx, front] of [[-1, true], [1, true], [-1, false], [1, false]]) {
    const r = front ? rf : s.r, wr = front ? wrf : s.wr;
    const pivot = new THREE.Group(), hold = new THREE.Group();
    pivot.position.set(sx * (front ? s.wxf ?? s.wx : s.wx), r, front ? s.ax : s.axR);
    pivot.add(hold); tow.add(pivot);
    wheels.push({ pivot, hold, spin: crowd(addDressed(hold, wheelGeo(r, wr, s.rim, hubOf(s.hub), sx, { white: s.white }), carMat, KIND.wheel)), sx, x: pivot.position.x, z: pivot.position.z, r, wr, front,
      def: 0, target: 0, worn: false, flatOn: false, flat: null, spare: null, spareOn: false, bag: null, off: false, stub: null, h: 0 });
  }
  group.addEventListener('removed', () => { for (const w of wheels) w.flat?.g.dispose(); });      // (a flat tyre's shape is the car's own: off the graphics card with it; shown again it is sent again)
  let style = s, allFlat = false;        // rim and hub colour (a wreck stands on rusty steel wheels), all four tyres down
  function applyLook(w) {
    const white = style.white ?? s.white, o = { ...style, ...style.odd?.[wheels.indexOf(w)] }, rim = o.rim, hub = hubOf(o.hub);      // odd: a wheel that differs (its cap is lost)
    if (w.flatOn && (!w.flat || w.flat.whole !== allFlat)) {
      const m = w.flat?.m, old = w.flat?.g;
      w.flat = ownFlat(w.r, w.wr, w.sx, white, allFlat ? { rim, hub } : null);
      w.flat.whole = allFlat;                  // a wreck's rim is part of its flat tyre
      w.flat.m = m ?? addDressed(w.hold, w.flat.g, w.spin.material, KIND.wheel);
      w.flat.m.geometry = w.flat.g;
      old?.dispose();
    }
    w.spin.geometry = w.flatOn ? rimGeo(w.r, w.wr, rim, hub, w.sx) : wheelGeo(w.r, w.wr, rim, hub, w.sx, { worn: w.worn, white });
    showWheel(w);
  }
  function setSpare(w, on) {
    if (on && !w.spare) w.spare = addDressed(w.hold, wheelGeo(+(w.r * SPARE_K).toFixed(3), +(w.wr * 0.62).toFixed(3), 'steel', SPARE_RIM, w.sx), w.spin.material, KIND.wheel);
    w.spareOn = on;
    showWheel(w);
  }
  /** One of: the paper bag of the paint booth, the spare, a flat tyre round its rim, the wheel. */
  function showWheel(w) {
    const bag = !!(town.mask && w.bag);
    if (w.stub) w.stub.visible = w.off;
    if (w.off) { for (const m of [w.bag, w.spare, w.spin, w.flat?.m]) if (m) m.visible = false; return; }
    if (w.bag) w.bag.visible = bag;
    if (w.spare) w.spare.visible = !bag && w.spareOn;
    w.spin.visible = !bag && !w.spareOn && !(w.flatOn && w.flat?.whole);
    if (w.flat) w.flat.m.visible = !bag && !w.spareOn && w.flatOn;
  }
  /** Wheel i on or off (0 front right, 1 front left, 2 rear right, 3 rear left, the car's own sides). Off: brake disc and studs are seen; it does not sag. */
  function setWheel(i, on = true) {
    const w = wheels[i]; if (!w || w.off === !on) return;
    w.off = !on;
    if (w.off && !w.stub) w.stub = add(w.hold, hubGeo(w.r, w.wr, w.sx));
    applyTyres(); showWheel(w);
  }
  /** What a loose copy of wheel i looks like, for createLooseWheel (play/wheel.js). */
  function wheelLook(i) { const w = wheels[i], o = { ...style, ...style.odd?.[i] }; return { r: w.r, w: w.wr, rim: o.rim, hub: hubOf(o.hub), side: w.sx, white: !!(style.white ?? s.white), worn: w.worn }; }
  /** World position of the middle of wheel i. */
  function wheelSpot(i, out = new THREE.Vector3()) { const w = wheels[i]; w.hold.updateWorldMatrix(true, false); return out.setFromMatrixPosition(w.hold.matrixWorld); }
  function setWheels(look2, flat) { style = look2 ? { ...look2 } : s; if (flat !== allFlat || flat) for (const w of wheels) if (w.flat) w.flat.whole = null; allFlat = flat; for (const w of wheels) applyLook(w); applyTyres(); }

  // ---- problems. One bad wheel per 'tire' job; each car has one story for them: flat, flat with the first one already
  // swapped for the little yellow spare, or worn bald.
  const active = new Set();
  let nTire = 0, story = Math.random() < 0.5 ? 'worn' : Math.random() < 0.35 ? 'spare' : 'flat';
  const rollY = (s.sill + 2 * s.r) / 2;      // the body leans about the middle of the wheel wells
  function applyTyres() {
    TIRE_ORDER.forEach((n, i) => {
      const w = wheels[n], on = (i < nTire || allFlat) && !w.off, worn = on && story === 'worn' && !allFlat;
      if (worn !== w.worn) { w.worn = worn; applyLook(w); }
      if (i === 0 && story === 'spare' && !allFlat) { setSpare(w, on); w.target = 0; }
      else { if (w.spareOn) setSpare(w, false); w.target = on && !worn ? 1 : 0; }
    });
  }
  function setTyreStory(st) { if (['flat', 'spare', 'worn'].includes(st)) { story = st; applyTyres(); } }

  let damage = null, bat = null, smoke = null;
  function battery() {
    if (bat) return bat;
    const [bx, by, bz] = s.bay.battery;
    bat = { warn: add(chassis, WARN.off, lampMat), zaps: [], puffs: null, blink: 0, p: [bx, by, bz] };
    bat.warn.position.set(bx, by + 0.004, bz - 0.035); bat.warn.visible = false;
    for (let i = 0; i < 3; i++) { const m = zap(); chassis.add(m); bat.zaps.push({ m, t: Math.random() * 0.5 }); }
    return bat;
  }
  function setProblems(types = []) {
    for (const t of ['tire', 'oil', 'battery', 'engine', 'paint']) {
      const on = types.includes(t);
      if (on === active.has(t)) continue;
      if (on) active.add(t); else active.delete(t);
      if (t === 'paint') { if (on && !damage) damage = layer(damageOf(T)); setLayer(damage, on); }
      if (t === 'battery') { if (on) battery(); else if (bat) { bat.warn.visible = false; for (const z of bat.zaps) z.m.visible = false; if (bat.puffs) bat.puffs.mesh.visible = false; } }
      if (t === 'engine') {
        if (on && !smoke) { smoke = new Smoke(10); smoke.p = Array.from({ length: 10 }, (_, i) => ({ age: i / 10, ...fresh() })); chassis.add(smoke.mesh); }
        if (smoke) smoke.mesh.visible = on;
      }
    }
    nTire = types.filter((t) => t === 'tire').length;
    applyTyres();
  }
  const fresh = () => ({ ox: (Math.random() - 0.5) * 0.55, oz: (Math.random() - 0.5) * 0.4, rot: Math.random() * 6, big: 0.8 + Math.random() * 0.4 });

  // ---- shine (just repaired)
  let shineT = 0, stars = null;
  function setShine(on) {
    shineT = on ? SHINE_TIME : 0;
    if (on && !stars) stars = Array.from({ length: 6 }, (_, i) => { const m = sparkle(); chassis.add(m); return { m, age: i / 6 - 0.6, p: s.glints[i % s.glints.length] }; });
    if (!on && stars) for (const p of stars) p.m.visible = false;
  }

  // ---- lamps: brake, reverse, hazards (small meshes, only drawn while lit)
  const lamps = {};
  function lamp(name, on) {
    if (on && !lamps[name]) lamps[name] = add(chassis, T.get('lamp-' + name, lampSkin((k, o, sh) => s.lamps[name](k, o, sh))).geometry({}, ['body']), lampMat);
    if (lamps[name]) lamps[name].visible = on;
  }
  let hazard = false, hazT = 0;
  // light bar of a service car (spec.beacon): its two halves shine in turn, 1.25 times a second each
  let beacon = false, beaconT = 0, bar = null;
  function setBeacon(on) { beacon = !!on && !!s.beacon; beaconT = 0; if (bar) bar.visible = beacon; }
  function flash(dt) {
    beaconT += dt;
    const side = beaconT % 0.8 < 0.4 ? 1 : -1, g = T.get('beacon' + side, lampSkin((k) => beaconLit(k, s.beacon, side))).geometry({}, ['body']);
    if (!bar) bar = add(chassis, g, lampMat);
    bar.geometry = g; bar.visible = true;
  }
  function setHazard(on) { hazard = !!on; hazT = 0; lamp('hazard', false); }

  // ---- doors, seats, driver. Left and right are the car's own: it faces local +z, its left (driver) side is local +x
  /** open: true | false, or a share 0..1 of the full angle (no room beside the car). It takes DOOR_TIME to any of them. */
  function setDoor(side, open = true) { turnTo(side === 'R' ? doorR : doorL, open); }
  function doorSpot(side = 'L', out = new THREE.Vector3()) {
    group.updateWorldMatrix(true, false);
    out.set((side === 'R' ? -1 : 1) * s.door.stand[0], 0, s.door.stand[1]).applyMatrix4(group.matrixWorld);
    out.y = 0;
    return out;
  }
  function seatSpot(out = new THREE.Vector3()) { chassis.updateWorldMatrix(true, false); return out.set(...s.inside.seat).applyMatrix4(chassis.matrixWorld); }
  let driver = null;
  function setDriver(color = null) {
    if (color == null) { if (driver) { driver.on = false; placeDriver(); } return; }
    driver ??= { on: false, glass: null, bust: null };
    driver.on = true; driver.pal = { shirt: color, skin: 0xe0a87c, hair: 0x3b2a20 };
    placeDriver();
  }
  // Shut, the windows are opaque: the driver is a silhouette in the glass. With a door open the real bust sits inside.
  function placeDriver() {
    const open = s.open ? topK < 0.5 : doorL.moving || doorR.moving, d = driver;
    if (d.on) {
      if (s.driver) {
      const g = T.get('driver', (o, sp) => { const k = new Kit(); sp.driver(k, o); return k.finish(); }).geometry(d.pal, ['body', 'doorL', 'doorR']);
      if (!d.glass) d.glass = add(chassis, g); else d.glass.geometry = g;
      }
      if (open) { const b = T.get('bust', (o, sp) => (sp.open ? openBust : bust)(sp)).geometry(d.pal, ['body']); if (!d.bust) d.bust = add(chassis, b); else d.bust.geometry = b; }
    }
    if (d.glass) d.glass.visible = d.on && !open;
    if (d.bust) d.bust.visible = d.on && open;
  }

  // ---- towing: the front tyres sit in the cradle TOW_LIFT * k up, the front axle keeps its place (local z = ax)
  let towK = 0, hangK = 0;        // hangK: a wreck's wheels hang free on a lift, its flat tyres are round again and its body is at its full height
  const span = s.ax - s.axR, towC = rf - s.r, towA = Math.hypot(towC, span), towPhi = Math.atan2(span, towC);
  function setTowed(k = 0) {
    k = Math.max(0, Math.min(1, k));
    if (k === towK) return;
    towK = k;
    const lift = TOW_LIFT * k, a = Math.acos(Math.min(1, (towC + lift) / towA)) - towPhi, c = Math.cos(a), sn = Math.sin(a);
    tow.rotation.x = a;
    tow.position.set(0, rf + lift - (rf * c - s.ax * sn), s.ax - (rf * sn + s.ax * c));
  }

  // ---- wash, paint shop, gloss, restoration
  const repaint = () => { pal = s.palette(look, stage, raw); compose(); if (s.hub === 'paint') for (const w of wheels) applyLook(w); };
  const recolour = (hex) => { look.color = hex; raw = false; repaint(); };
  /** Stage of a classic: which of its parts are drawn and what its panels look like. */
  const setStage = (v) => { stage = v; raw = v < 2; repaint(); };
  const dead = () => !!s.restore && stage === 0;      // a wreck: no engine, no lights
  const states = townStates({ s, T, look, group, chassis, wheels, town, layer, setLayer, wear, showWheel, setWheels, recolour, setStage, bare: () => raw, add: addDressed });

  const fire = s.fire ? new Fire(T, chassis) : null, burn = { stage: 3, height: 0, dead: false, covered: false, seated: false, shut: true };      // flames from open pipes (kit-fire.js)

  // ---------------------------------------------------------------- per frame
  let t = Math.random() * 10, leakT = Math.random() * 0.5, leakD = 0, parkedT = 0, crankT = 0;
  const leakKey = {};
  function movePanel(p, name, a, set) {
    const moving = a > 0.002;
    set(moving ? a : 0);
    if (moving !== p.moving) { p.moving = moving; return true; }
    return false;
  }
  function update(dt = 0.016, speed = 0) {
    t += dt;
    const sp = Number.isFinite(speed) ? speed : 0, av = Math.abs(sp), towed = towK > 0.02, raised = group.position.y > 0.03;
    if (av < 0.05) parkedT += dt;
    else {
      if (parkedT > PARKED && active.has('battery') && !towed) {        // dead battery: it shudders and coughs before it goes
        crankT = CRANK;
        const b = battery();
        if (!b.puffs) { b.puffs = new Smoke(5); chassis.add(b.puffs.mesh); b.puffs.p = [0, 1, 2, 3, 4].map(() => ({ age: 1, ox: 0 })); }
        b.puffs.p.forEach((p, i) => { p.age = -i * 0.07; p.ox = (Math.random() - 0.5) * 0.12; });
        b.puffs.mesh.visible = true;
      }
      parkedT = 0;
    }
    const parked = parkedT > PARKED, mv = Math.min(1, av / 4);
    if (cold && warm.done) { cold = false; if (opener) wear(); }
    M.update(dt, sp, group.position, group.rotation.y, towed || raised);

    if (allFlat && s.restore) { const goal = raised && !towed ? 1 : 0; hangK += Math.sign(goal - hangK) * Math.min(Math.abs(goal - hangK), dt * 4); } else hangK = 0;

    // tyres: a flat one squashes against the floor and its rim sinks, the spare sits lower. The body settles onto the low
    // corners as a rigid lid (least-squares plane through the corner drops, lifted until none sinks past its own wheel).
    let thump = 0, Sx = 0, Sz = 0, Sxx = 0, Sxz = 0, Szz = 0, Sh = 0, Shx = 0, Shz = 0;
    for (const w of wheels) {
      const hung = w.front && towed, roll = hung ? 0 : sp * dt / w.r;
      if (w.front) w.pivot.rotation.y = M.steer;
      let h;
      if (w.spareOn) {
        w.def = 0;
        if (w.flatOn) { w.flatOn = false; applyLook(w); }
        w.pivot.position.y = w.r * SPARE_K; w.spare.rotation.x += roll / SPARE_K;
        h = w.r * (1 - SPARE_K);
      } else {
        w.def += (w.target - w.def) * Math.min(1, dt * (w.target ? 6 : 10));
        if (w.def < 0.002) w.def = 0;
        const d = hung ? w.def * (1 - towK) : allFlat ? w.def * (1 - 0.5 * towK) * (1 - hangK) : w.def;      // off the ground a flat tyre rounds out; a wreck's tail must clear the road
        if ((d > 0) !== w.flatOn) { w.flatOn = d > 0; applyLook(w); }
        w.pivot.position.y = w.r * (1 - FLAT_DROP * d); w.spin.rotation.x += roll;
        if (w.flatOn && (d !== w.flat.d || w.spin.rotation.x !== w.flat.a || towK !== w.flat.k)) { squashTyre(w, d, tow.rotation.x); w.flat.d = d; w.flat.a = w.spin.rotation.x; w.flat.k = towK; }
        if (w.bag) { const f = 1 - FLAT_DROP * d; w.bag.scale.y = f; w.bag.position.y = -w.r * f; }
        h = w.r * FLAT_DROP * d;
        thump += d * Math.pow(Math.abs(Math.sin(w.spin.rotation.x)), 12);
      }
      w.h = h = hung ? 0 : h;
      Sx += w.x; Sz += w.z; Sxx += w.x * w.x; Sxz += w.x * w.z; Szz += w.z * w.z; Sh += h; Shx += h * w.x; Shz += h * w.z;
    }
    let la = 0, lb = 0, lc = 0;
    if (Sh > 1e-5) {
      const n = 4, det = n * (Sxx * Szz - Sxz * Sxz) - Sx * (Sx * Szz - Sxz * Sz) + Sz * (Sx * Sxz - Sxx * Sz);
      if (Math.abs(det) > 1e-6) {
        la = (Sh * (Sxx * Szz - Sxz * Sxz) - Sx * (Shx * Szz - Sxz * Shz) + Sz * (Shx * Sxz - Sxx * Shz)) / det;
        lb = (n * (Shx * Szz - Sxz * Shz) - Sh * (Sx * Szz - Sxz * Sz) + Sz * (Sx * Shz - Shx * Sz)) / det;
        lc = (n * (Sxx * Shz - Shx * Sxz) - Sx * (Sx * Shz - Shx * Sz) + Sh * (Sx * Sxz - Sxx * Sz)) / det;
      }
      let over = 0;
      for (const w of wheels) over = Math.max(over, la + lb * w.x + lc * w.z - w.h - LEAN_GIVE);
      la -= over;
    }
    let shake = 0;
    if (crankT > 0) { crankT = Math.max(0, crankT - dt); shake = crankT / CRANK; }
    const off = (parked && active.has('battery')) || towed || raised || dead();       // engine off: nothing trembles
    let twist = 0;
    if (fire) {
      burn.stage = stage; burn.height = group.position.y; burn.dead = dead() || towed || active.has('engine') || (parked && active.has('battery')); burn.seated = !!driver?.on;
      burn.covered = town.foam.x > 0 || town.water.x > 0 || !!town.mask; burn.shut = !doorL.moving && !doorR.moving;
      twist = fire.update(dt, sp, M.acc, burn) * 0.014;
    }
    chassis.rotation.set(lc + M.pitch, 0, -lb + M.roll + Math.sin(t * 63) * 0.02 * shake + twist);
    _roll.set(0, rollY, 0).applyEuler(chassis.rotation);                    // lean about (0, rollY, 0), not about the floor
    chassis.position.set(-_roll.x, rollY - _roll.y + M.lift - la + (off ? 0 : Math.sin(t * 43) * 0.0022) + Math.sin(t * 17) * 0.004 * mv
      + Math.min(1, thump) * 0.015 * mv + Math.abs(Math.sin(t * 41)) * 0.02 * shake, -_roll.z);

    // panels. Dead battery: the hood pops up once the car stands (nobody opens it on the hook, nobody drives blind)
    let changed = false;
    const hoodGoal = parked && active.has('battery') && !towed ? 1 : 0;
    if (hood.open !== hoodGoal) {
      hood.open += (hoodGoal - hood.open) * Math.min(1, dt * (hoodGoal ? 5 : 12));
      if (Math.abs(hoodGoal - hood.open) < 0.003) hood.open = hoodGoal;
      changed = movePanel(hood, 'hood', hood.open, (a) => { hood.pivot.rotation.x = -HOOD_OPEN * a; }) || changed;
      const rod = hood.open > 0.96;
      if (rod !== rodUp) { rodUp = rod; changed = true; }
    }
    for (const n of ['doorL', 'doorR']) {
      const p = panels[n];
      if (!turning(p, dt / DOOR_TIME)) continue;
      changed = movePanel(p, n, p.open, (a) => { p.pivot.rotation.y = (n === 'doorL' ? -1 : 1) * s.door.open * a; }) || changed;
    }
    if (s.open) {      // water, foam and paint must not get in: the top closes by itself and folds again when all is dry
      const goal = town.foam.x > 0 || town.water.x > 0 || town.mask ? 1 : 0;
      if (topK !== goal) {
        const was = topK;
        topK = town.mask ? 1 : goal ? Math.min(1, topK + dt / TOP_TIME) : Math.max(0, topK - dt / TOP_TIME);
        changed ||= topK === 0 || topK === 1 || was === 0 || was === 1 || (was < 0.5) !== (topK < 0.5);
      }
    }
    if (s.cover) { const on = town.foam.x > 0 || town.water.x > 0 || !!town.mask; if (on !== bagged) { bagged = on; changed = true; } }      // no water and no paint into the intake
    if (changed) compose();
    if (topG?.visible) { const e = topK * topK * (3 - 2 * topK); topG.scale.set(1, 0.08 + 0.92 * e, 0.12 + 0.88 * e); }      // it unfolds out of its roll

    states.update(dt);
    lamp('brake', M.brake && !off);
    lamp('reverse', M.reverse && !off);
    if (hazard && !dead()) { hazT += dt; lamp('hazard', hazT % 0.8 < 0.42); }

    if (beacon) flash(dt);
    if (bat) updateBattery(dt, parked, mv, towed);
    if (active.has('engine')) {
      smoke.p.forEach((p, i) => {
        p.age += dt * 0.8;
        if (p.age >= 1) Object.assign(p, fresh(), { age: p.age % 1 });
        const a = p.age, size = (a < 0.15 ? a / 0.15 * 0.16 : 0.16 + (a - 0.15) * 0.36) * p.big * (a > 0.8 ? (1 - a) / 0.2 : 1);
        smoke.put(i, a, p.ox * (0.4 + a) + Math.sin(a * 6 + p.rot) * 0.06, s.smoke.y + a * 1.5, s.smoke.z + p.oz - a * 0.35, size, p.rot + a * 2);
      });
      smoke.done();
    }
    if (active.has('oil') && group.parent) {      // a drop every 0.6 s while parked (a puddle), every 0.7 m on the move (a trail)
      leakT -= dt; leakD -= av * dt;
      if (leakT <= 0 || leakD <= 0) {
        leakT = 0.5 + Math.random() * 0.25; leakD = 0.55 + Math.random() * 0.25;
        const g = group.position, yaw = group.rotation.y, c = Math.cos(yaw), sn = Math.sin(yaw);
        const lx = (Math.random() - 0.5) * 0.28, lz = s.sump + (Math.random() - 0.5) * 0.18;
        leakDrop(group.parent, g.x + lx * c + lz * sn, g.y + s.sill + towK * TOW_LIFT * 0.8, g.z - lx * sn + lz * c, leakKey);
      }
    }
    if (shineT > 0) {
      shineT -= dt;
      for (const q of stars) {
        q.age += dt * 1.8;
        if (q.age >= 1) { q.age -= 1; q.p = s.glints[Math.floor(Math.random() * s.glints.length)]; }
        q.m.visible = q.age > 0 && shineT > 0;
        if (!q.m.visible) continue;
        q.m.scale.setScalar(Math.max(0.001, Math.sin(q.age * Math.PI) * 0.95));
        q.m.position.set(q.p[0], q.p[1] + 0.1 + q.age * 0.1, q.p[2]); q.m.rotation.set(0, q.age * 2.5, q.age * 1.2);
      }
    }
  }
  function updateBattery(dt, parked, mv, towed) {
    const on = active.has('battery'), b = bat;
    b.warn.visible = on && hood.open > 0.5;
    if (on) { b.blink += dt; b.warn.geometry = b.blink % 0.7 < 0.35 ? WARN.on : WARN.off; }
    // crackling at the terminals while the hood is up, now and then a spark out of the hood's seam on the move
    b.zaps.forEach((z, i) => {
      z.t -= dt;
      if (z.t > 0) return;
      if (z.m.visible || !on) { z.m.visible = false; z.t = parked ? 0.1 + Math.random() * 0.5 : 0.7 + Math.random() * 1.5; return; }
      if (parked ? hood.open < 0.6 : i || mv < 0.05 || towed) { z.t = 0.15; return; }
      z.m.visible = true; z.t = 0.05 + Math.random() * 0.08;
      if (parked) z.m.position.set(b.p[0] + (Math.random() < 0.5 ? -0.068 : 0.068), b.p[1] + 0.02, b.p[2] + 0.03);
      else { const x = (Math.random() - 0.5) * 0.7; z.m.position.set(x, T.shape.lid(x, s.hood.z1), s.hood.z1); }
      z.m.rotation.set((Math.random() - 0.5) * 0.9, Math.random() * 6, (Math.random() - 0.5) * 0.9);
      z.m.scale.setScalar(parked ? 0.95 + Math.random() * 0.5 : 0.75 + Math.random() * 0.3);
    });
    if (b.puffs?.mesh.visible) {
      let alive = false;
      b.puffs.p.forEach((p, i) => {
        p.age += dt * 1.5;
        const a = Math.min(1, p.age); if (a < 1) alive = true;
        const size = a > 0 && a < 1 ? (0.12 + a * 0.28) * (a > 0.75 ? (1 - a) / 0.25 : 1) : 0;
        b.puffs.put(i, Math.max(0, a), s.pipe[0] + p.ox + Math.sin(a * 5 + p.ox * 30) * 0.05, s.pipe[1] + a * 0.5, s.pipe[2] - 0.1 - a * 0.75, size, a * 3);
      });
      b.puffs.done();
      if (!alive) b.puffs.mesh.visible = false;
    }
  }

  compose();
  wear();
  setProblems([]);
  update(0, 0);
  return {
    group, look, setProblems, setTyreStory, setShine, update, setHazard, setTowed,
    setColor: states.setColor, setStripe: states.setStripe, setMasked: states.setMasked, setDirt: states.setDirt, setFoam: states.setFoam,
    setWet: states.setWet, setGloss: states.setGloss, setRestore: states.setRestore,
    setDoor, doorSpot, seatSpot, setDriver, setBeacon, setWheel, wheelLook, wheelSpot,
    /** A blip of the gas (0.8 s) of a car that burns: flames, the body shakes, the scoop opens (not finished yet: a cough of smoke).
     *  Every other car ignores it. Returns true if it is one that burns, for the sound. */
    rev(k = 1) { fire?.rev(k); return !!fire && stage === 3; },
    /** fn('burst' | 'pop') when its pipes are heard, for sounds; null: nobody listens. */
    onFlame(fn = null) { if (fire) fire.heard = fn; },
    /** Axle positions etc. for gameplay. width: the hull (collision, towing); the wheels and flares reach x = +/-0.75. */
    dims: { ax: s.ax, axR: s.axR, length: s.L, width: s.W, wheelR: s.r, wheelRF: rf, tyreW: s.wr, tyreWF: wrf, towLift: TOW_LIFT,
      /** Height of the body's underside above the pads of a lift (x 0.5, z +/-0.4) on sound tyres, whatever state the car is in; null: nothing there. */
      get padY() { return T.get('padY', () => underside(T.skin.tris, 0.5, 0.4)); },
      /** The front door from above: hinge, full angle and outline (kit-door.js), for doorShare(). */
      get door() { return T.get('door', () => doorPlan(s, T.skin.tris)); } },
  };
}
