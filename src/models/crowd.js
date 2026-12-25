// Equal things in one draw call: parts on the shelves, bundles of cash, coins, the lifts' arms. Every one of them stays an ordinary Mesh the
// game moves, scales, hides and takes away as it likes. Just before the picture is drawn, gather() looks which of them are to be seen, writes
// their places into one InstancedMesh per shape and material, and the single meshes step aside for this frame.
//   crowd(mesh)      this mesh may be drawn together with its likes (shared geometry, shared opaque material, never disposed one by one)
//   gather(...)      called by the engine from scene.onBeforeRender, when all matrices are fresh
// In any other scene (pictures for the menus, the lab) nothing calls gather and they are plain meshes.
import * as THREE from 'three';

const draws = THREE.Mesh.prototype.intersectsFrustum, moves = THREE.Object3D.prototype.updateMatrixWorld;
let tick = 1, seen = [];                    // meshes whose matrix was brought up to date since the last gather
const rows = new Map(), mats = new Map();   // geometry -> [row], material -> its copy for rows
const _s = new THREE.Sphere();
const stats = { rows: 0, members: 0 };
export const crowdStats = stats;

// Every mesh that hangs in a scene passes here once a frame: that is the list, nothing has to be registered or signed off.
function matrixWorld(force) { moves.call(this, force); if (this.crowdSeen !== tick) { this.crowdSeen = tick; seen.push(this); } }
function inFrustum(f) { return this.crowdDrawn === tick ? false : draws.call(this, f); }

export function crowd(mesh) {
  mesh.updateMatrixWorld = matrixWorld; mesh.intersectsFrustum = inFrustum; mesh.crowdSeen = mesh.crowdDrawn = 0;
  return mesh;
}
/** Rows have a material of their own: three works a shader out again whenever one material goes from a mesh to a row and back. */
function rowMaterial(m) {
  let r = mats.get(m);
  if (!r) { r = m.clone(); r.onBeforeCompile = m.onBeforeCompile; r.customProgramCacheKey = m.customProgramCacheKey; r.name = (m.name || 'solid') + '-row'; mats.set(m, r); }
  return r;
}
class Row {
  constructor(o, depth) { this.geometry = o.geometry; this.material = o.material; this.cast = o.castShadow; this.receive = o.receiveShadow; this.order = o.renderOrder; this.depth = depth; this.near = []; this.far = []; this.mesh = null; }
  is(o) { return o.material === this.material && o.castShadow === this.cast && o.receiveShadow === this.receive && o.renderOrder === this.order; }
  /** The InstancedMesh with room for n. */
  room(n, scene) {
    if (this.mesh && this.mesh.instanceMatrix.count >= n) return this.mesh;
    if (this.mesh) { scene.remove(this.mesh); this.mesh.dispose(); }
    const m = this.mesh = new THREE.InstancedMesh(this.geometry, rowMaterial(this.material), Math.max(8, Math.ceil(n * 1.5)));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = this.cast; m.receiveShadow = this.receive; m.renderOrder = this.order; m.frustumCulled = false;
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.name = 'crowd'; m.customDepthMaterial = this.depth; m.raycast = () => {};
    // those in the picture come first, those that only throw a shadow into it after them
    m.onBeforeRender = () => { m.count = this.inView; }; m.onBeforeShadow = () => { m.count = this.total; };
    scene.add(m);
    return m;
  }
  fill(scene) {
    const { near, far } = this; this.inView = near.length; this.total = near.length + far.length;
    if (this.total < 2) { if (this.mesh) this.mesh.visible = false; return; }        // one alone is drawn as it is
    const m = this.room(this.total, scene), a = m.instanceMatrix.array; let k = 0, changed = false;
    for (const list of [near, far]) for (let i = 0; i < list.length; i++, k += 16) {
      const o = list[i], e = o.matrixWorld.elements; o.crowdDrawn = tick;
      for (let j = 0; j < 16; j++) { const v = Math.fround(e[j]); if (a[k + j] !== v) { a[k + j] = v; changed = true; } }
    }
    m.count = this.total; m.visible = true;                                          // (what stands still is not sent again)
    if (changed) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, k); m.instanceMatrix.needsUpdate = true; }
    stats.rows++; stats.members += this.total;
  }
}
function hangsIn(o, scene) { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene) return true; } return false; }

/** inPicture(ball) and shadowInPicture(ball): is a ball in world space seen, does its shadow fall into the picture? depth = material of the shadow pass. */
export function gather(scene, inPicture, shadowInPicture, depth) {
  const list = seen, used = []; seen = []; tick++; stats.rows = stats.members = 0;
  for (let i = 0; i < list.length; i++) {
    const o = list[i], g = o.geometry;
    if (!o.visible || o.material.transparent || !o.frustumCulled || !hangsIn(o, scene)) continue;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    const near = inPicture(_s), far = !near && o.castShadow && shadowInPicture(_s);
    if (!near && !far) continue;
    let of = rows.get(g); if (!of) rows.set(g, of = []);
    let r = null; for (const q of of) if (q.is(o)) { r = q; break; }
    if (!r) of.push(r = new Row(o, depth));
    if (!r.live) { r.live = true; used.push(r); }
    (near ? r.near : r.far).push(o);
  }
  for (const of of rows.values()) for (const r of of) if (!r.live && r.mesh) r.mesh.visible = false;
  for (const r of used) { r.fill(scene); r.near.length = r.far.length = 0; r.live = false; }
}
