// How dirty cars read from the phone's game camera: rows = types, columns = clean and four strengths, each in its own colour.
// On preview-cars.html?view=sheet&type=sedan&big=0, window at least 900 x 700:
//   (await import('/docs/asset-remake/tools/cars-test/dirt-sheet.js')).sheet()
export function sheet(types = ['compact', 'sedan', 'pickup', 'van', 'sports'], levels = [0, 0.3, 0.55, 0.8, 1]) {
  const P = window.__pv, { C, renderer: R, scene } = P, cv = R.domElement, W = 170, H = 120, cols = [0xe5484d, 0x3b82c4, 0x2fa36b, 0xf2a33a, 0x8a63d2];
  window.__car.group.visible = false;
  R.setScissorTest(false); R.setPixelRatio(2); R.setSize(W, H, false); R.setViewport(0, 0, W, H);
  const cam = P.camera.clone(); cam.fov = 2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * H * 0.62 / 932) * 180 / Math.PI; cam.aspect = W / H;
  cam.position.set(0, 29, 17.3); cam.lookAt(0, 0, -0.4); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const out = document.createElement('canvas'), x = out.getContext('2d'); out.width = W * levels.length; out.height = H * types.length;
  types.forEach((type, r) => levels.forEach((d, k) => {
    const c = C.createCar({ type, color: cols[r % cols.length], vip: false }); scene.add(c.group); c.group.rotation.y = Math.PI / 2; c.setDirt(d);
    for (let i = 0; i < 40; i++) c.update(1 / 60, 0);
    c.group.updateMatrixWorld(true); R.render(scene, cam); x.drawImage(cv, k * W, r * H, W, H); scene.remove(c.group);
  }));
  const im = new Image(); im.style.cssText = `position:fixed;left:0;top:0;width:${out.width}px;height:${out.height}px;z-index:9999`; im.src = out.toDataURL('image/png'); document.body.append(im);
}
