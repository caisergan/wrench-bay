// Outside the paint hall: the two exhaust stacks behind the back wall and the plant yard along the west wall (compressor, air tank, dryer,
// cabinet for flammables). World coordinates; the fans and the compressor move, so they are geometries of their own.
import { PAINT } from '../../config.js';
import { TONE, darker } from './color.js';
import { part } from './home-kit.js';
import { castRound } from './stuff.js';

const W = PAINT.walls, T = W.thickness, PD = PAINT.decor, AIR = 0x3b7dd8;
export const YARD_Y = 0.12;

export function buildYard({ k, n }) {
  // ---- stacks: fan box on the ground with a duct into the hall, a round pipe with seam rings, open at the top
  const hz = W.minZ - T - 0.325, R = PD.stackR, top = PD.stackH;
  for (const s of PD.stacks) {
    n.box(1.1, 0.07, 0.75, TONE.concrete, s.x, 0, hz, { r: 0.02, open: 'y' }); k.box(0.92, 0.74, 0.58, [0x6f8896, 0x8fa8b5], s.x, 0.07, hz, { r: 0.07, open: 'y' }); n.drum(0.16, 0.34, TONE.navySoft, s.x + 0.64, 0.45, hz, { seg: 11 });
    n.lathe([[R, 0], [R, top - 0.8], [R + 0.05, top - 0.8, 0.02], [R + 0.05, top - 0.02, 0.03], [R - 0.02, top - 0.02], [R - 0.02, top - 0.42]], TONE.steel, s.x, 0.02, s.z, { seg: 14, fade: 0.1 });
    n.cyl(R - 0.02, R - 0.02, 0.01, 0x3c4a54, s.x, top - 0.4, s.z, { seg: 14, r: 0 }); for (const y of [1.55, 2.55]) n.lathe([[R + 0.02, 0], [R + 0.02, 0.09]], TONE.steelDark, s.x, y, s.z, { seg: 14, fade: 0 });
    castRound(k, s.x, s.z, R, top - 0.5); n.box(0.12, 0.08, 0.5, TONE.steelDark, s.x, 2.2, s.z + 0.4, { r: 0 });
  }
  // ---- plinth, air tank, dryer, cabinet
  const x0 = PAINT.forecourt.minX + 0.06, x1 = W.minX - T - 0.04; n.box(x1 - x0, YARD_Y, 9.6, TONE.concrete, (x0 + x1) / 2, 0, -5.45, { r: 0.03, open: 'y' });
  const A = PD.receiver; for (const s of [-1, 1]) n.box(0.4, 0.3, 0.12, TONE.steelDark, A.x, YARD_Y, A.z + s * 0.5, { r: 0.02, open: 'y' });
  n.at(A.x, YARD_Y + 0.55, A.z, 0, () => n.lathe([[0, -0.88], [0.2, -0.85, 0.12, 2], [0.32, -0.66, 0.06], [0.32, 0.66, 0.06], [0.2, 0.85, 0.12, 2], [0, 0.88]], 0x4f97c9, 0, 0, 0, { seg: 13, fade: 0 }), 1, Math.PI / 2);
  k.box(0.42, 0.42, 1.4, 0x2b3037, A.x, YARD_Y + 0.33, A.z, { r: 0 }); n.cyl(0.075, 0.075, 0.05, TONE.cream, A.x, YARD_Y + 0.9, A.z - 0.35, { seg: 9, r: 0.01 }); n.cyl(0.035, 0.05, 0.14, TONE.mustard, A.x, YARD_Y + 0.84, A.z + 0.35, { seg: 7, r: 0 });
  const D = PD.dryer; k.box(0.66, 0.88, 0.66, [0xd4dbdc, 0xf0f1ec], D.x, YARD_Y, D.z, { r: 0.06, open: 'y' }); n.cyl(0.22, 0.22, 0.02, 0x46565f, D.x, YARD_Y + 0.872, D.z, { seg: 13, r: 0 }); n.box(0.5, 0.05, 0.05, 0xc3cdd1, D.x, YARD_Y + 0.88, D.z, { r: 0 }); n.box(0.05, 0.045, 0.5, 0xc3cdd1, D.x, YARD_Y + 0.88, D.z, { r: 0 }); n.box(0.3, 0.2, 0.03, 0x46565f, D.x, YARD_Y + 0.55, D.z + 0.33, { r: 0.01, open: 'z' });
  const F = PD.flammables; k.box(1.06, 1.16, 0.56, [darker(TONE.mustard, 0.12), TONE.mustard], F.x, YARD_Y, F.z, { r: 0.05, open: 'y' }); n.box(0.03, 0.96, 0.02, darker(TONE.mustard, 0.4), F.x, YARD_Y + 0.1, F.z + 0.28, { r: 0, open: 'z' }); for (const s of [-1, 1]) n.box(0.04, 0.2, 0.05, TONE.iron, F.x + s * 0.09, YARD_Y + 0.55, F.z + 0.29, { r: 0.012 });
  n.box(0.26, 0.26, 0.02, 0xd8403a, F.x - 0.28, YARD_Y + 0.52, F.z + 0.285, { r: 0, rz: Math.PI / 4, open: 'z' });
  // ---- the air line: compressor, tank, dryer, up the wall and over it to the blue line inside
  const y = YARD_Y + 0.62, px = W.minX - T - 0.14;
  n.tube([[PD.compressor.x + 0.4, y, PD.compressor.z + 0.6], [px, y, PD.compressor.z + 0.6, 0.12], [px, y, D.z, 0.12], [px, W.height + 0.18, D.z, 0.12], [W.minX + 0.085, W.height + 0.18, D.z, 0.1], [W.minX + 0.085, PD.airLineY, D.z]], 0.035, AIR, 0, 0, 0, { sides: 6 });
  for (const z of [A.z, D.z]) n.tube([[A.x + 0.25, y, z], [px, y, z]], 0.03, AIR, 0, 0, 0, { sides: 5 });
}
/** Compressor cabinet, origin on the plinth's top, front +x. */
export const compressorGeo = () => part('paint|compressor', (k) => {
  k.box(0.98, 1.08, 1.4, [darker(TONE.teal, 0.2), TONE.teal], 0, 0.02, 0, { r: 0.08, n: 2, open: 'y' }); k.box(1.0, 0.16, 1.42, TONE.cream, 0, 0.6, 0, { r: 0.02, open: 'yY', fade: 0 });
  for (let i = 0; i < 3; i++) k.box(0.62, 0.07, 0.03, darker(TONE.teal, 0.45), 0, 0.18 + i * 0.12, 0.7, { r: 0, open: 'z' });
  k.lathe([[0.36, 0], [0.36, 0.045, 0.015], [0.31, 0.045], [0.31, 0.005]], TONE.cream, 0, 1.09, -0.2, { seg: 16, fade: 0 }); k.cyl(0.31, 0.31, 0.012, 0x33454f, 0, 1.095, -0.2, { seg: 16, r: 0 });
  k.box(0.34, 0.1, 0.28, TONE.steelDark, 0.2, 1.08, 0.42, { r: 0.03, open: 'y' }); k.box(0.12, 0.12, 0.03, 0x33454f, 0.3, 0.965, 0.7, { r: 0.01, open: 'z' });
});
const blades = (k, r, c) => { for (let i = 0; i < 4; i++) k.at(0, 0, 0, (i * Math.PI) / 2, () => k.flat([[0.03, -0.03], [r, -r * 0.3], [r, r * 0.2], [0.03, 0.04]].reverse(), c, 0, 0.012, 0, { r: 0 })); k.cyl(r * 0.22, r * 0.22, 0.04, darker(c, 0.3), 0, 0, 0, { seg: 8, r: 0 }); };
export const compressorFanGeo = () => part('paint|compFan', (k) => blades(k, 0.28, TONE.steel));
export const stackFanGeo = () => part('paint|stackFan', (k) => blades(k, PD.stackR - 0.05, TONE.coral));
export const runLampGeo = () => part('paint|runLamp', (k) => k.box(0.07, 0.07, 0.02, 0xffffff, 0, -0.035, 0, { r: 0 }));
