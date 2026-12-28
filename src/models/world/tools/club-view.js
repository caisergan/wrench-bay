// The whole Platinum Club in one light picture without the game: hall, equipment, cars and people at their places of the config.
// Open any page of the dev server (lab.html), then:
//   const v = await import('/src/models/world/tools/club-view.js'); await v.shot('name', { x: 36, z: -4 }, { bar: 1, ... });
// Pictures go to the receiver of shots.mjs on `port` (world-club used 5326). cam: { x, z, k } game camera, or { pos, look, fov }.
import '@fontsource/fredoka/latin-600.css'; import '@fontsource/fredoka/latin-700.css';
import * as THREE from 'three';
import { setupRenderer, setupScene, gameCamera } from '../../lab/game-view.js';
import { VIP } from '../../../config.js';
import * as BH from '../../buildings-home.js';
import * as C from '../../cars.js';
import * as H from '../../characters.js';
import { kitPart } from '../parts.js';
import { PLACES, CAMERAS } from '../vip-places.js';

export let port = 5326;
export const setPort = (p) => { port = p; };
let R = null;
function stage() {
  if (R) return R;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); setupRenderer(renderer);
  const scene = new THREE.Scene(), lights = setupScene(scene);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9a9da3 })); g.receiveShadow = true; scene.add(g);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(60, 0.7).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xd9d2c6 })); walk.position.set(36, 0.02, 11.35); walk.receiveShadow = true; scene.add(walk);
  return (R = { renderer, scene, lights, cam: new THREE.PerspectiveCamera(47, 430 / 932, 0.5, 140), set: null, key: '' });
}
/** Everything that can be bought, on. */
export const ALL = { lifts: 2, bar: 1, cabinet: 1, carpet: 1, photo: 1, host: 1, kit: 1, table: 1, cars: 1, people: 1 };
export function club(o = ALL) {
  const s = new THREE.Group(), ups = [], put = (r, p, ry = 0, y = 0) => { const g = r.group ?? r; g.position.set(p.x, y, p.z); g.rotation.y = ry; s.add(g); if (r.update) ups.push(r); return r; };
  const hall = BH.createVipHall(); s.add(hall.group);
  const lifts = VIP.bays.slice(0, o.lifts ?? 1).map((b) => put(BH.createGoldLift(), b));
  if (o.cabinet !== 0) { const c = put(BH.createPremiumCabinet(), PLACES.cabinet); for (let i = 0; i < 3; i++) { const q = kitPart('premium'); q.position.copy(c.partAnchor.position); q.position.y += i * 0.26; c.group.add(q); } }
  if (o.carpet !== 0) put(BH.createRedCarpet(), PLACES.carpet);
  if (o.bar) put(BH.createVipBar(), PLACES.bar, PLACES.bar.yaw);
  if (o.photo) put(BH.createPaparazziWall(), PLACES.photoWall);
  if (o.host) put(BH.createHostStand(), PLACES.hostStand);
  if (o.kit && BH.createPolishKit) put(BH.createPolishKit(), PLACES.polishKit, PLACES.polishKit.yaw);
  const tt = o.table !== 0 ? put(BH.createTurntable(), VIP.turntable) : null;
  const car = (type, color, p, yaw, y = 0) => { const c = put(C.createCar({ type, color, vip: true }), p, yaw, y); return c; };
  const T = o.types ?? ['gsuv', 'supercar', 'limo'], P = o.paints ?? [0xd9a521, 0xb5232f, 0x24262b];
  if (o.cars) {
    car(T[0], P[0], { x: VIP.queueSlots[0].x, z: VIP.queueLaneZ }, Math.PI / 2);
    if (lifts[0]) { const c = car(T[1], P[1], VIP.bays[0], Math.PI); lifts[0].fitTo(c); lifts[0].setHeight(o.up ?? 1); lifts[0].setLight('busy'); c.group.position.y = lifts[0].platform.position.y; }
    if (tt) { const c = C.createCar({ type: T[2], color: P[2], vip: true }); tt.platform.add(c.group); tt.setAngle(o.angle ?? 0.6); tt.setGlow(true); c.setGloss(o.gloss ?? [1, 1, 1, 1]); ups.push(c); s.userData.table = { tt, car: c }; }
  }
  if (o.people) {
    const who = (look, x, z, yaw, f) => { const p = H.createCharacter(look); f?.(p); return put(p, { x, z }, yaw); };
    VIP.loungeSpots.forEach((q) => who(H.vipCustomerLook(), q.x, q.z, -Math.PI / 2, (p) => p.setSitting(true)));
    who(H.vipCustomerLook(), 40.8, 0.2, Math.PI); who(H.masterTechLook(), VIP.bays[0].x - 0.7, -5.6, 0.3, (p) => p.setWorking?.(true)); who(H.detailerLook(), 32.9, 5.0, 1.9, (p) => p.setPolishing?.(true)); who(H.playerLook(), 37.6, -1.2, 0.2);
    if (o.bar) { who(H.baristaLook(), PLACES.bar.x + 0.36, PLACES.bar.z + 0.3, -Math.PI / 2); who(H.vipCustomerLook(), PLACES.bar.x - 0.62, PLACES.bar.z + 0.05, Math.PI / 2); }
    if (o.host) who(H.hostLook(), VIP.valetStand.x, VIP.valetStand.z - 0.45, 0);
  }
  for (let i = 0; i < 60; i++) for (const u of ups) u.update(1 / 60, 0);
  s.userData.ups = ups; s.userData.lifts = lifts; return s;
}
/** Renders once and posts a JPEG; returns draw calls and triangles of the picture and of the shadow pass. */
export async function shot(name, cam, o = ALL, w = 430, h = 932, dpr = 2, q = 0.9) {
  await document.fonts.load('600 60px Fredoka'); await document.fonts.load('700 60px Fredoka');
  const S = stage(), key = JSON.stringify(o); let a = 11; const rnd = Math.random; Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  try { if (S.key !== key) { if (S.set) S.scene.remove(S.set); S.scene.add((S.set = club(o))); S.key = key; } } finally { Math.random = rnd; }
  if (cam.pos) { S.cam.fov = cam.fov ?? 32; S.cam.aspect = w / h; S.cam.position.set(...cam.pos); S.cam.lookAt(...cam.look); S.cam.updateProjectionMatrix(); S.lights.place(cam.look[0], cam.look[2], cam.half ?? 7); }
  else { gameCamera(S.cam, cam.x, cam.z); S.cam.aspect = w / h; S.cam.fov = w / h < 0.5 ? 47 : 44; if (cam.k) { S.cam.position.set(cam.x, 29 * cam.k, cam.z + 17.3 * cam.k); S.cam.lookAt(cam.x, 0, cam.z); } S.cam.updateProjectionMatrix(); S.lights.place(cam.x, cam.z, 20); }
  const r = S.renderer; r.setPixelRatio(dpr); r.setSize(w, h, false); r.info.autoReset = false; r.info.reset(); r.render(S.scene, S.cam); const all = [r.info.render.calls, r.info.render.triangles];
  const url = await new Promise((ok) => r.domElement.toBlob(ok, 'image/jpeg', q));
  r.shadowMap.autoUpdate = false; r.info.reset(); r.render(S.scene, S.cam); const main = [r.info.render.calls, r.info.render.triangles]; r.shadowMap.autoUpdate = true;
  if (name) await fetch(`http://127.0.0.1:${port}/${name}.jpg`, { method: 'POST', body: url });
  return { picture: main, shadow: [all[0] - main[0], all[1] - main[1]] };
}
export { THREE, stage, CAMERAS };
