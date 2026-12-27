// Setting sail (TOWN.md 4.15): the player leaves the town he built. One picture without a cut: from the game's camera down to the wheelhouse, back over the deck, past him at the stern, to
// the quay where his crew waves; the ship turns so that the stern looks along the whole town; the sun goes down and one place after the other puts its lights on, the garage last. Then the
// camera lets the ship go, mist, and out of the mist comes the next town in the morning (ferry-arrival.js).
// The voyage outlives the world of the old town: it hangs in the scene itself, `nextShop()` builds the new world behind the mist, and the new ferry system goes on with it.
//   sailing()                     the voyage that is under way, or null
//   setSail(ctx, { ship, wake, truck, classic, cat, folk, hero: { x, z, yaw } })      everything that is aboard hangs in ship.deck already; hero: where he stands on the deck (its own coordinates)
//   voyage.update(ctx, dt)        every frame, by whichever ferry system is alive      voyage.skip()
import * as THREE from 'three';
import * as M from '../models/index.js';
import { ECONOMY, LAYOUT, PAINT, PROPERTIES, SHOP_NAMES, TOWN, VIP } from '../config.js';
import { nextShop, state } from '../core/state.js';
import { events } from '../core/events.js';
import * as engine from '../core/engine.js';
import { ui } from '../ui/index.js';
import { SAIL } from './ferry-way.js';
import { arrive } from './ferry-arrival.js';
import { clamp, damp, disposeLater, lerpAngle } from './util.js';

const DECK = 0.3, C3 = (h) => new THREE.Color(h), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Seconds of the voyage: when the camera has come down, lets the ship go, when the first and the last place light up, when the mist closes and the town changes. */
export const T = { down: 2.6, wave: 4.8, lamps: 3.6, first: 4.9, last: 9.7, go: 7.8, far: 12.6, mist: 12.6, change: 14.2, skip: 2, still: 7.8 };      // (still: from here on the sun is so weak that the shadows may stand)

// ---------------------------------------------------------------- the time of day: lights, haze, sky
const mood = (o) => ({ ...o, hemi: C3(o.hemi), floor: C3(o.floor), sunC: C3(o.sunC), low: C3(o.low), mid: C3(o.mid), high: C3(o.high), glow: C3(o.glow).multiplyScalar(o.glowK ?? 1) });
export const MOOD = {
  day:    mood({ hemi: 0xffffff, floor: 0xb9a88f, hemiK: 1.4, sunC: 0xfff1dd, sunK: 2.2, low: 0x9fd8cb, mid: 0x8accd2, high: 0x5fafcf, glow: 0xfff0c8, glowK: 0.25, stars: 0, clouds: 0.9, near: 45, far: 90 }),
  gold:   mood({ hemi: 0xffdcb8, floor: 0x7a6670, hemiK: 1.15, sunC: 0xffa860, sunK: 2.1, low: 0xf6c79c, mid: 0xeeb39a, high: 0x7fa6c2, glow: 0xffc070, glowK: 0.8, stars: 0, clouds: 1, near: 70, far: 210 }),
  dusk:   mood({ hemi: 0xa9a2d8, floor: 0x46384f, hemiK: 0.86, sunC: 0xff8656, sunK: 0.75, low: 0xe09a86, mid: 0xa77fa6, high: 0x41508c, glow: 0xff8a4a, glowK: 0.9, stars: 0.25, clouds: 1, near: 75, far: 230 }),
  blue:   mood({ hemi: 0x8197e0, floor: 0x2c2a48, hemiK: 0.7, sunC: 0xff9a78, sunK: 0.22, low: 0x7d76a8, mid: 0x4c5590, high: 0x202a5c, glow: 0xd8786a, glowK: 0.55, stars: 1, clouds: 0.8, near: 70, far: 230 }),
  mist:   mood({ hemi: 0x9aa8dc, floor: 0x4a4a6c, hemiK: 0.8, sunC: 0xffc0a0, sunK: 0.15, low: 0x747bab, mid: 0x747bab, high: 0x6a72a4, glow: 0x000000, stars: 0, clouds: 0, near: 1, far: 24 }),
  dawn:   mood({ hemi: 0xffe6d2, floor: 0x8a8190, hemiK: 1.15, sunC: 0xffd2a4, sunK: 0.9, low: 0xf3d9c4, mid: 0xf3d9c4, high: 0xe9d5cc, glow: 0x000000, stars: 0, clouds: 0, near: 1, far: 24 }),
  early:  mood({ hemi: 0xfff0dc, floor: 0xa8968c, hemiK: 1.3, sunC: 0xffe2b8, sunK: 2.0, low: 0xf2dcc0, mid: 0xb9dcd6, high: 0x74bcd4, glow: 0xffe0a8, glowK: 0.5, stars: 0, clouds: 1, near: 60, far: 200 }),
};
const KEYS = ['hemi', 'floor', 'sunC', 'low', 'mid', 'high', 'glow'], NUMS = ['hemiK', 'sunK', 'stars', 'clouds', 'near', 'far'];
const now = mood({ hemi: 0, floor: 0, sunC: 0, low: 0, mid: 0, high: 0, glow: 0 });
/** a turns into b by k: the lights of the scene, the haze and the sky. */
export function light(V, a, b, k) {
  for (const n of KEYS) now[n].copy(a[n]).lerp(b[n], k); for (const n of NUMS) now[n] = a[n] + (b[n] - a[n]) * k;
  const { hemi, sun, scene } = V.lit; hemi.color.copy(now.hemi); hemi.groundColor.copy(now.floor); hemi.intensity = now.hemiK; sun.color.copy(now.sunC); sun.intensity = now.sunK;
  scene.background.copy(now.low); scene.fog.color.copy(now.low); scene.fog.near = now.near; scene.fog.far = now.far; V.sky.set(now); V.sky.dim(1, now.near * 1.4, now.far * 1.25);
}
function lightsOf() {
  const { scene, sun } = engine, hemi = scene.children.find((o) => o.isHemisphereLight) || new THREE.HemisphereLight(), was = { h: hemi.color.clone(), g: hemi.groundColor.clone(), hk: hemi.intensity, s: sun.color.clone(), sk: sun.intensity, b: scene.background?.clone?.() ?? null, f: scene.fog?.color.clone(), n: scene.fog?.near, r: scene.fog?.far };
  scene.background ||= C3(0x9fd8cb); scene.fog ||= new THREE.Fog(0x9fd8cb, 45, 90);
  return { scene, sun, hemi, back() { hemi.color.copy(was.h); hemi.groundColor.copy(was.g); hemi.intensity = was.hk; sun.color.copy(was.s); sun.intensity = was.sk; if (was.b) scene.background.copy(was.b); if (was.f) { scene.fog.color.copy(was.f); scene.fog.near = was.n; scene.fog.far = was.r; } } };
}

// ---------------------------------------------------------------- the lights of the places
const WARM = 0xffc878, AMBER = 0xffa64d, room = (w) => ({ x0: w.minX, x1: w.maxX, z0: w.minZ, z1: w.maxZ });
/** The rooms of a place, the colour of its light, how high its sign hangs. */
const PLACES = {
  garage: { r: room(LAYOUT.walls), c: WARM, sign: [0, 4.4, -11.2, 0xffb060] },
  tow: { r: room(PROPERTIES.tow.plot), c: AMBER }, wash: { r: room(PROPERTIES.wash.plot), c: 0x8fe8e0, open: true }, lounge: { r: { x0: 11.4, x1: 23.4, z0: -9.8, z1: 0.6 }, c: 0xffbe78, sign: [17.4, 3.4, -9.6, 0xffc070] },
  paint: { r: room(PAINT.walls), c: 0xe6b8ff, sign: [-30.5, 4.2, -11.2, 0xc79bff] }, vip: { r: room(VIP.walls), c: 0xffdf9c, sign: [36, 3.4, -11.2, 0xffe6a8] },
  junkyard: { r: room(PROPERTIES.junkyard.plot), c: AMBER, open: true }, diner: { r: room(PROPERTIES.diner.plot), c: 0xff9c8a, sign: [-0.5, 5.2, -30, 0xff7f8a] }, showroom: { r: { x0: 25, x1: 43, z0: -37, z1: -27.6 }, c: 0xfff0c8, sign: [34, 5, -28, 0xffd080] },
  gas: { r: { x0: -60.5, x1: -52, z0: -6, z1: 6 }, c: 0xd8fff0, sign: [-56, 5, -5, 0x9ff0c8] }, quickfit: { r: { x0: 52, x1: 60.5, z0: -6, z1: 6 }, c: 0xffd890, sign: [56, 5, -5, 0xffc860] },
};
/** What the player owns, in the order in which he bought it: the garage first. */
export function ownPlaces() { const p = state.town.props; return ['garage', ...Object.keys(p).filter((id) => p[id] > 0 && PLACES[id])]; }

// ---------------------------------------------------------------- the camera
const _p = V3(0, 0, 0), _q = V3(0, 0, 0), _r = V3(0, 0, 0), _s = V3(0, 0, 0), _d = V3(0, 0, 0), _e = V3(0, 0, 0), _m = new THREE.Matrix4(), UP = V3(0, 1, 0);
/** A place of the ship's own coordinates in the world; the camera stands on the ship without rocking with it. */
const onShip = (V, x, y, z, out) => { const g = V.ship.group, s = Math.sin(V.camYaw), c = Math.cos(V.camYaw); return out.set(g.position.x + x * c + z * s, y, g.position.z - x * s + z * c); };
/** Between two cameras: place and direction. */
export function mixCam(a, la, b, lb, k, out, look) { _d.copy(la).sub(a).normalize(); _e.copy(lb).sub(b).normalize(); _d.lerp(_e, k).normalize(); out.lerpVectors(a, b, k); look.copy(out).add(_d); }

let V = null;
export const sailing = () => V;

class Voyage {
  constructor(ctx, cargo) {
    this.t = 0; this.part = 'out'; this.cargo = cargo; this.ship = cargo.ship; this.wake = cargo.wake; this.stage = new THREE.Group(); this.stage.name = 'voyage'; this.pose = {}; this.sky = cargo.sky || M.createEvening(); this.lit = lightsOf(); this.power = this.heel = 0; this.notes = []; this.asked = false; this.shown = 0;
    engine.scene.add(this.stage); this.stage.add(this.ship.group, this.wake.root, this.sky.group); this.from = { p: V3(0, 0, 0), l: V3(0, 0, 0) }; engine.gamePose(this.from.p, this.from.l); this.fov = engine.camera.fov; this.camYaw = this.ship.group.rotation.y;
    this.reach = { ...engine.viewReach }; Object.assign(engine.viewReach, { x: Math.max(62, this.reach.x), back: Math.max(64, this.reach.back), front: Math.max(60, this.reach.front) });      // (from the sea one sees the whole town: everybody in it lives)
    this.hero = cargo.hero.who; this.hw = { path: [cargo.hero.to || [1.18, -4.5]], yaw: cargo.hero.yaw ?? Math.PI };
    this.lamps(); engine.setCameraShot((cam, centre, dt) => this.look(cam, centre, dt)); ui.film?.(true); if (typeof window !== 'undefined' && window.addEventListener) { this.touch = (e) => { if (e.type === 'keydown' && (e.repeat || e.key === 'Escape')) return; this.skip(); }; window.addEventListener('pointerdown', this.touch); window.addEventListener('keydown', this.touch); }
    for (const f of ctx.facilityList || []) f.cars.paused = true;      // (nobody new sets out for a town he is leaving: a car's first shape takes 25 ms)
    light(this, MOOD.day, MOOD.day, 0);
  }
  // ---- which light goes on when
  /** Would the camera see this place at second t? (margin: how far inside the picture) */
  sees(t, x, y, z, margin = 0.9) { this.camAt(t, _p, _q); const c = this.probe ||= new THREE.PerspectiveCamera(); c.fov = 47; c.aspect = engine.camera.aspect || 0.46; c.far = 300; c.updateProjectionMatrix(); c.position.copy(_p); c.lookAt(_q); c.updateMatrixWorld(); _r.set(x, y, z).project(c); return Math.abs(_r.x) < margin && Math.abs(_r.y) < 1 && _r.z < 1; }
  lamps() {
    const S = this.sky, { lamps, windows } = M.townLamps(engine.scene), own = ownPlaces(), slots = [], n = own.length, wait = own.slice(1), Z = TOWN.water[0].minZ + 0.4; S.clear();
    // one after the other: at every moment one that the camera sees then, the garage last and with all it has
    for (let i = 0; i < n - 1; i++) { const t = T.first + ((T.last - T.first - 0.9) * i) / Math.max(1, n - 1); let k = wait.findIndex((id) => { const r = PLACES[id].r; return this.sees(t + 0.3, (r.x0 + r.x1) / 2, 2, (r.z0 + r.z1) / 2); }); if (k < 0) k = 0; slots.push([wait.splice(k, 1)[0], t]); } slots.push(['garage', T.last]);
    slots.forEach(([id, t], i) => {
      const { r, c, sign, open } = PLACES[id], w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, big = id === 'garage' ? 1.35 : 1, m = Math.max(1, Math.round(w / 4.6));
      S.pool(cx, cz + 0.4, w * 0.6, d * 0.62, c, t, (open ? 0.45 : 0.9) * big); S.room(cx, 1.5, cz, w * 0.62, 4.6, c, t, (open ? 0.35 : 0.62) * big); for (let j = 0; j < m; j++) { const x = r.x0 + ((j + 0.5) * w) / m; S.lamp(x, open ? 2.6 : 2.3, cz - d * 0.3, 2.6 * big, c, t + j * 0.05, 0.6 * big); if (cz > -14) S.streak(x, Z, 0.75, 15 + 5 * big, c, t + j * 0.05, 0.5 * big); }
      if (sign) { S.room(sign[0], sign[1], sign[2] + 0.6, 5.4 * big, 2.6 * big, sign[3], t + 0.12, 0.7 * big); if (sign[2] > -14) S.streak(sign[0], Z, 1.6 * big, 24, sign[3], t + 0.12, 0.6 * big); } this.notes.push([t, id, i, n]);
    });
    // street lamps from the east to the west, as the view goes over them; windows here and there
    lamps.forEach(([x, y, z], i) => { if (y > 7 || z > 24) return; const t = T.lamps + (55 - x) * 0.028 + (i % 3) * 0.12; S.lamp(x, y, z, 1.5, 0xffe2a6, t, 0.85); if (z > 9) S.streak(x, Z, 0.34, 11, 0xffd890, t, 0.5); });
    windows.forEach(([x, y, z], i) => { if ((i * 7) % 5 > 2) return; S.lamp(x, y, z + 0.1, 0.95, (i % 4) ? 0xffcf80 : 0xffb35c, 5 + ((i * 37) % 50) * 0.11, 0.95); });
    // the ship's own: under the wheelhouse's roof, mast, stern (they go along: move())
    this.own = [[0, 3.14, 2.94, 0.9, 0xfff2c4, 1], [1.62, 2.42, 3.3, 0.8, 0xff5a4d, 0.9], [-1.62, 2.42, 3.3, 0.8, 0x58e07a, 0.9], [0, 1.9, 1.5, 3.4, 0xffc070, 0.55]].map(([x, y, z, r, c, k]) => ({ i: S.lamp(0, 0, 0, r, c, T.lamps - 0.4, k), at: V3(x, y, z) })); S.done();
  }
  // ---- where the camera stands at second t
  shipAt(t) { SAIL.at(Math.min(t, SAIL.time - 0.05), this.pose); return this.pose; }
  camAt(t, out, look) {
    const g = this.ship.group, keep = { x: g.position.x, z: g.position.z, y: this.camYaw }, s = this.shipAt(t); g.position.x = s.x; g.position.z = s.z; this.camYaw = s.yaw;
    const k = smooth(0, T.down, t), far = smooth(T.go, T.far + 1.4, t), rise = smooth(2.5, 8, t);
    onShip(this, 1.15 - 0.35 * rise, 4.4 + 0.5 * rise, 2.0 + 2.2 * rise, _p1); onShip(this, 0.45 - 0.35 * rise, 2.0 + 0.35 * rise, -9, _l1);
    if (k < 1) mixCam(this.from.p, this.from.l, _p1, _l1, k, _p1, _l1);
    if (far > 0) { onShip(this, 0.2, 5 + 9 * far, 4.2 + 19 * far, _p2); onShip(this, -2 * far, 2.6 - 2.5 * far, -40, _l2); mixCam(_p1, _l1, _p2, _l2, far, _p1, _l1); }
    out.copy(_p1); look.copy(_l1); g.position.x = keep.x; g.position.z = keep.z; this.camYaw = keep.y;
  }
  look(cam, centre, dt) {
    if (this.shot) { this.shot(cam, centre, dt); return; }
    this.camAt(this.t, cam.position, _q); cam.lookAt(_q); const f = this.fov + (47 - this.fov) * smooth(0, T.down, this.t) - (cam.aspect > 1 ? 10 * smooth(7.5, 12, this.t) : 0);      // (a wide picture would show where the headland ends)
    if (Math.abs(cam.fov - f) > 1e-3 || cam.far !== 300) { cam.fov = f; cam.far = 300; cam.updateProjectionMatrix(); }
    const g = this.ship.group.position, k = smooth(3, 7, this.t); centre.set(g.x + (18 - g.x) * k, 0, g.z - 4 + (6 - g.z) * k);
  }
  // ---- the ship and whoever is on it
  move(dt, table, t, way = -1) {
    const p = this.pose; table.at(t, p); const g = this.ship.group; g.position.set(p.x, 0, p.z); g.rotation.y = this.camYaw = p.yaw; g.visible = true;
    this.power += (clamp(Math.abs(p.v) / 3.2, 0, 1) - this.power) * damp(2.4, dt); this.heel += (clamp(p.turn * p.v * 0.03, -0.045, 0.045) - this.heel) * damp(1.2, dt); this.clock = (this.clock || 0) + dt;
    this.ship.update(dt, this.clock, 1, this.heel, clamp(p.v, 0, 6) * 0.003); this.wake.root.visible = true; this.wake.sail(p.line, p.s, way, this.power, 1); this.wake.update(this.clock); g.updateMatrixWorld(true); this.sky.time(this.t);
    for (const l of this.own) { _r.copy(l.at); this.ship.deck.localToWorld(_r); this.sky.move(l.i, _r.x, _r.y, _r.z); }
  }
  /** The deckhand has cast off: along the rail to the lounge, out of the picture; there he looks ahead. */
  crew(dt) {
    const h = this.cargo.hand, p = h?.group.position; if (!h) return; const w = (this.hm ||= { path: [[2.14, 0.95]], yaw: Math.PI }), q = w.path[0]; let v = 0;
    if (q && this.t > 0.5) { const dz = q[1] - p.z, dx = q[0] - p.x, d = Math.hypot(dx, dz), s = 1.7 * dt; if (d <= s) w.path.shift(); else { p.x += (dx / d) * s; p.z += (dz / d) * s; } v = 0.65; } w.yaw = lerpAngle(w.yaw, this.t > 0.5 ? 0 : Math.PI, damp(5, dt)); h.group.rotation.y = w.yaw; h.update(dt, v);
  }
  /** On the deck: along a way of its own coordinates, then he looks where he should. */
  walk(dt, to = Math.PI, pace = 1.7) {
    const p = this.hero.group.position, w = this.hw, q = w.path[0]; let v = 0; if (q) { const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), s = pace * dt; w.yaw = lerpAngle(w.yaw, Math.atan2(dx, dz), damp(9, dt)); if (d <= s) { p.x = q[0]; p.z = q[1]; w.path.shift(); } else { p.x += (dx / d) * s; p.z += (dz / d) * s; v = 0.65; } } else w.yaw = lerpAngle(w.yaw, to, damp(4, dt));
    p.y = DECK; this.hero.group.rotation.set(0, w.yaw, 0); this.hero.update(dt, v); return !q;
  }
  update(ctx, dt) {
    this.t += dt; const { t, cargo } = this; const me = ctx.player; if (!this.then && me.mode !== 'aboard') { me.mode = 'aboard'; me.group.visible = false; } if (this.then) { this.then.update(ctx, dt); return; }
    this.move(dt, SAIL, t); const there = this.walk(dt); if (there && !this.waved) { this.waved = true; this.hero.setWaving(true); } if (this.waved && !this.rest && t > T.wave) { this.rest = true; this.hero.setWaving(false); }
    cargo.truck?.update?.(dt, 0); cargo.classic?.update?.(dt, 0); cargo.cat?.update?.(dt, 0); this.crew(dt); for (const f of cargo.folk || []) f.update?.(dt, this.ship.group.position);
    while (this.notes[this.shown] && t >= this.notes[this.shown][0]) { const [, , i, n] = this.notes[this.shown++]; ui.sfx(i === n - 1 ? 'sail-home' : 'sail-light', { n: Math.round((i * 9) / Math.max(1, n - 1)), haptic: true }); if (i === n - 1) { this.hero.play?.('goodbye'); } }
    if (t < 3) light(this, MOOD.day, MOOD.gold, smooth(0.2, 3, t)); else if (t < 6) light(this, MOOD.gold, MOOD.dusk, smooth(3, 6, t)); else if (t < 10) light(this, MOOD.dusk, MOOD.blue, smooth(6, 9.8, t)); else light(this, MOOD.blue, MOOD.mist, smooth(T.mist - 0.7, T.change - 0.1, t));
    engine.setFarView?.({ small: 0.016 * smooth(4, 7, t), still: t > T.still }); if (t > T.still && !this.noon) this.noon = this.leaveShadows(ctx); else if (this.noon?.length && t > T.still + 0.1) { for (const o of this.noon) o.castShadow = true; this.noon.length = 0; }
    if (t > T.skip && !this.asked) { this.asked = true; ui.film?.(true, 'skip'); }
    if (t > T.mist && !this.named) { this.named = true; this.name(); }
    if (t >= T.change) this.change();
  }
  /** Whoever drives just now leaves no shadow on the street when the shadows stand still. */
  leaveShadows(ctx) { const out = []; for (const c of ctx.traffic?.cars || []) if (!c.gone && c.speed > 0.1) c.group.traverse((o) => { if (o.castShadow) { o.castShadow = false; out.push(o); } }); return out; }
  /** The next town's name, over the mist. */
  name() { ui.sailTitle?.({ name: SHOP_NAMES[(state.shopLevel + 1) % SHOP_NAMES.length], mult: `Everything pays x${ECONOMY.shopMultiplier}` }); }
  /** One night at sea: the next town. Saved in the same moment. */
  change() {
    if (this.then) return; engine.setFarView?.(); this.sky.clear(); const { cargo } = this; cargo.folk = []; this.hero.setWaving(false); this.then = arrive(this); nextShop();
  }
  skip() { if (this.t < T.skip && !this.then) return; if (this.then) { this.then.skip(); return; } if (this.t < T.change - 0.4) { this.t = T.change - 0.4; this.shown = this.notes.length; if (!this.named) { this.named = true; this.name(); } } }
  /** All of it away, everything as it was; the game's own camera. */
  end() {
    if (V !== this) return; V = null; this.then?.end(); this.lit.back(); Object.assign(engine.viewReach, this.reach); engine.setFarView?.(); engine.setCameraShot(null); this.sky.dispose(); disposeLater(this.stage); this.ship.group.removeFromParent(); this.wake.root.removeFromParent(); this.stage.removeFromParent(); if (this.touch) { window.removeEventListener('pointerdown', this.touch); window.removeEventListener('keydown', this.touch); }
    ui.film?.(false); events.emit('ferry:arrived', { level: state.shopLevel });
  }
}
const _p1 = V3(0, 0, 0), _l1 = V3(0, 0, 0), _p2 = V3(0, 0, 0), _l2 = V3(0, 0, 0);

export function setSail(ctx, cargo) { if (V) return V; V = new Voyage(ctx, cargo); return V; }
void events; void _s; void _m; void UP;
