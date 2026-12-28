// Hands of the hall clock: real time of day. One mesh, redrawn from three bars, so it costs a single draw call.
import * as THREE from 'three';
import { LAYOUT as L } from '../../config.js';
import { softMat } from './sculpt.js';
import { linear, TONE } from './color.js';

const HANDS = [[0.13, 0.034, 0, TONE.navy], [0.2, 0.026, 0.004, TONE.navy], [0.21, 0.012, 0.008, TONE.coral]];   // length, width, lift, colour
export function wallClock(parent, x = 0, y = 1.95, z = L.walls.minZ + 0.118) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(36), nor = new Float32Array(36), col = new Float32Array(36), idx = [];
  HANDS.forEach(([, , , c], i) => { for (let v = 0; v < 4; v++) { nor[(i * 4 + v) * 3 + 2] = 1; col.set(linear(c), (i * 4 + v) * 3); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.3);
  const m = new THREE.Mesh(geo, softMat);
  m.position.set(x, y, z); m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = true; parent.add(m);
  let last = -1;
  const turn = [0, 0, 0];
  function update() {
    const d = Date.now(), q = Math.floor(d / 125);             // eight steps a second are plenty for a hand 6 pixels long
    if (q === last) return;
    last = q;
    const s = ((d / 1000) - new Date(d).getTimezoneOffset() * 60) % 43200;
    turn[0] = s / 43200; turn[1] = (s % 3600) / 3600; turn[2] = (s % 60) / 60;
    for (let i = 0; i < 3; i++) {
      const [l, w, lift] = HANDS[i], a = turn[i] * Math.PI * 2, sx = Math.sin(a), cx = Math.cos(a), b = -l * 0.18;
      for (let v = 0; v < 4; v++) { const px = (v === 0 || v === 3 ? -w : w) / 2, py = v < 2 ? b : l, o = (i * 4 + v) * 3; pos[o] = px * cx + py * sx; pos[o + 1] = -px * sx + py * cx; pos[o + 2] = lift; }
    }
    geo.attributes.position.needsUpdate = true;
  }
  update();
  return { mesh: m, update };
}
