// The polish on the turntable: one row per look, from dull to mirror, then half way round with two sides done. Close up.
// On preview-cars.html?view=sheet&type=sedan&big=0, in the console:
//   (await import('/docs/asset-remake/tools/cars-test/gloss-sheet.js')).glossSheet([{ type: 'supercar', color: 0x1d2026 }, ...])
export const STEPS = [[0, 0, 0, 0], [0.5, 0.5, 0.5, 0.5], [1, 1, 0, 0], [1, 1, 1, 1]];
export function glossSheet(looks, { W = 310, H = 225, steps = STEPS, yaw = 0, back = false, game = false } = {}) {
  const P = window.__pv, R = P.renderer, o = document.createElement('canvas'), x = o.getContext('2d'), cam = P.camera.clone();
  o.width = steps.length * W; o.height = looks.length * H; window.__car.group.visible = false;
  R.setScissorTest(false); R.setPixelRatio(2); R.setSize(W, H, false); R.setViewport(0, 0, W, H);
  cam.aspect = W / H; cam.fov = game ? 8 : 21; cam.position.set(...(game ? [0, 14.5, 8.6] : back ? [-4.5, 4.2, -5.4] : [4.6, 3.9, 5.8])); cam.lookAt(0, 0.5, 0); cam.updateProjectionMatrix();
  looks.forEach((look, j) => {
    const c = P.C.createCar({ ...look }); c.setProblems([]); c.group.rotation.y = yaw; P.scene.add(c.group);
    steps.forEach((g, i) => { c.setGloss(g); for (let f = 0; f < 50; f++) c.update(1 / 60, 0); R.render(P.scene, cam); x.drawImage(R.domElement, i * W, j * H, W, H); });
    P.scene.remove(c.group);
  });
  document.getElementById('gloss')?.remove();
  const im = new Image(); im.id = 'gloss'; im.src = o.toDataURL('image/jpeg', 0.85); im.style.cssText = `position:fixed;left:0;top:0;z-index:99;width:${o.width}px`; document.body.append(im);
  return im.decode();
}
