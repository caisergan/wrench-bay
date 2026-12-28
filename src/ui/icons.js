// Every icon of the interface by name: inline SVG, 24 x 24. The drawings: icons-toy.js (the recipe, money, status, parts),
// icons-things.js (places, crew, fittings, settings), icons-job.js (special jobs). Sheet: docs/asset-remake/ui/icons.html.
import { TOY } from './icons-toy.js';
import { THINGS } from './icons-things.js';
import { JOB_ICONS } from './icons-job.js';

export const ICON = { ...TOY, ...THINGS, ...JOB_ICONS };

// Optical centring: how far the middle of a drawing lies below the middle of its 24 x 24 field (measured with
// docs/asset-remake/ui/centre-check.js). The field moves with it, so an icon sits in the middle of every tile and key.
const LOW = {
  cash: 0.5, coins: 1, pause: -0.6, x: -0.6, bell: 1.1, car: 0.9, tow: 0.8, oil: 0.6, engine: 0.5, paint: -0.6, mystery: 0.6,
  gauge: 1, speed: 1, wrench: 0.5, crate: -1.6, tag: 0.4, lock: -0.4, wash: 0.5, lounge: 1.1, ferry: 0.8, academy: -0.6, irlamp: 0.4, coffee: -0.6, billboard: 0.6, glass: -0.6,
};
for (const k in LOW) ICON[k] = ICON[k].replace('viewBox="0 0 ', `viewBox="0 ${LOW[k]} `);
