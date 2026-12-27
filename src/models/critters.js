// Critters. The seagull: a puppet. sit(dt) = perched, looks about, preens, pecks; fly(dt, { flap, pitch, roll, fold, legs }) = wings and body in the air. Where it is and which way it
// looks belongs to whoever moves it (group.position = its feet, group.rotation.y; game/gulls.js). Six shapes shared by all gulls, drawn in one go each (crowd.js).
import * as THREE from 'three';
import { Builder, litMat, memo } from './voxel.js';
import { crowd } from './crowd.js';

const WHITE = 0xf4f1ea, GREY = 0xaab4bb, GREY_D = 0x7d8993, BLACK = 0x2b2f36, BEAK = 0xf6c453, ORANGE = 0xee8c3a, RED = 0xe5484d;
const cache = new Map();
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

// body: z forward. total ~0.62 long incl. tail and beak, 0.36 tall when perched on its legs
function bodyGeo() {
  return memo(cache, 'body', () => {
    const b = new Builder();
    b.box(0.2, 0.17, 0.36, WHITE, 0, 0, 0);                    // torso
    b.box(0.17, 0.12, 0.14, WHITE, 0, 0.0, 0.2);               // chest
    b.box(0.18, 0.045, 0.34, GREY, 0, 0.17, -0.01);            // grey mantle on the back
    b.box(0.14, 0.05, 0.16, WHITE, 0, 0.03, -0.26);            // tail base
    b.box(0.14, 0.02, 0.1, BLACK, 0, 0.065, -0.34);            // black tail band
    b.box(0.14, 0.02, 0.06, WHITE, 0, 0.065, -0.4);
    // head + neck
    b.box(0.1, 0.14, 0.1, WHITE, 0, 0.14, 0.2);                 // neck
    b.box(0.13, 0.12, 0.14, WHITE, 0, 0.25, 0.25);              // head
    b.box(0.045, 0.045, 0.14, BEAK, 0, 0.27, 0.38);             // beak
    b.box(0.048, 0.03, 0.04, BEAK, 0, 0.255, 0.43);
    b.box(0.052, 0.02, 0.03, RED, 0, 0.268, 0.4);               // red spot
    b.box(0.015, 0.025, 0.02, BLACK, -0.067, 0.32, 0.3);        // eyes
    b.box(0.015, 0.025, 0.02, BLACK, 0.067, 0.32, 0.3);
    return b.build();
  });
}
// wing, root at the shoulder, extends along side * x (two shapes instead of a mirrored one: equal things are drawn together, and a mirror would turn them inside out)
function wingGeo(outer, side) {
  return memo(cache, 'wing' + outer + side, () => {
    const b = new Builder(), box = (w, h, d, c, x, y, z) => b.box(w, h, d, c, side * x, y, z);
    if (!outer) { box(0.34, 0.035, 0.26, WHITE, 0.17, 0, 0); box(0.34, 0.02, 0.19, GREY, 0.17, 0.034, -0.02); } else {
      box(0.34, 0.03, 0.2, WHITE, 0.17, 0, 0); box(0.34, 0.018, 0.14, GREY, 0.17, 0.03, -0.01);
      box(0.14, 0.036, 0.17, BLACK, 0.274, -0.003, -0.02);      // black wing tips
      box(0.1, 0.02, 0.1, WHITE, 0.3, 0.036, -0.04);            // white mirror
    }
    return b.build();
  });
}
function legGeo() {
  return memo(cache, 'leg', () => { const b = new Builder(); b.box(0.03, 0.17, 0.03, ORANGE, 0, 0, 0); b.box(0.08, 0.025, 0.1, ORANGE, 0, 0, 0.03); return b.build(); });
}
const mk = (g, cast) => { const m = crowd(new THREE.Mesh(g, litMat)); m.castShadow = cast; return m; };
const BELLY = 0.17;                                     // above its feet

export function createSeagull() {
  const group = new THREE.Group(), body = new THREE.Group(); body.position.y = BELLY; body.rotation.order = 'YXZ'; group.add(body); body.add(mk(bodyGeo(), true));
  const wings = [1, -1].map((s) => {
    const w = new THREE.Group(), o = new THREE.Group(); w.rotation.order = o.rotation.order = 'XZY'; w.position.set(s * 0.09, 0.14, 0.06); w.add(mk(wingGeo(0, s), true)); o.position.set(s * 0.34, 0, 0); o.add(mk(wingGeo(1, s), true)); w.add(o); body.add(w); return { w, o, s };
  });
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(), m = mk(legGeo(), false); m.position.y = -BELLY; l.position.set(s * 0.055, 0, 0.02); l.add(m); body.add(l); return l; });
  let t = Math.random() * 10, phase = 0, look = 0, lookT = 1 + Math.random() * 3, aim = 0, peck = 0, preen = 0, preenT = 4 + Math.random() * 9;
  /** fold 0 spread .. 1 closed: both wings lie back along the flanks, the black tips beside the tail; beat = raise (+) / lower (-) of the whole wing; bend = outer part. */
  function pose(fold, beat = 0, bend = 0) {
    for (const { w, o, s } of wings) { w.rotation.z = s * beat * (1 - fold); w.rotation.y = s * 1.5 * fold; w.scale.set(1 - 0.4 * fold, 1, 1 - 0.42 * fold); w.position.y = 0.14 - 0.02 * fold; o.rotation.z = s * bend * (1 - fold); }
  }
  function tuck(k) { for (const l of legs) { l.rotation.x = -k * 1.1; l.position.y = k * 0.1; l.visible = k < 0.98; } }      // 0 hanging .. 1 up under the belly
  pose(1);
  return {
    group,
    /** Perched. low 0..1: ducks before it jumps; watch: the angle (from straight ahead) it looks at, or null. */
    sit(dt, low = 0, watch = null) {
      t += dt; if ((lookT -= dt) <= 0) { lookT = 1.5 + Math.random() * 3.5; aim = (Math.random() - 0.5) * 1.2; if (Math.random() < 0.25) peck = 0.001; }
      look += ((watch === null ? aim : Math.max(-0.9, Math.min(0.9, watch))) - look) * Math.min(1, dt * 6); if (watch !== null) peck = preen = 0; else if ((preenT -= dt) <= 0) { preenT = 7 + Math.random() * 10; preen = 0.001; }
      if (peck > 0 && (peck += dt * 3.5) >= 1) peck = 0; if (preen > 0 && (preen += dt * 0.5) >= 1) preen = 0; const pk = peck > 0 ? Math.sin(peck * Math.PI) : 0, pr = preen > 0 ? Math.sin(preen * Math.PI) : 0;
      body.position.y = BELLY - 0.05 * low; body.rotation.set(pk * 0.5 + pr * 0.35 + 0.12 * low + Math.sin(t * 1.7) * 0.015, look * 0.4 + pr * (0.5 + 0.08 * Math.sin(t * 9)), 0); pose(1); tuck(0);
    },
    /** In the air. flap 0..1: how hard the wings beat (0 = it glides); rate = beats a second; fold: closing them; legs 0 hanging .. 1 tucked. */
    fly(dt, { flap = 0, rate = 2.6, pitch = 0, roll = 0, fold = 0, legs: l = 1 } = {}) {
      t += dt; phase += dt * rate * Math.PI * 2 * (flap > 0.03 ? 1 : 0); const beat = 0.1 + Math.sin(t * 1.3) * 0.05 * (1 - flap) + Math.sin(phase) * 0.75 * flap; pose(fold, beat, -0.1 - Math.cos(phase) * 0.45 * flap);
      body.position.y = BELLY - Math.sin(phase) * 0.035 * flap; body.rotation.set(pitch, 0, roll); tuck(l); look = aim = 0;
    },
    dispose() { group.removeFromParent(); },
  };
}
