// In the lab page: a wall of close ups of one scene. (await import('/docs/asset-remake/tools/play-test/wall.js')).wall({ t, cols, views: [{ az, el, d, at, fov }], size: [w, h] })
// times: seconds for each view (a strip of a movement); before each view fn(i) may be called.
export async function wall({ t = 1, times = null, cols = 4, views, size = [310, 250], fn = null }) {
  const { stage, M } = window.__lab, T = M.THREE, r = stage.renderer, [w, h] = size, n = Math.max(views.length, times?.length ?? 0), out = document.createElement('canvas'), g = out.getContext('2d'), cam = new T.PerspectiveCamera(); out.width = cols * w; out.height = Math.ceil(n / cols) * h;
  let now = window.__wall ?? 0; const run = (to) => { while (now < to - 1e-6) { stage.step(1 / 60); now += 1 / 60; } window.__wall = now; };
  for (let i = 0; i < n; i++) {
    run(times?.[i] ?? t); fn?.(i, stage); const c = views[i % views.length], a = typeof c.at === 'function' ? c.at(stage) : c.at ?? [0, 0.3, 0]; r.setPixelRatio(2); r.setSize(w - 4, h - 4, false); cam.fov = c.fov ?? 28; cam.aspect = (w - 4) / (h - 4); cam.near = 0.05; cam.far = 140;
    cam.position.set(a[0] + Math.sin(c.az) * Math.cos(c.el) * c.d, a[1] + Math.sin(c.el) * c.d, a[2] + Math.cos(c.az) * Math.cos(c.el) * c.d); cam.lookAt(...a); cam.updateProjectionMatrix(); r.render(stage.scene, cam); g.drawImage(r.domElement, (i % cols) * w, Math.floor(i / cols) * h, w - 4, h - 4);
  }
  const i = document.getElementById('sheet') ?? document.body.appendChild(Object.assign(new Image(), { id: 'sheet' })); document.body.style.overflow = 'hidden'; i.style.cssText = `position:fixed;left:0;top:0;z-index:99;width:${out.width}px;background:#26343f`; i.src = out.toDataURL('image/jpeg', 0.92); await i.decode(); return `${out.width} x ${out.height}`;
}
