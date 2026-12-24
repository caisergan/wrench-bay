// People preview. Everything is in the URL, so a link shows the same view again:
//   set=main|staff|customers|vips|peds   who stands in the row (n = how many, from = first index)
//   id=player                            only this one of the set
//   act=<activity>|sit|carry|walk|suit, more than one with a comma; play=<one-shot> repeats it; v=<m/s> walks on a moving floor
//   cam=front|side|back|top|threequarter|game, zoom=<k>, yaw=<deg>, t=<speed of time>, bare=1 hides the text
//   strip=<activity or one-shot>         12 moments of one movement side by side (n=12, from=0 s, len= seconds, h= height,
//                                        dir=yaw for pointing, per= columns, walk=1.4, seat=1, hold=1 with a stack);
//   strip=a,b,c                          a row for each of them, one view
//   strip=tyre&car=sedan&y=0.9           the job at a real car, y = how high it is lifted (wheel=FL, side=L)
//   strip=enter|exit                     the same for getting into a car (type=sedan, side=L|R, who=player)
//   old=1                                the old game's people (needs the baseline server on 5209)
import * as THREE from 'three';
import * as PR from './props.js';
import * as FX from './fx.js';

const q = new URLSearchParams(location.search);
const OLD = 'http://127.0.0.1:5209/src/models/characters.js';
const H = q.get('old') === '1' ? await import(/* @vite-ignore */ OLD) : await import('./characters.js');
if (q.get('bare')) document.body.className = 'bare';
const cam = q.get('cam') || 'threequarter';
const canvas = document.getElementById('pv');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.localClippingEnabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd8cb);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a88f, 1.4));
const sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const camera = new THREE.PerspectiveCamera(cam === 'game' ? 44 : 24, 1, 0.3, 140);

// floor: 0.5 m grid that can roll under a walker
const floorC = document.createElement('canvas'); floorC.width = floorC.height = 128;
{ const c = floorC.getContext('2d'); c.fillStyle = '#d9e0e3'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#c9d3d8'; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); }
const tex = new THREE.CanvasTexture(floorC); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(40, 40); tex.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshLambertMaterial({ map: tex }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const NAMED = {
  player: () => H.playerLook(), gold: () => H.playerLook({ goldCap: true }), mech0: () => H.mechanicLook(0), mech1: () => H.mechanicLook(1), mech2: () => H.mechanicLook(2),
  valet: () => H.valetLook(), cust0: () => cust(0), cust1: () => cust(1), cust2: () => cust(2), cust3: () => cust(3),
  paint0: () => H.painterLook(0), paint1: () => H.painterLook(1), paint2: () => H.painterLook(2), paint3: () => H.painterLook(3), suit: () => H.paintSuitLook(H.playerLook()), prep: () => H.prepTechLook(),
  host: () => H.hostLook(), master: () => H.masterTechLook(), detail: () => H.detailerLook(), barista: () => H.baristaLook(),
  mgr0: () => H.managerLook('garage'), mgr1: () => H.managerLook('paint'), mgr2: () => H.managerLook('vip'), buyer: () => H.buyerLook(), tow: () => H.towDriverLook(),
};
// random looks, repeatable: a seeded Math.random while they are drawn
function seeded(i, fn) { const o = Math.random; let s = (i + 1) * 48271 % 2147483647; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; Math.random(); try { return fn(); } finally { Math.random = o; } }
const cust = (i) => seeded(i * 7 + 3, () => H.randomCustomerLook());
const SETS = {
  main: ['player', 'mech0', 'mech1', 'mech2', 'valet', 'cust0', 'cust1', 'cust2', 'cust3'],
  staff: ['gold', 'paint0', 'paint2', 'suit', 'prep', 'host', 'master', 'detail', 'barista', 'mgr0', 'mgr1', 'mgr2', 'buyer', 'tow'],
};
const n = +(q.get('n') || 10), from = +(q.get('from') || 0);
const set = q.get('set') || 'main', id = q.get('id');
let looks;
if (id && NAMED[id]) looks = Array.from({ length: +(q.get('n') || 1) }, () => NAMED[id]());
else if (set === 'customers') looks = Array.from({ length: n }, (_, i) => cust(from + i));
else if (set === 'vips') looks = Array.from({ length: n }, (_, i) => seeded((from + i) * 5 + 1, () => H.vipCustomerLook()));
else if (set === 'peds') looks = Array.from({ length: n }, (_, i) => H.pedestrianLook(from + i));
else looks = SETS[set].map((k) => NAMED[k]());

const acts = (q.get('act') || '').split(',').filter(Boolean), play = q.get('play'), v = +(q.get('v') || 0), yaw = +(q.get('yaw') || 0) * Math.PI / 180;
const CARS = /^(enter|exit)$/.test(q.get('strip') || '');
const WCAR = !!q.get('car');
const per = +(q.get('per') || (q.get('strip') ? (CARS ? 4 : 6) : 0) || (q.get('strip') ? +(q.get('n') || 12) : looks.length)), gap = +(q.get('gap') || (CARS || WCAR ? 4 : 0.95)), rowGap = +(q.get('row') || (CARS || WCAR ? 4 : 1.9));
const STRIP = q.get('strip'), MOVES = (STRIP || '').split(','), NS = +(q.get('n') || 12);
if (STRIP) { const n = NS * MOVES.length; looks = Array.from({ length: n }, () => (NAMED[q.get('who') || (/enter|exit/.test(STRIP) ? 'player' : 'mech0')])()); }
const people = STRIP ? [] : looks.map((l, i) => {
  const c = H.createCharacter(l, { outfits: acts.includes('suit') });
  const r = Math.floor(i / per), k = i % per, w = Math.min(per, looks.length - r * per);
  c.group.position.set((k - (w - 1) / 2) * gap, 0, (r - (Math.ceil(looks.length / per) - 1) / 2) * rowGap);
  c.group.rotation.y = yaw;
  scene.add(c.group);
  for (const a of acts) {
    if (a === 'sit') c.setSitting(true);
    else if (a === 'carry') { c.setCarrying(true); const ids = ['tire', 'oil', 'battery', 'engine']; for (let j = 0; j < +(q.get('parts') || 3); j++) { const p = PR.createPart(ids[(i + j) % 4]); p.position.y = j * PR.PART_H; c.carryAnchor.add(p); } }
    else if (a === 'work') c.setWorking(true);
    else if (a === 'spray') { c.setSpraying(true); c.setSprayColor(0xe5484d); }
    else if (a === 'polish') c.setPolishing(true);
    else if (a === 'wave') c.setWaving(true);
    else if (a === 'eat') c.setEating(true);
    else if (a === 'suit') c.setSuit(true, H.paintSuitLook(l));
    else if (a !== 'walk') c.setActivity?.(a);
  }
  if (q.get('mood')) c.setMood?.(q.get('mood'));
  return c;
});
// ?oldphone=1: the phone as rescue-scene.js / dispatcher.js hang it on the old rig's arm
if (q.get('oldphone')) { const { createPhone } = await import('./props-rescue.js'); for (const c of people) { const o = { arm: c.sprayTip.parent, phone: createPhone(), k: 0 }; o.phone.position.set(0, -0.47, 0.06); o.arm.add(o.phone); const u = c.update; c.update = (dt, a, b) => { u(dt, a, b); o.k += (1 - o.k) * Math.min(1, dt * 7); o.phone.visible = o.k > 0.45; o.arm.rotation.x += (-1.15 - o.arm.rotation.x) * o.k; o.arm.rotation.z += (-0.32 - o.arm.rotation.z) * o.k; }; } }
if (acts.includes('sit')) for (const c of people) {        // the lounge sofa's cushion: top 0.44, front edge 0.38 m ahead of the seat point
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.44, 0.6), new THREE.MeshLambertMaterial({ color: 0x3f7d86 }));
  const g = new THREE.Group(); s.position.set(0, 0.22, 0.08); s.castShadow = s.receiveShadow = true; g.add(s);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.14), s.material); b.position.set(0, 0.45, -0.3); b.castShadow = true; g.add(b);
  g.position.copy(c.group.position); g.rotation.y = yaw; scene.add(g);
}

if (STRIP) {
  const all = looks.length, len = +(q.get('len') || 0), t0 = +(q.get('from') || 0), side = q.get('side') || 'L', at = q.get('dir') ? +q.get('dir') : undefined;
  const { createCar } = await import('./cars.js'), await0 = await import('./vehicles.js');
  looks.forEach((l, j) => {
    seeded(4, () => {
      const n = NS, i = j % n, STRIP = MOVES[Math.floor(j / n)];
      const c = H.createCharacter(l), r = Math.floor(j / per), k = j % per, w = Math.min(per, all - r * per), g = c.group;
      const X = (k - (w - 1) / 2) * gap, Z = (r - (Math.ceil(all / per) - 1) / 2) * rowGap;
      scene.add(g); people.push(c); c.home = new THREE.Vector3(X, 0, Z);
      let dur = 3; const run = (s, f) => { for (let a = 0; a < s - 1e-6; a += 1 / 60) { c.update(1 / 60, +(q.get('walk') || 0) / 2.4, +(q.get('walk') || 0) || undefined); f?.(1 / 60); } };
      if (CARS) {
        const TRUCK = q.get('type') === 'truck', car = TRUCK ? (await0.createTowTruck(1)) : createCar({ type: q.get('type') || 'sedan', color: 0x3b82c4 }), face = +(q.get('yaw') || (side === 'L' ? -90 : 90)) * Math.PI / 180;
        car.group.position.set(X, +(q.get('y') || 0), Z); car.group.rotation.y = face; scene.add(car.group); car.update(0, 0);
        // today's tow truck has no doors yet: door and seat by hand
        const spots = TRUCK ? { doorSpot: (sd, o) => car.group.localToWorld(o.set((sd === 'R' ? -1 : 1) * 1.3, 0, 0.5)), seatSpot: (o) => car.group.localToWorld(o.set(0.36, 0.98, 0.5)) } : undefined;
        if (TRUCK) car.dims = { ...car.dims, width: 1.56 };
        const d = (spots || car).doorSpot(side, new THREE.Vector3()), away = d.clone().sub(car.group.position).setY(0).normalize();
        if (STRIP === 'enter') { g.position.copy(d).addScaledVector(away, +(q.get('far') || 0)); g.rotation.y = Math.atan2(-away.x, -away.z); run(0.5); dur = c.enterCar(car, { side, spots, time: +q.get('time') || undefined, hide: false }); }
        else { car.setDriver?.(0xf26b5b); run(0.2); dur = c.exitCar(car, { side, spots, time: +q.get('time') || undefined }); }
        run(t0 + (len || dur) * i / (n - 1), (dt) => car.update(dt, 0));
        return;
      }
      g.position.set(X, 0, Z); g.rotation.y = yaw;
      let spot = null;
      if (q.get('car')) {
        const car = createCar({ type: q.get('car'), color: 0x3b82c4, problems: /battery/.test(STRIP) ? ['battery'] : [] }), y = +(q.get('y') || 0); car.group.rotation.y = yaw; car.group.position.y = y;
        spot = H.workSpot(car, STRIP, { side: q.get('side') || undefined, wheel: q.get('wheel') || 'FL' });       // the person stays in the middle of the picture, the car comes to it
        car.group.position.set(X - spot.x, y, Z - spot.z); g.rotation.y = spot.yaw; scene.add(car.group); c.car = car.group; if (/battery/.test(STRIP)) for (let a = 0; a < 90; a++) car.update(1 / 60, 0); else car.update(0, 0);
      }
      if (q.get('mood')) c.setMood(q.get('mood'));
      if (q.get('seat')) { c.setSitting(true, { now: true }); const s = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.44, 0.6), new THREE.MeshLambertMaterial({ color: 0x3f7d86 })), h = new THREE.Group(); s.position.set(0, 0.22, 0.08); s.receiveShadow = true; h.add(s); h.position.copy(g.position); h.rotation.y = yaw; scene.add(h); }
      if (q.get('hold')) { c.setCarrying(true, { heavy: +(q.get('heavy') || 0) }); for (let j = 0; j < +q.get('hold'); j++) { const p = PR.createPart(['tire', 'oil', 'battery', 'engine'][j % 4]); p.position.y = j * PR.PART_H; c.carryAnchor.add(p); } }
      run(0.6);
      const o = { height: q.get('h') ? +q.get('h') : spot?.height, yaw: at, up: !!q.get('up'), side: q.get('side') || undefined, prop: q.get('prop') || undefined };
      if (STRIP === 'sit' || STRIP === 'stand') {                  // the seat is 0.45 m behind the place it stands on; the group is moved as the game does it
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.44, 0.6), new THREE.MeshLambertMaterial({ color: 0x3f7d86 })), h = new THREE.Group(); s.position.set(0, 0.22, 0.08 - 0.45); s.castShadow = s.receiveShadow = true; h.add(s); h.position.copy(g.position); h.rotation.y = yaw; scene.add(h);
        const x0 = g.position.x, z0 = g.position.z, back = (k) => g.position.set(x0 - Math.sin(yaw) * 0.45 * k, 0, z0 - Math.cos(yaw) * 0.45 * k);
        let m = 0; if (STRIP === 'stand') { c.setSitting(true); run(1.2, () => { m = Math.min(1, m + 1 / 30); back(m); }); }
        c.setSitting(STRIP === 'sit'); m = 0; dur = 0.75; run(dur * i / (n - 1), (dt) => { m = Math.min(1, m + dt / 0.55); const e = m * m * (3 - 2 * m); back(STRIP === 'sit' ? e : 1 - e); });
        return;
      }
      if (H.createCharacter.ACTIVITIES.includes(STRIP)) { c.setActivity(STRIP, o); dur = len || 3; } else if (STRIP !== 'idle') { dur = c.play(STRIP, o) + 0.15; } else dur = len || 3;
      run(t0 + dur * i / (n - 1));
    });
  });
}
const zoom = +(q.get('zoom') || 1), W = Math.min(per, looks.length) * gap, rows = Math.ceil(looks.length / per);
const cx = +(q.get('cx') || 0), cy = +(q.get('cy') || 0.78), cz = +(q.get('cz') || 0);
function frameCam() {
  const w = cam === 'game' && !q.get('wide') ? Math.min(innerWidth, Math.round(innerHeight * 430 / 932)) : innerWidth, asp = w / innerHeight;
  renderer.setSize(w, innerHeight); camera.aspect = asp;
  if (cam === 'game') { camera.fov = asp < 0.5 ? 47 : 44; camera.position.set(cx, 29, cz + 17.3); camera.lookAt(cx, 0, cz - 1.2); camera.zoom = zoom; }
  else {
    const need = Math.max((W + 0.3) / asp, 1.9 + (rows - 1) * rowGap * 0.6), d = need / 2 / Math.tan(camera.fov * Math.PI / 360) / zoom;
    const dir = { front: [0, 0.06, 1], side: [1, 0.05, 0], left: [1, 0.05, 0], right: [-1, 0.05, 0], back: [0, 0.12, -1], top: [0, 1, 0.12], threequarter: [0.42, 0.42, 1], high: [0.0, 1.35, 1] }[cam] || [0, 0.1, 1];
    const l = Math.hypot(...dir); camera.position.set(cx + dir[0] / l * d, cy + dir[1] / l * d, cz + dir[2] / l * d); camera.lookAt(cx, cy, cz);
  }
  camera.updateProjectionMatrix();
  const R = cam === 'game' ? 20 : Math.max(2.5, W * 0.7);
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 60 }); sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(cx - 8, 18, cz + 10); sun.target.position.set(cx, 0, cz);
}
addEventListener('resize', frameCam); frameCam();

const tip = new THREE.Vector3(), dir = new THREE.Vector3(), quat = new THREE.Quaternion();
let rate = +(q.get('t') ?? (STRIP ? 0 : 1)), playT = 0, mist = 0, roll = 0, last = performance.now(), upd = 0;
function step(dt) {
  const t0 = performance.now();
  for (const c of people) c.update(dt, v ? Math.min(1.2, v / (c.look.role === 'player' ? 4.8 : 2.4)) : 0, v || undefined);
  upd += (performance.now() - t0 - upd) * 0.05;
  if (v) { roll += v * dt; tex.offset.set(-Math.sin(yaw) * roll, Math.cos(yaw) * roll); }
  if (play) { playT -= dt; if (playT <= 0) { let s = 1; for (const c of people) s = (c.play ? c.play(play) : (c.cheer(), 0.75)) || 1; playT = s + 0.7; } }
  if (acts.includes('spray')) { mist += dt; if (mist > 0.08) { mist = 0; for (const c of people) { c.sprayTip.getWorldPosition(tip); c.sprayTip.getWorldQuaternion(quat); FX.mist(scene, tip, 0xe5484d, dir.set(0, 0, 1).applyQuaternion(quat)); } } }
  FX.updateFx(dt);
}
// strips are drawn as a sheet: one column a moment, one row a view (views=front,side,back,high,top), each cell framed on its own person
const VIEW = { wide: [1.0, 0.7, 0.55], below: [0.8, -0.12, 0.9], front: [0, 0.12, 1], side: [1, 0.12, 0.12], right: [-1, 0.12, 0.12], back: [0, 0.2, -1], high: [0.0, 1.55, 1], top: [0, 1, 0.02], quarter: [0.75, 0.55, 1], quarterR: [-0.75, 0.55, 1] };
function sheet() {
  const views = (q.get('views') || (CARS ? 'front' : MOVES.length > 1 ? 'quarter' : 'front,side,back,high')).split(','), n = people.length, cols = MOVES.length > 1 ? NS : views.length > 1 ? n : per, rows2 = MOVES.length > 1 ? MOVES.length : views.length > 1 ? views.length : Math.ceil(n / per);
  const w = +(q.get('cw') || (CARS ? 300 : 118)), h = +(q.get('ch') || (CARS ? 230 : 178)), half = +(q.get('half') || (CARS ? 1.05 : 0.86)) / zoom, cam2 = new THREE.OrthographicCamera(-half * w / h, half * w / h, half, -half, 0.1, 60);
  renderer.setPixelRatio(1); renderer.setSize(w * cols, h * rows2); renderer.setScissorTest(true);
  const groups = scene.children.filter((o) => o.isGroup), of = people.map((c) => groups.filter((g) => (g === c.group || g === c.car ? true : !people.some((d) => d.group === g) && !people.some((d) => d.car === g) && g.position.distanceTo(c.home) < 0.6)));
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 40 }); sun.shadow.camera.updateProjectionMatrix();
  for (let j = 0; j < (views.length > 1 ? views.length : 1); j++) for (let i = 0; i < n; i++) {
    const d = VIEW[views[j]], l = Math.hypot(...d), H0 = people[i].home, y = +(q.get('cy') || (CARS ? 0.62 : 0.74)), cx2 = CARS ? H0.x : H0.x, cz2 = H0.z;
    for (const g of groups) g.visible = false;
    for (const g of of[i]) g.visible = !(g === people[i].group && people[i].gone);
    cam2.position.set(cx2 + d[0] / l * 12, y + d[1] / l * 12, cz2 + d[2] / l * 12); cam2.lookAt(cx2, y, cz2);
    sun.position.set(cx2 - 5, 12, cz2 + 7); sun.target.position.set(cx2, 0, cz2); sun.target.updateMatrixWorld();
    const c = MOVES.length > 1 ? i % NS : views.length > 1 ? i : i % per, r = MOVES.length > 1 ? Math.floor(i / NS) : views.length > 1 ? j : Math.floor(i / per);
    renderer.setViewport(c * w, (rows2 - 1 - r) * h, w, h); renderer.setScissor(c * w, (rows2 - 1 - r) * h, w, h);
    renderer.render(scene, cam2);
  }
}
const info = document.getElementById('info');
let k = 0;
function frame(now) {
  if (STRIP && !q.get('row')) { sheet(); return; }
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000) * rate; last = now;
  if (dt > 0) step(dt);
  renderer.render(scene, camera);
  if (k++ % 30 === 0) info.textContent = `${people.length} people  calls ${renderer.info.render.calls}  tris ${renderer.info.render.triangles}  update ${upd.toFixed(2)} ms  geos ${renderer.info.memory.geometries}`;
}
requestAnimationFrame(frame);
document.getElementById('nav').innerHTML = [['main', 'set=main'], ['staff', 'set=staff'], ['customers', 'set=customers'], ['vips', 'set=vips'], ['peds', 'set=peds&n=24&per=12'], ['game cam', 'set=main&cam=game'],
  ['walk', 'set=main&v=1.4&cam=side&yaw=90'], ['run', 'id=player&v=4.8&cam=side'], ['work', 'set=main&act=work'], ['carry', 'set=main&act=carry'], ['sit', 'set=customers&act=sit']].map(([t, h]) => `<a href="?${h}">${t}</a>`).join('');
/** Advance by hand: __pv.step(seconds) in 60 fps steps while time is stopped (t=0). */
window.__pv = { sheet, THREE, scene, camera, renderer, people, H, tex, set rate(r) { rate = r; }, step(s, h = 1 / 60) { for (let a = 0; a < s - 1e-6; a += h) step(h); renderer.render(scene, camera); }, info: () => ({ ...renderer.info.render, geos: renderer.info.memory.geometries }) };
