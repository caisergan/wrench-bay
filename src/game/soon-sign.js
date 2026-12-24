// "OPENING SOON" sign for a place that is not for sale yet (PROPERTIES[id].soon): the for-sale sign's posts and board
// with its own face, and without the BUY plate. Same handle as M.createForSaleSign(): { group, update(dt) }.
import * as THREE from 'three';
import * as M from '../models/index.js';

const W = 1.56, H = 0.96;          // the for-sale board's face ...
const Y = 1.34, Z = 0.116;         // ... and where it sits; 8 mm in front of it, so the two never flicker
let mat = null;

function draw(g, w, h) {
  g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a9d8f'; g.fillRect(0, 0, w, 118);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff6e6'; g.font = '700 76px Fredoka, system-ui, sans-serif'; g.fillText('OPENING', w / 2, 66, w - 60);
  g.fillStyle = '#2f4858'; g.font = '700 150px Fredoka, system-ui, sans-serif'; g.fillText('SOON', w / 2, 220, w - 60);
  g.strokeStyle = '#2f4858'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
}
function boardMaterial() {
  if (mat) return mat;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const g = c.getContext('2d');
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  document.fonts?.ready?.then(() => { draw(g, c.width, c.height); t.needsUpdate = true; });
  mat = new THREE.MeshLambertMaterial({ map: t });
  return mat;
}

export function createSoonSign() {
  const sign = M.createForSaleSign?.();
  const group = sign?.group || new THREE.Group();
  for (const c of group.children) if (c.isGroup) c.visible = false;     // the hanging BUY plate
  const board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), boardMaterial());
  board.position.set(0, Y, Z);
  board.receiveShadow = true;
  group.add(board);
  return { group, update() {} };
}
