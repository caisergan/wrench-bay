// Where the furniture of the Platinum Club stands (world metres). The config (`VIP` in config.town.js) says where people, cars and machines go; this
// file adds what it leaves open, so that the model, the plan check (tools/vip-plan.mjs) and the gameplay read one place.
import { VIP } from '../../config.js';

const W = VIP.walls, C = VIP.redCarpet, R90 = Math.PI / 2;
export const PLACES = {
  /** Round rug of the lounge, and the rope that closes its workshop side: an arc round the same centre, angles from +x towards +z. */
  rug: { x: 41.08, z: -6.8, r: 2.3 },
  rope: { r: 2.38, from: 2.42, to: 3.86, posts: 4 },
  /** The only sofas are at VIP.loungeSpots; a small table stands between the two in front. */
  table: { x: VIP.loungeSpots[0].x - 0.02, z: (VIP.loungeSpots[0].z + VIP.loungeSpots[2].z) / 2 },
  /** Tall planters, inside along the back wall. */
  trees: [{ x: W.minX + 0.55, z: W.minZ + 0.55 }, { x: 38.4, z: W.minZ + 0.55 }, { x: W.maxX - 0.55, z: W.minZ + 0.55 }],
  /** Pillars with a lamp at the open ends of the side walls. */
  pillars: [{ x: W.minX - W.thickness / 2, z: W.maxZ - 0.22 }, { x: W.maxX + W.thickness / 2, z: W.maxZ - 0.22 }],
  /** Low planting along the street, with a way in between the beds. */
  beds: [{ x0: 31.9, x1: 35.1 }, { x0: 36.9, x1: 40.1 }].map((b) => ({ ...b, z0: 10.1, z1: 10.75 })),
  // ---- equipment: place and turn (rotation.y) of each factory's group
  carpet: { x: C.x, z: (C.zFrom + C.zTo) / 2, yaw: 0 },
  cabinet: { ...VIP.stations.premium, yaw: 0 },
  bar: { ...VIP.bar, yaw: -R90 },
  hostStand: { ...VIP.valetStand, yaw: 0 },
  /** The photo wall stands beside the end of the carpet, its face to the street; the two cameras are part of it. */
  photoWall: { x: 43.04, z: 1.5, yaw: 0 },
  polishKit: { x: 30.98, z: 4.75, yaw: R90 },
};
/** The two cameras in front of the photo wall, in its own frame. */
export const CAMERAS = [{ x: -0.98, z: 1.16 }, { x: 0.98, z: 1.16 }];

/** One sofa, seat point at 0, 0, looking to -x: half width along z, front and back along x. */
export const SOFA = { half: 0.74, front: 0.4, back: 0.33 };
const about = (id, p, a, b, c, d) => ({ id, minX: p.x - a, maxX: p.x + b, minZ: p.z - c, maxZ: p.z + d });
/** Posts of the rope, from the street side to the back. */
export const ropePosts = () => Array.from({ length: PLACES.rope.posts }, (_, i) => { const q = PLACES.rope, a = q.from + ((q.to - q.from) * i) / (q.posts - 1); return { x: PLACES.rug.x + Math.cos(a) * q.r, z: PLACES.rug.z + Math.sin(a) * q.r }; });
/** Everything solid of the hall itself, as world boxes. */
export function hallSolids() {
  const T = W.thickness, out = [{ id: 'back wall', minX: W.minX - T, maxX: W.maxX + T, minZ: W.minZ - T, maxZ: W.minZ }, { id: 'west wall', minX: W.minX - T, maxX: W.minX, minZ: W.minZ - T, maxZ: W.maxZ }, { id: 'east wall', minX: W.maxX, maxX: W.maxX + T, minZ: W.minZ - T, maxZ: W.maxZ }];
  for (const p of PLACES.pillars) out.push(about('pillar', p, 0.3, 0.3, 0.3, 0.3));
  for (const s of VIP.loungeSpots) out.push(about('sofa', s, SOFA.front, SOFA.back, SOFA.half, SOFA.half));
  out.push(about('table', PLACES.table, 0.28, 0.28, 0.28, 0.28));
  for (const p of PLACES.trees) out.push(about('planter', p, 0.34, 0.34, 0.34, 0.34));
  for (const b of PLACES.beds) out.push({ id: 'bed', minX: b.x0, maxX: b.x1, minZ: b.z0, maxZ: b.z1 });
  const q = PLACES.rope, n = 9, at = (i) => { const a = q.from + ((q.to - q.from) * i) / n; return [PLACES.rug.x + Math.cos(a) * q.r, PLACES.rug.z + Math.sin(a) * q.r]; };
  for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)]; out.push({ id: 'rope', minX: Math.min(a[0], b[0]) - 0.03, maxX: Math.max(a[0], b[0]) + 0.03, minZ: Math.min(a[1], b[1]), maxZ: Math.max(a[1], b[1]) }); }
  return out;
}
/** What each piece of equipment blocks, as world boxes: { bar: [...], cabinet: [...], ... }. The gameplay adds them when the piece is bought. */
export function pieceSolids() {
  const P = PLACES, w = P.photoWall;
  return {
    bar: [{ id: 'bar', minX: 42.6, maxX: 43.08, minZ: P.bar.z - 1.42, maxZ: P.bar.z + 1.42 }, { id: 'bar end', minX: 42.6, maxX: W.maxX, minZ: P.bar.z - 1.42, maxZ: P.bar.z - 1.0 }],
    cabinet: [about('cabinet', P.cabinet, 1.1, 1.1, 0.6, 0.6)],
    hostStand: [about('host stand', P.hostStand, 0.32, 0.58, 0.25, 0.25)],
    photoWall: [about('photo wall', w, 1.5, 1.5, 0.12, 0.16), ...CAMERAS.map((c) => about('camera', { x: w.x + c.x, z: w.z + c.z }, 0.2, 0.2, 0.2, 0.2))],
    polishKit: [about('polish kit', P.polishKit, 0.24, 0.24, 0.38, 0.38)],
  };
}
