// The garage lot built with the world kit: one group of its own, so it costs a fixed handful of draw calls (solid,
// three detail layers, glow, two painted floors, drawn faces) however much is on it. environment.js adds it to the static world.
import * as THREE from 'three';
import { glowMat } from '../voxel.js';
import { Sculpt } from './sculpt.js';
import { undersides } from './shade.js';
import { SignSheet } from './signs.js';
import { buildHall } from './garage-hall.js';
import { hallFloor } from './garage-floor.js';
import { buildLot, lotFloor } from './garage-lot.js';
import { wallClock } from './clock.js';

export function buildGarage() {
  const group = new THREE.Group();
  const k = new Sculpt({ shades: [undersides()] }), n = new Sculpt({ shades: [undersides()] }), g = new Sculpt(), lot = new Sculpt({ shades: [undersides()] }), crew = new Sculpt({ shades: [undersides()] }), sheet = new SignSheet(1024, 1024);
  buildHall({ k, n, g, sheet }); buildLot({ k, n: lot, c: crew });
  group.add(hallFloor(), lotFloor());
  k.build(group); for (const s of [n, lot, crew]) s.build(group, undefined, { cast: false }); g.build(group, glowMat, { cast: false, receive: false });
  sheet.build(group);
  const clock = wallClock(group);
  return { group, update: clock.update };
}
