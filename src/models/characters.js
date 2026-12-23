export * from './people/legacy.js';
import { personGeometry, fullLook, buildOf, vinylMat } from './people/geometry.js';
import { createBones } from './people/skeleton.js';
import * as THREE from 'three';
export function createCharacter(look) {
  const l = fullLook(look), p = buildOf(l), group = new THREE.Group(), R = createBones(p), mesh = new THREE.SkinnedMesh(personGeometry(l, p), vinylMat);
  mesh.castShadow = true; mesh.bind(R.skeleton, new THREE.Matrix4()); mesh.frustumCulled = false;
  const c = new THREE.Object3D(); group.add(R.root, mesh, c);
  const n = () => {};
  return { group, look: l, carryAnchor: c, update: n, setCarrying: n, setSitting: n, setWorking: n, setSpraying: n, setPolishing: n, setWaving: n, setEating: n, setSprayColor: n, setSuit: n, cheer: n, sprayTip: c, bones: R.bones };
}
