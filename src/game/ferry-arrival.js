// The second half of the voyage: morning, the next town (ferry-voyage.js calls it when the mist has closed; `nextShop()` has just built the new world). Three pictures:
//   sea     from behind the stern over the ship: he stands beside his truck and looks ahead, the mist opens, the bay lies there, empty plots round one garage; its name, "x3"
//   quay    the ramp comes down, he drives off and away through the tunnel, like everybody who comes off the ferry
//   home    he backs the truck into the corner beside the garage, gets out, pulls the tarpaulin over it (there it waits until he has a shed: models/world/lots.js) and walks onto his lot;
//           the picture is the game's own again and so is the stick
// The street and the harbour of a new town are still closed: nothing here needs them to be open. skip() goes straight to the end.
import * as THREE from 'three';
import * as M from '../models/index.js';
import { CAT_LIFE, PROPERTIES } from '../config.js';
import * as engine from '../core/engine.js';
import { ui } from '../ui/index.js';
import { APPROACH } from './ferry-way.js';
import { getOut, shirtOf } from './getin.js';
import { MOOD, light, mixCam, smooth } from './ferry-voyage.js';
import { clamp, damp, lerpAngle } from './util.js';

const D = M.FERRY_DOCK, V3 = (x, y, z) => new THREE.Vector3(x, y, z), A = { mult: 1.3, bye: 3.7, quay: 4.3, home: 8.1 }, HOME = { x: -11.75, z: -3.3 }, LOT = { x: -5.4, z: 7.4 };
const AXLE = 1.1, RAMP = 0.75, OFF = { from: D.x + 3.35, z: D.z - 0.98 };
/** His way off the ship: down the ramp, left past the waiting place, right into the street. */
const WAY = [[OFF.from, OFF.z], [51.3, OFF.z], [52.9, 17.6], [52.9, 15.9], [54.6, 14.6], [75, 14.6]];

export function arrive(V) {
  const { cargo, stage, ship } = V, hero = V.hero, truck = cargo.truck, cat = cargo.cat, g = truck?.group; let t = 0, part = 'sea', pt = 0, s = 0, v = 0, rail = null, term = null, done = false, step = '', st = 0, way = null, hush = false;
  const p1 = V3(0, 0, 0), l1 = V3(0, 0, 0), p2 = V3(0, 0, 0), l2 = V3(0, 0, 0), q = V3(0, 0, 0);
  hero.play?.(null); V.hw.path = [[1.02, -2.15]]; if (cat) cat.group.rotation.y = 0.15;

  // ---------------------------------------------------------------- the camera
  const cam = (c, at, look, fov = 47) => { c.position.copy(at); c.lookAt(look); if (Math.abs(c.fov - fov) > 1e-3 || c.far !== 300) { c.fov = fov; c.far = 300; c.updateProjectionMatrix(); } };
  const behind = (x, y, z, out) => { const o = ship.group.position, a = Math.sin(V.camYaw), b = Math.cos(V.camYaw); return out.set(o.x + x * b + z * a, y, o.z - x * a + z * b); };
  V.shot = (c, centre) => {
    if (part === 'sea') { const k = smooth(0, 4.6, t); behind(1.9 - 0.7 * k, 4.3 + 1.5 * k, -11.6 - 1.2 * k, p1); behind(0.35, 1.9 + 0.5 * k, 6, l1); cam(c, p1, l1); centre.copy(ship.group.position); centre.y = 0; return; }
    if (part === 'quay') { const k = smooth(0.7, 3.8, pt); p1.set(56.6 - 0.6 * k, 5.2 + 1.2 * k, 30.5 - 2 * k); l1.set(49.6 + 4.6 * k, 1.1, 19.6 - 4.4 * k); cam(c, p1, l1); centre.set(51, 0, 17); return; }
    const k = smooth(3.0, 5.6, pt); p1.set(-13.0 + 0.9 * smooth(0, 3, pt), 4.7, 9.2); l1.set(-11.0, 0.9, -1.2); engine.gamePose(p2, l2); mixCam(p1, l1, p2, l2, k, q, l1); cam(c, q, l1, 47 + (V.fov - 47) * k); centre.set(-8 + (l2.x + 8) * k, 0, 1 + (l2.z + 0.2) * k);
  };

  // ---------------------------------------------------------------- him and his truck
  const drive = () => { hero.group.visible = false; cat && (cat.group.visible = false); truck.setDriver?.(shirtOf(hero.look)); };
  function toQuay(ctx) {
    part = 'quay'; pt = 0; ship.group.position.set(D.x, 0, D.z); ship.group.rotation.y = V.camYaw = D.yaw; V.power = V.heel = 0; ship.moor(true); ship.setRamp(0.15); V.wake.root.visible = false; V.wake.sail(1, 0, 1, 0, 1);
    const m = M.createFerryTerminal(); term = m.group || m; if (!term.userData.world) { const r = PROPERTIES.ferry.plot; term.position.set((r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2); } stage.add(term);
    if (cargo.hand) { cargo.hand.group.position.set(2.16, 0.3, -5.02); cargo.hand.group.rotation.y = Math.PI * 0.75; cargo.hand.play?.('pointWay'); }
    ship.update(0, V.clock, 0.35, 0, 0); if (!truck) return; drive(); stage.attach(g); rail = ctx.traffic.rail(WAY.map(([x, z]) => ({ x, z })), 1.7); ui.sfx('gate', { vol: 0.5 });
  }
  const at = (m) => { let i = 0; while (i < rail.length - 2 && rail[i + 1].s < m) i++; const a = rail[i], b = rail[i + 1], k = clamp((m - a.s) / Math.max(1e-4, b.s - a.s), 0, 1.6); return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k]; };
  const height = (x) => (x < 49.43 ? 0.3 : x > 50.8 ? 0 : (0.3 * (50.8 - x)) / 1.37);
  function roll(dt) {
    v += clamp((pt > RAMP + 0.35 ? (s < 6 ? 3.2 : 6.2) : 0) - v, -6 * dt, 4.2 * dt); s += v * dt; const f = at(s + AXLE * 2), b = at(s), hf = height(f[0]), hb = height(b[0]); g.rotation.order = 'YXZ';
    g.position.set((f[0] + b[0]) / 2, (hf + hb) / 2, (f[1] + b[1]) / 2); g.rotation.set(-Math.asin(clamp((hf - hb) / (2 * AXLE), -0.4, 0.4)), Math.atan2(f[0] - b[0], f[1] - b[1]), 0); truck.update?.(dt, v);
  }
  function toHome(ctx) {
    part = 'home'; pt = 0; step = 'back'; st = 0; ship.group.visible = false; V.wake.root.visible = false; if (term) term.removeFromParent(); M.setPlotCleared?.('tow', true); hero.group.removeFromParent(); stage.add(hero.group); hero.group.visible = false;
    if (!g) { walkIn(ctx); return; } g.rotation.set(0, 0, 0); g.position.set(HOME.x, 0, HOME.z + 3.4);
  }
  const face = (yaw, dt) => { V.hw.yaw = lerpAngle(V.hw.yaw, yaw, damp(9, dt)); hero.group.rotation.y = V.hw.yaw; };
  function walkIn() { step = 'walk'; st = 0; hero.group.visible = true; if (!g) hero.group.position.set(-13.6, 0, 7.4); way = g ? [[-10.35, 5.4], [-9.6, 7.3], [LOT.x, LOT.z]] : [[LOT.x, LOT.z]]; }
  function atHome(dt, ctx) {
    st += dt; const p = hero.group.position;
    if (step === 'back') {      // backwards into the corner, softer and softer
      const k = clamp(st / 1.5, 0, 1), z = HOME.z + 3.4 * (1 - k) ** 2; truck.update?.(dt, (z - g.position.z) / Math.max(dt, 1e-3)); g.position.z = z;
      if (st > 1.6) { step = 'out'; hero.group.visible = true; getOut({ ch: hero, path: [], yaw: 0 }, truck, { side: 'L', time: 0.75, onDone: () => { catOut(); step = 'sheet'; st = 0; V.hw.yaw = hero.group.rotation.y; way = [[-10.4, -0.75]]; } }); }
      return;
    }
    if (step === 'out') { hero.update(dt, 0); truck.update?.(dt, 0); return; }
    if (step === 'walk' || way?.length) {
      const w = way[0]; if (w) { const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), m = (step === 'walk' ? 5.2 : 3.0) * dt; if (d <= m) { p.x = w[0]; p.z = w[1]; way.shift(); } else { p.x += (dx / d) * m; p.z += (dz / d) * m; } face(Math.atan2(dx, dz), dt); hero.update(dt, step === 'walk' ? 1 : 0.8); return; }
      if (step === 'walk') { V.end(); return; }
    }
    if (step === 'sheet') { face(-Math.PI * 0.72, dt); if (!hush) { hush = true; st = 0; hero.play?.('putDown', { height: 0.9 }); } hero.update(dt, 0); if (st > 0.42 && g.parent) { g.removeFromParent(); M.setPlotCleared?.('tow', false); ctx.fx.poof({ x: HOME.x, z: HOME.z + 0.6 }, 0x9cc4de); ctx.fx.poof({ x: HOME.x, z: HOME.z - 1 }, 0x9cc4de); ui.sfx('drop', { vol: 0.6 }); } if (st > 0.85) walkIn(ctx); }
  }

  // ---------------------------------------------------------------- the clock
  let ctxNow = null, catIsOut = false, pet = null;
  function catWalks(dt) {
    if (!pet) return; const { k, c, x, z, yaw } = pet, p = k.group.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), m = 1.45 * dt;
    if (d <= m || done) { p.x = x; p.z = z; k.group.rotation.y = yaw; k.setState?.('sit'); c.walk?.sync?.(); pet = null; return; } p.x += (dx / d) * m; p.z += (dz / d) * m; k.group.rotation.y = Math.atan2(dx, dz);
  }
  /** The garage's own cat: it gets out of the truck behind him and goes where it likes to lie. */
  const catStays = () => { const k = ctxNow?.cat?.cat; if (k && cat) k.group.visible = false; };
  const catOut = () => { const c = ctxNow?.cat, k = c?.cat; if (!k || !cat || catIsOut) return; catIsOut = true; k.group.visible = true; c.act?.stop?.(); k.setState?.('stand', { now: true }); k.group.position.set(g ? -10.35 : -13, 0, g ? -1.2 : 7.4); k.group.rotation.y = 0; pet = { k, c, x: CAT_LIFE.sun[0].x, z: CAT_LIFE.sun[0].z, yaw: CAT_LIFE.sun[0].yaw }; };
  function end() { if (done) return; done = true; catWalks(0); const pl = ctxNow?.player; if (pl) { if (ctxNow.cars) ctxNow.cars.paused = false; pl.mode = 'foot'; pl.group.visible = true; pl.teleport(LOT.x, LOT.z); pl.group.rotation.y = V.hw.yaw; ui.seeThrough?.(pl.group); } catOut(); M.setPlotCleared?.('tow', false); if (g) g.removeFromParent(); hero.group.removeFromParent(); }
  return {
    get part() { return part; }, get step() { return step; }, end,
    update(ctx, dt) {
      if (ctx !== ctxNow) { ctxNow = ctx; const pl = ctx.player; pl.mode = 'aboard'; pl.group.visible = false; pl.pos.set(LOT.x, 0, LOT.z); if (ctx.cars) ctx.cars.paused = true; }      // (the first customer comes when he is there)
      if (!catIsOut) catStays(); t += dt; pt += dt; V.clock += dt; V.sky.time(V.t);
      if (part === 'sea') {
        V.move(dt, APPROACH, t, 1); V.walk(dt, 0); truck?.update?.(dt, 0); cat?.update?.(dt, 0); cargo.classic?.update?.(dt, 0); V.crew(dt);
        if (t < 0.9) light(V, MOOD.mist, MOOD.dawn, smooth(0, 0.9, t)); else light(V, MOOD.dawn, MOOD.early, smooth(0.8, 2.9, t));
        if (t > A.mult && !V.mult) { V.mult = true; ui.sailTitle?.('mult'); ui.sfx('sail-town'); } if (t > A.quay) toQuay(ctx); return;
      }
      if (part === 'quay') { ship.setRamp(Math.min(1, 0.15 + pt / RAMP)); ship.update(dt, V.clock, 0.35, 0, 0); if (t > A.bye && !V.bye) { V.bye = true; ui.sailTitle?.(null); } cargo.hand?.update(dt, 0); if (truck) roll(dt); light(V, MOOD.early, MOOD.day, smooth(0, 4, pt) * 0.6); if (pt > A.home - A.quay || !truck) toHome(ctx); return; }
      light(V, MOOD.early, MOOD.day, 0.6 + 0.4 * smooth(3, 5.6, pt)); catWalks(dt); atHome(dt, ctx);
    },
    skip() { if (t < 0.6 && !ctxNow) return; if (part === 'sea' && t < A.quay - 0.3) { V.mult = true; ui.sailTitle?.('mult'); toQuay(ctxNow); t = A.quay; return; } V.end(); },
  };
}
