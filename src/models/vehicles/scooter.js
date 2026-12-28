// A mint scooter with its rider: a vinyl figure like the townspeople, in a coral jacket and a cream helmet. It leans into
// bends, and at a standstill the rider puts a foot down (nothing on two wheels stands by itself).
import { Kit } from '../cars/kit-mesh.js';
import * as F from '../cars/kit-parts.js';
const { COL } = F, MINT = 0x7fcdb0, JACKET = 0xf26b5b, TROUSER = 0x34506a, SKIN = 0xeab98c, HELMET = 0xf6ecd8, SEAT = 0x4a332c, SHOE = 0x2a2e34;
const ball = (r, n = 5, s = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / n; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r * s]; });

function wheel(r, w) {
  const k = new Kit(), h = w / 2;
  k.with({ surf: 'rubber' }, () => k.lathe([[r * 0.62, -h], [r * 0.9, -h], [r, -h * 0.4], [r, h * 0.4], [r * 0.9, h], [r * 0.62, h]], 0x2b2f35, 0, 0, 0, 'x', 16, { colAt: (i, j) => (j === 2 && i % 2 ? 0x363b42 : j === 0 || j === 4 ? 0xf1ece0 : 0x24272c) }));
  for (const s of [1, -1]) {
    k.with({ surf: 'satin' }, () => { const p = [[r * 0.62, h * 0.9], [r * 0.3, h * 0.6], [r * 0.24, h * 1.1], [0, h * 1.1]]; k.lathe(s > 0 ? p : p.map(([a, b]) => [a, -b]).reverse(), 0xd3d9dd, 0, 0, 0, 'x', 10, { colAt: (i, j) => ((s > 0 ? j : 2 - j) === 0 && i % 2 ? 0x9aa3ab : 0xd3d9dd) }); });
  }
  return k.finish({ crease: 40 }).geometry({}, ['body']);
}
const leg = (k, x, hip, knee, foot) => {
  k.with({ surf: 'matte' }, () => { k.tube([hip, knee.map((v, i) => v + (hip[i] - v) * 0.12), knee, foot], 0.066, TROUSER, 7); k.box(0.1, 0.075, 0.2, SHOE, foot[0], foot[1] - 0.03, foot[2] + 0.045, 0.028); });
};
const HIP = [0.09, 0.79, -0.2], RIDE = [[0.125, 0.7, 0.13], [0.105, 0.325, 0.12]], LEGS = 12;

export const scooter = {
  id: 'scooter', L: 1.5, W: 0.6, r: 0.23, wr: 0.12, ax: 0.62, axR: -0.55, wx: 0, sill: 0.2, sway: 0.3, steerK: 0.3, alwaysDriven: false, palette: {},
  get wheels() { const geo = (this.wheelGeo ??= wheel(this.r, this.wr)); return [{ x: 0, z: this.ax, front: true, geo }, { x: 0, z: this.axR, geo }]; },
  shape() { return { shadowKit() { const k = new Kit(); k.box(0.3, 0.3, 0.66, 0, 0, 0.5, -0.45); k.box(0.3, 0.1, 0.5, 0, 0, 0.28, 0.12); k.box(0.3, 0.7, 0.1, 0, 0, 0.62, 0.4); k.box(0.34, 0.5, 0.24, 0, 0, 0.98, -0.18); k.lathe(ball(0.2, 4), 0, 0, 1.36, -0.12, 'y', 7); for (const z of [0.62, -0.55]) k.cyl(0.22, 0.22, 0.1, 0, 0, 0.23, z, 'x', 8); return k; } }; },
  build(k) {
    // ---- the scooter: a curved leg shield, a floor, round cheeks over the rear wheel
    k.with({ surf: 'paint' }, () => {
      const sh = [[0.2, 0.29, 0.13], [0.34, 0.33, 0.19], [0.55, 0.4, 0.2], [0.76, 0.42, 0.17], [0.9, 0.4, 0.1]], xs = [-1, -0.55, 0, 0.55, 1];      // y, z, half width; the edges wrap back
      const P = (i, j, d) => { const [y, z, w] = sh[i], x = xs[j]; return [x * w, y, z - x * x * 0.075 + 0.045 - d]; };
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { k.quad(P(i, j, 0), P(i, j + 1, 0), P(i + 1, j + 1, 0), P(i + 1, j, 0), MINT); k.quad(P(i, j + 1, 0.02), P(i, j, 0.02), P(i + 1, j, 0.02), P(i + 1, j + 1, 0.02), 0x5fa98e); }
      for (const j of [0, 4]) for (let i = 0; i < 4; i++) { const q = [P(i, j, 0), P(i + 1, j, 0), P(i + 1, j, 0.02), P(i, j, 0.02)]; k.quad(...(j ? q.reverse() : q), HELMET); }
      k.box(0.3, 0.05, 0.6, 0x5fa98e, 0, 0.225, 0.08, 0.016);
      k.at(0, 0.5, -0.45, 0.1, 0, 0, () => k.lathe(ball(1, 7).map(([r, h]) => [r, h]), MINT, 0, 0, 0, 'z', 12));      // scaled below
    });
    // the tail body is an egg: squeeze the ball that was just made
    for (const t of k.tris) if (t.p.every(([x, y, z]) => Math.hypot(x, y - 0.5, z + 0.45) > 0.9)) t.p = t.p.map(([x, y, z]) => [x * 0.17, Math.max(0.478, 0.52 + (y - 0.5) * 0.18), -0.45 + (z + 0.45) * 0.36]);
    for (const t of k.tris) { const [a, b, c] = t.p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); t.area = l / 2; if (l > 1e-9) t.fn = n.map((v) => v / l); }
    k.tris = k.tris.filter((t) => t.area > 1e-7);
    k.with({ surf: 'paint' }, () => k.mirror(() => k.box(0.055, 0.25, 0.56, MINT, 0.115, 0.4, -0.45, 0.026)));      // side covers
    k.with({ surf: 'plastic' }, () => k.box(0.24, 0.08, 0.54, SEAT, 0, 0.7, -0.34, 0.035));
    k.with({ surf: 'paint' }, () => { k.box(0.15, 0.035, 0.36, MINT, 0, 0.49, 0.62, 0.016); });
    k.with({ surf: 'satin' }, () => { k.mirror(() => { k.tube([[0.094, 0.23, 0.62], [0.094, 0.5, 0.57], [0.03, 0.86, 0.44]], 0.02, 0xaeb6bc, 5); k.tube([[0.1, 0.23, -0.55], [0.1, 0.36, -0.58]], 0.02, 0xaeb6bc, 5); }); });
    k.with({ surf: 'chrome' }, () => { k.tube([[-0.12, 0.27, -0.2], [-0.14, 0.25, -0.5], [-0.14, 0.28, -0.82]], 0.035, COL.chrome, 7); k.box(0.24, 0.03, 0.16, COL.chrome, 0, 0.67, -0.72, 0.01); });
    // handlebar, headlamp, mirrors
    k.with({ surf: 'plastic' }, () => { k.tube([[-0.29, 0.99, 0.3], [-0.12, 0.97, 0.4], [0.12, 0.97, 0.4], [0.29, 0.99, 0.3]], 0.02, COL.trim, 6); });
    k.with({ surf: 'paint' }, () => k.box(0.2, 0.15, 0.14, MINT, 0, 0.94, 0.42, 0.045));
    F.roundLamp(k, { p: [0, 0.95, 0.485], n: [0, 0, 1] }, 0.062, { depth: 0.022 });
    k.mirror(() => {
      k.with({ surf: 'chrome' }, () => k.tube([[0.2, 0.98, 0.36], [0.25, 1.12, 0.36]], 0.009, COL.chrome, 4));
      k.with({ surf: 'chrome' }, () => k.cyl(0.05, 0.05, 0.02, COL.chrome, 0.255, 1.15, 0.36, 'z', 9));
      k.with({ surf: 'lens' }, () => { k.box(0.045, 0.05, 0.03, COL.amber, 0.13, 0.52, -0.77, 0.01); });
    });
    k.with({ surf: 'lens' }, () => k.box(0.11, 0.075, 0.04, COL.tail, 0, 0.53, -0.8, 0.014));
    // ---- the rider: body, arms to the grips, a round head in an open helmet
    k.with({ surf: 'matte' }, () => {
      k.at(0, 0.76, -0.24, 0.16, 0, 0, () => k.lathe([[0, -0.04], [0.15, -0.02], [0.175, 0.08], [0.165, 0.24], [0.13, 0.36], [0.07, 0.42], [0, 0.43]], JACKET, 0, 0, 0, 'y', 12, { colAt: (i, j) => (j < 1 ? TROUSER : j === 2 && (i < 2 || i > 9) ? 0xfdf3dc : JACKET) }));
      k.mirror(() => {
        k.tube([[0.13, 1.08, -0.18], [0.215, 1.0, -0.06], [0.24, 0.93, 0.06], [0.245, 0.98, 0.24]], 0.052, JACKET, 7);
        k.lathe(ball(0.052, 4), 0x2f333a, 0.25, 0.995, 0.3, 'y', 8);
        leg0(k);
      });
      const y = 1.36, z = -0.1;
      k.lathe(ball(0.172, 6), SKIN, 0, y - 0.015, z + 0.02, 'y', 12);
      for (const x of [-0.06, 0.06]) k.box(0.028, 0.045, 0.02, 0x2a2320, x, y - 0.02, z + 0.186);
      k.box(0.06, 0.014, 0.014, 0x9c4a3c, 0, y - 0.085, z + 0.172);
    });
    k.with({ surf: 'paint' }, () => {
      const y = 1.375, z = -0.115, R = 0.2, prof = [[R * 0.97, -0.09], [R, 0], [R * 0.9, 0.09], [R * 0.62, 0.16], [0, 0.2]];
      k.lathe(prof.slice(1), HELMET, 0, y, z, 'y', 14, { colAt: (i, j) => (j < 3 && (i === 0 || i === 13) ? JACKET : HELMET) });
      k.lathe(prof.slice(0, 2), HELMET, 0, y, z, 'y', 10, { from: 0.95, to: Math.PI * 2 - 0.95 });      // open at the face
      k.lathe([[R * 0.93, -0.02], [R * 0.97, -0.09]].reverse().map(([r, h]) => [r - 0.012, h]).reverse(), 0x8a6a55, 0, y, z, 'y', 10, { from: 0.95, to: Math.PI * 2 - 0.95 });
      k.at(0, y + 0.012, z + 0.18, 0.22, 0, 0, () => k.box(0.26, 0.018, 0.12, 0xf26b5b, 0, 0, 0.02, 0.008));      // peak
    });
  },
  // the right leg on its way from the floor board to the road: a row of still pictures, so the figure stays one draw call
  poses: Object.fromEntries(Array.from({ length: LEGS }, (_, i) => ['leg' + i, (k) => k.mirror((sx) => {
    const t = i / (LEGS - 1), at = (a, b) => a.map((v, j) => v + (b[j] - v) * t);
    if (sx < 0) leg(k, 0, HIP, at(RIDE[0], [0.18, 0.5, 0.0]), at(RIDE[1], [0.235, 0.085, -0.06]));
  })])),
  mixes: Array.from({ length: LEGS }, (_, i) => ['leg' + i]),
  lit: { brake: (k) => k.box(0.12, 0.085, 0.045, 0xff4a3d, 0, 0.53, -0.8) },
  extra(rig) {
    const lean = rig.group.clone(false);
    lean.add(rig.chassis, ...rig.wheels.map((w) => w.pivot)); rig.group.add(lean);
    let slow = 1, k = LEGS - 1, shown = -1, tilt = 0;
    return { update(dt, v) {
      slow = Math.abs(v) < 0.4 ? slow + dt : 0;
      k = Math.max(0, Math.min(LEGS - 1, k + (slow > 0.1 ? 1 : -1) * dt * 55));
      const i = Math.round(k);
      if (i !== shown) { rig.lamps({ ['leg' + shown]: false, ['leg' + i]: true }); shown = i; }
      const M = rig.motion, goal = Math.max(-0.22, Math.min(0.22, Math.atan(M.rate * M.v / 9.8) * 0.8));      // as far as the bend asks for
      tilt += (goal - tilt) * (1 - Math.exp(-dt * 7));
      lean.rotation.z = -tilt;
    } };
  },
};
/** The leg that always rests on the floor board (the rider's left). Drawn once: the mirrored half is one of the poses. */
function leg0(k) { if (!k.flip) leg(k, 0, HIP, ...RIDE); }
