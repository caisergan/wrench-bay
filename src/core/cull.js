// Is it in the picture? three asks a ball around each mesh. For a hall, a street of 30 m or the sea the ball is far bigger than the thing, so
// they were drawn in views that show nothing of them. Big meshes are asked by their box as well (turned with them, a little margin for
// what the shaders move: leaves, water). The shadow pass asks the same way: does the box, swept along the sunlight, touch the picture?
import * as THREE from 'three';

const BIG = 2, MARGIN = 0.35;
/** game: the engine is drawing its own picture just now (scene.onBeforeRender .. onAfterRender), not one for a menu or the lab. */
export const now = { game: false, boxes: true };
// Seen from far away (the ferry's voyage: the whole town at once) most meshes are parts, tools and handles a few pixels wide, and they are half the draw calls.
/** small: whatever has a smaller radius than this share of half the picture's height is left out (0 = nothing is). Set by engine.setFarView(). */
export const far = { small: 0, x: 0, y: 0, z: 0, k: 1 };
/** The engine, once a picture: from where it is seen. */
export function lookFrom(camera) { const e = camera.matrixWorld.elements; far.x = e[12]; far.y = e[13]; far.z = e[14]; far.k = far.small * Math.tan((camera.fov * Math.PI) / 360); }
export function tooSmall(ball) { if (!far.small) return false; const c = ball.center, x = c.x - far.x, y = c.y - far.y, z = c.z - far.z, r = ball.radius; return r * r < far.k * far.k * (x * x + y * y + z * z); }
const _b = new THREE.Sphere();
const boxes = new WeakMap();        // geometry -> { v: version of the positions the box was made of, c, h } or null (moving vertices)
function boxOf(g) {
  const p = g.attributes.position; let b = boxes.get(g);
  if (b === undefined) { const q = new THREE.Box3().setFromBufferAttribute(p); b = { v: p.version, c: q.getCenter(new THREE.Vector3()), h: q.getSize(new THREE.Vector3()).multiplyScalar(0.5) }; boxes.set(g, b); }
  return b && b.v === p.version ? b : null;
}
const plain = THREE.Mesh.prototype.intersectsFrustum;
/** How far the box reaches over a plane's inner side (negative: all of it is outside). */
const over = (n, w, cx, cy, cz, e, h) => n.x * cx + n.y * cy + n.z * cz + w
  + Math.abs(n.x * e[0] + n.y * e[1] + n.z * e[2]) * h.x + Math.abs(n.x * e[4] + n.y * e[5] + n.z * e[6]) * h.y + Math.abs(n.x * e[8] + n.y * e[9] + n.z * e[10]) * h.z;
export function boxSeen(f, mesh) {
  const b = boxOf(mesh.geometry); if (!b) return true;
  const e = mesh.matrixWorld.elements, { c, h } = b, cx = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], cy = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13], cz = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
  for (const p of f.planes) if (over(p.normal, p.constant, cx, cy, cz, e, h) < -MARGIN) return false;
  if (!f.isReach || !f.on) return true;
  const top = cy + Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z, far = f.fallFrom(top);
  for (const p of f.sides) { const d = over(p, p.w, cx, cy, cz, e, h); if (d < -MARGIN && d + p.run * far < -MARGIN) return false; }
  return true;
}
// A plain shape hidden inside the real one that only throws its shadow (geometry.userData.shade) has no business in the picture.
THREE.Mesh.prototype.intersectsFrustum = function (f) {
  if (now.game && !f.isReach && this.geometry.userData.shade) return false;
  if (!plain.call(this, f)) return false;
  if (far.small && now.game && !f.isReach && !this.isInstancedMesh && tooSmall(_b.copy(this.boundingSphere || this.geometry.boundingSphere).applyMatrix4(this.matrixWorld))) return false;
  return !now.boxes || this.isSkinnedMesh || this.isInstancedMesh || !(this.geometry.boundingSphere?.radius > BIG) || boxSeen(f, this);
};
