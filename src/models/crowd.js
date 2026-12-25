// Equal things in one draw call: parts on the shelves, bundles of cash, coins, the lifts' arms. Every one of them stays an ordinary Mesh the
// game moves, scales, hides and takes away as it likes. Just before the picture is drawn, gather() looks which of them are to be seen, writes
// their places into one InstancedMesh per shape and material, and the single meshes step aside for this frame.
//   crowd(mesh)      this mesh may be drawn together with its likes (shared geometry, shared opaque material, never disposed one by one)
//   rowSeen(mesh)    an InstancedMesh that is drawn only while one of its pieces is in the picture
//   gather(...)      called by the engine from scene.onBeforeRender, when all matrices are fresh
// In any other scene (pictures for the menus, the lab) nothing calls gather and they are plain meshes.
import * as THREE from 'three';

const moves = THREE.Object3D.prototype.updateMatrixWorld;
let tick = 1, seen = [];                    // meshes whose matrix was brought up to date since the last gather
const rows = new Map(), mats = new Map();   // geometry -> [row], material -> its copy for rows
const _s = new THREE.Sphere();

// Every mesh that hangs in a scene passes here once a frame: that is the list, nothing has to be registered or signed off.
function matrixWorld(force) { moves.call(this, force); if (this.crowdSeen !== tick) { this.crowdSeen = tick; seen.push(this); } }
function inFrustum(f) { return this.crowdDrawn === tick ? false : THREE.Mesh.prototype.intersectsFrustum.call(this, f); }

export function crowd(mesh) {
  mesh.updateMatrixWorld = matrixWorld; mesh.intersectsFrustum = inFrustum; mesh.crowdSeen = mesh.crowdDrawn = 0;
  return mesh;
}
function anySeen(f) {
  const a = this.instanceMatrix.array, g = this.geometry; if (g.boundingSphere === null) g.computeBoundingSphere();
  const r = g.boundingSphere.radius + g.boundingSphere.center.length();
  for (let i = 0, k = 0; i < this.count; i++, k += 16) {
    const s = Math.sqrt(Math.max(a[k] ** 2 + a[k + 1] ** 2 + a[k + 2] ** 2, a[k + 4] ** 2 + a[k + 5] ** 2 + a[k + 6] ** 2, a[k + 8] ** 2 + a[k + 9] ** 2 + a[k + 10] ** 2)); if (s < 2e-4) continue;
    _s.center.set(a[k + 12], a[k + 13], a[k + 14]); _s.radius = r * s; _s.applyMatrix4(this.matrixWorld);
    if (f.intersectsSphere(_s) && (!f.isReach || f.reaches(_s))) return true;
  }
  return false;
}
/** For rows whose pieces move about (drops, smoke, fish): out of the picture means none of them is in it. */
export function rowSeen(mesh) { mesh.frustumCulled = true; mesh.intersectsFrustum = anySeen; return mesh; }
/** Rows have a material of their own: three works a shader out again whenever one material goes from a mesh to a row and back. */
function rowMaterial(m) {
  let r = mats.get(m);
  if (!r) { r = m.userData.row ? m.userData.row() : m.clone(); r.onBeforeCompile = m.onBeforeCompile; r.customProgramCacheKey = m.customProgramCacheKey; r.name = (m.name || 'solid') + '-row'; r.of = m.version; mats.set(m, r); }
  return r;
}
/** What the game changes on a material while it plays (lamps, colours) goes for its copy too. */
function sync(r, m) {
  if (m.color) r.color.copy(m.color);
  if (m.emissive) { r.emissive.copy(m.emissive); r.emissiveIntensity = m.emissiveIntensity; }
  r.visible = m.visible; if (r.map !== m.map) { r.map = m.map; r.of = -1; }
  if (r.of !== m.version) { r.of = m.version; r.needsUpdate = true; }
}
/** A shader of our own takes part when it brings its material for rows (userData.row): the row then belongs to one owner (userData.town), whose values it shows. */
const fits = (m, o) => !Array.isArray(m) && !m.transparent && !m.alphaTest && (!m.isShaderMaterial || (m.userData.row && !(o.userData.town.deep > 1.5)));
const ownerOf = (o) => (o.material.isShaderMaterial ? o.userData.town : null), IDLE = 600;
class Row {
  constructor(o, depth) { this.geometry = o.geometry; this.material = o.material; this.cast = o.castShadow; this.receive = o.receiveShadow; this.order = o.renderOrder; this.owner = ownerOf(o); this.kind = this.owner && o.userData.kind; this.feed = this.owner && o.onBeforeRender; this.idle = 0; this.depth = depth; this.near = []; this.far = []; this.mesh = null; }
  is(o) { return o.material === this.material && o.castShadow === this.cast && o.receiveShadow === this.receive && o.renderOrder === this.order && ownerOf(o) === this.owner && (!this.owner || o.userData.kind === this.kind); }
  /** The InstancedMesh with room for n. */
  room(n, scene) {
    if (this.mesh && this.mesh.instanceMatrix.count >= n) return this.mesh;
    if (this.mesh) { scene.remove(this.mesh); this.mesh.dispose(); }
    const row = this, m = this.mesh = new THREE.InstancedMesh(this.geometry, rowMaterial(this.material), this.owner ? 4 : Math.max(8, Math.ceil(n * 1.5)));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = this.cast; m.receiveShadow = this.receive; m.renderOrder = this.order; m.frustumCulled = false;
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.name = 'crowd'; m.customDepthMaterial = this.depth; m.raycast = () => {};
    // those in the picture come first, those that only throw a shadow into it after them
    const feed = this.feed; if (feed) { m.userData.town = this.owner; m.userData.kind = this.kind; }
    m.onBeforeRender = feed ? function (...a) { m.count = row.inView; feed.apply(m, a); } : () => { m.count = this.inView; }; m.onBeforeShadow = () => { m.count = this.total; };
    scene.add(m);
    return m;
  }
  drop(scene) { if (this.mesh) { scene.remove(this.mesh); this.mesh.dispose(); this.mesh = null; } }
  fill(scene) {
    const { near, far } = this; this.inView = near.length; this.total = near.length + far.length;
    if (this.total < 2) { if (this.mesh) this.mesh.visible = false; return; }        // one alone is drawn as it is
    const m = this.room(this.total, scene); sync(m.material, this.material); const a = m.instanceMatrix.array; let k = 0, changed = false;
    for (const list of [near, far]) for (let i = 0; i < list.length; i++, k += 16) {
      const o = list[i], e = o.matrixWorld.elements; o.crowdDrawn = tick;
      for (let j = 0; j < 16; j++) { const v = Math.fround(e[j]); if (a[k + j] !== v) { a[k + j] = v; changed = true; } }
    }
    m.count = this.total; m.visible = true;                                          // (what stands still is not sent again)
    if (changed) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, k); m.instanceMatrix.needsUpdate = true; }
  }
}
/** Everybody stands for himself again (the switch perf.savings). */
export function scatter() { tick++; seen = []; for (const of of rows.values()) for (const r of of) if (r.mesh) r.mesh.visible = false; }
function hangsIn(o, scene) { for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene) return true; } return false; }

/** inPicture(ball) and shadowInPicture(ball): is a ball in world space seen, does its shadow fall into the picture? depth = material of the shadow pass. */
export function gather(scene, inPicture, shadowInPicture, depth) {
  const list = seen, used = []; seen = []; tick++;
  for (let i = 0; i < list.length; i++) {
    const o = list[i], g = o.geometry;
    if (!o.visible || !fits(o.material, o) || !o.frustumCulled || !hangsIn(o, scene)) continue;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    const near = !g.userData.shade && inPicture(_s), far = !near && o.castShadow && shadowInPicture(_s);
    if (!near && !far) continue;
    let of = rows.get(g); if (!of) rows.set(g, of = []);
    let r = null; for (const q of of) if (q.is(o)) { r = q; break; }
    if (!r) of.push(r = new Row(o, depth));
    if (!r.live) { r.live = true; used.push(r); }
    (near ? r.near : r.far).push(o);
  }
  for (const [g, of] of rows) {                                                      // a row nobody needed for ten seconds goes (cars come and drive away)
    for (let i = of.length - 1; i >= 0; i--) { const r = of[i]; if (r.live) { r.idle = 0; continue; } if (r.mesh) r.mesh.visible = false; if (++r.idle > IDLE) { r.drop(scene); of.splice(i, 1); } }
    if (!of.length) rows.delete(g);
  }
  for (const r of used) { r.fill(scene); r.near.length = r.far.length = 0; r.live = false; }
}
