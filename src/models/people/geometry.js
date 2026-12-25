// Look -> geometry, cached. One merged, skinned, vertex-coloured geometry per look; the shared vinyl material.
import * as THREE from 'three';
import { memo } from '../voxel.js';
import { B, joints, proportions } from './skeleton.js';
import { Mesher } from './mesher.js';
import { Head } from './head.js';
import { addBeard, addHair } from './hair.js';
import { HAT_LEVEL, addFaceWear, addHat } from './hats.js';
import { buildBody } from './outfits.js';
import { SHOE, MUSTARD, hashOf, shade } from './util.js';
import { PALETTE as P } from '../../config.js';

/** Shared material of every person and every tool: smooth, vertex colours, matt like soft vinyl. */
export const vinylMat = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide });

export const DEFAULT_LOOK = {
  shirt: 0xf6c453, pants: P.wall, skin: 0xedb98a, hair: 0x4a3222, hairStyle: 'short',
  hat: 'none', hatColor: 0xffffff, hatBadge: MUSTARD, outfit: null, outfitColor: null, patch: null,
  stripe: null, longSleeves: false, shoe: SHOE, bowtie: null,
  // outfit: null (tee) | 'overalls' | 'vest' | 'suit' | 'apron' | 'hiviz' | 'dress' | 'hoodie' | 'jacket' | 'paintsuit'
  tie: null, pocket: null, glasses: null, sunglasses: null, beard: null, beardStyle: 'full', mask: null, scarf: null,
  backpack: null, badge: null, necklace: null, splat: null, trim: null, glove: null, shorts: false, bootColor: null,
  apron: null,      // colour: a small apron over a dress (waitress)
  goggles: null,    // true: clear safety goggles (paint suit)
  build: null,      // { h, w }: children, tall, stocky ...; changes the proportions, not the scale
  shape: null,      // 0 regular, 1 broad shoulders, 2 waisted, 3 round belly; null: picked from the look
  lash: null,       // true: lashes; null: from the hair style
};
const KEYS = Object.keys(DEFAULT_LOOK).filter((k) => k !== 'build');

export function fullLook(look = {}) {
  const l = { ...DEFAULT_LOOK, ...look };
  if (typeof l.shirt !== 'number') l.shirt = DEFAULT_LOOK.shirt;
  if (l.outfit && typeof l.outfitColor !== 'number') l.outfitColor = P.wall;
  return l;
}
const LONG_HAIR = ['long', 'bun', 'pony', 'bob'];
/** Body shape and proportions of a look (stable: the same look is always the same body). */
export function buildOf(l) {
  let s = l.shape;
  if (s == null) {
    const r = hashOf([l.skin, l.hair, l.shirt, l.pants, l.outfitColor].join());
    s = l.outfit === 'dress' || LONG_HAIR.includes(l.hairStyle) ? (r < 0.75 ? 2 : 0) : r < 0.4 ? 0 : r < 0.72 ? 1 : 3;
    if (l.outfit === 'overalls' || l.role === 'player') s = 0;
  }
  return proportions(l.build, s);
}

const cache = new Map();
/** The whole person as one skinned geometry. */
export function personGeometry(l, p = buildOf(l)) {
  return memo(cache, KEYS.map((k) => (Array.isArray(l[k]) ? l[k].join('/') : l[k])).join('|') + p.key + (l.role === 'towdriver' ? 't' : ''), () => {
    const m = new Mesher(), H = new Head(m, p), hatLevel = HAT_LEVEL[l.hat] ?? null, hood = l.hat === 'hood';
    buildBody(m, p, l);
    H.skull(l.skin, { covered: hatLevel != null || l.hairStyle !== 'bald' });
    const covers = ['long', 'curly', 'bob'].includes(l.hairStyle);
    if (!covers && !hood) H.ears(l.skin);
    const brow = l.hairStyle === 'bald' && l.beard == null ? shade(l.hair, 0.9) : shade(l.hair, 0.72);
    H.features({ skin: l.skin, brow: l.goggles ? null : brow, eyes: !l.goggles && l.sunglasses == null, mouth: !l.mask, lash: l.lash ?? LONG_HAIR.includes(l.hairStyle) });
    if (!hood) addHair(H, l.hairStyle, l.hair, hatLevel);
    if (l.beard != null) addBeard(H, l.beardStyle, l.beard);
    addFaceWear(H, l);
    addHat(H, l);
    return m.build();
  });
}
const hats = new Map();
/** The hat alone, in the space of the head bone (it comes off as its own mesh while the paint suit goes on). */
export function hatGeometry(l, p = buildOf(l)) {
  return memo(hats, ['hat', 'hatColor', 'hatBadge'].map((k) => l[k]).join('|') + p.key, () => {
    const m = new Mesher({ skinned: false, origin: joints(p).head });
    addHat(new Head(m, p, 0), l);
    return m.build();
  });
}
export const cacheSize = () => cache.size + hats.size;
export { B };
