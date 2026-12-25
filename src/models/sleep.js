// People and cars nobody sees cost nothing to draw. A person is 30 bones and a dozen groups, a car 25 objects: with 20 of each in town, two
// thirds of all objects hang on figures that are mostly out of the picture, and three works out every matrix and asks every part, twice a frame.
//   figure(group, r)   everything on this group stays within r metres of it (what it carries, smoke, shadows are thought of)
//   beginFrame(sees)   the engine, just before it draws: sees(ball) = is it in the picture, or does its shadow fall into it?
//   endFrame()         right after
// While the picture is drawn, a figure out of sight keeps its own place up to date, and what hangs on it waits. The game itself never notices:
// group.visible is what it was before and after, and getWorldPosition, localToWorld and so on bring the way down to a part up to date themselves.
import * as THREE from 'three';

const moves = THREE.Object3D.prototype.updateMatrixWorld, asleep = [], _b = new THREE.Sphere();
let sees = null;
function figureWorld(force) {
  if (!sees) { moves.call(this, force); return; }
  if (!this.visible) return;
  if (this.matrixAutoUpdate) this.updateMatrix();
  if (this.matrixWorldNeedsUpdate || force) { if (this.parent) this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); else this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; }
  const e = this.matrixWorld.elements; _b.center.set(e[12], e[13] + 1, e[14]); _b.radius = this.figureR;
  if (sees(_b)) { for (const c of this.children) c.updateMatrixWorld(true); }
  else { this.visible = false; asleep.push(this); }
}
export function figure(group, r) { group.figureR = r; group.updateMatrixWorld = figureWorld; return group; }
export function beginFrame(fn) { if (asleep.length) endFrame(); sees = fn; }
export function endFrame() { sees = null; for (const g of asleep) g.visible = true; asleep.length = 0; }
