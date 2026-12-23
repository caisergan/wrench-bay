// createCar for the new cars. (Work in progress: see docs/asset-remake/progress/cars.md.)
import * as THREE from 'three';
import { Kit, shadowMesh } from './kit-mesh.js';
import { Shape } from './kit-body.js';
import { Sampler } from './kit-skin.js';
import { carMat } from './kit-mat.js';
import { wheelGeo } from './kit-wheel.js';

const built = new Map();
/** Everything one type shares between all its cars: shape, skin, sampler. */
export function typeKit(spec) {
  let t = built.get(spec.id);
  if (!t) {
    const k = new Kit(), shape = new Shape(spec);
    spec.build(k, shape);
    if (spec.details) spec.details(k, shape, new Sampler(k.finish().tris));
    const skin = k.finish().setShadow(shape.shadowKit());
    built.set(spec.id, t = { spec, shape, skin, sampler: new Sampler(skin.tris) });
  }
  return t;
}

export function createCar(spec, look) {
  const T = typeKit(spec), s = spec;
  const group = new THREE.Group(), tow = new THREE.Group(), chassis = new THREE.Group();
  group.add(tow); tow.add(chassis);
  const body = shadowMesh(new THREE.Mesh(T.skin.geometry(s.palette(look), ['body', 'hood', 'doorL', 'doorR']), carMat));
  body.castShadow = body.receiveShadow = true;
  chassis.add(body);
  const wheels = [];
  for (const [sx, front] of [[-1, true], [1, true], [-1, false], [1, false]]) {
    const r = front ? s.rf ?? s.r : s.r, w = front ? s.wrf ?? s.wr : s.wr;
    const m = new THREE.Mesh(wheelGeo(r, w, s.rim, s.hub, sx), carMat);
    m.castShadow = false;   // in the body's shadow stand-in
    m.position.set(sx * (front ? s.wxf ?? s.wx : s.wx), r, front ? s.ax : s.axR);
    tow.add(m); wheels.push(m);
  }
  const nop = () => {};
  return { group, look, body, wheels, update: (dt, sp) => { for (const w of wheels) w.rotation.x += sp * dt / s.r; }, setProblems: nop, setTyreStory: nop };
}
