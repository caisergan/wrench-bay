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
/** Moments of a blip of the gas: one column per time (s after rev()), one row per view. floor: colour of the ground. */
export async function burst({ color = 0x3b82c4, times = [0.12, 0.25, 0.45, 0.65, 0.8], views = ['close'], game = [Math.PI / 2], drive = false, w = 420, h = 330, floor = null, stage = 3, post = null } = {}) {
  const o = document.createElement('canvas'), x = o.getContext('2d'), s = 233, m = w / s; o.width = w * times.length; o.height = h * views.length + w * game.length;
  if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1);
  const car = P.C.createCar({ type: 'hotrod', color, vip: false }); P.scene.add(car.group); car.setRestore(stage); car.setDriver(0xf26b5b);
  const old = []; if (floor != null) P.scene.traverse((e) => { if (e.isMesh && e.receiveShadow && e.geometry.type === 'PlaneGeometry') { old.push([e, e.material]); e.material = e.material.clone(); e.material.color.set(floor); } });
  for (let f = 0; f < 150; f++) car.update(1 / 60, 0);
  let t = 0, v = 0; if (!drive) car.rev();
  times.forEach((T, i) => {
    while (t < T) { if (drive) v = Math.min(9.4, v + 9.5 / 60); car.group.position.z += v / 60; car.update(1 / 60, v); t += 1 / 60; }
    const z = car.group.position.z; car.group.position.z = 0;
    views.forEach((q, j) => shoot(car, x, i * w, j * h, w, h, q)); game.forEach((yaw, j) => shootGame(car, x, i * w, h * views.length + j * w, s, m, yaw)); car.group.position.z = z; car.group.rotation.y = 0;
  });
  P.scene.remove(car.group); for (const [e, mat] of old) e.material = mat;
  return send(o, post);
}
/** A table: one column per entry of `cars` ({ make() -> car, label, run }), rows = views, then the game camera. For old | new and for the stages. */
export async function table({ cars, views = ['front', 'rear'], game = [Math.PI / 2], w = 560, h = 380, frames = 60, mag = null, post = null }) {
  const o = document.createElement('canvas'), x = o.getContext('2d'), m = mag ?? w / 233, s = Math.round(w / m); o.width = w * cars.length; o.height = h * views.length + Math.round(w * 0.62) * game.length;
  if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1);
  cars.forEach((e, i) => {
    const car = e.make(P.C); P.scene.add(car.group); e.run?.(car); for (let f = 0; f < frames; f++) { car.update(1 / 60, 0); e.each?.(car, f); }
    views.forEach((v, j) => shoot(car, x, i * w, j * h, w, h, v));
    game.forEach((yaw, j) => { const t = document.createElement('canvas'), y = t.getContext('2d'); t.width = t.height = w; shootGame(car, y, 0, 0, s, m, yaw); const H = Math.round(w * 0.62); x.drawImage(t, 0, (w - H) / 2, w, H, i * w, views.length * h + j * H, w, H); });
    if (e.label) { x.font = '700 24px Fredoka, system-ui'; x.fillStyle = '#1f3a4d'; x.textBaseline = 'top'; x.fillText(e.label, i * w + 16, 14); }
    P.scene.remove(car.group);
  });
  return send(o, post);
}
