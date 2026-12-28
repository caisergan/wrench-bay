// How far each car's front door can open on the garage lift, measured on the real meshes (door vertices against the lift's post).
// node docs/asset-remake/tools/cars-test/door-room.mjs
import { loadModels, REPO } from '../../../../tools/asset-check/lib/load.mjs';
const M = await loadModels(REPO), { THREE, C } = M, V = THREE.Vector3;
const { DOORS } = await import('../../../../src/models/people/doors.js'), { createLift } = await import('../../../../src/models/world/lift.js');
const lift = createLift(), P = lift.group.children[0].geometry.attributes.position;
for (const s of [-1, 1]) { const b = { x0: 9, z0: 9, z1: -9, n: 0 }; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * s, y = P.getY(i), z = P.getZ(i); if (x > 0.5 && y > 0.3 && y < 1.5) { b.x0 = Math.min(b.x0, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.n++; } } console.log('post', s, JSON.stringify(b)); }
for (const t of Object.keys(DOORS).filter((t) => !t.startsWith('tow'))) {
  const car = C.createCar({ type: t }), K = DOORS[t]; car.setDoor('L', true); for (let i = 0; i < 60; i++) car.update(1 / 60, 0); car.group.updateMatrixWorld(true);
  let piv = null; car.group.traverse((o) => { if (Math.abs(o.position.x - K.hx) < 1e-4 && Math.abs(o.position.z - K.hz) < 1e-3 && Math.abs(o.rotation.y) > 0.1) piv = o; });
  const pts = []; piv.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, p = g.attributes.position, ix = g.index, r = g.drawRange, seen = new Set(), n = ix ? Math.min(ix.count, r.start + r.count) : p.count; for (let i = r.start; i < n; i++) seen.add(ix ? ix.getX(i) : i); for (const i of seen) { const v = new V().fromBufferAttribute(p, i).applyMatrix4(o.matrix); pts.push(v); } });
  const y = pts.map((p) => p.y), x = pts.map((p) => p.x), z = pts.map((p) => p.z);
  // largest angle at which nothing has come within 2 cm of the post
  let a = 0; const hit = (a) => pts.some((p) => { const X = K.hx + Math.cos(a) * p.x - Math.sin(a) * p.z, Z = K.hz + Math.sin(a) * p.x + Math.cos(a) * p.z; return X > 0.98 && Math.abs(Z) < 0.17; });
  while (a < K.open && !hit(a + 0.01)) a += 0.01;
  // the hinge of the lift's arm stands before the post: how deep does the door's lower edge reach into it?
  const top = 0.335; let deep = 0, first = 9; for (let b = 0; b <= a; b += 0.02) for (const p of pts) { const X = K.hx + Math.cos(b) * p.x - Math.sin(b) * p.z, Z = K.hz + Math.sin(b) * p.x + Math.cos(b) * p.z; if (p.y < top && Math.hypot(X - 0.93, Math.abs(Z) - 0.1) < (p.y < 0.305 ? 0.092 : 0.04)) { deep = Math.max(deep, top - p.y); first = Math.min(first, b); } }
  const R = K.hz - K.rear, gap = 2 * R * Math.sin(a / 2);
  console.log(t.padEnd(9), `max ${K.open} post stops at ${a.toFixed(2)} (${(a / K.open).toFixed(2)}) gap ${(gap * 100).toFixed(0)} cm | arm hinge: ${deep ? `${(deep * 100).toFixed(1)} cm deep from ${first.toFixed(2)}` : 'free'} | door x ${Math.min(...x).toFixed(3)}..${Math.max(...x).toFixed(3)} z ${Math.min(...z).toFixed(3)}..${Math.max(...z).toFixed(3)} y ${Math.min(...y).toFixed(2)}..${Math.max(...y).toFixed(2)} | table out ${(K.x - K.hx).toFixed(3)} R ${R.toFixed(3)}`);
}
