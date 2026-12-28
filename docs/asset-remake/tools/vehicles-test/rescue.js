// A whole rescue in the running game, played by the keyboard like a person would. On http://127.0.0.1:<port>/?autoplay&save=<slot>
// (the slot written before from a ?nogame page with preset()), in the console:
//   const T = await import('/docs/asset-remake/tools/vehicles-test/rescue.js')
//   T.log                        what happened, and the worst distance of the towed car's front axle from the hitch, per frame
//   await T.enter(); await T.call('h2'); await T.drive([[x, z], ...]); await T.shot({ zoom: 3 })
const G = window.__game, V = G.engine.camera.position.constructor;
export const log = { worst: 0, frames: 0, maxTurn: 0, sink: 0, errors: [] };
window.addEventListener('error', (e) => log.errors.push(e.message));
export const truck = () => G.world.vehicles.get('tow');
export const state = () => G.world.rescue?.debugState?.() ?? G.rescueState ?? null;
export const until = (test, ms = 30000) => new Promise((ok) => { const t0 = performance.now(), f = () => { const r = test(); if (r || performance.now() - t0 > ms) ok(r || 'timeout'); else setTimeout(f, 30); }; f(); });
const h = new V(), a = new V(), b = new V();
/** Worked out from the drawn meshes: the middle between the two front wheels against the hitch. */
function measure() {
  requestAnimationFrame(measure);
  const T = truck(), c = G.world.rescue?.calls.find((k) => k.tow), m = T?.model, car = c?.model;
  if (!m?.hitch || !car) return;
  car.group.updateMatrixWorld(true); m.group.updateMatrixWorld(true);
  const piv = car.group.children[0].children.filter((o) => o.isGroup && o.children[0]?.isGroup).slice(0, 2);
  a.set(0, 0, 0); for (const p of piv) a.add(p.getWorldPosition(b).multiplyScalar(0.5));
  m.hitch.getWorldPosition(h);
  log.frames++; log.worst = Math.max(log.worst, Math.hypot(a.x - h.x, a.z - h.z)); log.high = Math.max(log.high ?? 0, Math.abs(a.y - (car.dims.wheelRF ?? car.dims.wheelR) - h.y));
  log.maxTurn = Math.max(log.maxTurn, Math.abs(Math.atan2(Math.sin(T.yaw - car.group.rotation.y), Math.cos(T.yaw - car.group.rotation.y))));
  log.sink = Math.max(log.sink, -m.group.children[0].rotation.x);
}
requestAnimationFrame(measure);
const keys = new Set();
function press(list) {
  for (const k of [...keys]) if (!list.includes(k)) { keys.delete(k); window.dispatchEvent(new KeyboardEvent('keyup', { key: k })); }
  for (const k of list) if (!keys.has(k)) { keys.add(k); window.dispatchEvent(new KeyboardEvent('keydown', { key: k })); }
}
const pos = () => (G.player.vehicle ?? G.player).pos;
/** Hold the keys towards each point in turn. */
export async function drive(points, { near = 1.2, ms = 15000 } = {}) {
  for (const [x, z] of points) {
    const r = await until(() => { const p = pos(), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < near) return true; const k = []; if (Math.abs(dx) > d * 0.38) k.push(dx > 0 ? 'd' : 'a'); if (Math.abs(dz) > d * 0.38) k.push(dz > 0 ? 's' : 'w'); press(k); return false; }, ms);
    if (r === 'timeout') { press([]); return `stuck at ${pos().x.toFixed(1)}, ${pos().z.toFixed(1)} on the way to ${x}, ${z}`; }
  }
  press([]);
  return 'there';
}
export async function enter() {
  const T = truck(), d = T.doorSpot(new V());
  G.teleport(d.x, d.z);
  return until(() => G.player.mode === 'vehicle', 8000);
}
export async function call(spot = null) {
  const id = G.world.rescue.debugCall(spot);
  await until(() => state().calls[0]?.state === 'waiting', 20000);
  G.world.rescue.debugTruckTo();
  return id;
}
/** The game's own scene from close by: zoom on the truck, or a free camera round it. */
export function shot({ zoom = 3, from = null, at = [0, 0.8, -1], fov = 30, w = 700, h: H = 560 } = {}) {
  const E = G.engine, r = E.renderer, T = truck(), cam = E.camera.clone(), size = r.getSize({ set(x, y) { this.x = x; this.y = y; return this; } });
  const pr = r.getPixelRatio();
  cam.aspect = w / H;
  if (from) { const c = Math.cos(T.yaw), s = Math.sin(T.yaw), to = ([x, y, z]) => new V(T.pos.x + x * c + z * s, y, T.pos.z - x * s + z * c); cam.fov = fov; cam.position.copy(to(from)); cam.lookAt(to(at)); }
  else { cam.fov = 44; cam.position.set(T.pos.x, 29, T.pos.z + 17.3); cam.lookAt(T.pos.x, 0, T.pos.z); cam.zoom = zoom; }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  r.setPixelRatio(1); r.setSize(w, H, false); r.render(E.scene, cam);
  const url = r.domElement.toDataURL('image/jpeg', 0.85);
  r.setPixelRatio(pr); r.setSize(size.x, size.y, false);
  return url;
}
/** Show pictures over the page for a screenshot. */
export async function show(urls, cols = 2) {
  document.getElementById('vt')?.remove();
  const d = document.createElement('div'); d.id = 'vt'; d.style.cssText = `position:fixed;inset:0;z-index:99999;background:#222;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;align-content:start`;
  for (const u of urls) { const i = new Image(); i.src = u; i.style.width = '100%'; d.append(i); await i.decode(); }
  document.body.append(d);
}
export const hide = () => document.getElementById('vt')?.remove();
