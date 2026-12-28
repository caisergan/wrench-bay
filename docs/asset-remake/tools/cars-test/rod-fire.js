// The fire of the hot rod, for comparing two states of the code: the same moment of a blip, close and at the phone's game camera on three floors.
// On preview-cars.html?view=sheet&type=sedan&big=0, in the console (needs a receiver, see rod-film.js):
//   const f = await import('/docs/asset-remake/tools/cars-test/rod-fire.js'); await f.fire({ post: 'http://127.0.0.1:5326/now.jpg' })
// Math.random is seeded while the car lives, so two runs give the same flames.
import { shoot, shootGame, send, VIEWS } from './rod-sheet.js';
const P = window.__pv, R = P.renderer;
/** From the car's left at the height of the pipes, like the showcase's own view of its flames. */
VIEWS.pipes = [[4.6, 1.75, 0.5], [0.3, 0.92, 0.2], 24];
export const FLOOR = { concrete: 0xcfc8ba, asphalt: 0x5b6067, club: 0x2b2833 };
export function floorTo(hex) {
  const old = []; P.scene.traverse((e) => { if (e.isMesh && e.receiveShadow && e.geometry.type === 'PlaneGeometry') { old.push([e, e.material]); e.material = e.material.clone(); e.material.color.set(hex); if (hex === FLOOR.club) e.material.map = null; } });
  return () => { for (const [e, m] of old) e.material = m; };
}
export function seeded(fn) { let s = 11; const was = Math.random; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; try { return fn(); } finally { Math.random = was; } }
export function burning(t, { color = 0x3b82c4, k = 1, v = 0 } = {}) {
  const car = P.C.createCar({ type: 'hotrod', color, vip: false }); P.scene.add(car.group); car.setRestore(3); car.setDriver(0xf26b5b);
  for (let f = 0; f < 150; f++) car.update(1 / 60, 0);
  car.rev(k); for (let f = 0; f < Math.round(t * 60); f++) car.update(1 / 60, v); return car;
}
/** Rows: close and the pipes' own view (dark floor behind); below the game camera, three headings on three floors, real pixels enlarged. */
export async function fire({ t = 0.42, color, views = ['close', 'pipes'], yaws = [0.6, Math.PI / 2, 2.6], floors = ['concrete', 'asphalt', 'club'], w = 640, h = 440, mag = 1, post = null } = {}) {
  const G = 233, n = yaws.length * floors.length, cell = Math.floor(w * views.length / n), o = document.createElement('canvas'), x = o.getContext('2d'); o.width = w * views.length; o.height = h + (n ? cell : 0);
  if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1);
  const car = seeded(() => burning(t, { color }));
  const undo = floorTo(FLOOR.asphalt); views.forEach((v, i) => shoot(car, x, i * w, 0, w, h, v)); undo();
  let i = 0; for (const f of floors) { const back = floorTo(FLOOR[f]); for (const y of yaws) { shootGame(car, x, i * cell, h, Math.round(cell / mag), mag, y); i++; } back(); }
  P.scene.remove(car.group); return send(o, post);
}
/** Moments of one blip next to each other. yaw: at the game camera instead of a view. */
export async function strip({ times = [0.05, 0.12, 0.2, 0.32, 0.45, 0.6, 0.75, 0.9, 1.05, 1.25], view = 'pipes', yaw = null, w = 300, h = 300, cols = 5, floor = 'asphalt', mag = 1.3, color, k = 1, v = 0, post = null } = {}) {
  const o = document.createElement('canvas'), x = o.getContext('2d'); o.width = w * cols; o.height = h * Math.ceil(times.length / cols);
  if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1); const undo = floorTo(FLOOR[floor]);
  times.forEach((t, i) => { const car = seeded(() => burning(t, { color, k, v })), X = (i % cols) * w, Y = Math.floor(i / cols) * h; if (yaw != null) shootGame(car, x, X, Y, Math.round(w / mag), mag, yaw); else shoot(car, x, X, Y, w, h, view); P.scene.remove(car.group); });
  undo(); return send(o, post);
}
/** The paint flames on every body colour: close from the front left, and from above as the game camera sees them. */
export async function paints({ list, view = 'high', w = 320, h = 250, cols = 5, zoom = 1.25, yaw = 0.6, mag = 1.35, post = null }) {
  const o = document.createElement('canvas'), x = o.getContext('2d'), rows = Math.ceil(list.length / cols), g = 200; o.width = w * cols; o.height = rows * (h + g);
  if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1); const c = document.createElement('canvas'), y = c.getContext('2d'); c.width = c.height = w;
  list.forEach(([name, color], i) => {
    const car = seeded(() => { const q = P.C.createCar({ type: 'hotrod', color, vip: false }); P.scene.add(q.group); q.setRestore(3); for (let f = 0; f < 40; f++) q.update(1 / 60, 0); return q; }), X = (i % cols) * w, Y = Math.floor(i / cols) * (h + g);
    shoot(car, x, X, Y, w, h, view, zoom); shootGame(car, y, 0, 0, Math.round(w / mag), mag, yaw); x.drawImage(c, 0, (w - g) / 2, w, g, X, Y + h, w, g);
    x.font = '700 18px Fredoka, system-ui'; x.fillStyle = '#1f3a4d'; x.textBaseline = 'top'; x.fillText(name, X + 10, Y + 8); P.scene.remove(car.group);
  });
  return send(o, post);
}
export const TEN = [['red', 0xe5484d], ['blue', 0x3b82c4], ['white', 0xf4f1ea], ['lime', 0x9bcf3a], ['teal', 0x2a9d8f], ['black', 0x2b2f36], ['gold', 0xd9a521], ['purple', 0x8e5bd1], ['mint', 0x8fd1b0], ['yellow', 0xf2c530]];
