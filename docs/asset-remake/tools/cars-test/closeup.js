// Close-ups of the car on preview-cars.html?view=sheet&type=<id>, over the whole page. In the console:
//   (await import('/docs/asset-remake/tools/cars-test/closeup.js')).look([[[5, 2, 5], [0.6, 0.4, 0.95], 9], ...], { cols: 2, w: 640, h: 450 })
// Each view: camera position, target, field of view in degrees. It draws window.__car as it stands.
export function look(views, { cols = 2, w = 640, h = 450, car = window.__car } = {}) {
  const P = window.__pv, R = P.renderer, c = P.camera.clone(), o = document.createElement('canvas'), x = o.getContext('2d');
  o.width = cols * w; o.height = Math.ceil(views.length / cols) * h;
  R.setScissorTest(false); R.setPixelRatio(1); R.setSize(w, h, false); R.setViewport(0, 0, w, h);
  car.group.rotation.y = 0; c.clearViewOffset();
  views.forEach(([p, t, fov = 12], i) => {
    c.fov = fov; c.aspect = w / h; c.position.set(...p); c.lookAt(...t); c.updateProjectionMatrix(); R.render(P.scene, c);
    x.drawImage(R.domElement, (i % cols) * w, Math.floor(i / cols) * h);
  });
  document.getElementById('closeup')?.remove();
  const im = new Image(); im.id = 'closeup'; im.src = o.toDataURL(); im.style.cssText = 'position:fixed;left:0;top:0;z-index:99'; document.body.append(im);
  return im.decode();
}
