// What the town states cost to draw. Run in the browser on preview-cars.html?view=sheet&type=sedan&big=6 (paste into the
// console, or `await import('/docs/asset-remake/tools/cars-test/cost.js').then((m) => m.cost())`): 15 cars filling the
// game camera at 430 x 932 x 3, milliseconds per frame (median of 7 runs, the GPU is waited for), draw calls, triangles.
export function cost() {
  const { scene, camera, renderer: R, C } = window.__pv, gl = R.getContext(), px = new Uint8Array(4);
  const make = (set) => {
    const s = scene.clone(false);
    s.background = null;
    for (const o of scene.children) if (o.isLight) { const l = o.clone(); l.castShadow = false; s.add(l); }
    for (let i = 0; i < 15; i++) {
      const c = C.createCar({ type: i % 2 ? 'sports' : 'sedan', color: 0x3b82c4, vip: false });
      c.group.position.set((i % 3 - 1) * 2.6, 0, (Math.floor(i / 3) - 2) * 3.6);
      set(c);
      for (let k = 0; k < 70; k++) c.update(1 / 60, 0);
      s.add(c.group);
    }
    return s;
  };
  const sets = {
    clean: make(() => {}), dirty: make((c) => c.setDirt(1)), wet: make((c) => c.setWet(true)), gloss: make((c) => c.setGloss([0.95, 0.95, 0.95, 0.95])),
    foam: make((c) => c.setFoam(1)), masked: make((c) => { c.setMasked(true); c.setColor(0xe5484d, 0.5); }), wreck: make((c) => c.setRestore(0)),
  };
  const cam = camera.clone();
  cam.fov = 47; cam.aspect = 430 / 932; cam.position.set(0, 29, 17.3); cam.lookAt(0, 0, -1); cam.updateProjectionMatrix();
  R.setScissorTest(false); R.setPixelRatio(3); R.setSize(430, 932, false); R.setViewport(0, 0, 430, 932);
  const run = (s, n) => { const t = performance.now(); for (let i = 0; i < n; i++) R.render(s, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; };
  const ms = {}, out = {};
  for (const k in sets) { run(sets[k], 5); ms[k] = []; }
  for (let r = 0; r < 7; r++) for (const k in sets) ms[k].push(run(sets[k], 30));
  for (const k in sets) { R.render(sets[k], cam); out[k] = { ms: +ms[k].sort((a, b) => a - b)[3].toFixed(2), calls: R.info.render.calls, tris: R.info.render.triangles }; }
  return out;
}
