// Where the garage cat can sleep on a car: the calmest piece of its bonnet, found once per type on the body itself (as the tank flap in flap.js).
// A car without a bonnet a cat fits on offers its boot lid or its roof instead, when a cat can jump that high.
import * as THREE from 'three';

const places = new Map(), HALF = 0.245, STEP = 0.035, NOSE = 0.5, EDGE = 0.42;
const bodyOf = (car) => car.group.children[0]?.children[0]?.children[0];             // group > tow > chassis > body (cars/build.js)

/** Heights of everything seen from straight above, on a grid of STEP over the car. */
function relief(mesh) {
  const p = mesh.geometry.attributes.position, ix = mesh.geometry.index, nx = 45, nz = 87, H = new Float32Array(nx * nz).fill(-1), x0 = -((nx - 1) / 2) * STEP, z0 = -((nz - 1) / 2) * STEP;
  for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)), ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c), d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-10) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / STEP)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / STEP)), j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0) / STEP)), j1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - z0) / STEP));
    for (let u = i0; u <= i1; u++) for (let v = j0; v <= j1; v++) {
      const x = x0 + u * STEP, z = z0 + v * STEP, l = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, m = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, k = 1 - l - m; if (l < -1e-4 || m < -1e-4 || k < -1e-4) continue;
      const y = p.getY(a) * l + p.getY(b) * m + p.getY(c) * k; if (y > H[u * nz + v]) H[u * nz + v] = y;
    }
  }
  return { at: (x, z) => { const u = Math.round((x - x0) / STEP), v = Math.round((z - z0) / STEP); return u < 0 || v < 0 || u >= nx || v >= nz ? -1 : H[u * nz + v]; } };
}
/** The plane under a sleeping cat at (0, z): height, slope along the car, how far the metal stands out of it. */
function bed(R, z) {
  let n = 0, sy = 0, sz = 0, szz = 0, syz = 0; const q = [];
  for (let x = -HALF; x <= HALF + 1e-6; x += STEP) for (let d = -HALF; d <= HALF + 1e-6; d += STEP) { if (x * x + d * d > HALF * HALF * 1.05) continue; const y = R.at(x, z + d); if (y < 0.3) return null; q.push([d, y]); n++; sy += y; sz += d; szz += d * d; syz += d * y; }
  const k = (n * syz - sz * sy) / (n * szz - sz * sz), y0 = (sy - k * sz) / n; let out = 0, deep = 0; for (const [d, y] of q) { out = Math.max(out, y - y0 - k * d); deep = Math.max(deep, y0 + k * d - y); }
  return { y: y0 + out * 0.6, slope: k, rough: out + deep };
}
/** The place on this type, car space: { on: 'bonnet' | 'boot' | 'roof', y, z, slope } or null. */
export function catPlace(car) {
  const L = car.look, key = [L.type, L.vip ? 1 : 0, L.service ?? ''].join('|'); if (places.has(key)) return places.get(key);
  const R = relief(bodyOf(car)); let best = null, score = Infinity, front = 1.4; while (front > 0.5 && R.at(0, front) < 0.3) front -= STEP;
  for (let z = -1.2; z <= 1.2; z += STEP) {
    const b = bed(R, z); if (!b || b.y > 1.12 || Math.abs(b.slope) > 0.36 || b.rough > 0.1) continue;
    const on = z > 0.35 ? 'bonnet' : z < -0.55 ? 'boot' : 'roof', s = b.rough * 9 + Math.abs(b.slope) * 0.9 + { bonnet: 0, boot: 1.2, roof: 2 }[on]; if (s < score) { score = s; best = { on, y: b.y, z, slope: b.slope, front }; }
  }
  // the edge towards the sides: as far out as the metal goes on at about the same height; there it stands on whatever is highest under its paws
  if (best) { const flat = (x) => { const y = R.at(x, best.z); return y > 0.3 && Math.abs(y - best.y) < 0.13; }; let x = 0.1; while (x < EDGE && flat(x + STEP) && flat(x + 0.12)) x += STEP; let h = 0; for (let e = x - 0.08; e <= x + 0.15; e += STEP) for (let d = -0.1; d <= 0.101; d += STEP) h = Math.max(h, R.at(e, best.z + d)); best.edge = [x, h - 0.012]; }
  places.set(key, best); return best;
}
/**
 * createCatSpot(car) -> null or { on, at(out), up(out), yaw(), from(side, out), edge(side, out) }: where the cat lies (world), the way up of the metal there (world), a
 * good way to turn (lying across the bonnet: both ways, the one with its face to the camera first), and where on the floor it jumps from: 'front' (or behind, for a boot), 'L', 'R'.
 * edge(side, out): where it steps to before it leaps down there again.
 * Up: cat.jump(spot.at(v), { up: spot.up(n), yaw: spot.yaw() }); down: cat.jump(spot.from('L', v), { edge: spot.edge('L', w) }), for a cat whose parent is the world.
 */
export function createCatSpot(car) {
  const p = catPlace(car); if (!p) return null; const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), g = car.group, world = (v) => { g.updateWorldMatrix(true, false); return g.localToWorld(v); };
  return {
    on: p.on, height: p.y,
    at: (out = new THREE.Vector3()) => world(out.set(0, p.y, p.z)),
    up: (out = new THREE.Vector3()) => { g.updateWorldMatrix(true, false); return out.set(0, 1, -p.slope).normalize().applyQuaternion(g.getWorldQuaternion(_q)); },
    edge: (side = 'L', out = new THREE.Vector3()) => world(side === 'front' ? out.set(0, p.y, p.z + (p.on === 'boot' ? -0.15 : 0.15)) : out.set((side === 'L' ? 1 : -1) * p.edge[0], p.edge[1], p.z)),
    yaw: () => { world(_p.set(0, 0, 1)).sub(g.getWorldPosition(new THREE.Vector3())); const a = Math.atan2(_p.x, _p.z), b = a + Math.PI / 2, c = a - Math.PI / 2; return Math.cos(b) > Math.cos(c) ? [b, c] : [c, b]; },
    from: (side = 'front', out = new THREE.Vector3()) => { const v = side === 'front' ? out.set(0, 0, p.on === 'boot' ? -1.4 - NOSE : p.front + NOSE) : out.set((side === 'L' ? 1 : -1) * (0.75 + NOSE + Math.max(0, p.y - 0.8)), 0, p.z); world(v); v.y = g.getWorldPosition(_p).y; return v; },
  };
}
