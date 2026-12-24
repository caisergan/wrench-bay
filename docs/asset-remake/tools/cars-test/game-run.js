// Drives given looks through the garage of the running game and photographs each of them with the game's own renderer.
// On /?autoplay&save=<slot> (sound off), in the console:
//   const R = await import('/docs/asset-remake/tools/cars-test/game-run.js'); R.run([{ type: 'gt', color: 0xe5484d }, ...])
//   R.log()  what every car did;   await R.show()  the pictures: arriving, up on the lift, leaving
import * as THREE from 'three';
const cars = [], shots = [], g = window.__game, W = 210, H = 190;
let queue = [], timer = 0, lastT = 0;
export function shoot(car, text, { side = 1, low = false } = {}) {
  const E = g.engine, R = E.renderer, c = new THREE.PerspectiveCamera(26, W / H, 0.1, 200), p = car.model.group.position, o = document.createElement('canvas'), size = R.getSize(new THREE.Vector2()), pr = R.getPixelRatio();
  if (low) { c.position.set(p.x + 2.2 * side, p.y + 0.35, p.z + 5.2); c.lookAt(p.x, p.y + 0.35, p.z); } else { c.position.set(p.x + 3.6 * side, p.y + 4.2, p.z + 6.2); c.lookAt(p.x, p.y + 0.4, p.z); } c.updateMatrixWorld(true);
  R.setPixelRatio(1); R.setSize(W * 2, H * 2, false); R.render(E.scene, c); o.width = W * 2; o.height = H * 2; o.getContext('2d').drawImage(R.domElement, 0, 0);
  R.setPixelRatio(pr); R.setSize(size.x, size.y, false); shots.push({ o, text });
}
export function run(looks, { problems = ['tire', 'oil'], speed = 2, gap = 5000, prep = null } = {}) {
  g.world.cars.paused = true; g.timeScale = speed; queue = looks.slice(); clearInterval(timer);
  timer = setInterval(() => {
    if (queue.length && performance.now() - lastT > gap / speed) { const look = queue[0], c = g.spawnCar({ look: { vip: false, ...look }, problems }); if (c) { queue.shift(); lastT = performance.now(); prep?.(c); cars.push({ c, id: look.type, modes: [], done: {} }); } }
    for (const q of cars) {
      const m = q.c.mode, y = q.c.model.group.position.y;
      if (q.modes[q.modes.length - 1] !== m) q.modes.push(m);
      const once = (k, ok) => { if (ok && !q.done[k]) { q.done[k] = 1; shoot(q.c, `${q.id} ${k}`, { side: k === 'lift' ? -1 : 1 }); } };
      once('arrives', q.c.pos.x > -14); once('lift', y > 0.85); if (q.done.lift && !q.done.pads) { q.done.pads = 1; shoot(q.c, `${q.id} pads`, { low: true }); } once('leaves', q.done.lift && y < 0.02 && q.c.speed > 1.5);
    }
  }, 80);
}
export const stop = () => { clearInterval(timer); g.timeScale = 1; };
export const log = () => cars.map((q) => `${q.id}: ${q.modes.join(' > ')} [${Object.keys(q.done)}]`).join('\n') + `\nwaiting ${queue.length}`;
export async function show(cols = 6, from = 0) {
  const L = shots.slice(from), o = document.createElement('canvas'), x = o.getContext('2d'); o.width = cols * W * 2; o.height = Math.ceil(L.length / cols) * H * 2; x.font = '700 22px sans-serif';
  L.forEach((s, i) => { const X = (i % cols) * W * 2, Y = Math.floor(i / cols) * H * 2; x.drawImage(s.o, X, Y); x.fillStyle = '#fff'; x.fillText(s.text, X + 10, Y + 28); });
  document.getElementById('sheet')?.remove(); const im = new Image(); im.id = 'sheet'; im.src = o.toDataURL('image/jpeg', 0.85); im.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:100vw;pointer-events:none'; document.body.append(im); await im.decode(); return L.length;
}
