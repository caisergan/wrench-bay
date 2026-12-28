// Exhaust smoke of an old engine: soft toy balls that come out of the pipe, roll on, swell and thin out. Slower and heavier than fx.poof:
// a bang leaves a cloud that hangs there for a moment. One draw call, only while there is smoke.
//   const s = createSmoke(); parent.add(s.group); s.puff({ x, y, z }, { x, z }, { n, color, size, life, speed }); s.update(dt); s.dispose()
import * as THREE from 'three';
import { rowSeen } from '../crowd.js';

const MAX = 48, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const rnd = (a, b) => a + Math.random() * (b - a);
export function createSmoke() {
  const geo = new THREE.SphereGeometry(1, 12, 9), mat = new THREE.MeshLambertMaterial({ emissive: 0x3a3c3f });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.count = 0; mesh.castShadow = true; rowSeen(mesh); mesh.visible = false;
  const list = [];
  return {
    group: mesh,
    get live() { return list.length; },
    /** dir: unit vector on the ground the pipe points to. */
    puff(at, dir, { n = 3, color = 0x9aa0a6, size = 0.16, life = 0.9, speed = 1.4 } = {}) {
      for (let i = 0; i < n && list.length < MAX; i++) {
        const v = speed * rnd(0.45, 1.15), w = rnd(-1, 1) * speed * 0.42;
        list.push({ x: at.x, y: at.y, z: at.z, vx: dir.x * v + dir.z * w, vz: dir.z * v - dir.x * w, vy: rnd(0.1, 1.1) * Math.sqrt(speed), t: -i * 0.035, life: life * rnd(0.75, 1.2), s: size * rnd(0.7, 1.25), c: color, r: rnd(0, 6) });
      }
    },
    update(dt) {
      if (!list.length) { mesh.visible = false; return; }
      let k = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        if ((p.t += dt) < 0) continue;
        if (p.t >= p.life) { list.splice(i, 1); continue; }
        const d = Math.exp(-2.6 * dt); p.vx *= d; p.vz *= d; p.vy += (0.42 - p.vy) * (1 - d);
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const u = p.t / p.life, s = p.s * (0.5 + 1.1 * Math.min(1, u * 2.6)) * (u > 0.45 ? 1 - ((u - 0.45) / 0.55) ** 1.5 : 1);
        _q.setFromAxisAngle(_s.set(0.4, 1, 0.2).normalize(), p.r + p.t * 1.5);
        mesh.setMatrixAt(k, _m.compose(_p.set(p.x, Math.max(p.y, s * 0.6), p.z), _q, _s.setScalar(Math.max(0.001, s))));
        mesh.setColorAt(k++, _c.set(p.c).lerp(WHITE, 0.45 * u));
      }
      mesh.count = k; mesh.visible = k > 0;
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
const WHITE = new THREE.Color(0xf2f0ea);
