// What a car with a mystery fault shows at its check spots, and the beacon of a service car. Everything here moves with
// the car (added to its group: the nose is +z) and is made when first needed.
//   const sy = createSymptoms(model); sy.show('tick' | ... | null, spot); sy.update(dt)      names and spots: SPECIALS.mystery
//   sy.beat = fn(name)      called on every tick, knock, click ... so the game can play its sound in time
import * as THREE from 'three';
import { TONE } from '../world/color.js';
import { leakDrop } from '../leak.js';

const TAU = Math.PI * 2;
const flatMat = (color, o = {}) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...o });
const shared = {};
const once = (k, f) => (shared[k] ||= f());

/** n soft puffs in one draw call, each with its own colour. */
class Puffs {
  constructor(n, color) {
    const geo = once('puff', () => new THREE.IcosahedronGeometry(1, 1)), mat = once('puffMat', () => new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.88 }));
    const m = this.mesh = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const c = new THREE.Color(color); for (let i = 0; i < n; i++) m.setColorAt(i, c);
    this.p = Array.from({ length: n }, () => ({ age: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 }));
    this.next = 0; this.hide();
  }
  emit(x, y, z, vx, vy, vz, s, life) { const q = this.p[this.next]; this.next = (this.next + 1) % this.p.length; Object.assign(q, { age: 0, life, x, y, z, vx, vy, vz, s }); this.mesh.visible = true; }
  hide() { for (const q of this.p) q.age = 9; this.update(0); }
  update(dt) {
    let live = false;
    this.p.forEach((q, i) => {
      q.age += dt; const k = q.age / q.life;
      if (k < 1) { live = true; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= 1 - dt * 1.4; q.vz *= 1 - dt * 1.4; }
      const s = k < 1 ? Math.max(1e-4, q.s * (0.35 + 0.65 * Math.sqrt(k)) * (k > 0.65 ? (1 - k) / 0.35 : 1)) : 1e-4;
      this.mesh.setMatrixAt(i, _m.compose(_p.set(q.x, q.y, q.z), _q.identity(), _s.setScalar(s)));
    });
    this.mesh.visible = live; this.mesh.instanceMatrix.needsUpdate = true;
    return live;
  }
}
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

const arcGeo = (dark) => once('arc' + dark, () => new THREE.RingGeometry(dark ? 0.72 : 0.81, dark ? 1.1 : 1.01, 14, 1, dark ? -0.68 : -0.6, dark ? 1.36 : 1.2));
const burstGeo = () => once('burst', () => { const s = new THREE.Shape(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, r = i % 2 ? 0.5 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); });
const glowTex = () => once('glow', () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient?.(32, 32, 2, 32, 32, 31); if (r?.addColorStop) { r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  return new THREE.CanvasTexture(c);
});

export function createSymptoms(model) {
  const g = model.group, D = model.dims || {}, HL = (D.length || 2.7) / 2, HW = (D.width || 1.3) / 2;
  const root = new THREE.Group(); g.add(root);
  let name = null, spot = null, t = 0, beatN = -1, wheel = null, wheelY = 0, wheelX = 0;
  const made = {};
  const get = (k, f) => { if (!made[k]) { made[k] = f(); root.add(made[k].mesh || made[k]); } return made[k]; };
  /** The rear wheel on the side the player looks at (screen left; the car faces away from the camera). */
  function findWheel() {
    if (wheel) return wheel;
    let best = 1e9;
    g.traverse((o) => {
      if (o === g || o.isMesh || !o.children.length) return;
      const p = o.position, d = Math.abs(p.x - 0.6) + Math.abs(p.z - (D.axR ?? -0.86)) + Math.abs(p.y - (D.wheelR ?? 0.28));
      if (d < 0.25 && d < best) { best = d; wheel = o; wheelY = p.y; wheelX = p.x; }
    });
    return wheel;
  }
  const billboard = (geo, color, n) => { const a = new THREE.Group(); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, flatMat(color, { depthTest: false, transparent: true })); m.renderOrder = 8; a.add(m); } a.rotation.x = Math.PI / 2; return a; };
  const beat = (n) => { if (n === beatN) return false; beatN = n; api.beat?.(name, n); return true; };

  function hideAll() {
    for (const k in made) if (!(made[k] instanceof Puffs)) made[k].visible = false;
    if (wheel) { wheel.rotation.x = 0; wheel.rotation.z = 0; wheel.position.x = wheelX; wheel.scale.set(1, 1, 1); }
    g.rotation.x = g.rotation.z = 0;
  }
  const RUN = {
    // quick, light and even: small arcs jump off the bonnet
    tick(dt) {
      const a = get('tick', () => { const q = billboard(arcGeo(true), 0x22384a, 4), top = billboard(arcGeo(false), TONE.mustard, 4); for (const m of [...top.children]) { m.renderOrder = 9; q.add(m); } return q; });
      const r = 5.2, u = t * r, k = u % 1; a.visible = true;
      beat(Math.floor(u));
      a.position.set(0, 1.55, HL - 0.5);
      a.children.forEach((m, j) => { const i = j % 4, s = i % 2 ? 1 : -1, big = i < 2 ? 0.36 : 0.62; m.scale.setScalar(big * (0.85 + 0.25 * k)); m.rotation.z = s > 0 ? 0 : Math.PI; m.material.opacity = (1 - k) * (i < 2 ? 1 : 0.75); });
    },
    // slow, heavy and uneven: the whole nose jumps
    knock(dt) {
      const a = get('knock', () => { const q = billboard(burstGeo(), TONE.coral, 2); q.children[1].material.color.setHex(TONE.cream); q.children[1].renderOrder = 9; return q; });
      const u = t % 1.15, k = u < 0.42 ? u / 0.42 : u < 0.72 ? (u - 0.42) / 0.3 : 1; a.visible = k < 1;
      beat(Math.floor(t / 1.15) * 2 + (u >= 0.42 ? 1 : 0));
      const hit = Math.max(0, 1 - k * 1.6);
      a.position.set(0, 1.6, HL - 0.5); a.children[0].scale.setScalar(0.42 + 0.36 * k); a.children[1].scale.setScalar(0.22 + 0.16 * k);
      for (const m of a.children) { m.material.opacity = 1 - k * k; m.rotation.z = beatN * 0.7; }
      g.rotation.x = -0.055 * hit * Math.cos(k * 20); g.rotation.z = 0.05 * hit * Math.sin(k * 26 + 0.8);
    },
    // click, click, nothing: the lamps glow up weakly twice and die
    click(dt) {
      const a = get('click', () => { const q = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.7), flatMat(0xffc02e, { map: glowTex(), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(s * HW * 0.78, 0.6, HL + 0.62); m.renderOrder = 7; q.add(m); } return q; });
      const u = t % 2.6, k = u < 0.5 ? u / 0.5 : u < 1.0 ? (u - 0.5) / 0.5 : 1; a.visible = k < 1;
      if (u < 1) beat(Math.floor(t / 2.6) * 2 + (u >= 0.5 ? 1 : 0));
      for (const m of a.children) m.material.opacity = Math.min(1, k * 8) * (1 - k * k);
      g.rotation.x = k < 0.2 ? -0.012 : 0;
    },
    // the car is let down until the wheel just clears the floor (lifts.js dip) and the wheel is spun by hand: this one runs out of
    // true on its hub and loses air
    wobble(dt) {
      const w = findWheel(), p = get('air', () => new Puffs(16, 0xffffff));
      if (w) { w.rotation.x = -t * 6; w.rotation.z = 0.42 * Math.sin(t * 8); w.position.x = wheelX + 0.2 + 0.05 * Math.sin(t * 8); w.scale.set(1.12, 1.12, 1.12); }
      g.rotation.z = 0.014 * Math.sin(t * 16);
      if (beat(Math.floor(t * 9))) p.emit((w ? wheelX : 0.6) + 0.2, wheelY + 0.1, (D.axR ?? -0.86) + 0.15, 0.55 + Math.random() * 0.4, 1.0 + Math.random() * 0.5, 0.9 + Math.random() * 0.5, 0.17, 0.55);
    },
    // set down on its wheels the car sinks on the corner of the soft tyre, which bulges
    sag(dt) {
      const w = findWheel(), k = Math.min(1, Math.max(0, t - 0.35) / 0.7), e = k * k * (3 - 2 * k) * (1 + 0.12 * Math.sin(t * 2.2)), p = get('air', () => new Puffs(16, 0xffffff));
      g.rotation.z = -0.1 * e; g.rotation.x = -0.035 * e;
      if (w) w.scale.set(1 + 0.5 * e, 1 - 0.22 * e, 1 + 0.12 * e);
      if (beat(Math.floor(t * 5)) && k > 0.2) p.emit(wheelX + 0.2, 0.12, (D.axR ?? -0.86) - 0.2, 0.5 + Math.random() * 0.4, 0.25, -0.5, 0.12, 0.5);
    },
    blueSmoke(dt) { smoke(dt, 'blue', 0x7fb4ea, 18, 0.2, 6, 0.55); },
    blackSmoke(dt) { smoke(dt, 'black', 0x2c3138, 24, 0.36, 1.6, 1); },
    // the tail lamps stutter
    flicker(dt) {
      const a = get('flicker', () => { const q = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.5), flatMat(0xff3b28, { map: glowTex(), transparent: true, depthWrite: false, depthTest: false })); m.position.set(s * HW * 0.72, 0.62, -HL - 0.04); m.rotation.y = Math.PI; m.rotation.x = 0.5; m.renderOrder = 7; q.add(m); } return q; });
      const n = Math.floor(t * 9), on = [1, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0][n % 16]; a.visible = !!on; beat(n);
      for (const m of a.children) m.material.opacity = 0.95;
    },
    // dark oil: it runs back along the underside and drips off its rear edge, on the side of the check spot; a puddle grows (leak.js)
    drips(dt) {
      if (!beat(Math.floor(t * 2.6))) return;
      g.localToWorld(_p.set(-0.42 + (Math.random() - 0.5) * 0.12, 0.16, -HL + 0.42)); leakDrop(g.parent, _p.x, _p.y, _p.z, model);
    },
    // a sound wheel spins true, everything else simply stays quiet
    fine() { beat(0); const w = spot === 'wheel' && findWheel(); if (w) { w.rotation.x = -t * 6; w.position.x = wheelX + 0.2; w.scale.set(1.12, 1.12, 1.12); } },
  };
  // from the exhaust: thin and steady (oil burning) or in heavy puffs (rich engine)
  function smoke(dt, key, color, n, size, rate, heavy) {
    const p = get(key, () => new Puffs(n, color)), u = Math.floor(t * rate);
    if (!beat(u)) return;
    for (let i = 0; i < (heavy === 1 ? 4 : 1); i++) p.emit(-HW * 0.55 + (Math.random() - 0.5) * 0.08, 0.3, -HL - 0.05, (-0.15 - Math.random() * 0.55), 0.85 + Math.random() * 0.4, -0.55 - Math.random() * 0.5 * heavy, size * (0.8 + Math.random() * 0.4), heavy === 1 ? 1.5 : 1.9);
  }
  const api = {
    beat: null,
    get name() { return name; },
    get spot() { return spot; },
    show(n, at = null) { if (n === name && at === spot) return; hideAll(); name = n; spot = at; t = 0; beatN = -1; },
    update(dt) {
      t += dt;
      if (name) RUN[name]?.(dt);
      for (const k of ['air', 'blue', 'black']) if (made[k]?.mesh.visible) made[k].update(dt);
    },
    dispose() { hideAll(); root.removeFromParent(); for (const k in made) if (made[k] instanceof Puffs) made[k].mesh.dispose(); },
  };
  return api;
}

const ROOF = { van: [1.52, -0.05], pickup: [1.5, 0.12], sedan: [1.21, -0.25], sports: [1.03, -0.3], compact: [1.33, -0.4] };
const BEACON = { ambulance: [0xff4a3c, 0x4aa8ff], chief: [0xff4a3c, 0xffb02e], police: [0x3f8cff, 0xff4a3c] };
/**
 * A light bar for a car whose model brings none of its own (model.setBeacon). set(on), update(dt). Two domes, lit in turn,
 * with a soft glow round the one that is on, so it also reads from the high camera.
 */
export function createBeacon(service, type) {
  const [y, z] = ROOF[type] || ROOF.sedan, cols = BEACON[service] || BEACON.chief, group = new THREE.Group();
  const bar = new THREE.Mesh(once('bar', () => new THREE.BoxGeometry(0.8, 0.07, 0.2)), once('barMat', () => new THREE.MeshLambertMaterial({ color: 0x26323c })));
  bar.position.y = 0.035; bar.castShadow = true; group.add(bar);
  const dome = once('dome', () => new THREE.CapsuleGeometry(0.085, 0.13, 3, 8).rotateZ(Math.PI / 2));
  const lamps = cols.map((c, i) => {
    const m = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ color: c })), s = i ? 1 : -1; m.position.set(s * 0.22, 0.12, 0); group.add(m);
    const h = new THREE.Mesh(once('halo', () => new THREE.PlaneGeometry(1.5, 1.5)), flatMat(c, { map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.rotation.x = -Math.PI / 2; h.position.set(s * 0.3, 0.24, 0); h.renderOrder = 6; group.add(h);
    return { m, h, c: new THREE.Color(c), dark: new THREE.Color(c).multiplyScalar(0.35) };
  });
  group.position.set(0, y, z);
  let on = false, t = 0;
  const show = (i, lit) => { const l = lamps[i]; l.m.material.color.copy(lit ? l.c : l.dark); l.h.visible = lit; };
  show(0, false); show(1, false);
  return {
    group, color: '#' + cols[0].toString(16).padStart(6, '0'),
    set(v) { on = !!v; if (!on) { show(0, false); show(1, false); } },
    update(dt) { if (!on) return; t += dt; const u = (t * 2.2) % 1, blink = (u * 6) % 1 < 0.6; show(0, u < 0.5 && blink); show(1, u >= 0.5 && blink); },
  };
}
