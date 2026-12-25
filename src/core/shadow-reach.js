// The shadow pass draws only what can throw a shadow INTO the picture. The sun's box is 40 x 40 m, the phone shows a third of it: most
// people, cars and parts in the box stand beside or behind the camera, and their shadows land where nobody looks. A caster counts when the
// tube its shape sweeps towards the sun's far side, down to the lowest ground, touches the camera's picture. What is left out changes no pixel.
import * as THREE from 'three';

const LOWEST = -3;          // the sea bed: no shadow is seen further down
const MARGIN = 0.12;        // soft edge of the shadow filter
const _s = new THREE.Sphere(), _m = new THREE.Matrix4(), _f = new THREE.Frustum();
// three has one depth material for everything and works out its shader again each time a figure with bones or a row of copies follows a plain
// mesh, up to 100 times a frame. One of their own for each kind ends that. (three copies side, map and so on into them for every object.)
const skinDepth = new THREE.MeshDepthMaterial();
export const rowDepth = new THREE.MeshDepthMaterial();

class Reach extends THREE.Frustum {
  constructor() { super(); this.fall = new THREE.Vector3(0, -1, 0); this.sides = []; this.on = this.isReach = true; }
  /** camera: whose picture; fall: the way sunlight travels (unit vector, y < 0). Call when both have moved. */
  aim(camera, fall) {
    this.fall.copy(fall);
    _f.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    this.sides = _f.planes.slice(0, 4).map((p) => ({ x: p.normal.x, y: p.normal.y, z: p.normal.z, w: p.constant, run: p.normal.dot(fall) }));
  }
  /** How far light runs on from this height until nothing more is seen. */
  fallFrom(y) { return Math.max(0, (y - LOWEST) / -this.fall.y); }
  /** Is this ball in the picture itself? (after aim) */
  inPicture(ball) { for (const p of _f.planes) if (p.distanceToPoint(ball.center) < -ball.radius) return false; return true; }
  /** Does the shadow of this ball (world space) reach the picture? */
  reaches(ball) {
    if (!this.on) return true;
    const c = ball.center, r = ball.radius + MARGIN, far = this.fallFrom(c.y);
    for (const p of this.sides) { const d = p.x * c.x + p.y * c.y + p.z * c.z + p.w; if (d < -r && d + p.run * far < -r) return false; }
    return true;
  }
  intersectsObject(o) {
    if (o.isSkinnedMesh && !o.customDepthMaterial) o.customDepthMaterial = skinDepth;
    if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); _s.copy(o.boundingSphere); }
    else { if (o.geometry.boundingSphere === null) o.geometry.computeBoundingSphere(); _s.copy(o.geometry.boundingSphere); }
    _s.applyMatrix4(o.matrixWorld);
    return this.intersectsSphere(_s) && this.reaches(_s);
  }
}
/**
 * The sun's shadow map, made here instead of by three: three puts a 32 bit colour picture beside the depth that nobody ever reads, and depth in
 * 32 bits. At 2048 x 2048 that is 32 MB written every frame; one byte of colour and 16 bits of depth (1 mm steps over 60 m) make it 12.
 */
export function shadowMap(shadow) {
  const { x: w, y: h } = shadow.mapSize;
  if (shadow.map) { if (shadow.map.width === w && shadow.map.height === h) return; shadow.map.depthTexture?.dispose(); shadow.map.dispose(); }
  const t = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  const d = t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedShortType);
  d.name = 'sun.shadowMap'; d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  shadow.map = t;
}
/**
 * Make this light's shadow pass skip what throws nothing into the picture. Returns the Reach (`on` switches it, for comparisons).
 * scene.onBeforeRender must tell it whose picture comes next: reach.camera = camera.
 */
export function reachOf(light, camera, dir) {
  const reach = new Reach(), fall = dir.clone().negate(), sh = light.shadow;
  reach.camera = camera; reach.look = () => reach.aim(reach.camera, fall);
  sh.getFrustum = () => { reach.copy(sh._frustum); reach.aim(reach.camera, fall); return reach; };
  return reach;
}
