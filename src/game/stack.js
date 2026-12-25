// A vertical stack of parts parented to an anchor. Parts fly between stacks (and into cars) in arcs.
// Every part carries its type in part.userData.partType. Items can be taken from the middle (mixed carry
// stacks); the ones above settle down smoothly in settle().
import * as THREE from 'three';
import { PART_H, createPart } from '../models/index.js';
import { hop, popIn } from './tween.js';
import { clamp, damp } from './util.js';

const _l = new THREE.Vector3();
const _w = new THREE.Vector3();
const _s = new THREE.Vector3();

export function makePart(type) {
  const p = createPart(type);
  p.userData.partType = type;
  return p;
}

export class PartStack {
  /** anchor: Object3D the parts become children of. root: world root group used while flying. */
  constructor(anchor, root, { scale = 1, hopHeight = 0.7, spacing = PART_H } = {}) {
    this.anchor = anchor; this.root = root; this.scale = scale; this.hopHeight = hopHeight; this.spacing = spacing;
    this.items = [];     // parts that have arrived (index = slot)
    this.pending = 0;    // parts still in flight towards this stack
    this.incoming = {};  // type -> parts of that type in flight
    this.layout = null;  // (i, n, out) => another arrangement than one on top of the other (the serving tray, diner.js); things glide to their places
    this.deck = null;    // { anchor, slot(i, out) }: they ride on a vehicle while the player drives it (rideOn)
    this.grip = null;    // how the arms hold it then (setCarrying's options)
  }
  get count() { return this.items.length + this.pending; }
  get ready() { return this.items.length; }
  /** Whose children the parts are now: the hands, or the deck of the truck. */
  get at() { return this.deck?.anchor || this.anchor; }
  /** The parts hop onto a deck, or (null) back into the hands. */
  rideOn(deck) {
    if (this.deck === deck) return;
    const l = this.items.splice(0); for (const p of l) { p.updateWorldMatrix(true, false); p.getWorldPosition(p.position); p.parent?.remove(p); } this.deck = deck;
    l.forEach((p, i) => { const from = p.position.clone(); this.add(p, from, { delay: i * 0.04, height: 0.55 }); p.position.copy(from); });
  }

  slot(i, out) { return this.deck ? this.deck.slot(i, out) : this.layout ? this.layout(i, Math.max(this.count, i + 1), out) : out.set(0, i * this.spacing, 0); }
  slotWorld(i, out) {
    this.slot(i, _l); const a = this.at;
    a.updateWorldMatrix(true, false);
    return out.copy(_l).applyMatrix4(a.matrixWorld);
  }

  /** Number of arrived (+ optionally in-flight) parts of a type. */
  countOf(type, withPending = false) {
    let n = withPending ? this.incoming[type] || 0 : 0;
    for (let i = 0; i < this.items.length; i++) if (this.items[i].userData.partType === type) n++;
    return n;
  }
  /** Index of the top-most arrived part of `type`, or -1. */
  indexOf(type) {
    for (let i = this.items.length - 1; i >= 0; i--) if (this.items[i].userData.partType === type) return i;
    return -1;
  }

  /** Fly `part` from world position `from` into the next slot. */
  add(part, from, { delay = 0, height = this.hopHeight, onLand } = {}) {
    const idx = this.count;
    const type = part.userData.partType;
    this.pending++;
    this.incoming[type] = (this.incoming[type] || 0) + 1;
    this.root.add(part);
    part.position.copy(from);
    hop(part, from, (out) => this.slotWorld(Math.max(0, Math.min(idx, this.count - 1)), out), {
      duration: 0.3, delay, height, scaleFrom: part.scale.x, scaleTo: this.scale,
      onComplete: () => {
        this.pending--;
        this.incoming[type]--;
        part.rotation.set(0, 0, 0);
        // re-parent keeping the world position so settle() eases it into its slot
        const a = this.at;
        a.updateWorldMatrix(true, false);
        part.getWorldPosition(_w);
        a.add(part);
        a.worldToLocal(part.position.copy(_w));
        part.scale.setScalar(this.scale);
        this.items.push(part);
        if (onLand) onLand(part);
      },
    });
  }

  /** Put a fresh part on top with a pop-in animation (restock). */
  spawn(part) {
    this.anchor.add(part);
    this.slot(this.items.length, part.position);
    this.items.push(part);
    popIn(part, this.scale, 0.35);
  }

  /** Detach item i into the world root (keeping its world transform). */
  takeAt(i) {
    if (i < 0 || i >= this.items.length) return null;
    const b = this.items.splice(i, 1)[0];
    b.updateWorldMatrix(true, false);
    b.getWorldPosition(_w); b.getWorldScale(_s);
    this.root.add(b);
    b.position.copy(_w);
    b.rotation.set(0, 0, 0);
    b.scale.setScalar(_s.x);
    return b;
  }
  takeTop() { return this.takeAt(this.items.length - 1); }
  take(type) { return this.takeAt(this.indexOf(type)); }

  transferTo(other, delay = 0) {
    const b = this.takeTop();
    if (!b) return false;
    other.add(b, b.position, { delay });
    return true;
  }

  /** Remove every part immediately (world teardown). */
  clear() {
    for (const b of this.items) if (b.parent) b.parent.remove(b);
    this.items.length = 0;
  }

  /**
   * Ease every item towards its slot. (ox, oz) = lagging sway in local metres per level^1.3 (carry stacks).
   */
  settle(dt, ox = 0, oz = 0) {
    const k = damp(18, dt), flat = !!(this.layout || this.deck);
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      this.slot(i, _l);
      if (flat) { const q = it.position; q.x += (_l.x - q.x) * k; q.z += (_l.z - q.z) * k; q.y += (_l.y - q.y) * k; continue; }
      if (i > 0 && (ox || oz)) {
        const f = Math.pow(i, 1.3);
        _l.x += clamp(ox * f, -0.4, 0.4);
        _l.z += clamp(oz * f, -0.4, 0.4);
      }
      const p = it.position;
      // sway is applied directly (it is already spring-smoothed); vertical drop eases
      p.x = _l.x; p.z = _l.z;
      p.y += (_l.y - p.y) * k;
      if (Math.abs(_l.y - p.y) < 0.002) p.y = _l.y;
    }
  }
}
