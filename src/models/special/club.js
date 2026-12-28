// Small things of the Platinum Club the game needs (game/club*.js): the tray for the money, the thin arcs round a car that is polished, the light that
// sweeps over a finished car, and the look of the doorman. All flat and quiet: the cars are the show.
import * as THREE from 'three';
import { Sculpt } from '../world/sculpt.js';
import { undersides, ground } from '../world/shade.js';
import { part, piece } from '../world/home-kit.js';
import { CLUB as K, darker, lighter } from '../world/vip-kit.js';
import { hostLook } from '../people/looks.js';

/** Height of the tray's plate: where the notes lie. */
export const TRAY_Y = 0.93;
/** A slim walnut stand with a silver tray. */
export function createTray() {
  const g = new THREE.Group();
  g.add(piece(part('club-tray', (k) => {
    k.cyl(0.19, 0.21, 0.035, K.goldDark, 0, 0.012, 0, { seg: 18, r: 0.01, fade: 0 }); k.lathe([[0.05, 0.04], [0.03, 0.14, 0.02], [0.028, 0.74, 0.02], [0.07, 0.86]], [darker(K.walnut, 0.3), K.walnut], 0, 0, 0, { seg: 10, fade: 0 });
    k.lathe([[0, 0.86], [0.24, 0.875], [0.27, 0.93, 0.008], [0.255, 0.935], [0.225, 0.9], [0, 0.9]], [darker(K.platinum, 0.1), lighter(K.platinum, 0.25)], 0, 0, 0, { seg: 22, fade: 0 });
  }, [undersides(), ground({ h: 0.4, k: 0.15 })]), undefined, { receive: true, cast: true }));
  return g;
}

/** Four thin arcs on the floor round a car, one for each side [front, its left, back, its right]: a hairline that fills with gold. */
export function createPolishArcs(r = 2.62, w = 0.085) {
  const group = new THREE.Group(), N = 40, GAP = 0.16, len = Math.PI / 2 - GAP * 2;
  const band = (y, width) => {
    const p = [], idx = [];
    for (let i = 0; i <= N; i++) { const a = -len / 2 + (len * i) / N, s = Math.sin(a), c = Math.cos(a); p.push(s * (r + width / 2), y, c * (r + width / 2), s * (r - width / 2), y, c * (r - width / 2)); }
    for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
  };
  const line = band(0.03, 0.03), off = new THREE.MeshBasicMaterial({ color: K.navy, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  const sides = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group(); g.rotation.y = (i * Math.PI) / 2;
    const track = new THREE.Mesh(line, off); track.renderOrder = 1;
    const mat = new THREE.MeshBasicMaterial({ color: 0xd9a02f, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), run = new THREE.Mesh(band(0.034, w), mat); run.renderOrder = 2;
    g.add(track, run); group.add(g);
    return { run, mat };
  });
  let k = 0;
  return {
    group,
    /** gloss 0..1; on: somebody works there now; want: this one is left for you (it breathes). */
    set(i, v, on, want, t) {
      const e = sides[i], n = Math.round(N * Math.min(1, v)), half = Math.floor((N - n) / 2);
      e.run.visible = n > 0 || want; e.run.geometry.setDrawRange(want && !n ? 0 : half * 6, (want && !n ? N : n) * 6);
      e.mat.opacity = k * (want && !n ? 0.3 + 0.25 * Math.sin(t * 4) : on ? 0.8 + 0.2 * Math.sin(t * 8) : 1);
    },
    /** All of it in or out, 0..1. */
    fade(v) { k = v; off.opacity = 0.42 * v; group.visible = v > 0.01; },
    dispose() { group.removeFromParent(); line.dispose(); off.dispose(); for (const e of sides) { e.run.geometry.dispose(); e.mat.dispose(); } },
  };
}

/** A soft bar of light that glides over a car from nose to tail. set(k 0..1). D = model.dims. */
export function createSweep(D) {
  const n = 12, w = D.width * 0.62, geo = new THREE.BufferGeometry(), p = [], c = [], idx = [];
  // a curved sheet over the body: high in the middle, down along the flanks; its brightness fades to both edges along z
  for (let j = 0; j < 3; j++) for (let i = 0; i <= n; i++) { const a = (i / n - 0.5) * Math.PI * 1.02; p.push(Math.sin(a) * w, Math.cos(a) * 0.72, (j - 1) * 0.42); const v = j === 1 ? Math.pow(Math.cos(a * 0.8), 0.6) : 0; c.push(1, 0.97, 0.88, v); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending }), m = new THREE.Mesh(geo, mat), group = new THREE.Group();
  m.position.y = D.height ? D.height * 0.5 : 0.62; m.renderOrder = 5; group.add(m);
  return {
    group,
    set(k) { m.visible = k > 0 && k < 1; m.position.z = (0.5 - k) * (D.length + 0.9); mat.opacity = 0.85 * Math.sin(Math.min(1, Math.max(0, k)) * Math.PI) ** 0.6; },
    dispose() { group.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

/** The doorman: a long navy coat with gold buttons, a peaked cap, white gloves. Greets, and moves the cars inside the club. */
export const doormanLook = () => ({ ...hostLook(), role: 'doorman', outfitColor: 0x2b4a68, pants: 0x1f3340, hatColor: 0x2b4a68, bowtie: null, tie: 0xd9b25a, skin: 0xc98a5e, hair: 0x8a8f99 });
