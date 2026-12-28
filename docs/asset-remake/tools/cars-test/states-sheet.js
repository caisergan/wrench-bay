// One picture with every town state, close up and (top right of each cell) as many pixels as the phone's game camera shows.
// On preview-cars.html?view=sheet&type=sedan&big=0, window at least 1200 x 930, in the console:
//   (await import('/docs/asset-remake/tools/cars-test/states-sheet.js')).sheet('sedan')
const N = 60;      // frames before the picture, at 60 a second
const run = (c, n) => { for (let i = 0; i < n; i++) c.update(1 / 60, 0); };
export const STATES = [
  ['clean', () => {}], ['dirt 0.4', (c) => c.setDirt(0.4)], ['dirt 1, hood and door open', (c) => { c.setDirt(1); c.setProblems(['battery']); c.setDoor('L', true); }],
  ['foam', (c) => c.setFoam(1)], ['foam, rinsing', (c) => { c.setFoam(1); run(c, 60); c.setFoam(0); c.setWet(true); run(c, 30); }, 0], ['wet', (c) => c.setWet(true)],
  ['masked', (c) => c.setMasked(true)], ['new paint, half way', (c) => { c.setMasked(true); c.setColor(0xe5484d, 0.52); }],
  ['new paint and stripes', (c) => { c.setColor(0xe5484d); c.setStripe(0xffffff); c.setGloss([0.95, 0.95, 0.95, 0.95]); }],
  ['gloss 0', (c) => c.setGloss([0, 0, 0, 0])], ['gloss 1', (c) => c.setGloss([1, 1, 1, 1])],
  ['restore 0: wreck', (c) => c.setRestore(0)], ['restore 1: patched', (c) => c.setRestore(1)],
  ['dirty, damaged, towed', (c) => { c.setProblems(['paint', 'tire', 'tire']); c.setTyreStory('flat'); c.setDirt(0.8); c.setTowed(1); }, 90],
  ['tri-colour foam', (c) => c.setFoam(1, { tri: true })], ['masked (gold VIP)', (c) => c.setMasked(true), N, 'vip'],
];
export function sheet(type = 'sedan', cols = 4) {
  const P = window.__pv, { C, renderer: R, scene } = P, cv = R.domElement, W = 300, H = 232, gw = 110, gh = 70;
  window.__car.group.visible = false;
  R.setScissorTest(false); R.setPixelRatio(2);
  const size = (w, h) => { R.setSize(w, h, false); R.setViewport(0, 0, w, h); };
  const cam = (fov, p, t, a) => { const c = P.camera.clone(); c.fov = fov; c.aspect = a; c.position.set(...p); c.lookAt(...t); c.updateProjectionMatrix(); c.updateMatrixWorld(true); return c; };
  const near = cam(24, [4.6, 3.9, 5.8], [0, 0.5, 0], W / H), game = cam(2 * Math.atan(Math.tan(23.5 * Math.PI / 180) * gh / 932) * 180 / Math.PI, [0, 29, 17.3], [0, 0, -0.4], gw / gh);
  const out = document.createElement('canvas'), x = out.getContext('2d');
  out.width = W * cols; out.height = H * Math.ceil(STATES.length / cols);
  STATES.forEach(([name, set, n = N, id = type], i) => {
    const X = (i % cols) * W, Y = Math.floor(i / cols) * H, c = C.createCar(id === 'vip' ? C.randomCarLook({ vip: true }) : { type: id, color: 0x3b82c4, vip: false });
    scene.add(c.group); set(c); run(c, n); c.update(0, 0);
    size(W, H); R.render(scene, near); x.drawImage(cv, X, Y, W, H);
    c.group.rotation.y = Math.PI / 2; c.group.updateMatrixWorld(true);
    size(gw, gh); R.render(scene, game); x.drawImage(cv, X + W - gw - 2, Y + 2, gw, gh);
    x.fillStyle = '#1d2b3a'; x.font = '600 13px sans-serif'; x.fillText(name, X + 8, Y + H - 9);
    scene.remove(c.group);
  });
  const im = new Image();
  im.style.cssText = `position:fixed;left:0;top:0;width:${out.width}px;height:${out.height}px;z-index:9999`;
  im.src = out.toDataURL('image/png');
  document.body.append(im);
}
