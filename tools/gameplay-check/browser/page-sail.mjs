// Setting sail in the page (one silent tab, ?autoplay&save=<slot>&view=mobile, 430 x 932; the slot: preset late with the ticket):
//   const q = await import('/tools/gameplay-check/browser/page-sail.mjs'); await q.stage(5317)      the clock in our hands (page-strip.mjs)
//   await q.eye('name', [[pos], [look at], fov, { fog: [near, far] }], ...)      free cameras side by side in one picture, as many as you like
const G = () => window.__game;
export async function stage(port = 5317) { window.__shotPort = port; const ps = await import('/tools/gameplay-check/browser/page-strip.mjs'); ps.hold(); await new Promise((r) => setTimeout(r, 200)); window.ps = ps; return ps; }
export async function eye(name, ...views) {
  const E = G().engine, r = E.renderer, cam = E.camera.clone(), W = r.domElement.width, H = r.domElement.height, w = 430, h = Math.round((430 * H) / W), out = document.createElement('canvas'), c = out.getContext('2d'); out.width = w * views.length; out.height = h; const calls = [];
  const near = E.scene.fog.near, far = E.scene.fog.far;
  views.forEach(([p, l, fov = 47, o = {}], i) => {
    cam.position.set(...p); cam.fov = fov; cam.far = o.far || 140; cam.updateProjectionMatrix(); cam.lookAt(...l); cam.updateMatrixWorld(true); if (o.fog) { E.scene.fog.near = o.fog[0]; E.scene.fog.far = o.fog[1]; }
    r.render(E.scene, cam); r.render(E.scene, cam); calls.push(r.info.render.calls); c.drawImage(r.domElement, i * w, 0, w, h); c.fillStyle = '#000a'; c.fillRect(i * w, 0, 30, 24); c.fillStyle = '#fff'; c.font = '600 16px system-ui'; c.fillText(String(i + 1), i * w + 9, 17); E.scene.fog.near = near; E.scene.fog.far = far;
  });
  await window.ps.post(name, out); return `${out.width}x${h}, draw calls ${calls.join()}`;
}
