// Pictures for the reports. On preview-cars.html?view=sheet&type=sedan&big=0, in the console:
//   const S = await import('/docs/asset-remake/tools/cars-test/pair-sheet.js')
//   await S.pair('van')                          old | new: front, rear, and the game camera in the corner
//   await S.row([{ type: 'van' }, { service: 'police' }], { cols: 2, run: (car) => car.setBeacon(true) })     any looks, front and rear
// Both return a JPEG data URL; S.send(name, url) posts it to a small local server on 127.0.0.1:5291 that saves it.
const P = window.__pv, { scene, renderer: R } = P, cv = R.domElement, G = 170;
const old = () => import('/src/models/cars/legacy.js');
function cell(x, X, Y, W, H, car, back, text) {
  scene.add(car.group);
  const cam = P.camera.clone();
  cam.fov = 21; cam.aspect = W / H; cam.position.set(...(back ? [-4.5, 4.2, -5.4] : [4.6, 3.9, 5.8])); cam.lookAt(0, 0.62, 0); cam.updateProjectionMatrix();
  R.setSize(W, H, false); R.setViewport(0, 0, W, H); R.render(scene, cam); x.drawImage(cv, X, Y, W, H);
  cam.fov = 2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * G / 932) * 180 / Math.PI; cam.aspect = 1; cam.position.set(0, 29, 17.3); cam.lookAt(0, 0, -0.4); cam.updateProjectionMatrix();
  car.group.rotation.y = back ? Math.PI : Math.PI / 2;
  R.setSize(G, G, false); R.setViewport(0, 0, G, G); R.render(scene, cam); x.drawImage(cv, X + W - G * 0.8, Y, G * 0.8, G * 0.8);
  car.group.rotation.y = 0;
  x.fillStyle = '#33475b'; x.font = '600 20px sans-serif'; x.fillText(text, X + 14, Y + 30);
  scene.remove(car.group);
}
function sheet(w, h) {
  window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(2);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
const ready = (car, run) => { car.setProblems([]); run?.(car); for (let i = 0; i < 40; i++) car.update(1 / 60, 0); return car; };
export async function pair(type, color = 0x5aa9e6, q = 0.8) {
  const W = 620, H = 440, [c, x] = sheet(W * 2, H * 2), L = await old();
  [L, P.C].forEach((M, i) => { const car = ready(M.createCar({ type, color, vip: false })); for (const b of [0, 1]) cell(x, i * W, b * H, W, H, car, b, `${type}: ${i ? 'new' : 'old'}`); });
  return c.toDataURL('image/jpeg', q);
}
export async function row(looks, { cols = 2, run = null, q = 0.8, both = true } = {}) {
  const W = 620, H = 420, n = both ? 2 : 1, per = Math.max(1, Math.floor(cols / n)), [c, x] = sheet(W * per * n, H * Math.ceil(looks.length / per));
  looks.forEach((look, i) => { const car = ready(P.C.createCar(look), run); for (let b = 0; b < n; b++) cell(x, ((i % per) * n + b) * W, Math.floor(i / per) * H, W, H, car, b, look.service ?? look.type); });
  return c.toDataURL('image/jpeg', q);
}
export const send = (name, url) => fetch('http://127.0.0.1:5291/' + name, { method: 'POST', mode: 'no-cors', body: url });
