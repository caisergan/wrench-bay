// Gestures and things in the hand for the special jobs. The clips join the people's own one-shots (people/clips.js), so
// ch.play('salute' | 'clap' | 'foldArms') works on every person once this file is loaded.
import * as THREE from 'three';
import { ONE_SHOTS } from '../people/clips.js';
import { CH, isArm, isLeg } from '../people/rig.js';
import { toolGeometry } from '../people/tools.js';

function clip(dur, keys, fadeIn = 0.12, fadeOut = 0.2) {
  const tracks = [];
  for (const name of new Set(keys.flatMap(([, p]) => Object.keys(p)))) {
    const k = keys.filter(([, p]) => name in p), c = CH[name];
    tracks.push({ c, arm: isArm[c], leg: isLeg[c], t: Float32Array.from(k, (q) => q[0]), v: Float32Array.from(k, (q) => q[1][name]) });
  }
  return { dur, loop: false, fadeIn, fadeOut, tracks };
}
const both = (lift, out, bend, twist) => { const r = {}; for (const s of ['L', 'R']) Object.assign(r, { [`a${s}lift`]: lift, [`a${s}out`]: out, [`a${s}bend`]: bend, [`a${s}twist`]: twist }); return r; };

// right hand to the brow, held, down again
const up = { aRlift: 1.25, aRout: 0.85, aRbend: 2.15, aRtwist: 0.5, aLlift: 0, aLout: 0.06, aLbend: 0.08, headRx: -0.14, spRx: -0.06 };
ONE_SHOTS.salute ||= clip(1.7, [[0, { ...up, aRlift: 0.2, aRout: 0.2, aRbend: 0.4 }], [0.28, up], [1.3, up], [1.7, { ...up, aRlift: 0.3, aRout: 0.25, aRbend: 0.4 }]]);
// eight claps in front of the chest
const claps = [];
for (let i = 0; i <= 16; i++) claps.push([i * 0.15, { ...both(i % 2 ? 0.95 : 0.9, i % 2 ? -0.02 : 0.42, 1.25, i % 2 ? 0.62 : 0.3), headRx: -0.16, spRx: i % 2 ? 0.03 : -0.02, hipY: i % 2 ? -0.015 : 0 }]);
ONE_SHOTS.clap ||= clip(2.4, claps);
// "not mine": arms folded, weight on one leg
const fold = { ...both(0.62, 0.02, 1.75, 1.05), aRlift: 0.72, spRx: -0.05, headRx: -0.05, hipX: 0.03 };
ONE_SHOTS.foldArms ||= clip(4, [[0, fold], [1.6, { ...fold, headRz: 0.1 }], [2.8, { ...fold, headRz: -0.02 }], [4, fold]], 0.3, 0.35);

const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc93a, emissive: 0x7a4a00, emissiveIntensity: 0.75 });
/** The golden wrench: in the right hand while walking, and it takes the place of the steel one at work. */
export function createGoldInHand(ch) {
  const m = new THREE.Mesh(toolGeometry('wrench'), GOLD); m.scale.setScalar(1.35); m.castShadow = true; m.visible = false; m.name = 'gold-wrench';
  ch.sockets?.handR.add(m);
  let steel = null, was = null;
  return {
    set(on, busy) {                                          // busy: hands full, or a tool in the hand already
      m.visible = on && !busy;
      steel ||= ch.sockets?.handR.children.find((o) => o.name === 'wrench') || null;
      if (steel) { was ||= steel.material; steel.material = on ? GOLD : was; }
    },
    dispose() { if (steel && was) steel.material = was; m.removeFromParent(); },
  };
}

const CREAM = 0xfff6e6, WHITE = 0xffffff, NAVY = 0x24384a;
/** Who drives a service car. */
const SKINS = [0xf2c9a1, 0xc98a5e, 0x8d5a3b, 0xedb98a];
export function serviceLook(service) {
  const base = { role: 'customer', longSleeves: true, hairStyle: 'short', hair: 0x3a2a20, skin: SKINS[(Math.random() * SKINS.length) | 0], shoe: 0x23282e };
  switch (service) {
    case 'ambulance': return { ...base, shirt: WHITE, outfit: 'vest', outfitColor: 0xe5483c, pants: 0x35506a, patch: WHITE };
    case 'chief': return { ...base, shirt: 0xb8322a, outfit: 'vest', outfitColor: 0x2b3036, pants: 0x2b3036, hat: 'hardhat', hatColor: 0xd23c30, hatBadge: 0xf6c453 };
    case 'police': return { ...base, shirt: 0x3f6fa8, pants: NAVY, hat: 'cap', hatColor: NAVY, patch: 0xf6c453 };
    default: return { ...base, shirt: 0xf26b5b, outfit: 'overalls', outfitColor: 0xf26b5b, patch: CREAM, hat: 'cap', hatColor: 0xf6c453 };
  }
}
