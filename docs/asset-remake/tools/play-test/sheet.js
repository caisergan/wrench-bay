// In the lab page: a picture of the scene that is open, game camera on the left (real pixels, cut to its middle), close up on the right.
//   (await import('/docs/asset-remake/tools/play-test/sheet.js')).sheet({ t: 2, game: [x, y, w, h], close: { az, el, d, at: [x, y, z], fov } })
// t: seconds the scene runs before the picture. Works on lab.html?set=play&id=...&ui=0&pause=1 in a tab of 1280 x 800. close may be a list (then they stand in a row).
export async function sheet({ t = 1, game = [65, 300, 300, 340], close = { az: 0.3, el: 0.6, d: 7, at: [0, 0.6, 0] }, steps = null } = {}) {
  const { gameCamera } = await import('/src/models/lab/game-view.js'), { stage, M } = window.__lab, T = M.THREE, r = stage.renderer, H = 760, list = [].concat(close), W = 1240, gw = Math.round((H * game[2]) / game[3]);
  let now = 0; const run = (to) => { while (now < to) { stage.step(1 / 60); now += 1 / 60; } };
  const out = document.createElement('canvas'), g = out.getContext('2d'); out.width = W; out.height = H; g.fillStyle = '#26343f'; g.fillRect(0, 0, W, H);
  const cam = new T.PerspectiveCamera();
  run(steps?.[0] ?? t); r.setPixelRatio(3); r.setSize(430, 932, false); gameCamera(cam, 0, 0); r.render(stage.scene, cam); g.drawImage(r.domElement, game[0] * 3, game[1] * 3, game[2] * 3, game[3] * 3, 0, 0, gw, H);
  const cols = list.length > 2 ? 2 : 1, rows = Math.ceil(list.length / cols), w = Math.round((W - gw - 8 * cols) / cols), h = Math.round((H - 8 * (rows - 1)) / rows);
  list.forEach((c, i) => {
    run(steps?.[i + 1] ?? t); r.setPixelRatio(2); r.setSize(w, h, false); cam.fov = c.fov ?? 32; cam.aspect = w / h; cam.near = 0.1; cam.far = 140;
    const a = c.at ?? [0, 0.6, 0]; cam.position.set(a[0] + Math.sin(c.az) * Math.cos(c.el) * c.d, a[1] + Math.sin(c.el) * c.d, a[2] + Math.cos(c.az) * Math.cos(c.el) * c.d); cam.lookAt(...a); cam.updateProjectionMatrix(); r.render(stage.scene, cam);
    g.drawImage(r.domElement, gw + 8 + (i % cols) * (w + 8), Math.floor(i / cols) * (h + 8), w, h);
  });
  const i = document.getElementById('sheet') ?? document.body.appendChild(Object.assign(new Image(), { id: 'sheet' })); i.style.cssText = `position:fixed;left:0;top:0;z-index:99;width:${W}px;background:#26343f`; i.src = out.toDataURL('image/jpeg', 0.92); await i.decode(); return `${W} x ${H}`;
}
