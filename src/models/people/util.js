// Small helpers and the colours every part of the people kit shares.
import * as THREE from 'three';
import { PALETTE as P } from '../../config.js';

export const SHOE = 0x3a2e2a, BOOT = 0x2b2522, EYE = 0x1d1a1a, CREAM = 0xf6ecd8, WHITE = 0xf7f4ee;
export const MUSTARD = P.accent, CORAL = P.wallTrim;

const _c = new THREE.Color();
/** Hex colour times k (k < 1 darker, > 1 lighter). */
export const shade = (hex, k) => _c.set(hex).multiplyScalar(k).getHex();
/** Mix two hex colours, k = 0..1 towards b. */
const _d = new THREE.Color();
export const mix = (a, b, k) => _c.set(a).lerp(_d.set(b), k).getHex();
/** Perceived lightness 0..1 of a hex colour (to pick a contrasting trim). */
export const lum = (hex) => (((hex >> 16) & 255) * 0.3 + ((hex >> 8) & 255) * 0.59 + (hex & 255) * 0.11) / 255;

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
/** 0 below a, 1 above b, smooth between. */
export const ramp = (v, a, b) => smooth((v - a) / (b - a));
/** Frame-rate independent smoothing factor. */
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
/** Signed shortest angle a -> b. */
export const angDiff = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };

/** Stable small hash of a look, for body-shape variety that never changes for the same look. */
export function hashOf(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
