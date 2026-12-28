// The four restore stages of a classic in one picture: front, rear, and the phone's game camera (enlarged twice) in the corner.
// On preview-cars.html?view=sheet&type=sedan&big=0, in the console:
//   (await import('/docs/asset-remake/tools/cars-test/stages-sheet.js')).stages('bubble', { color: 0x5aa9e6 })
// o: color, list (stages), views: 'both' | 'front' | 'rear', w, h, run(car, stage): more states. Returns a JPEG data URL and shows it.
const P = window.__pv, R = P.renderer, G = 110;
export async function stages(type, { color = 0x5aa9e6, list = [0, 1, 2, 3], views = 'both', w = 470, h = 380, run = null, show = true } = {}) {
  const backs = views === 'both' ? [false, true] : [views === 'rear'], o = document.createElement('canvas'), x = o.getContext('2d');
  o.width = w * list.length; o.height = h * backs.length;
  if (window.__car) window.__car.group.visible = false;
  R.setScissorTest(false); R.setPixelRatio(1);
  list.forEach((st, i) => {
    const car = P.C.createCar({ type, color, vip: false }); P.scene.add(car.group);
    if (st >= 0) car.setRestore(st);
    run?.(car, st); for (let f = 0; f < 60; f++) car.update(1 / 60, 0);
    backs.forEach((back, j) => {
      const c = P.camera.clone(); c.clearViewOffset?.();
      car.group.rotation.y = 0; c.fov = 19; c.aspect = w / h; c.position.set(...(back ? [-4.5, 4.4, -5.4] : [4.6, 4.1, 5.8])); c.lookAt(0, 0.55, 0); c.updateProjectionMatrix();
      R.setSize(w, h, false); R.setViewport(0, 0, w, h); R.render(P.scene, c); x.drawImage(R.domElement, i * w, j * h);
      R.setSize(G, G, false); R.setViewport(0, 0, G, G);
      c.fov = 2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * G / 932) * 180 / Math.PI; c.aspect = 1; c.position.set(0, 29, 17.3); c.lookAt(0, 0, -0.4); c.updateProjectionMatrix();
      car.group.rotation.y = back ? Math.PI : Math.PI / 2; R.render(P.scene, c); x.drawImage(R.domElement, i * w, j * h, G, G);
    });
    P.scene.remove(car.group);
  });
  const url = o.toDataURL('image/jpeg', 0.86);
  if (show) { document.getElementById('sheet')?.remove(); const im = new Image(); im.id = 'sheet'; im.src = url; im.style.cssText = 'position:fixed;left:0;top:0;z-index:99;width:100vw'; document.body.append(im); await im.decode(); }
  return url;
}
