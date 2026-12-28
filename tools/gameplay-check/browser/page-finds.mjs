// Golden wrenches and gulls in the page (one silent tab, ?autoplay&save=<slot>, 430 x 932):
//   const q = await import('/tools/gameplay-check/browser/page-finds.mjs'); const ps = await q.stage(5314)      the clock in our hands (page-strip.mjs)
//   await q.map('map-a', { x: 0, z: 0, w: 44, d: 30 })      a stretch of the town seen the way the game's camera sees it, without perspective, with a grid in metres
const g = () => window.__game;
export async function stage(port = 5314) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold(); await new Promise((r) => setTimeout(r, 200)); return ps; }
async function post(name, canvas, q = 0.85) { const b = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', q)); await fetch(`http://127.0.0.1:${window.__shotPort || 5314}/${name}.jpg`, { method: 'POST', body: b }); return `${name} ${canvas.width}x${canvas.height}`; }

/** marks: [{ x, z, y, text }] are written onto it. */
export async function map(name, { x = 0, z = 0, w = 40, d = 28, px = 40, grid = 2, marks = [] } = {}) {
  const E = g().engine, r = E.renderer, off = E.CAMERA_OFFSET, len = off.length(), slope = off.y / len, h = d * slope;      // the ground lies tilted: a metre north is `slope` metres in the picture
  const Cam = Object.getPrototypeOf(E.camera).constructor, V = off.constructor, cam = E.camera.clone(), W = Math.round(w * px), H = Math.round(h * px);
  void Cam; cam.isPerspectiveCamera = false; cam.isOrthographicCamera = true; cam.left = -w / 2; cam.right = w / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.zoom = 1; cam.near = 1; cam.far = 200; cam.view = null;
  cam.updateProjectionMatrix = function () { this.projectionMatrix.makeOrthographic(this.left, this.right, this.top, this.bottom, this.near, this.far, this.coordinateSystem); this.projectionMatrixInverse.copy(this.projectionMatrix).invert(); };
  cam.position.set(x, 0, z).addScaledVector(off, 2); cam.lookAt(x, 0, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const keep = { w: r.domElement.width, h: r.domElement.height, p: r.getPixelRatio(), s: r.getSize({ set(a, b) { this.x = a; this.y = b; return this; } }), fog: E.scene.fog }; r.setPixelRatio(1); r.setSize(W, H, false); E.scene.fog = null;
  const out = document.createElement('canvas'), c = out.getContext('2d'); out.width = W; out.height = H; r.render(E.scene, cam); r.render(E.scene, cam); c.drawImage(r.domElement, 0, 0);
  r.setPixelRatio(keep.p); r.setSize(keep.s.x, keep.s.y, false); E.scene.fog = keep.fog;
  const v = new V(), at = (a, b, y = 0) => { v.set(a, y, b).project(cam); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; };
  c.font = '600 12px system-ui'; c.lineWidth = 1;
  for (let a = Math.ceil((x - w / 2) / grid) * grid; a <= x + w / 2; a += grid) { const [p0, q0] = at(a, z - d), [p1, q1] = at(a, z + d); c.strokeStyle = a % 10 ? '#ffffff38' : '#ffef5a90'; c.beginPath(); c.moveTo(p0, q0); c.lineTo(p1, q1); c.stroke(); c.fillStyle = '#000b'; c.fillRect(p0 - 12, 0, 26, 14); c.fillStyle = '#fff'; c.fillText(String(a), p0 - 10, 11); }
  for (let b = Math.ceil((z - d / 2) / grid) * grid; b <= z + d / 2; b += grid) { const [, q0] = at(x, b); c.strokeStyle = b % 10 ? '#ffffff38' : '#ffef5a90'; c.beginPath(); c.moveTo(0, q0); c.lineTo(W, q0); c.stroke(); c.fillStyle = '#000b'; c.fillRect(0, q0 - 7, 28, 14); c.fillStyle = '#fff'; c.fillText(String(b), 2, q0 + 4); }
  for (const m of marks) { const [p, q] = at(m.x, m.z, m.y || 0); c.strokeStyle = '#ff2050'; c.lineWidth = 2; c.beginPath(); c.arc(p, q, 9, 0, 7); c.stroke(); c.fillStyle = '#ff2050'; c.fillText(m.text, p + 11, q + 4); }
  return post(name, out);
}

const free = (x, z, r = 0.36) => { const c = g().world, B = c.bounds; return x > B.minX + r && x < B.maxX - r && z > B.minZ + r && z < B.maxZ - r && !c.obstacles.some((b) => Math.hypot(x - Math.max(b.minX, Math.min(b.maxX, x)), z - Math.max(b.minZ, Math.min(b.maxZ, z))) < r); };
/** A free spot d metres from a wrench, as far south of it as can be (he comes from the street), and he can walk straight from there to within reach. */
export function before(w, d = 2.4) {
  let best = null; for (let a = -Math.PI; a < Math.PI; a += 0.1) { const x = w.x + Math.sin(a) * d, z = w.z + Math.cos(a) * d; if (!free(x, z)) continue; let ok = false; for (let k = 0; k <= 1; k += 0.05) { const p = x + (w.x - x) * k, q = z + (w.z - z) * k; if (Math.hypot(p - w.x, q - w.z) < 1.2) { ok = true; break; } if (!free(p, q, 0.34)) break; } const s = Math.cos(a); if (ok && (!best || s > best.s)) best = { x, z, s }; } return best;
}
/** One picture for every wrench, the whole phone picture as he comes near, the light just caught in it. await q.sheet(ps, 'g4c-wrenches', { d: 2.4 }) */
export async function sheet(ps, name, { d = 2.4, cols = 4, cell = 270, tall = 1.25, k = 1, ids = null, texts = {} } = {}) {
  const c = g().world, E = g().engine, src = E.renderer.domElement, list = c.wrenches.left.filter((w) => !ids || ids.includes(w.id)).sort((a, b) => (a.id < b.id ? -1 : 1)), out = document.createElement('canvas'), x2 = out.getContext('2d'), ch = Math.round(cell * tall), miss = [];
  out.width = cols * cell; out.height = Math.ceil(list.length / cols) * ch; const V = g().player.pos.constructor;
  for (let i = 0; i < list.length; i++) {
    const w = list[i], p = before(w, d); if (!p) { miss.push(w.id); continue; } g().teleport(p.x, p.z); await ps.run(2.4); for (let n = 0; n < 200; n++) { ps.frame(1 / 60, false); if (c.wrenches.sparks?.()) break; } for (let n = 0; n < 15; n++) ps.frame(1 / 60, n > 12);
    const v = new V(w.x, w.y, w.z).project(E.camera), W = src.width * k, H = W * tall, sx = Math.min(src.width - W, Math.max(0, (v.x * 0.5 + 0.5) * src.width - W / 2)), sy = Math.min(src.height - H, Math.max(0, (0.5 - v.y * 0.5) * src.height - H / 2)), X = (i % cols) * cell, Y = Math.floor(i / cols) * ch;
    x2.drawImage(src, sx, sy, W, H, X, Y, cell, ch); x2.fillStyle = '#1f3a4de0'; x2.fillRect(X, Y, cell, 24); x2.fillStyle = '#fff6e6'; x2.font = '600 14px Fredoka, system-ui'; x2.fillText(`${w.id.slice(1)}  ${texts[w.id] || ''}`, X + 8, Y + 17);
  }
  return `${await post(name, out)} ${list.length} places${miss.length ? ', no way to ' + miss.join() : ''}`;
}

const url = (n) => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.includes(n)).pop() || n, mod = (n) => import(/* @vite-ignore */ url(n));
export const stick = { x: 0, z: 0, mag: 0 };
export async function steer() { const { input } = await mod('/src/core/input.js'); Object.defineProperty(input, 'vector', { get: () => stick, configurable: true }); }
/** Pushes the stick towards (x, z), called once a frame. */
export function aim(x, z, mag = 1) { const p = g().player.pos, a = Math.atan2(x - p.x, z - p.z); stick.x = Math.sin(a); stick.z = Math.cos(a); stick.mag = mag; }
/** He walks up to a wrench from d metres off and finds it, frame by frame: a sheet of n pictures. await q.take(ps, 'take-w04', 'w04', { n: 18, every: 0.12 }) */
export async function take(ps, name, id, { d = 2.6, n = 18, every = 0.12, cols = 6, k = 0.34, cell = 200, lift = 0.7, wait = 0.35 } = {}) {
  await steer(); const w = g().world.wrenches.left.find((o) => o.id === id), p = before(w, d); g().teleport(p.x, p.z); await ps.run(1.5); let s = 0;
  while (!g().world.wrenches.busy && s < 4) { aim(w.x, w.z); ps.frame(1 / 60, false); s += 1 / 60; } stick.mag = 0; void wait;
  return ps.strip(name, { every, n, cols, k, cell, lift, tall: 1.15 });
}
/** Nothing found yet, no golden cap. */
export async function fresh(ps) { const s = g().state; s.town.wrenches = []; s.goldCap = false; g().rebuild(); await ps.run(0.5); return g().world.wrenches.left.length; }
/** The film, one scene a call: 'find' (crates in the alley), 'last' (the sixteenth: the cap), 'gulls' (he runs along the quay, a horn), 'pier' (one by the bucket). ffmpeg -framerate 30 -i <name>-%05d.jpg ... */
export async function film(ps, scene, name) {
  await steer(); const c = () => g().world, find = async (id, text, max) => { const w = c().wrenches.left.find((o) => o.id === id), p = before(w, 4) || before(w, 3); g().teleport(p.x, p.z); await ps.run(2.5); let done = 0; return ps.film(name, { max, text, until: () => { if (!c().wrenches.busy && !c().state && c().wrenches.left.includes(w)) aim(w.x, w.z, 0.7); else stick.mag = 0; if (!c().wrenches.busy && !c().wrenches.left.includes(w)) done++; return done > 22; } }); };
  if (scene === 'find') return find('w04', () => (c().wrenches.busy ? `Golden wrench ${c().wrenches.state().found}/16` : ''), 9);
  if (scene === 'last') { for (const id of c().wrenches.left.map((w) => w.id)) if (id !== 'w10') { g().teleport(0, 2.4); c().wrenches.find(id); for (let i = 0; i < 200 && c().wrenches.busy; i++) ps.frame(1 / 30, false); } await ps.run(1); return find('w10', () => (c().wrenches.busy ? 'All 16: a golden cap' : ''), 12); }
  if (scene === 'gulls') { g().teleport(9, 11.4); await ps.run(14); let t = 0; return ps.film(name, { max: 10, text: '', until: () => { t += 1 / 30; const p = g().player.pos; if (t < 1.2) stick.mag = 0; else aim(p.z < 15.6 ? 8 : -14, p.z < 15.6 ? 16 : 15.9, t < 3 ? 0.6 : 1); return t > 9.5; } }); }
  if (scene === 'pier') { const s = g().state.fish; s.bucket = ['perch', 'sprat']; s.n = 6; g().teleport(0.1, 25.4); await ps.run(1); for (let i = 0; i < 3600 && !c().gulls.list.some((b) => b.state === 'down' && b.perch === 15 && b.t > b.curve.T - 2.6); i++) ps.frame(1 / 30, false); stick.mag = 0; return ps.film(name, { max: 6.5, text: '' }); }
}
