// Things in the hand and looks for the special jobs (their gestures are among the people's own movements: people/moves.js).
import * as THREE from 'three';
import { toolGeometry } from '../people/tools.js';

const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc93a, emissive: 0x7a4a00, emissiveIntensity: 0.75 });
/** The golden wrench: in the right hand while walking, and it takes the place of the steel one at work. */
export function createGoldInHand(ch) {
  const m = new THREE.Mesh(toolGeometry('wrench'), GOLD); m.scale.setScalar(2.1); m.castShadow = true; m.visible = false; m.name = 'gold-wrench';
  ch.sockets?.handR.add(m);
  return {
    set(on, busy) { m.visible = on && !busy; ch.setGolden?.(on); },            // busy: hands full, or a tool in the hand already
    dispose() { ch.setGolden?.(false); m.removeFromParent(); },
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
