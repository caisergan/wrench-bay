// One rendered view of one asset (or a whole set) in the state `s`. Used directly and inside each half of before / after.
import * as THREE from 'three';
import { setupRenderer, setupScene, gameCamera, PHONE } from './game-view.js';
import { SETS, createAsset, kindOf, seeded } from './registry.js';
import { applyState, fireOnce, hexOf, motionAt, needsRebuild } from './state.js';
import { modelStats, budgetFor } from './stats.js';

const VIEW = { car: { dist: 5.6, el: 24, az: 35, look: 0.55, half: 1.9, gap: [2.5, 3.6], row: 2.2, cols: 4 }, person: { dist: 3.6, el: 12, az: 25, look: 0.75, half: 1.05, gap: [1.25, 1.5], row: 2, cols: 7 },
  vehicle: { dist: 9, el: 24, az: 35, look: 0.8, half: 3.1, gap: [2.8, 6], row: 3.4, cols: 4 }, model: { dist: 6, el: 26, az: 35, look: 0.7, half: 2.2, gap: [3, 3], row: 3, cols: 4 } };
const DEG = Math.PI / 180;

export function createStage(M, el, { onView } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  setupRenderer(renderer);
  const canvas = renderer.domElement, box = document.createElement('div'), info = document.createElement('div');
  box.style.cssText = 'position:relative;overflow:hidden;width:100%;height:100%;display:flex;align-items:center;justify-content:center;touch-action:none';
  info.className = 'info';
  box.append(canvas, info); el.append(box);
  const scene = new THREE.Scene(), lights = setupScene(scene);
  const persp = new THREE.PerspectiveCamera(32, 1, 0.05, 140), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const floor = makeFloor(); scene.add(floor);

  let s = null, assets = [], time = 0, fire = 0, path = { x: 0, z: 0, yaw: 0 }, speed = 0, labels = [], ms = 0, V = VIEW.car, spin = 0, kind = 'car', acc = 0;
  const focus = new THREE.Vector3();

  function build() {
    for (const a of assets) a.group.removeFromParent();
    for (const l of labels) l.remove();
    assets = []; labels = []; time = 0; fire = 0; spin = 0; acc = 0; path = { x: 0, z: 0, yaw: 0 };
    Math.random = seeded(+s.seed);   // same dice on every reload, so a link shows the same thing
    kind = kindOf(s.set);
    V = { ...VIEW[kind], ...SETS[s.set].view };
    const ids = SETS[s.set].ids(M), chosen = s.id === 'all' ? ids : [ids.includes(s.id) ? s.id : ids[0]], cols = +s.cols || Math.min(V.cols, chosen.length);
    chosen.forEach((id, i) => {
      let a;
      try { a = createAsset(M, s.set, id, { color: hexOf(s.color) }); } catch (e) { console.error(`${id} cannot be built`, e); return; }
      scene.add(a.group);
      assets.push(a);
      if (chosen.length > 1) { const l = document.createElement('div'); l.className = 'lb'; l.textContent = id.replace(/^(customer|ped)-/, ''); box.append(l); labels.push(l); }
    });
    layout();
    for (const a of assets) applyState(M, a, null, s);
    for (let i = 0, n = Math.round(+s.t * 60); i < n; i++) step(1 / 60);
  }
  let wall = false, rows = 1;
  /** Many assets: a grid on the floor, or for the flat side and front views a wall of silhouettes, row above row. */
  function layout() {
    const n = assets.length, cols = +s.cols || Math.min(V.cols, n), flat = s.cam === 'side' || s.cam === 'front';
    wall = flat && n > 1; rows = Math.ceil(n / cols);
    assets.forEach((a, i) => {
      const c = (i % cols) - (Math.min(cols, n) - 1) / 2, r = Math.floor(i / cols);
      if (!wall) a.home = { x: c * V.gap[0], y: 0, z: ((rows - 1) / 2 - r) * V.gap[1] };
      else { const w = Math.max(...V.gap) * c; a.home = { x: s.cam === 'front' ? c * V.gap[0] : 0, y: (rows - 1 - r) * V.row, z: s.cam === 'side' ? -w : 0 }; }
    });
    floor.visible = !wall;
    place();
  }
  function place() {
    for (const a of assets) { a.group.position.y = a.home.y + +s.y; a.group.position.x = a.home.x + path.x; a.group.position.z = a.home.z + path.z; a.group.rotation.y = path.yaw + +s.yaw * DEG; }
  }
  /** Advance the world by dt seconds. */
  function step(dt) {
    if (!assets.length) return;
    time += dt;
    const m = motionAt(kind, s, time), yaw = path.yaw + +s.yaw * DEG;
    speed = m.v;
    path.yaw += m.w * dt; path.x += Math.sin(yaw) * m.v * dt; path.z += Math.cos(yaw) * m.v * dt;
    place();
    if ((fire -= dt) <= 0) for (const a of assets) fire = fireOnce(a, s);
    const t0 = performance.now();
    for (const a of assets) a.update(dt, kind === 'person' ? Math.min(1.2, m.v / (a.id.startsWith('player') ? 4.8 : 2.4)) : m.v, m.v);
    ms += (performance.now() - t0 - ms) * 0.05;
    M.L?.updateLeaks(dt);
  }

  // ---- camera
  const view = { az: 0, el: 0, dist: 0 };
  function readView() {
    const cols = Math.min(+s.cols || V.cols, assets.length), far = 1.35 * Math.hypot(cols * V.gap[0], Math.ceil(assets.length / cols) * V.gap[1]) + 1;
    view.az = s.az === '' ? V.az : +s.az; view.el = s.el === '' ? V.el : +s.el; view.dist = s.dist === '' ? (s.id === 'all' ? far : V.dist) : +s.dist;
  }
  let drag = null;
  box.addEventListener('pointerdown', (e) => { if (s.cam !== 'close') return; drag = { x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', (e) => {
    if (!drag) return;
    view.az -= (e.clientX - drag.x) * 0.4; view.el = Math.max(-5, Math.min(89, view.el + (e.clientY - drag.y) * 0.3));
    drag = { x: e.clientX, y: e.clientY }; tell();
  });
  const drop = () => { if (drag) { drag = null; tell(true); } };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  box.addEventListener('wheel', (e) => { if (s.cam !== 'close') return; e.preventDefault(); view.dist = Math.max(0.6, Math.min(60, view.dist * Math.exp(e.deltaY * 0.001))); tell(true); }, { passive: false });
  const tell = (done = false) => onView?.({ az: +view.az.toFixed(1), el: +view.el.toFixed(1), dist: +view.dist.toFixed(2) }, done);

  let shape = '';
  /** Canvas size: the game camera keeps a real 430 x 932 phone at 2x, shown smaller when the window is lower. */
  function fit() {
    const w = box.clientWidth, h = box.clientHeight, game = s.cam === 'game', k = [w, h, game, s.mag].join();
    if (k === shape || !w || !h) return;
    shape = k;
    if (game) {
      renderer.setPixelRatio(2); renderer.setSize(PHONE.w, PHONE.h, false);
      const z = Math.min(1, h / PHONE.h, w / PHONE.w) * +s.mag;
      canvas.style.width = PHONE.w * z + 'px'; canvas.style.height = PHONE.h * z + 'px'; canvas.style.flex = 'none';
      canvas.style.imageRendering = +s.mag > 1 ? 'pixelated' : '';
    } else {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; canvas.style.imageRendering = '';
    }
  }
  function camera() {
    focus.set(path.x, 0, path.z);
    if (s.cam === 'game') { gameCamera(persp, focus.x, focus.z); lights.place(focus.x, focus.z, 20); return persp; }
    const w = box.clientWidth, h = box.clientHeight, aspect = w / h || 1, many = s.id === 'all';
    lights.place(focus.x, focus.z, many ? 14 : kind === 'person' ? 2.6 : 6);   // a tighter shadow box than the game's: close up its texels would show
    if (s.cam === 'close') {
      persp.fov = 32; persp.aspect = aspect; persp.near = 0.05; persp.far = 140;
      const a = (view.az + spin) * DEG, e = view.el * DEG, d = view.dist * Math.max(1, 1.15 / aspect);
      persp.position.set(focus.x + Math.sin(a) * Math.cos(e) * d, V.look + +s.y + Math.sin(e) * d, focus.z + Math.cos(a) * Math.cos(e) * d);
      persp.lookAt(focus.x, V.look + +s.y, focus.z); persp.updateProjectionMatrix();
      return persp;
    }
    let half = Math.max(V.half, V.half / aspect), mid = half * 0.82;
    if (many) {
      const cols = Math.min(+s.cols || V.cols, assets.length), wide = (cols * (s.cam === 'side' ? Math.max(...V.gap) : V.gap[0])) / 2;
      half = Math.max(wall ? (rows * V.row) / 2 + 0.2 : (rows * V.gap[1]) / 2 + 0.3, (wide + 0.2) / aspect); mid = (rows * V.row) / 2 - 0.1;
    }
    Object.assign(ortho, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    const c = s.cam === 'top' ? [0, 30, 0.001] : s.cam === 'front' ? [0, 0, 30] : [30, 0, 0];   // side = the car's left
    ortho.position.set(focus.x + c[0], (s.cam === 'top' ? 0 : mid) + c[1], focus.z + c[2]);
    ortho.lookAt(focus.x, s.cam === 'top' ? 0 : mid, focus.z); ortho.updateProjectionMatrix();
    return ortho;
  }

  function render() {
    if (!s) return;
    fit();
    const cam = camera(), cell = kind === 'person' ? 0.5 : 1;
    floor.position.set(Math.round(focus.x / (cell * 2)) * cell * 2, 0, Math.round(focus.z / (cell * 2)) * cell * 2);
    floor.userData.set(cell);
    if (s.cam === 'game' && +s.mag > 1) {   // keep the asset in the middle when magnified
      cam.updateMatrixWorld(); const p = focus.clone().project(cam), z = canvas.clientHeight;
      canvas.style.transform = `translateY(${(p.y * z) / 2}px)`;
    } else canvas.style.transform = '';
    renderer.render(scene, cam);
    const show = s.labels !== '0';
    labels.forEach((l, i) => {
      const g = assets[i].group.position, p = new THREE.Vector3(g.x, wall ? g.y : 0, g.z + (wall ? 0 : V.gap[1] * 0.32)).project(cam), r = canvas.getBoundingClientRect(), b = box.getBoundingClientRect();
      l.style.display = show && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 ? '' : 'none';
      l.style.left = r.left - b.left + (p.x * 0.5 + 0.5) * r.width + 'px'; l.style.top = r.top - b.top + (0.5 - p.y * 0.5) * r.height + 'px';
    });
    if (performance.now() - acc > 250) { acc = performance.now(); caption(); }
  }
  function caption() {
    const n = assets.length, t = { tris: 0, calls: 0, shadow: 0 };
    let over = 0;
    for (const a of assets) { const m = modelStats(a.group), b = budgetFor(a.kind, a.id, SETS[s.set]); for (const k in t) t[k] += m[k]; if (['tris', 'calls', 'shadow'].some((k) => b[k] && m[k] > b[k])) over++; }
    const b = n === 1 ? budgetFor(kind, assets[0].id, SETS[s.set]) : {}, one = (k, name) => { const v = t[k].toLocaleString('en'); return `${b[k] && t[k] > b[k] ? `<b>${v}</b>` : v}${b[k] ? ` <i>/ ${b[k].toLocaleString('en')}</i>` : ''} ${name}`; };
    info.innerHTML = `${n === 1 ? assets[0].id : `${n} assets${over ? `, <b>${over} over budget</b>` : ''}`}   ${speed ? `${speed.toFixed(1)} m/s   ` : ''}<i>${time.toFixed(2)} s</i>\n${one('tris', 'triangles')}\n${one('calls', 'draw calls')}\n${one('shadow', 'shadow triangles')}\n<i>update ${ms.toFixed(2)} ms</i>`;
  }

  return {
    get assets() { return assets; }, get renderer() { return renderer; }, scene, view,
    set(next) {
      const prev = s; s = { ...next };
      if (!prev || needsRebuild(prev, s)) build(); else { if (prev.cam !== s.cam) layout(); place(); for (const a of assets) applyState(M, a, prev, s); }
      if (prev && (prev.play !== s.play || prev.shine !== s.shine)) fire = 0;
      if (!prev || ['az', 'el', 'dist', 'id', 'set'].some((k) => prev[k] !== s[k])) readView();
    },
    setView(v) { Object.assign(view, v); },
    step(dt) { if (s?.spin) spin += dt * 24; step(dt); }, spinOnly(dt) { if (s?.spin) spin += dt * 24; },
    restart() { build(); }, render,
  };
}

/** Garage concrete with a checker of `cell` metres (0.5 m for people, 1 m for vehicles), so any slide shows. */
function makeFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#d9e0e3'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#c6d0d5'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshLambertMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  let cell = 0;
  m.userData.set = (v) => { if (v !== cell) { cell = v; tex.repeat.set(60 / v, 60 / v); } };
  return m;
}
