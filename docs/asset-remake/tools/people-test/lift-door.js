// Pictures of somebody getting out of / into a car on the lift, close up. On any page of the dev server, e.g. /package.json, in the console:
//   (await import('/docs/asset-remake/tools/people-test/lift-door.js')).sheet([['sedan', 'out', 0.3], ['sedan', 'out', 0.3, 'full'], ...], { cols: 4 })
// Each cell: car type, 'in' | 'out', share of the way, 'full' = the door opens all the way as before, 'front' = from ahead of the car, 'game' = seen as the game's camera does. Returns the canvas.
import * as THREE from 'three';
import * as C from '/src/models/cars.js';
import * as H from '/src/models/characters.js';
import { createLift } from '/src/models/world/lift.js';
import { getIn, getOut, postOf, DOOR } from '/src/game/getin.js';

export function sheet(cells, { cols = 4, w = 420, h = 340 } = {}) {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), out = document.createElement('canvas'), x = out.getContext('2d');
  R.setSize(w, h, false); R.shadowMap.enabled = true; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.06;
  out.width = cols * w; out.height = Math.ceil(cells.length / cols) * h;
  cells.forEach(([type, way, share, mode = ''], i) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfc8ba);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xc4b49a, 1.3)); const sun = new THREE.DirectionalLight(0xfff1dd, 2.6); sun.position.set(-4, 9, 5); sun.castShadow = true; scene.add(sun);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshLambertMaterial({ color: 0xb9b4a8 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const model = createLift(), bay = { model, L: { bayPostOffsetX: 1.15 } }, car = C.createCar({ type, color: 0x5aa9e6 }), p = H.createCharacter(H.playerLook()), g = car.group;
    g.rotation.y = Math.PI; scene.add(model.group, g, p.group); car.update(0, 0); scene.updateMatrixWorld(true);
    const o = { side: 'L', time: way === 'out' ? DOOR.playerOut : DOOR.player, post: postOf(bay) };
    p.group.position.set(-1.12, 0, 0.75); p.group.rotation.y = Math.PI / 2; p.update(1 / 120, 0);
    if (way === 'out') { p.group.visible = false; o.to = { x: -1.74, z: 0.3 }; }
    if (mode.includes('full')) { const set = car.setDoor; car.setDoor = (s, k) => set(s, k ? 1 : 0); }
    (way === 'out' ? getOut : getIn)({ ch: p }, car, o);
    for (let t = 0; t < share; t += 1 / 120) { p.update(1 / 120, 0); car.update(1 / 120, 0); }
    const cam = new THREE.PerspectiveCamera(mode.includes('game') ? 7 : 26, w / h, 0.1, 100);
    if (mode.includes('game')) cam.position.set(0, 29, 17.3); else if (mode.includes('front')) cam.position.set(-2.2, 4.6, -3.0); else cam.position.set(-3.6, 3.9, 3.4);
    cam.lookAt(-0.75, 0.55, 0); R.render(scene, cam);
    x.drawImage(R.domElement, (i % cols) * w, Math.floor(i / cols) * h);
    x.fillStyle = '#1f3340'; x.font = '600 15px sans-serif'; x.fillText(`${type}, ${way}, ${share.toFixed(2)} s${mode.includes('full') ? ', before' : ''}`, (i % cols) * w + 10, Math.floor(i / cols) * h + 22);
  });
  R.dispose(); document.body.replaceChildren(out); out.style.cssText = 'position:fixed;left:0;top:0;max-width:100vw;max-height:100vh'; document.body.style.margin = 0;
  return out;
}
