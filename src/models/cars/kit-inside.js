// What shows when a car is opened: the interior behind the doors, the engine bay and the hood's underside. These are
// parts of the body skin ('cabin', 'trimL/R', 'bay', 'rod', 'hoodX') that build.js only draws while something is open.
import { Kit, role, lerp } from './kit-mesh.js';
import { COL } from './kit-parts.js';

export const HOOD_OPEN = 0.95;   // how far the hood swings up (rad)

/** Steering wheel at [x, y, z] with its column down to `foot`. */
export function steeringWheel(k, [wx, wy, wz], foot, rim = 0x15181c) {
  k.at(wx, wy, wz, 1.1, 0, 0, () => {
    k.with({ surf: 'plastic' }, () => {
      const R = 0.115, t = 0.016;
      k.lathe([[R - t, 0], [R, -t], [R + t, 0], [R, t], [R - t, 0]], rim, 0, 0, 0, 'y', 14);
      k.box(R * 2, 0.014, 0.03, 0x15181c); k.box(0.03, 0.014, R, 0x15181c, 0, 0, R / 2);
    });
    k.with({ surf: 'chrome' }, () => k.cyl(0.03, 0.026, 0.02, COL.chrome, 0, 0.012, 0, 'y', 8));
  });
  k.tube([[wx, wy - 0.005, wz + 0.01], foot], 0.018, 0x24282e, 5);
}

/** Dark tub with front seats, a rear bench, dash and steering wheel. s.inside: { floor, x (half width), z0 (firewall),
 *  z1 (rear), seat [x, y top of the cushion, z], rearSeat (z or null), col, wheelAt, top (height of the headliner if it is not just under s.top) }. */
export function inside(k, shape) {
  const s = shape.s, I = s.inside, { floor: y0, x: X, z0, z1 } = I, belt = s.belt, C = I.col, W = 0x30353c, W2 = 0x24282e, sky = 0x6f8d99;
  const top = s.cabin.cols, yt = I.top ?? s.top - 0.07, xt = shape.cabTop.xMax - 0.04;
  // the cabin's corners seen from inside: 3 cm in from the pillars
  const col = (n) => top.find((c) => c.name === n), foot = (c) => [Math.max(0, c.base[0] - 0.03), belt, c.base[1] - Math.sign(c.base[1]) * 0.03];
  const head = (c) => [Math.max(0, c.top[0] - 0.035), yt, c.top[1]], m = (p) => [-p[0], p[1], p[2]];
  const A = col('pa'), R = col('rw'), wsB = foot(A), wsT = head(A), rwB = foot(R), rwT = head(R), Zf = Math.min(wsB[2] - 0.02, z0), Xf = wsB[0];       // a cab over the front wheels ends in front of them
  k.with({ part: 'cabin', surf: 'matte' }, () => {
    const q = (...a) => k.quad(...a);
    q([X, y0, z0], [X, y0, z1], [-X, y0, z1], [-X, y0, z0], W2);                                       // floor (seen from above)
    q([-Xf, y0, Zf], [-Xf, belt, Zf], [Xf, belt, Zf], [Xf, y0, Zf], W2);                                   // firewall
    if (wsB[2] - 0.02 > z0) q([Xf, belt, wsB[2]], [X, belt, Zf], [-X, belt, Zf], [-Xf, belt, wsB[2]], W2);
    q([X, y0, z1], [X, belt, z1], [-X, belt, z1], [-X, y0, z1], W);                                    // behind the bench
    q([X, belt, z1], rwB, m(rwB), [-X, belt, z1], W2);                                                 // parcel shelf over the wheels
    q(m(wsB), m(wsT), wsT, wsB, sky);                                // windshield from inside
    q(rwB, rwT, m(rwT), m(rwB), sky);                                // rear window from inside
    q(wsT, m(wsT), m(rwT), rwT, 0xb9b2a4);                             // headliner
    // seats
    const seat = (x, z, w) => {
      const y = I.seat[1];
      k.box(w, 0.13, 0.42, C, x, y - 0.065, z, 0.03);
      k.at(x, y + 0.2, z - 0.24, -0.2, 0, 0, () => { k.box(w, 0.46, 0.12, C, 0, 0, 0, 0.035); k.box(w * 0.5, 0.13, 0.09, role(C, 0.8), 0, 0.3, 0.01, 0.03); });
      k.box(w * 0.7, 0.1, 0.34, W2, x, y - 0.18, z);
    };
    k.mirror(() => seat(I.seat[0], I.seat[2], 0.4));
    if (I.rearSeat != null) { k.box(1.06, 0.14, 0.2, C, 0, I.seat[1] - 0.05, I.rearSeat + 0.06, 0.03); k.box(1.06, 0.4, 0.08, C, 0, I.seat[1] + 0.15, I.rearSeat - 0.05, 0.03); }
    k.box(0.13, 0.12, 0.6, W, 0, y0 + 0.1, I.seat[2] + 0.1, 0.02);                                     // tunnel, gear lever
    k.tube([[0, y0 + 0.15, I.seat[2] + 0.22], [0, y0 + 0.3, I.seat[2] + 0.18]], 0.014, COL.chrome, 5);
    k.box(Xf * 2 - 0.02, 0.16, 0.18, W, 0, belt - 0.045, Zf - 0.09, 0.035);                                      // dash
    const [wx] = I.wheelAt;
    steeringWheel(k, I.wheelAt, [wx, belt - 0.05, z0 - 0.14]);
    // side walls behind the front doors
    const zb = s.seams.find((d) => d.name === 'b')?.z ?? -0.1;
    k.mirror(() => { q([X, y0, z1], [X, y0, zb], [X, belt, zb], [X, belt, z1], W); q(rwB, [X - 0.02, belt, zb], [xt, yt, zb], rwT, sky); });
  });
  // the inside of a door that is shut while the other one is open
  const zb = s.seams.find((d) => d.name === 'b')?.z ?? -0.1;
  k.mirror((sx) => k.with({ part: sx > 0 ? 'trimL' : 'trimR', surf: 'matte' }, () => {
    k.quad([X, y0, zb], [X, y0, z0], [X, belt, z0], [X, belt, zb], W);
    k.quad([X - 0.02, belt, zb], wsB, wsT, [xt, yt, zb], sky);
    k.box(0.05, 0.05, 0.3, C, X - 0.02, belt - 0.16, (zb + z0) / 2 - 0.04, 0.015);
  }));
}

/** Engine bay under the front hood: tub, engine, radiator, battery, the small stuff; the prop rod; the hood's underside.
 *  s.bay: { floor, shelf (top of the inner fenders), x (half width between the wheel wells), battery [x, y top, z],
 *  engine [x, z] }. */
export function engineBay(k, shape) {
  const s = shape.s, B = s.bay, H = s.hood, { floor: y0, shelf: ys, x: X } = B;
  const zr = H.z0 + 0.03, zf = H.z1 - 0.015, Wr = H.w0 - 0.015, Wf = H.w1 - 0.015, fender = role('paint', 0.62), tub = role('paint', 0.4);
  const lid = (x, z) => shape.lid(x, z) - 0.03;
  k.with({ part: 'bay', surf: 'plastic' }, () => {
    const q = (...a) => k.quad(...a);
    q([X, y0, zf], [X, y0, zr], [-X, y0, zr], [-X, y0, zf], 0x15181c);
    k.mirror(() => {
      q([X, y0, zf], [X, ys, zf], [X, ys, zr], [X, y0, zr], tub);                                       // side of the wheel well
      if (B.slope) q([X, ys, zf], [Wf, lid(Wf, zf), zf], [Wr, lid(Wr, zr), zr], [X, ys, zr], fender);    // inner fender
      else { q([X, ys, zf], [Wf, ys, zf], [Wr, ys, zr], [X, ys, zr], fender); q([Wf, ys, zf], [Wf, lid(Wf, zf), zf], [Wr, lid(Wr, zr), zr], [Wr, ys, zr], fender); }
      if (!B.slope) k.cyl(0.075, 0.062, 0.03, 0x4a5058, (X + Wr) / 2 + 0.005, ys + 0.015, s.ax, 'y', 10, 0.008);      // strut tower
      if (!B.slope) k.with({ surf: 'chrome' }, () => k.cyl(0.02, 0.02, 0.02, COL.chrome, (X + Wr) / 2 + 0.005, ys + 0.038, s.ax, 'y', 6));
    });
    // firewall and front wall: narrow between the wheel wells, wide above them
    q([-X, y0, zr], [-X, ys, zr], [X, ys, zr], [X, y0, zr], tub); q([-Wr, ys, zr], [-Wr, lid(Wr, zr), zr], [Wr, lid(Wr, zr), zr], [Wr, ys, zr], tub);
    q([X, y0, zf], [X, ys, zf], [-X, ys, zf], [-X, y0, zf], tub); q([Wf, ys, zf], [Wf, lid(Wf, zf), zf], [-Wf, lid(Wf, zf), zf], [-Wf, ys, zf], tub);
    // engine: block, ribbed cam cover, air filter, intake runners, belt side
    const [ex, ez] = B.engine, t = ys + 0.008;
    k.box(0.36, 0.2, 0.34, 0x6d757d, ex, t - 0.16, ez, 0.02);
    k.with({ surf: 'paint' }, () => {
      k.box(0.17, 0.05, 0.33, 0xc8412f, ex - 0.07, t - 0.035, ez, 0.018);
      for (let i = -2; i <= 2; i++) k.box(0.13, 0.014, 0.03, 0xe0654f, ex - 0.07, t - 0.006, ez + i * 0.058);
    });
    k.with({ surf: 'chrome' }, () => { k.cyl(0.022, 0.022, 0.03, 0xf6c453, ex - 0.07, t + 0.008, ez + 0.146, 'y', 8, 0.005); });
    k.cyl(0.1, 0.1, 0.05, 0x22262b, ex + 0.12, t - 0.02, ez - 0.08, 'y', 14, 0.01);
    k.with({ surf: 'chrome' }, () => { k.cyl(0.088, 0.088, 0.012, 0xd9dee2, ex + 0.12, t + 0.01, ez - 0.08, 'y', 14, 0.004); k.cyl(0.014, 0.014, 0.02, 0x9aa3ab, ex + 0.12, t + 0.022, ez - 0.08, 'y', 6); });
    k.with({ surf: 'satin' }, () => { for (let i = 0; i < 3; i++) k.tube([[ex + 0.02, t - 0.05, ez + 0.03 + i * 0.06], [ex + 0.1, t - 0.035, ez + 0.03 + i * 0.06], [ex + 0.16, t - 0.09, ez + 0.03 + i * 0.06]], 0.017, 0xaeb6bd, 5); });
    // radiator with its cap and the top hose
    k.box(2 * X - 0.09, 0.2, 0.05, 0x1b1f24, 0, ys - 0.1, zf - 0.035);
    k.with({ surf: 'satin' }, () => k.box(2 * X - 0.07, 0.035, 0.06, 0x9aa3ab, 0, ys + 0.002, zf - 0.035, 0.008));
    k.cyl(0.024, 0.024, 0.02, 0x2a2e34, -0.2, ys + 0.028, zf - 0.035, 'y', 8, 0.004);
    k.tube([[-0.24, ys - 0.02, zf - 0.06], [-0.25, ys - 0.02, zf - 0.13], [ex - 0.1, t - 0.05, ez + 0.19]], 0.022, 0x1b1f24, 6);
    // battery in its tray
    const [bx, by, bz] = B.battery;
    k.box(0.21, 0.13, 0.15, 0x2f6fb0, bx, by - 0.09, bz, 0.01);
    k.box(0.214, 0.022, 0.154, 0x1c2a3c, bx, by - 0.022, bz, 0.006);
    k.with({ surf: 'chrome' }, () => { for (const d of [-1, 1]) k.cyl(0.016, 0.018, 0.024, 0xb9c0c6, bx + d * 0.068, by, bz + 0.03, 'y', 7); });
    k.with({ surf: 'paint' }, () => k.box(0.045, 0.02, 0.05, 0xd23b32, bx - 0.068, by + 0.018, bz + 0.03, 0.006));
    k.tube([[bx - 0.068, by + 0.018, bz], [bx - 0.12, by + 0.004, bz - 0.1], [ex + 0.17, t - 0.06, ez + 0.1]], 0.011, 0xd23b32, 5);
    k.tube([[bx + 0.068, by + 0.01, bz], [bx + 0.09, by - 0.01, bz - 0.11], [X - 0.01, ys - 0.05, bz - 0.16]], 0.011, 0x15181c, 5);
    if (B.slope) { k.tube([[-X, ys + 0.03, s.ax], [0, ys + 0.055, s.ax - 0.02], [X, ys + 0.03, s.ax]], 0.014, 0xd23b32, 5); return; }   // strut brace; no room for the rest
    // washer bottle with a blue cap, coolant tank, fuse box
    k.with({ surf: 'lens' }, () => k.box(0.11, 0.05, 0.12, 0xe8edf0, -(X + Wf) / 2 - 0.004, ys + 0.022, zf - 0.09, 0.012));
    k.cyl(0.026, 0.026, 0.016, 0x3f8fd6, -(X + Wf) / 2 - 0.004, ys + 0.053, zf - 0.075, 'y', 8, 0.004);
    if (B.fuse !== false) k.box(0.13, 0.04, 0.12, 0x1b1f24, (X + Wr) / 2, ys + 0.02, zr + 0.08, 0.008);
  });
  hoodInside(k, shape, Wf, zf);

}

/** The prop rod and the underside of the hood. */
export function hoodInside(k, shape, Wf, zf) {
  const s = shape.s, H = s.hood, ys = s.bay.shelf;
  // prop rod: from the inner fender up to the open hood
  const hy = shape.lid(0, H.z0) - (s.bay.rodDown ?? 0), d = 0.42, a = HOOD_OPEN, rx = -(Wf - 0.05);
  k.with({ part: 'rod', surf: 'satin' }, () => k.tube([[rx, ys + 0.02, zf - 0.05], [rx + 0.02, hy + Math.sin(a) * d - 0.03, H.z0 + Math.cos(a) * d]], 0.012, 0xb9c0c6, 5));
  // underside of the hood: painted frame, dark insulating mat
  const G = H.grid, J = G.length - 1, N = G[0].length - 1, low = (p, y = 0.02) => [p[0], p[1] - y, p[2]];
  k.with({ part: 'hoodX', surf: 'matte' }, () => {
    for (let j = 0; j < J; j++) for (let i = 0; i < N; i++) {
      if (H.holes?.has(j * 100 + i)) continue;
      const mat = i > 0 && i < N - 1 && j > 0 && j < J - 1;
      k.quad(low(G[j][i + 1]), low(G[j + 1][i + 1]), low(G[j + 1][i]), low(G[j][i]), mat ? 0x262a30 : role('paint', 0.62));
    }
  });
}
/** Under the front hood of a car with its engine in the tail: a carpeted hold with the spare wheel, the battery and the tool roll.
 *  s.bay: { floor, x, shelf (where the rod stands), battery, spare: [x, y, z, r] or null }. */
export function frontHold(k, shape, { carpet = 0x6a4a3a, wall = 0x3a3f47 } = {}) {
  const s = shape.s, B = s.bay, H = s.hood, y0 = B.floor, zr = H.z0 + 0.03, zf = H.z1 - 0.015, Wr = H.w0 - 0.015, Wf = H.w1 - 0.015, X = B.x, lid = (x, z) => shape.lid(x, z) - 0.03;
  k.with({ part: 'bay', surf: 'matte' }, () => {
    const q = (...a) => k.quad(...a), ys = B.shelf;
    q([X, y0, zf], [X, y0, zr], [-X, y0, zr], [-X, y0, zf], carpet);
    k.mirror(() => { q([X, y0, zf], [X, ys, zf], [X, ys, zr], [X, y0, zr], wall); q([X, ys, zf], [Wf, lid(Wf, zf), zf], [Wr, lid(Wr, zr), zr], [X, ys, zr], role('paint', 0.62)); });
    q([-X, y0, zr], [-X, ys, zr], [X, ys, zr], [X, y0, zr], wall); q([-X, ys, zr], [-Wr, lid(Wr, zr), zr], [Wr, lid(Wr, zr), zr], [X, ys, zr], wall);
    q([X, y0, zf], [X, ys, zf], [-X, ys, zf], [-X, y0, zf], wall); q([X, ys, zf], [Wf, lid(Wf, zf), zf], [-Wf, lid(Wf, zf), zf], [-X, ys, zf], wall);
    const [bx, by, bz] = B.battery;
    k.box(0.21, 0.13, 0.15, 0x2f6fb0, bx, by - 0.09, bz, 0.01); k.box(0.214, 0.022, 0.154, 0x1c2a3c, bx, by - 0.022, bz, 0.006);
    k.with({ surf: 'chrome' }, () => { for (const d of [-1, 1]) k.cyl(0.016, 0.018, 0.024, 0xb9c0c6, bx + d * 0.068, by, bz + 0.03, 'y', 7); });
    k.box(0.045, 0.02, 0.05, 0xd23b32, bx - 0.068, by + 0.018, bz + 0.03, 0.006);
    if (B.spare) {
      const [x, y, z, r] = B.spare;
      k.with({ surf: 'rubber' }, () => k.lathe([[r * 0.6, -0.05], [r, -0.04], [r, 0.03], [r * 0.86, 0.05], [r * 0.6, 0.04]], 0x24272c, x, y, z, 'y', 14));
      k.with({ surf: 'satin' }, () => k.lathe([[r * 0.6, 0.04], [r * 0.45, 0.01], [r * 0.24, 0.02], [0, 0.03]], 0xf0eadb, x, y, z, 'y', 14));
    }
    k.cyl(0.032, 0.032, 0.2, 0x8a5a3c, -bx, y0 + 0.05, zr + 0.06, 'x', 8, 0.008);
  });
  hoodInside(k, shape, Wf, zf);
}

/** A driver as far as the windows show: head, shoulders, hands on the wheel. Colours: 'skin', 'shirt', 'hair'. */
export function bust(s) {
  const k = new Kit(), [x, y, z] = s.inside.seat, [wx, wy, wz] = s.inside.wheelAt;
  k.with({ surf: 'matte' }, () => {
    k.box(0.34, 0.34, 0.2, 'shirt', x, y + 0.18, z - 0.08, 0.06);
    k.lathe([[0, -0.13], [0.09, -0.1], [0.13, 0], [0.1, 0.09], [0, 0.13]], 'skin', x, y + 0.47, z - 0.05, 'y', 10);
    k.lathe([[0.136, 0.0], [0.125, 0.08], [0.07, 0.135], [0, 0.145]], 'hair', x, y + 0.475, z - 0.06, 'y', 10);
    for (const d of [-1, 1]) k.tube([[x + d * 0.17, y + 0.28, z - 0.06], [x + d * 0.18, y + 0.16, lerp(z, wz, 0.5)], [wx + d * 0.1, wy + 0.01, wz - 0.01]], 0.04, 'shirt', 5);
  });
  return k.finish();
}
