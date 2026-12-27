// Where nothing may stand, and what stands solid. `solids` feeds townSolids(); makeKeep() is a list of rectangles somebody walks, drives, stops or
// buys on: everything placed by the world files asks it first, so a clash drops the thing instead of blocking the game.
import { TOWN, PROPERTIES, SERVICES, RESCUE, DISTRICTS, rescueKeepRect } from '../../config.town.js';
import { CUTS, ZEBRAS } from './streets.js';

export const solids = [];
export const addSolid = (minX, maxX, minZ, maxZ) => { solids.push({ minX, maxX, minZ, maxZ }); };
/** Box by centre and size. */
export const solidAt = (x, z, w, d) => addSolid(x - w / 2, x + w / 2, z - d / 2, z + d / 2);

export function makeKeep() {
  const list = [], rect = (a, b, c, d) => { list.push([a, b, c, d]); }, box = (x, z, hw, hd) => rect(x - hw, x + hw, z - hd, z + hd);
  const ok = (x, z, hw = 0.2, hd = hw) => !list.some(([a, b, c, d]) => x + hw > a && x - hw < b && z + hd > c && z - hd < d);
  /** Draws fn() if the place is free, and takes it. */
  const put = (x, z, hw, hd, fn) => { if (!ok(x, z, hw, hd)) return false; fn(); box(x, z, hw, hd); return true; };
  return { list, rect, box, ok, put };
}
/** What every part of the town keeps free: rescue kerbs, bays, wrenches, plots, pads, houses, bus stops. plots = false leaves the plots open. */
export function baseKeep({ plots = true } = {}) {
  const k = makeKeep();
  for (const s of RESCUE.spots) { const q = rescueKeepRect(s); k.rect(q.minX, q.maxX, q.minZ, q.maxZ); }
  for (const p of TOWN.parking) { const al = Math.abs(Math.sin(p.yaw)) > 0.5; k.box(p.x, p.z, al ? 1.95 : 1.15, al ? 1.15 : 1.95); }
  for (const w of TOWN.wrenches) k.box(w.x, w.z, 1.2, 1.2);
  for (const p of [...Object.values(PROPERTIES), ...Object.values(SERVICES)]) { if (plots) k.rect(p.plot.minX, p.plot.maxX, p.plot.minZ, p.plot.maxZ); for (const pad of [p.pad, p.upgradePad, p.managerPad]) if (pad) k.box(pad.x, pad.z, 1.3, 1.3); }
  for (const f of TOWN.fillers) k.rect(f.minX, f.maxX, f.minZ, f.maxZ);
  k.box(DISTRICTS.main.pad.x, DISTRICTS.main.pad.z, 1.6, 1.6);
  for (const b of TOWN.busStops) k.box(b.x, b.z, 4.6, 1.5);
  return k;
}
/** The pavements: also free of driveways and crossings, and nothing inside the home block. */
export function streetKeep() {
  const k = baseKeep(), HB = TOWN.homeBlock, R = TOWN.roads;
  k.rect(HB.minX, HB.maxX, HB.minZ, HB.maxZ);
  for (const [a, b] of CUTS.harbor) k.rect(a, b, 10.9, 11.75);
  for (const [a, b] of CUTS.mainN) k.rect(a, b, -25.2, -23.8);
  for (const [a, b] of ZEBRAS.harbor) { k.rect(a - 0.6, b + 0.6, 11.0, 11.8); k.rect(a - 0.6, b + 0.6, 15.4, 17.0); }
  for (const [a, b] of ZEBRAS.main) { k.rect(a - 0.6, b + 0.6, -25.2, -23.8); k.rect(a - 0.6, b + 0.6, -20.2, -18.8); }
  for (const [a, b] of ZEBRAS.avenue) for (const r of [R.west, R.east]) k.rect(r.x - 3.2, r.x + 3.2, a - 0.6, b + 0.6);
  for (const [a, b, c, d] of TOWN.trialStart) k.rect(a, b, c, d);      // the start of the time trial: nothing in front of the arch, the box and the board
  for (const [a, b] of CUTS.gas) k.rect(-51.2, -49.8, a - 0.2, b + 0.2);
  return k;
}
