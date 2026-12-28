// Frame by frame: the page's clock stands still and is moved by hand, so every moment can be looked at slowly, also in a hidden tab, and
// long ways are over in seconds. (__game.timeScale only knows whole numbers: it can speed up, not slow down.) In the page (dev server):
//   const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold();
//   ps.run(12); ps.runTo(() => ..., 90)                          seconds of play, no pictures
//   await ps.strip('push', { every: 0.1, n: 12, cols: 6 })       a sheet of n pictures round the player -> shots.mjs -> /tmp/wb-assets/g2
//   await ps.strip('start', { at: () => ({ x, z }), k: 0.5 })    k: how near (1 = the whole width of the screen), at: what to look at
//   ps.release()
const W = window, real = W.__realTime ||= { raf: W.requestAnimationFrame.bind(W), now: performance.now.bind(performance) };
let cb = [], t = 0, held = false;
export function hold() {
  if (held) return; held = true; t = real.now();
  performance.now = () => t;
  W.requestAnimationFrame = (f) => { cb.push(f); return cb.length; };
}
export function release() { if (!held) return; held = false; delete performance.now; W.requestAnimationFrame = real.raf; const l = cb; cb = []; l.forEach((f) => real.raf(f)); }
/** One frame of the game. draw = false: everything moves, nothing is drawn (fast). */
export function frame(dt = 1 / 60, draw = true) {
  t += dt * 1000;
  const E = W.__game.engine, r = E.renderer, keep = r.render;
  if (!draw) r.render = () => {};
  const l = cb; cb = []; for (const f of l) f(t);
  if (!draw) r.render = keep;
}
const breathe = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = ok; c.port2.postMessage(0); });
export async function run(sec, dt = 1 / 30) { for (let s = 0, i = 0; s < sec; s += dt) { frame(dt, false); if (++i % 60 === 0) await breathe(); } frame(1 / 60, true); return JSON.stringify(W.__game.project?.()); }
export async function runTo(fn, max = 120, dt = 1 / 30) { let s = 0, i = 0; for (; s < max && !fn(W.__game.project?.() || {}, W.__game); s += dt) { frame(dt, false); if (++i % 60 === 0) await breathe(); } frame(1 / 60, true); return `${s.toFixed(1)} s ` + JSON.stringify(W.__game.project?.()); }
export async function post(name, canvas, q = 0.86) { const b = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', q)); await fetch(`http://127.0.0.1:${W.__shotPort || 5317}/` + name + '.jpg', { method: 'POST', body: b }); }
/** Pictures of the next n * every seconds in one sheet. tall: height of a picture against its width. */
export async function strip(name, { every = 0.1, n = 12, cols = 6, at = null, k = 0.5, cell = 230, tall = 1.15, lift = 0.6, label = null } = {}) {
  const g = W.__game, E = g.engine, src = E.renderer.domElement, out = document.createElement('canvas'), ch = Math.round(cell * tall), c2 = out.getContext('2d');
  out.width = cols * cell; out.height = Math.ceil(n / cols) * ch; c2.font = '600 15px system-ui';
  const V = g.player.pos.constructor, v = new V();
  for (let i = 0; i < n; i++) {
    for (let s = 0; s < every - 1e-6; s += 1 / 60) frame(1 / 60, s + 1 / 60 >= every - 1e-6);
    const p = at ? at(g) : (g.player.vehicle || g.player.car || g.player).pos, w = src.width * k, h = w * tall;
    v.set(p.x, lift, p.z).project(E.camera);
    const x = Math.min(src.width - w, Math.max(0, (v.x * 0.5 + 0.5) * src.width - w / 2)), y = Math.min(src.height - h, Math.max(0, (0.5 - v.y * 0.5) * src.height - h / 2));
    const X = (i % cols) * cell, Y = Math.floor(i / cols) * ch;
    c2.drawImage(src, x, y, w, h, X, Y, cell, ch);
    c2.fillStyle = '#000a'; c2.fillRect(X, Y, 52, 20); c2.fillStyle = '#fff'; c2.fillText(label ? String(label(i)) : ((i + 1) * every).toFixed(2), X + 4, Y + 15);
    if (i % 4 === 3) await breathe();
  }
  await post(name, out);
  return JSON.stringify(g.project?.());
}
/** Load the bot too and stop the clock (waits for the frame that was already on its way: before it nothing would move): await ps.start({ paint: 'blue', sell: false }) */
export async function start(opts = {}) { const pp = W.pp = await import('/tools/gameplay-check/browser/page-project.mjs'); await pp.ready(opts); hold(); while (!cb.length) await new Promise((ok) => setTimeout(ok, 30)); await run(1); return pp; }
/**
 * A film without sound, picture by picture: await ps.film('g2', { until: (s) => ..., max: 20, speed: 4, text: 'Tow it home' }). 30 pictures
 * a second of film, speed = game seconds per film second (written into the corner), text: caption (default: the game's own next step). Calls
 * go on where the last one stopped. Then: ffmpeg -framerate 30 -i g2-%05d.jpg -an -c:v libx264 -crf 27 -pix_fmt yuv420p out.mp4
 */
let shotNo = 0;
export async function film(name, { until = null, max = 10, speed = 1, text = null, w = 430, h = 932, from = null, over = null } = {}) {      // over(k, w, h): draws what the canvas does not have (labels)
  if (from !== null) shotNo = from;
  const g = W.__game, src = g.engine.renderer.domElement, c = document.createElement('canvas'), k = c.getContext('2d'), wait = []; c.width = w; c.height = h;
  let s = 0;
  for (; s < max; s += speed / 30) {
    const n = Math.max(1, Math.ceil(speed / 1.5)); for (let i = 0; i < n; i++) frame(speed / 30 / n, i === n - 1);
    k.drawImage(src, 0, 0, w, h);
    over?.(k, w, h);
    const say = typeof text === 'function' ? text() : text ?? g.projectSys?.next?.()?.text ?? '';
    k.textAlign = 'center'; k.textBaseline = 'middle';
    if (say) { k.font = '700 21px Fredoka, system-ui'; const tw = k.measureText(say).width + 34; k.fillStyle = '#1f3a4de6'; k.beginPath(); k.roundRect((w - tw) / 2, h - 104, tw, 42, 21); k.fill(); k.fillStyle = '#fff6e6'; k.fillText(say, w / 2, h - 82); }
    if (speed > 1.2) { k.font = '700 17px Fredoka, system-ui'; k.fillStyle = '#1f3a4db0'; k.beginPath(); k.roundRect(w - 62, 18, 46, 28, 14); k.fill(); k.fillStyle = '#f6c453'; k.fillText('x' + Math.round(speed), w - 39, 33); }
    const b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.8));
    wait.push(fetch(`http://127.0.0.1:${W.__shotPort || 5317}/${name}-${String(++shotNo).padStart(5, '0')}.jpg`, { method: 'POST', body: b })); if (wait.length >= 8) await Promise.all(wait.splice(0));
    if (until?.(g.project?.() || {}, g)) break;
  }
  await Promise.all(wait);
  return `${shotNo} pictures (${(shotNo / 30).toFixed(0)} s), ${s.toFixed(1)} s of play, next: ${g.project?.()?.next}`;
}
