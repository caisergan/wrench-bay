import * as THREE from 'three';
import { PLAYER } from '../config.js';
import { ui } from '../ui/index.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Frame-rate independent smoothing factor. */
export const damp = (k, dt) => 1 - Math.exp(-k * dt);

/** Signed shortest difference b - a in (-PI, PI]. */
export function angleDiff(a, b) {
  return ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
}
export function lerpAngle(a, b, k) { return a + angleDiff(a, b) * k; }

/** 950, 1.2K, 34K, 3.4M ... */
export function fmt(n) { return ui.fmt ? ui.fmt(n) : String(Math.round(n)); }

export function disposeTree(obj) {
  obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
}

let dying = new Set(), fresh = false;
/** Everything of these objects that lies on the graphics card: shapes, pictures, bones, rows of copies. Shaders stay, the next town needs the same. */
function onCard(root, each) {
  root.traverse((o) => {
    if (o.geometry) each(o.geometry); if (o.isSkinnedMesh) each(o.skeleton); if (o.isInstancedMesh) each(o);
    for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { for (const k in m) if (m[k]?.isTexture) each(m[k]); for (const k in m.uniforms) if (m.uniforms[k]?.value?.isTexture) each(m.uniforms[k].value); }
  });
}
/**
 * Clears a whole world away, a few things every frame (all at once: 16 ms): disposeSome() does the work. What the world that comes after it shows as well stays; whatever
 * the models keep and need again later is sent to the card again by itself.
 */
export function disposeLater(obj) { onCard(obj, (q) => dying.add(q)); fresh = true; }
export function disposeSome(scene, n = 12) {
  if (!dying.size) return;
  if (fresh) { fresh = false; onCard(scene, (q) => dying.delete(q)); return; }
  for (const q of dying) { if (n-- <= 0) return; dying.delete(q); q.dispose(); }
}

/** Is p (x, z) on a floor mat of size { w, d } centred at c? The player's centre may overhang by PLAYER.matReach. */
export function onMat(p, c, size, reach = PLAYER.matReach) {
  return Math.abs(p.x - c.x) < size.w / 2 + reach && Math.abs(p.z - c.z) < size.d / 2 + reach;
}

/** Remove an Object3D from whatever it is parented to. */
export function detach(o) { if (o && o.parent) o.parent.remove(o); }

/**
 * A UI label with its own world position vector, placed above an anchor point by dy.
 * Newer label methods (setJobs / setPatience / setVip / setIcon) are forwarded defensively.
 */
export class Tag {
  constructor(opts, dy = 2) {
    this.dy = dy;
    this.pos = new THREE.Vector3(0, -100, 0);
    this.label = ui.label({ ...opts, worldPos: this.pos });
    this.visible = true;
  }
  place(x, y, z) { this.pos.set(x, y + this.dy, z); this.label.setPos(this.pos); return this; }
  setText(t) { this.label.setText(t); return this; }
  setVisible(v) { v = !!v; if (v !== this.visible) { this.visible = v; this.label.setVisible(v); } return this; }
  setProgress(p) { this.label.setProgress?.(p); return this; }
  setJobs(j) { this.label.setJobs?.(j); return this; }
  setPatience(p) { this.label.setPatience?.(p); return this; }
  setVip(v) { this.label.setVip?.(v); return this; }
  setIcon(i) { this.label.setIcon?.(i); return this; }
  setBonus(t) { this.label.setBonus?.(t); return this; }
  /** Solid: the bubble stays opaque even while it covers the player (see labels.js seeThrough). */
  setSolid(v) { this.label.setSolid?.(v); return this; }
  /** Any other label method, called only if the label kind has it: tag.call('setStars', [true, null, null]). */
  call(name, ...args) { this.label[name]?.(...args); return this; }
  remove() { this.label.remove(); }
}

/** Short-lived emote bubble that follows an Object3D for `duration` seconds. */
export class Emote {
  constructor() { this.tag = null; this.t = 0; }
  show(kind, duration = 2.2) {
    if (!this.tag) this.tag = new Tag({ text: kind, kind: 'emote' }, 1.95);
    this.tag.setText(kind);
    this.tag.setVisible(true);
    this.t = duration;
  }
  update(dt, obj) {
    if (!this.tag) return;
    this.t -= dt;
    if (this.t <= 0) { this.tag.remove(); this.tag = null; return; }
    const p = obj.position;
    this.tag.place(p.x, p.y, p.z);
  }
  remove() { if (this.tag) { this.tag.remove(); this.tag = null; } }
}
