// The tow truck's hitch: (1) its path is the old one to the millimetre, whatever the springs, the driver or the doors do;
// (2) a towed car's front axle stays on it while the pair is driven through bends with the game's own maths (towing.js),
// for every car type and both truck sizes, and the front tyres stand on the cradle trays; (3) no part of the car is inside the
// truck's body at any angle gameplay allows (72 degrees), checked against the tail of the old truck (z = -1.7).
const root = process.argv[2] ?? process.cwd();
const THREE = await import(root + '/node_modules/three/build/three.module.js');
const N = await import(root + '/src/models/vehicles.js'), C = await import(root + '/src/models/cars.js');
let bad = 0, worst = 0;
const fail = (...a) => { bad++; console.log('BAD', ...a); };
// the old path, from the numbers of the old model
const OLD = [{ y: 0.5, z: -1.76, len: [0.5, 0.84] }, { y: 0.56, z: -1.78, len: [0.55, 0.95] }], lerp = (a, b, k) => a + (b - a) * k;
function was(S, k) {
  const len = lerp(...S.len, k), sinP = Math.max(-0.95, Math.min(0.9, (S.y - lerp(0.95, 0.065, k) - 0.06) / len)), ex = S.z - len * Math.cos(Math.asin(sinP)), ey = S.y - len * sinP;
  let t = Math.max(0, Math.min(1, (k - 0.08) / 0.42)); t = t * t * (3 - 2 * t);
  const p = -Math.PI / 2 * (1 - t), c = Math.cos(p), s = Math.sin(p);
  return [ey - 0.06 * c + 0.36 * s, ex - 0.06 * s - 0.36 * c];
}
for (const lv of [1, 2, 3]) {
  const t = N.createTowTruck(lv), h = new THREE.Vector3();
  let d = 0;
  for (let i = 0; i <= 50; i++) {
    t.setBoom(i / 50); t.setBeacon(i % 2); t.setDriver(i % 3 ? 0xff0000 : null); t.setDoor('L', i % 4 > 1); t.update(0.03, 6 * Math.sin(i));
    t.group.updateMatrixWorld(true); t.hitch.getWorldPosition(h);
    const [y, z] = was(OLD[lv > 1 ? 1 : 0], i / 50); d = Math.max(d, Math.abs(h.y - y), Math.abs(h.z - z), Math.abs(h.x));
  }
  console.log('level', lv, 'hitch path off by at most', (d * 1000).toFixed(4), 'mm');
  if (d > 1e-6) fail('hitch path', lv);
}
const a = new THREE.Vector3(), h = new THREE.Vector3();
for (const lv of [1, 2]) for (const type of C.CAR_TYPE_IDS) {
  const t = N.createTowTruck(lv), car = C.createCar(C.lookOf(type)), D = car.dims, c = (D.wheelRF ?? D.wheelR) - D.wheelR, A = Math.hypot(c, D.ax - D.axR);
  const Lh = Math.sqrt(A * A - (c + D.towLift) ** 2);
  t.setBoom(N.TOW_BOOM); car.setTowed(1);
  const hz = t.hitch.position.z, trayY = t.hitch.position.y;
  let x = 0, z = 0, yaw = 0, rx = 0, rz = hz - Lh, off = 0;
  for (let i = 0; i < 400; i++) {      // straight on, a left bend, a right bend, backwards
    const v = i < 60 ? 6 : i < 300 ? 5 : -2, w = i < 60 ? 0 : i < 180 ? 1.4 : i < 300 ? -1.6 : 0.4, dt = 1 / 30;
    yaw += w * dt; x += Math.sin(yaw) * v * dt; z += Math.cos(yaw) * v * dt;
    t.group.position.set(x, 0, z); t.group.rotation.y = yaw;
    const fx = x + Math.sin(yaw) * hz, fz = z + Math.cos(yaw) * hz, head = Math.atan2(fx - rx, fz - rz);
    rx = fx - Math.sin(head) * Lh; rz = fz - Math.cos(head) * Lh;
    car.group.position.set(fx - Math.sin(head) * D.ax, 0, fz - Math.cos(head) * D.ax); car.group.rotation.y = head;
    t.update(dt, v); car.update(dt, v);
    car.group.updateMatrixWorld(true); t.group.updateMatrixWorld(true);
    const piv = car.group.children[0].children.filter((o) => o.isGroup && o.children[0]?.isGroup).slice(0, 2);
    a.set(0, 0, 0); for (const p of piv) a.add(p.getWorldPosition(h).clone().multiplyScalar(0.5));
    t.hitch.getWorldPosition(h);
    off = Math.max(off, Math.hypot(a.x - h.x, a.z - h.z), Math.abs(a.y - (D.wheelRF ?? D.wheelR) - trayY));
  }
  worst = Math.max(worst, off);
  if (off > 0.001) fail('level', lv, type, 'front axle leaves the hitch by', (off * 1000).toFixed(2), 'mm');
}
// (3) the car's outermost points, turned about the hitch
let near = 9, who = '';
for (const lv of [1, 2]) for (const type of C.CAR_TYPE_IDS) {
  const t = N.createTowTruck(lv), car = C.createCar(C.lookOf(type));
  t.setBoom(N.TOW_BOOM); car.setTowed(1); car.update(0.016, 0); car.group.updateMatrixWorld(true);
  const pts = [];
  car.group.traverse((o) => { if (!o.isMesh || !o.visible || !o.geometry.index) return; const p = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < ix.count; i += 2) { a.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld); if (a.z > 0.9 && a.y > 0.35 && a.y < 1.25) pts.push(a.x, a.z - car.dims.ax); } });
  for (let g = 0; g <= 1.25; g += 0.05) { const c = Math.cos(g), s = Math.sin(g); for (let i = 0; i < pts.length; i += 2) { const X = pts[i] * c + pts[i + 1] * s, Z = t.hitch.position.z - pts[i] * s + pts[i + 1] * c; if (Math.abs(X) < 0.8 && -1.7 - Z < near) { near = -1.7 - Z; who = `${type} behind level ${lv} at ${(g * 57.3).toFixed(0)} degrees`; } } }
}
console.log('least air between a towed car and the truck\'s tail:', (near * 100).toFixed(1), 'cm,', who);
if (near < 0) fail('a towed car enters the tail');
console.log('towed cars: front axle off the hitch by at most', (worst * 1000).toFixed(3), 'mm;', 'errors', bad);
process.exit(bad ? 1 : 0);
