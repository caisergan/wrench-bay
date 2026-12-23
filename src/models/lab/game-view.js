// The game's own view, copied from src/core/engine.js (which cannot be imported here: it starts the game's renderer).
// tools/asset-check/selftest.mjs compares ENGINE_LINES with engine.js, so a change there is noticed.
import * as THREE from 'three';

export const ENGINE_LINES = [
  'export const CAMERA_OFFSET = new THREE.Vector3(0, 29, 17.3);',
  'camera.lookAt(camTarget.x, 0, camTarget.z - 1.2);',
  'camera.fov = w / h < 0.5 ? 47 : 44;',
  'new THREE.PerspectiveCamera(44, 9 / 16, 0.5, 140);',
  'new THREE.HemisphereLight(0xffffff, 0xb9a88f, 1.4);',
  'new THREE.DirectionalLight(0xfff1dd, 2.2);',
  'sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;',
  'const SUN_OFFSET = new THREE.Vector3(-8, 18, 10);',
  'const PHONE_SHADOW = { size: 2048, left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 };',
  'renderer.shadowMap.type = THREE.PCFShadowMap;',
  'renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;',
  'scene.fog = new THREE.Fog(0x9fd8cb, 45, 90);',
];
export const PHONE = { w: 430, h: 932 };
export const CAMERA_OFFSET = new THREE.Vector3(0, 29, 17.3);
const SUN_OFFSET = new THREE.Vector3(-8, 18, 10), SUN_DIR = SUN_OFFSET.clone().normalize();
const SUN_X = new THREE.Vector3(), SUN_Y = new THREE.Vector3();
new THREE.Matrix4().lookAt(SUN_DIR, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP).extractBasis(SUN_X, SUN_Y, new THREE.Vector3());

export function setupRenderer(renderer) {
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
}
/** Scene background, fog and lights. Returns { sun, place(x, z, half) }: half = shadow box half size (20 = the game). */
export function setupScene(scene) {
  scene.background = new THREE.Color(0x9fd8cb);
  scene.fog = new THREE.Fog(0x9fd8cb, 45, 90);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a88f, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const p = new THREE.Vector3();
  function place(x, z, half = 20) {
    const sc = sun.shadow.camera;
    if (sc.right !== half) { Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 60 }); sc.updateProjectionMatrix(); }
    const u = (2 * half) / 2048;   // whole shadow texels only, as in the game
    p.set(x, 0, z);
    const a = Math.round(p.dot(SUN_X) / u) * u, b = Math.round(p.dot(SUN_Y) / u) * u, c = p.dot(SUN_DIR);
    sun.target.position.set(0, 0, 0).addScaledVector(SUN_X, a).addScaledVector(SUN_Y, b).addScaledVector(SUN_DIR, c);
    sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, SUN_OFFSET.length());
  }
  return { sun, place };
}
/** Put a perspective camera where the game has it when the player stands at (x, z). */
export function gameCamera(camera, x, z, w = PHONE.w, h = PHONE.h) {
  camera.aspect = w / h;
  camera.fov = w / h < 0.5 ? 47 : 44;   // the game widens the lens on tall phones: 47 at 430 x 932
  camera.near = 0.5; camera.far = 140;
  camera.position.set(x, 0, z).add(CAMERA_OFFSET);
  camera.lookAt(x, 0, z - 1.2);
  camera.updateProjectionMatrix();
}
