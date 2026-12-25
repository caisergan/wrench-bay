// One car from the four views of docs/asset-remake/img/hotrod-reference.jpg, and below at the phone's game camera (real pixels at 2x, enlarged).
// On preview-cars.html?view=sheet&type=sedan&big=0, in the console:
//   await (await import('/docs/asset-remake/tools/cars-test/rod-sheet.js')).rod({ color: 0x3b82c4, stage: 3 })
// o: type, color, stage, views (names of VIEWS), game (headings in rad), run(car, i) more states, frames, bg (floor), post: 'http://127.0.0.1:5326/name.jpg'
const P = window.__pv, R = P.renderer;
export const VIEWS = {
  front: [[3.6, 2.5, 5.0], [0, 0.6, 0.05], 24], close: [[1.7, 1.75, 3.0], [0.12, 0.72, 0.5], 30], side: [[6.5, 1.6, 0.2], [0, 0.6, 0], 24], rear: [[-3.6, 2.5, -5.0], [0, 0.55, -0.05], 24],
  engine: [[2.2, 1.9, 1.6], [0.1, 0.75, 0.6], 22], top: [[0, 7, 0.01], [0, 0, 0], 24], nose: [[0, 1.6, 6], [0, 0.6, 0], 22], high: [[2.6, 5.4, 3.4], [0, 0.4, 0], 24], tail: [[-1.6, 2.2, -4.2], [0, 0.6, -0.8], 22],
};
export function shoot(car, x, X, Y, w, h, view, zoom = 1) {
  const c = P.camera.clone(), [p, l, fov] = VIEWS[view] ?? view; c.clearViewOffset?.();
  car.group.rotation.y = 0; c.fov = fov / zoom; c.aspect = w / h; c.near = 0.1; c.position.set(...p); c.lookAt(...l); c.updateProjectionMatrix();
  R.setSize(w, h, false); R.setViewport(0, 0, w, h); R.render(P.scene, c); x.drawImage(R.domElement, X, Y, w, h);
}
/** The game camera: s = size of the cut in real (2x) pixels, drawn `mag` times larger. */
export function shootGame(car, x, X, Y, s, mag, yaw) {
  const c = P.camera.clone(); c.clearViewOffset?.();
  R.setSize(s, s, false); R.setViewport(0, 0, s, s);
  c.fov = 2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * s / 1864) * 180 / Math.PI; c.aspect = 1; c.position.set(car.group.position.x, 29, 17.3 + car.group.position.z); c.lookAt(car.group.position.x, 0, car.group.position.z - 0.35); c.updateProjectionMatrix();
  car.group.rotation.y = yaw; R.render(P.scene, c); x.imageSmoothingEnabled = false; x.drawImage(R.domElement, X, Y, s * mag, s * mag); x.imageSmoothingEnabled = true;
}
export async function rod({ type = 'hotrod', color = 0x3b82c4, stage = 3, views = ['close', 'front', 'side', 'rear'], game = [0.6, Math.PI / 2, Math.PI, -2.4], run = null, frames = 60, w = 700, h = 440, cols = 2, mag = 1.5, post = null } = {}) {
  const o = document.createElement('canvas'), x = o.getContext('2d'), rows = Math.ceil(views.length / cols), G = 233; o.width = w * cols; o.height = h * rows + (game.length ? G * mag : 0);
  if (window.__car) window.__car.group.visible = false;
  R.setScissorTest(false); R.setPixelRatio(1);
  const car = P.C.createCar({ type, color, vip: false }); P.scene.add(car.group); if (stage >= 0) car.setRestore(stage);
  run?.(car, 0); for (let f = 0; f < frames; f++) car.update(1 / 60, 0);
  views.forEach((v, i) => shoot(car, x, (i % cols) * w, Math.floor(i / cols) * h, w, h, v));
  game.forEach((yaw, i) => shootGame(car, x, i * G * mag, h * rows, G, mag, yaw));
  P.scene.remove(car.group);
  return send(o, post);
}
export async function send(o, post) {
  if (!post) return o.toDataURL('image/jpeg', 0.88);
  const b = await new Promise((r) => o.toBlob(r, 'image/jpeg', 0.9)); await fetch(post, { method: 'POST', body: b }); return `${o.width}x${o.height} ${b.size}`;
}
/** The same car in many colours (or states): one small picture each, close or at the game camera. list: [{ color, stage, run }] */
export async function row({ type = 'hotrod', list, view = 'front', yaw = null, w = 280, h = 200, cols = 5, frames = 60, zoom = 1.25, post = null }) {
  const o = document.createElement('canvas'), x = o.getContext('2d'), s = 233; if (yaw != null) w = h = s;
  o.width = w * cols; o.height = h * Math.ceil(list.length / cols); if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1);
  list.forEach((e, i) => {
    const car = P.C.createCar({ type: e.type ?? type, color: e.color ?? 0x3b82c4, vip: false }); P.scene.add(car.group); if ((e.stage ?? 3) >= 0) car.setRestore(e.stage ?? 3); e.run?.(car);
    for (let f = 0; f < frames; f++) car.update(1 / 60, 0);
    const X = (i % cols) * w, Y = Math.floor(i / cols) * h; if (yaw != null) shootGame(car, x, X, Y, s, 1, e.yaw ?? yaw); else shoot(car, x, X, Y, w, h, e.view ?? view, zoom);
    P.scene.remove(car.group);
  });
  return send(o, post);
}
