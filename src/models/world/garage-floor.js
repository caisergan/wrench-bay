// The hall floor: one painted sheet. Poured slabs, the epoxy lane in front of the parts wall, a painted bay per lift, the
// hazard line at the open front, and the baked shade and lamp light of everything that never moves.
import { LAYOUT as L } from '../../config.js';
import { floorSheet } from './ground.js';
import { TONE, darker } from './color.js';
import { LAMPS } from './garage-hall.js';

const W = L.walls;
export const HALL_Y = 0.012;        // just above the ground plane; mats, pads and lifts stand on it
const SLAB = 0xd3d9da, LANE = 0xb3cfc7, BAY = 0xa9bac3, LINE = TONE.mustard, WHITE = 0xf7f4ea;

export function hallFloor() {
  return floorSheet({ x0: W.minX, x1: W.maxX, z0: W.minZ, z1: W.maxZ, y: HALL_Y, ppm: 100 }, (p) => {
    p.slabs(-10.5, 10.5, W.minZ, W.maxZ, 2.1, 2.1, SLAB, { vary: 0.22, joint: 0.045, jointA: 0.2, cloud: 0.035, seed: 21 });
    // walking lane along the parts wall
    const z0 = L.stations.tire.z + 0.72, z1 = L.stations.tire.z + 2.5;
    p.fill(W.minX, W.maxX, z0, z1, LANE, 0.92); p.fill(W.minX, W.maxX, z1 - 0.1, z1, WHITE, 0.95); p.fill(W.minX, W.maxX, z0, z0 + 0.1, WHITE, 0.95);
    // bays, numbered from the left the way you walk past them
    [...L.lifts].sort((a, b) => a.x - b.x).forEach((l, i) => {
      const x0 = l.x - 1.55, x1 = l.x + 1.55, a = l.z - 2.95, b = l.z + 1.72;
      p.rr(x0, x1, a, b, 0.32, BAY, 0.9); p.frame(x0, x1, a, b, 0.32, 0.1, LINE);
      p.spot(l.x, l.z - 0.4, 1.35, 1.7, darker(BAY, 0.5), 0.12);
      p.rr(l.x - 0.42, l.x + 0.42, b - 0.05, b + 0.6, 0.16, LINE); p.text(String(i + 1), l.x, b + 0.28, 0.62, TONE.navy);   // number tab
      p.track([[l.x, W.maxZ], [l.x, 0], [l.x, b + 0.75]], { a: 0.045, gauge: 1.2, w: 0.18 });
    });
    // floor drains
    for (const x of [-4.2, 4.2]) { p.rr(x - 0.34, x + 0.34, -7.4, -6.88, 0.07, darker(SLAB, 0.45)); for (let i = 0; i < 4; i++) p.rr(x - 0.27, x + 0.27, -7.335 + i * 0.115, -7.28 + i * 0.115, 0.025, darker(SLAB, 0.75)); }
    // open front: steel sill and hazard line
    p.hazard(W.minX, W.maxX, W.maxZ - 0.44, W.maxZ - 0.08, { step: 0.96 });
    p.fill(W.minX, W.maxX, W.maxZ - 0.5, W.maxZ - 0.44, darker(SLAB, 0.35)); p.fill(W.minX, W.maxX, W.maxZ - 0.08, W.maxZ, 0x8d979c);
    p.grain(0.045, 1);
    // baked light: lamps, then the walls and what stands along them
    for (const l of [...LAMPS.back, ...LAMPS.left, ...LAMPS.right]) p.spot(l.x, l.z, 1.7, 1.5, 0xffe9b8, 0.3);
    p.edge('n', W.minX, W.maxX, W.minZ, W.maxZ, 1.5, 0.42); p.edge('w', W.minX, W.maxX, W.minZ, W.maxZ, 1.15, 0.36); p.edge('e', W.minX, W.maxX, W.minZ, W.maxZ, 1.15, 0.36);
    for (const s of [-1, 1]) {
      p.spot(s * 9.2, W.minZ + 0.2, 2.2, 2.2, 0x1c2a36, 0.32); p.spot(s * 8.95, W.minZ + 2.3, 0.85, 1.9, 0x1c2a36, 0.4); p.spot(s * 9.05, -3.35, 0.8, 1.5, 0x1c2a36, 0.34);
    }
    p.spot(W.maxX - 0.45, W.maxZ - 1.25, 0.6, 0.85, 0x1c2a36, 0.4);
  });
}
