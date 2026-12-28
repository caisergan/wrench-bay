// What colours cars come in, and a look for a new one. (The data of the old box cars; their models are gone.)
import { CAR_TYPES, VIP_CAR_TYPES } from '../../config.js';

export const CAR_COLORS = [
  0xf26b5b, // coral
  0x5aa9e6, // sky
  0x2a9d8f, // teal
  0xee8c3a, // tangerine
  0x9b8fd4, // lilac
  0xf2e8d5, // cream
  0x8fd1b0, // mint
  0xd94848, // cherry
  0x3d6fb6, // cobalt
  0xe98fb0, // bubblegum
];
/** Club car paint: deep, rich colours (plus pearl and champagne). */
export const VIP_COLORS = [0x1d2026, 0xf4f1ea, 0x6e1f2c, 0x1f3a5f, 0xd9b26a, 0x2f4a3c, 0x8a8f96];
const VIP_GOLD = 0xf0b429;
/** Tyre-contact height of a towed car's front wheels at setTowed(1) (the tow truck's hitch uses the same number). */
export const TOW_LIFT = 0.42;

/** Every car type id createCar understands. */
export const CAR_TYPE_IDS = ['compact', 'sedan', 'pickup', 'van', 'sports', 'hatch', 'suv', 'muscle', 'camper', 'roadster', 'rally', 'supercar', 'limo', 'classic', 'gsuv',
  'bubble', 'woody', 'surfvan', 'hotrod', 'finback', 'gt'];
/** Default paint for each classic (the colour it had when new; a wreck shows a faded version of it). */
const CLASSIC_COLORS = { bubble: 0x8fd1b0, woody: 0x2f6b8f, surfvan: 0x5aa9e6, hotrod: 0x2b2f36, finback: 0xe98fb0, gt: 0xb8322f };

export function randomCarLook({ vip = false } = {}) {
  if (vip) return { type: 'sports', color: VIP_GOLD, vip: true };
  const keys = Object.keys(CAR_TYPES);
  let total = 0;
  for (const k of keys) total += CAR_TYPES[k].weight;
  let r = Math.random() * total, type = keys[0];
  for (const k of keys) { r -= CAR_TYPES[k].weight; if (r <= 0) { type = k; break; } }
  return { type, color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], vip: false };
}

/** A look for one given type with a fitting colour: club cars get club paint, classics their period colour. */
export function lookOf(type, { color } = {}) {
  if (color != null) return { type, color, vip: false };
  if (VIP_CAR_TYPES[type]) return { type, color: VIP_COLORS[Math.floor(Math.random() * VIP_COLORS.length)], vip: false };
  if (CLASSIC_COLORS[type] != null) return { type, color: CLASSIC_COLORS[type], vip: false };
  return { type, color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], vip: false };
}
