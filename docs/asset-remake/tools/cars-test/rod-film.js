// A silent film of the hot rod, picture by picture (720 x 900) -> a receiver (node tools/gameplay-check/browser/shots.mjs <folder> <port>).
//   close(post, n0)            on preview-cars.html?view=sheet&type=sedan&big=0: idling, then two blips of the gas, the camera goes round
//   game(ps, at, sec, ...)     in the game with page-strip.mjs holding the clock: a cut of the phone's own pixels round `at`
// Then: ffmpeg -framerate 30 -i film-%05d.jpg -an -c:v libx264 -crf 24 -pix_fmt yuv420p hotrod.mp4
const W = 720, H = 900, name = (n) => `film-${String(n).padStart(5, '0')}.jpg`;
const send = async (post, n, c) => { const body = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); for (let k = 0; ; k++) try { return await fetch(post + name(n), { method: 'POST', body }); } catch (e) { if (k > 4) throw e; await new Promise((r) => setTimeout(r, 120)); } };      // a dropped connection: again
function caption(x, text) { if (!text) return; x.font = '700 30px Fredoka, system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(text).width + 44; x.fillStyle = '#1f3a4de6'; x.beginPath(); x.roundRect((W - w) / 2, H - 84, w, 54, 27); x.fill(); x.fillStyle = '#fff6e6'; x.fillText(text, W / 2, H - 56); }
export async function close(post, n = 0, { sec = 6, color = 0x3b82c4, revs = [1.3, 3.4], text = null } = {}) {
  const P = window.__pv, R = P.renderer, c = P.camera.clone(), o = document.createElement('canvas'), x = o.getContext('2d'); o.width = W; o.height = H;
  if (window.__car) window.__car.group.visible = false;
  R.setScissorTest(false); R.setPixelRatio(1); R.setSize(W, H, false); R.setViewport(0, 0, W, H); c.clearViewOffset?.();
  const car = P.C.createCar({ type: 'hotrod', color, vip: false }); P.scene.add(car.group); car.setRestore(3); car.setDriver(0xf26b5b); for (let i = 0; i < 90; i++) car.update(1 / 60, 0);
  let k = 0; const wait = [];
  for (let i = 0; i < sec * 30; i++) {
    const t = i / 30; if (k < revs.length && t >= revs[k]) { car.rev(k ? 1.15 : 1); k++; }
    car.update(1 / 60, 0); car.update(1 / 60, 0);
    const a = 0.95 - 0.62 * (t / sec), d = 6.1 - 0.7 * Math.sin(t / sec * Math.PI); c.fov = 28; c.aspect = W / H; c.near = 0.1; c.position.set(Math.sin(a) * d, 2.9, Math.cos(a) * d); c.lookAt(0, 0.62, 0.12); c.updateProjectionMatrix();
    R.setPixelRatio(1); R.setSize(W, H, false); R.setScissorTest(false); R.setViewport(0, 0, W, H);      // the page draws its own sheet in between
    R.render(P.scene, c); x.drawImage(R.domElement, 0, 0, W, H); caption(x, text);
    wait.push(send(post, n++, o)); if (wait.length > 7) await Promise.all(wait.splice(0));
  }
  await Promise.all(wait); P.scene.remove(car.group); return n;
}
export async function game(ps, at, sec, post, n, { text = null, k = 1, each = null } = {}) {
  const E = window.__game.engine, src = E.renderer.domElement, o = document.createElement('canvas'), x = o.getContext('2d'), v = window.__game.player.pos.clone(), wait = []; o.width = W; o.height = H;
  for (let i = 0; i < sec * 30; i++) {
    each?.(i / 30); ps.frame(1 / 60, false); ps.frame(1 / 60, true);
    const p = at(), w = src.width * k, h = w * H / W; v.set(p.x, 0.6, p.z).project(E.camera);
    x.drawImage(src, Math.min(src.width - w, Math.max(0, (v.x * 0.5 + 0.5) * src.width - w / 2)), Math.min(src.height - h, Math.max(0, (0.5 - v.y * 0.5) * src.height - h / 2)), w, h, 0, 0, W, H); caption(x, text);
    wait.push(send(post, n++, o)); if (wait.length > 7) await Promise.all(wait.splice(0));
  }
  await Promise.all(wait); return n;
}
