// Cars as the phone's game camera shows them (same pixels per metre), enlarged k times: can you tell them apart at a glance?
// On preview-cars.html?view=sheet&type=sedan&big=0, in the console:
//   (await import('/docs/asset-remake/tools/cars-test/game-row.js')).gameRow(['hatch', 'compact', ...], { k: 2, yaw: Math.PI / 2 })
export function gameRow(types, { k = 2, cols = 6, yaws = [Math.PI / 2, Math.PI], colors = [0x5aa9e6, 0xf26b5b, 0xf2e8d5], state = null } = {}) {
  const P = window.__pv, R = P.renderer, c = P.camera.clone(), w = 110, h = 110, o = document.createElement('canvas'), x = o.getContext('2d');
  o.width = cols * w * k; o.height = Math.ceil(types.length * yaws.length / cols) * h * k;
  window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(k); R.setSize(w, h, false); R.setViewport(0, 0, w, h);
  c.fov = 2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * h / 932) * 180 / Math.PI; c.aspect = w / h; c.position.set(0, 29, 17.3); c.lookAt(0, 0, -0.5); c.updateProjectionMatrix();
  types.flatMap((t, n) => yaws.map((y) => [t, y, n])).forEach(([t, yaw, n], i) => {
    const car = P.C.createCar(t === 'vip' ? P.C.randomCarLook({ vip: true }) : { type: t, color: colors[n % colors.length], vip: false });
    car.setProblems([]); car.group.rotation.y = yaw; P.scene.add(car.group); state?.(car); for (let f = 0; f < 30; f++) car.update(1 / 60, 0);
    R.render(P.scene, c); x.drawImage(R.domElement, (i % cols) * w * k, Math.floor(i / cols) * h * k); P.scene.remove(car.group);
  });
  const im = new Image(); im.src = o.toDataURL(); im.style.cssText = 'position:fixed;left:0;top:0;z-index:99'; document.body.append(im);
  return im.decode();
}
