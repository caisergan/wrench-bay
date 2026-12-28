// The guide's own targets: the first steps of the garage (car -> lift -> part -> work mat -> cash -> upgrade board) until the third
// purchase, and at any time the nearest free bay while the player drives a customer's car (or a wreck) to one.
// Both are lists of candidates; guide.js picks and keeps calm. A candidate is a record like the ones of ctx.guide.show():
//   { key, kind, icon, pos, zone, cost, to?, tail?, mode, tone? }    cost: metres to walk, plus or minus what makes it more or less sensible
import * as THREE from 'three';
import { LAYOUT as L } from '../config.js';
import { state } from '../core/state.js';

export const FIRST_STEPS = 3;                       // purchases

/** Outlines that lie exactly on the thing's own mat, pad, ring or paint: only that one lights up. w, d, r in metres, y = its top. */
export const ZONES = {
  cash: { w: 1.34, d: 1.3, r: 0.4 },
  station: { w: 1.32, d: 0.97, r: 0.17, y: 0.058, pin: { k: 0.86, up: -4 } },      // pin: how large, px higher; here the parts on the shelf behind stay in view
  work: { w: 1.52, d: 1.02, r: 0.18, y: 0.058 },
  board: { w: 1.42, d: 1.42, r: 0.22, y: 0.075 },
  pad: { w: 1.62, d: 1.62, r: 0.25, y: 0.075 },
  car: { w: 1.8, d: 1.8, r: 0.342, y: 0.045 },       // createZoneRing(0.9)
  truck: { w: 1.5, d: 1.5, r: 0.285, y: 0.03 },      // createZoneRing(0.75)
  hook: { w: 2, d: 2, r: 0.38, y: 0.045 },           // createZoneRing(1.0), where the tow truck backs in
  feed: { w: 0.97, d: 1.32, r: 0.17, y: 0.058, pin: { k: 0.86, up: -4 } },     // the mat at a booth's rack
  body: { w: 1.9, d: 3.1, r: 0.6 },                  // round a car that stands lengthways (its yaw: `yaw`)
  gate: { w: 2.1, d: 0.62, r: 0.12, y: 0.045 },      // the painted line of a test drive's gate
  deck: { w: 4.1, d: 4.1, r: 2.05, y: 0.12 },        // a turntable
  spot: { w: 1.3, d: 1.3, r: 0.65 },                 // nothing of its own there: a circle
};
/** Where one gets into a parked vehicle, as the fields of a target: its own ring at the door lights up. */
export function entryOf(v) { const p = v.ring ? v.doorSpot(_e) : v.pos; return { x: p.x, z: p.z, zone: ZONES.truck, ring: v.ring }; }
const _e = new THREE.Vector3();
/** The painted outline of a bay (garage: the frame on the hall floor; elsewhere the floor between posts or glass walls). */
export function bayZone(bay) {
  if (bay.zone) return bay.zone;
  const garage = bay.fac.id === 'garage', half = bay.L.bayPostOffsetX;
  return (bay.zone = garage ? { w: 3.2, d: 4.77, r: 0.37, dz: -0.615, tone: 1 } : { w: Math.max(2.2, half * 2 - 0.5), d: 3.6, r: 0.3, dz: 0, tone: 1 });
}

export function createSteps(ctx) {
  const pool = [], list = [];
  let used = 0;
  function put(key, kind, icon, pos, zone, bias, to = null) {
    const c = pool[used] || (pool[used] = {}); used++;
    const p = ctx.player.pos, q = to || pos;
    c.id = 'steps'; c.key = key; c.kind = kind; c.icon = icon; c.pos = pos; c.to = to; c.zone = zone; c.mode = 'foot'; c.tail = null; c.skip = null; c.bay = null; c.bounds = null; c.up = 0;
    c.cost = Math.hypot(q.x - p.x, q.z - p.z) + bias;
    list.push(c);
    return c;
  }
  const ringPos = new WeakMap();                    // car -> where one gets in
  const bin = { x: L.scrapBin.x - 1, y: 0, z: L.scrapBin.z };

  return {
    /** What a new player can sensibly do now. Reused list: read it, do not keep it. */
    first() {
      used = 0; list.length = 0;
      const pl = ctx.player;
      const board = ctx.facilities.garage?.board;
      if (state.stats.unlocks >= FIRST_STEPS || !pl.onFoot || board?.isOpen) return list;      // (the open board speaks for itself)
      for (let i = 0; i < ctx.piles.length; i++) { const p = ctx.piles[i]; if (p.amount > 0 && !p.quiet) put('cash' + i, 'cash', 'cash', p.trigger, ZONES.cash, 0); }
      for (const pad of ctx.pads.list) if (pad.remaining > 0 && state.cash >= pad.remaining) put('pad' + pad.pos.x, 'pad', 'arrowUp', pad.pos, ZONES.pad, -2);
      if (board && board.buildable > 0) put('board', 'board', 'arrowUp', board.pos, ZONES.board, -2);
      const room = pl.stack.count < pl.capacity();
      let needs = false;
      for (const l of ctx.lifts.list) {
        const car = l?.car;
        if (!car || (l.phase !== 'raise' && l.phase !== 'up') || car.finished) continue;
        let carry = false;
        for (const j of car.jobs) if (j.incoming) { carry = true; break; }                 // on its way from the hands to the car
        for (const it of pl.stack.items) if (car.findNeed(it.userData.partType, null, true)) { carry = true; break; }
        if (carry || car.firstReady()) { put('work' + l.index, 'work', 'wrench', l.workPos, ZONES.work, carry ? -4 : -3); continue; }
        for (const j of car.jobs) {
          if (j.state !== 'need' || j.incoming) continue;
          const st = ctx.stations.get(j.type);
          if (!st) continue;
          needs = true;
          if (room) put('part:' + j.type, 'part', j.type, st.zonePos, ZONES.station, 1.5);
        }
      }
      if (needs && !room) put('bin', 'bin', 'junk', bin, ZONES.spot, 1);                                  // hands full of things nobody needs
      if (ctx.lifts.freeCount() > 0) for (const car of ctx.cars.lane) {
        if (!ctx.cars.isWaiting(car)) continue;
        let q = ringPos.get(car); if (!q) ringPos.set(car, q = { x: 0, y: 0, z: 0 });
        q.x = car.pos.x; q.z = car.pos.z + L.queuePickupOffsetZ;
        const c = put('car' + car.pos.x.toFixed(0), 'car', 'steer', q, ZONES.car, 3);
        c.ring = car.ring;
      }
      return list;
    },

    /** The free bays while a car is on its way to one. body: what moves (the car); yaw: where the player steers it. */
    bays(body, speed, yaw, wanted) {
      used = 0; list.length = 0;
      for (const b of wanted) {
        const dx = b.x - body.pos.x, dz = b.z - body.pos.z, d = Math.hypot(dx, dz);
        const c = put('bay' + b.fac.id + b.index, 'bay', 'lift', (b.centre ||= { x: b.x, y: 0, z: b.z + bayZone(b).dz }), bayZone(b), 0, (b.mouth ||= { x: b.x, y: 0, z: b.z + 3.4 }));
        c.tail = (b.inner ||= { x: b.x, z: b.z + 0.9 }); c.mode = 'car'; c.bay = b;
        // the way the player steers counts once the car really moves
        const turn = speed > 1 ? 1 - (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / (d || 1) : 0;
        c.cost = Math.abs(dx) * 1.4 + Math.abs(dz) + turn * 5;
      }
      return list;
    },
  };
}
