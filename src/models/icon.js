// Renders the 1024x1024 app icon from the game's own models. Used to make resources/icon.png for the iOS app:
//   npm run dev, then open http://localhost:5190/src/models/icon.html and save the canvas (see README).
// ?c=car | hero | truck | duo: the four compositions that were compared (docs/asset-remake/img/finish-icon.jpg).
import * as THREE from 'three';
import * as C from './cars.js';
import * as H from './characters.js';
import * as V from './vehicles.js';
import { ACTS } from './people/acts.js';

const SIZE = 1024, TEAL = 0x6fd0c0, STEEL = 0xe6ecee;
const q = new URLSearchParams(location.search);
const nums = (key, d) => (q.get(key) || d).split(',').map(Number);
const canvas = document.getElementById('icon');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(SIZE, SIZE, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(TEAL);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a88f, 1.5));
const sun = new THREE.DirectionalLight(0xfff1dd, 2.3);
sun.position.set(-5, 12, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
scene.add(sun);
// only the shadow of the ground is drawn: one calm colour, no horizon
const floor = new THREE.Mesh(new THREE.CircleGeometry(200, 48), new THREE.ShadowMaterial({ color: 0x0f5e57, opacity: 0.42 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(floor);

/** The spanner of the logo as a thick solid: open jaw on top, ring below, `len` m long, its grip at the origin. */
function bigWrench(len = 1) {
  const s = new THREE.Shape(), R = 0.2, w = 0.062, j = 0.085, top = 0.36, low = -0.36;
  s.moveTo(-w, low + 0.1); s.lineTo(-w, top - 0.17);
  const a0 = Math.atan2(-0.17, -w), a1 = Math.PI / 2 + Math.asin(j / R);
  s.absarc(0, top, R, a0 + Math.PI * 2, a1, true);
  s.lineTo(-j, top + 0.02); s.lineTo(0, top - 0.05); s.lineTo(j, top + 0.02);
  s.absarc(0, top, R, Math.PI / 2 - Math.asin(j / R), Math.atan2(-0.17, w), true);
  s.lineTo(w, low + 0.1);
  s.absarc(0, low, 0.135, Math.atan2(0.1, w), Math.atan2(0.1, -w) - Math.PI * 2, true);
  const hole = new THREE.Path(); hole.absarc(0, low, 0.062, 0, Math.PI * 2, false); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 28 });
  geo.translate(0, 0, -0.03); geo.scale(len, len, len);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: STEEL, emissive: 0x9fb4c4, emissiveIntensity: 0.3, roughness: 0.42 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}
const live = [];
const put = (o, x, z, ry) => { o.group.position.set(x, 0, z); o.group.rotation.y = ry; scene.add(o.group); live.push(o); return o; };
const car = (x, z, ry) => put(C.createCar({ type: 'sedan', color: 0xf0695a }), x, z, ry);
const hero = (x, z, ry, act = 'wave') => { const h = put(H.createCharacter(H.playerLook()), x, z, ry); h.setActivity(act); return h; };
// his pose in the icon: the spanner upright in the right fist beside the head, the left fist on the hip
const FIST = nums('fist', '-0.38,0.96,0.24'), TOOL = nums('tool', '-0.12,1,0');
ACTS.wave = (r) => {
  r.reachR.to(1, ...FIST, ...TOOL, 0.5, 0.1, 1, -0.7, -1, -0.1);
  r.reachL.to(1, 0.235, 0.74, 0.06, 0.2, -0.3, 1, -0.8, -0.5, 0.2, 1, 0.1, -0.35);
};
/** The big spanner in his right fist, its flat side to the camera. `up`: how far the grip is below its middle, `back`: how far
 *  it lies behind the middle of the palm: the glove closes in front of it. */
function arm(h, len, yaw, up = 0, back = 0.055) {
  for (const k of ['handR', 'handL']) h.bones[k].scale.setScalar(1.5);                     // cartoon gloves: a fist that goes round the grip
  h.group.updateMatrixWorld(true);
  const w = bigWrench(len), z = new THREE.Vector3(), p = new THREE.Vector3(), front = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), x = new THREE.Vector3();
  h.sockets.handR.getWorldPosition(p); h.sockets.handR.matrixWorld.extractBasis(x, x.clone(), z); z.normalize();
  x.crossVectors(z, front).normalize(); front.crossVectors(x, z);
  w.position.copy(p).addScaledVector(z, up).addScaledVector(front, -back); w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z, front)); scene.add(w);
}

/** A wall in the ground's colour that shows nothing but his shadow (a half-length picture has no ground). */
function wall(z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floor.material); m.position.z = z; m.receiveShadow = true; scene.add(m); sun.position.set(-4, 7, 9); }

const COMPS = {
  car: { cam: '3.0,0.95,6.2', at: '0.05,0.66,0.2', fov: 21, t: 0.1, make() { car(0, 0, 0); } },
  hero: { cam: '0.3,1.08,4.4', at: '-0.075,1.15,0', fov: 15.2, t: 0.5, make() { wall(-0.45); return hero(0, 0, 0.12); }, after(h) { arm(h, 0.8, 0.1, 0.15); } },
  truck: { cam: '4.2,1.0,7.4', at: '0,0.98,-0.1', fov: 24, t: 0.1, make() { put(V.createTowTruck(Number(q.get('lv') || 1)), 0, 0, 0); } },
  duo: { cam: '0.3,1.0,6.0', at: '0.08,0.92,0', fov: 19, t: 0.5, make() { car(0.35, -2.2, 0.12); return hero(-0.12, 0.9, 0.1); }, after(h) { arm(h, 0.8, 0.1, 0.12); } },
};
const comp = COMPS[q.get('c')] || COMPS.hero;
const it = comp.make();
for (const o of live) o.group.updateMatrixWorld(true);
// let the pose settle, then render once
const t = Number(q.get('t') || comp.t);
for (let i = 0, n = Math.round(t * 60); i < n; i++) for (const o of live) o.update?.(1 / 60, 0);
scene.updateMatrixWorld(true);
comp.after?.(it);
const camera = new THREE.PerspectiveCamera(Number(q.get('fov') || comp.fov), 1, 0.3, 100);
camera.position.set(...nums('cam', comp.cam));
camera.lookAt(...nums('at', comp.at));
renderer.render(scene, camera);
document.title = 'icon ready';
