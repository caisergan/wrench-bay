// Colours of the world kit: the game palette plus the few in-between tones buildings need, and small colour maths.
import * as THREE from 'three';
import { PALETTE as P } from '../../config.js';

/** Named tones. Everything static picks from here, so the whole town stays in one palette. */
export const TONE = {
  navy: P.wall, navyDeep: 0x22384a, navySoft: 0x47677a, coral: P.wallTrim, coralDeep: 0xc9503f, mustard: P.accent, mustardDeep: 0xd9a23a,
  teal: P.teal, tealDeep: 0x1f7a6f, cream: P.cream, creamDeep: 0xe6d8bc, paint: 0xfbf6ea,
  steel: 0xb4bfc7, steelMid: P.steel, steelDark: P.steelDark, iron: 0x3d4751, rubber: P.rubber, rubberSoft: 0x3f4650,
  wood: P.wood, woodDark: P.woodDark, woodLight: 0xcf9a68, brick: 0xc2705a, plaster: 0xf1e3c6, concrete: 0xcfcac0,
  leaf: 0x55a96b, leafDark: 0x3a8659, leafLight: 0x86c874, soil: 0x6b4a35, glass: 0x8fcfe0, glassDeep: 0x4c8ea6, warm: 0xffe9b0,
};

const _a = new THREE.Color(), _b = new THREE.Color();
export const css = (hex, a = 1) => (a === 1 ? '#' + (hex & 0xffffff).toString(16).padStart(6, '0') : `rgba(${(hex >> 16) & 255},${(hex >> 8) & 255},${hex & 255},${a})`);
/** Blend two colours in sRGB, the way a painter mixes them (k = 0..1 towards b). */
export function mix(a, b, k) {
  const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}
export const darker = (hex, k = 0.2) => mix(hex, 0x14202c, k);     // towards a cool ink, never plain black
export const lighter = (hex, k = 0.2) => mix(hex, 0xfffaf0, k);    // towards a warm white
export const pick = (rnd, list) => list[Math.min(list.length - 1, (rnd() * list.length) | 0)];
/** hex -> [r, g, b] in linear light (what vertex colours hold), cached. */
const cache = new Map();
export function linear(hex) {
  let v = cache.get(hex);
  if (!v) { _a.set(hex); cache.set(hex, v = [_a.r, _a.g, _a.b]); }
  return v;
}
export const isDark = (hex) => { _b.set(hex); return _b.r * 0.3 + _b.g * 0.6 + _b.b * 0.1 < 0.12; };
