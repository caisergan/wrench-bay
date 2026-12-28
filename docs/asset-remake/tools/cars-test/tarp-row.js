// The cloths of tarpShape() in one row, near and as the game camera shows them. On preview-cars.html?view=sheet&type=sedan&big=0:
//   await (await import('/docs/asset-remake/tools/cars-test/tarp-row.js')).tarps(['bubble', 'surfvan', 'woody', 'finback', 'gt', 'hotrod'])
import * as THREE from 'three';
export async function tarps(types, { w = 470, h = 380, color = 0x8f9a6d, cols = 3, yaw = 0 } = {}) {
  const P = window.__pv, R = P.renderer, G = 110, o = document.createElement('canvas'), x = o.getContext('2d'), mat = new THREE.MeshLambertMaterial({ color, vertexColors: true, side: THREE.DoubleSide });
  o.width = w * cols; o.height = h * Math.ceil(types.length / cols); if (window.__car) window.__car.group.visible = false; R.setScissorTest(false); R.setPixelRatio(1);
  types.forEach((t, i) => {
    const car = P.C.createCar({ type: t, color: 0x5aa9e6, vip: false }), g = new THREE.Group(), m = new THREE.Mesh(P.C.tarpShape(t).geometry, mat); m.castShadow = m.receiveShadow = true;
    car.setRestore(0); for (let f = 0; f < 60; f++) car.update(1 / 60, 0); g.add(car.group, m); P.scene.add(g); g.rotation.y = yaw;
    const c = P.camera.clone(); c.clearViewOffset?.(); c.fov = 21; c.aspect = w / h; c.position.set(4.6, 4.1, 5.8); c.lookAt(0, 0.55, 0); c.updateProjectionMatrix();
    R.setSize(w, h, false); R.setViewport(0, 0, w, h); R.render(P.scene, c); x.drawImage(R.domElement, (i % cols) * w, Math.floor(i / cols) * h);
    R.setSize(G, G, false); R.setViewport(0, 0, G, G); c.fov = 2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * G / 932) * 180 / Math.PI; c.aspect = 1; c.position.set(0, 29, 17.3); c.lookAt(0, 0, -0.4); c.updateProjectionMatrix();
    g.rotation.y = Math.PI / 2; R.render(P.scene, c); x.drawImage(R.domElement, (i % cols) * w, Math.floor(i / cols) * h, G, G); P.scene.remove(g);
  });
  const im = new Image(); im.id = 'sheet'; im.src = o.toDataURL('image/jpeg', 0.86); im.style.cssText = 'position:fixed;left:0;top:0;z-index:99;height:100vh'; document.getElementById('sheet')?.remove(); document.body.append(im); await im.decode(); return im.src;
}
