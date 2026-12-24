// Open cars. The type's `cabin` is its RAISED soft top (or hood of any kind); the car normally drives with it folded away.
//
//   spec.open = { card, leather, piping, canvas, screen (colour of the windshield's frame), hoops (true: roll hoops), elbow (how far the driver's elbows stand out, for a narrow cockpit), floor is inside.floor }
//   cab(c): cells of the windshield (columns 'ws' and 'pa', rows below the round) are part 'body', everything else is part 'top'
//   build(): buildWall, buildCabin, buildCowl, buildPanel ... as ever, then openCar(k, shape) instead of buildDoorInside and inside
//
// Parts this makes: 'tub' (the cockpit: always drawn), 'fold' (the folded top, while it is down), 'top' (while it is up),
// 'doorL/R' + 'doorLX/RX' (thick doors with a card), 'frameL/R'. build.js closes the top by itself while the car is
// washed, wet or masked, and shows openBust() as the driver.
import { Kit, role, lerp, ngon } from './kit-mesh.js';
import { COL, GLASS } from './kit-parts.js';
import { steeringWheel } from './kit-inside.js';

/** All of it. o overrides spec.open. */
export function openCar(k, shape, o = {}) {
  const O = { card: 0x8a5a3c, leather: 0xb0683a, piping: 0xe9d9bd, canvas: 0x33373e, screen: COL.trim, hoops: true, ...shape.s.open, ...o };
  screenBack(k, shape, O); tub(k, shape, O); seats(k, shape, O); fold(k, shape, O);
}

/** The windshield's inner side and its edges: the outer side comes from buildCabin. */
export function screenBack(k, shape, O) {
  const cols = shape.cabCols, n = cols.findIndex((c) => c.name !== 'ws' && c.name !== 'pa'), R = shape.nCab - 1, from = k.tris.length, T = 0.027;
  const out = (c, r) => cols[c].pts[r], inn = (c, r) => { const q = cols[c], t = shape.s.cabin.rows[r], p = q.pts[r]; return [Math.max(0, p[0] - lerp(q.b.nx, q.t.nx, t) * T), p[1], p[2] - lerp(q.b.nz, q.t.nz, t) * T]; };
  k.mirror(() => {
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < R; r++) {
        const glass = cols[c].name === 'ws' && r > 0 && r < R - 1;
        k.with({ surf: glass ? 'glass' : 'plastic' }, () => k.quad(inn(c + 1, r), inn(c, r), inn(c, r + 1), inn(c + 1, r + 1), glass ? (r === 1 ? [GLASS.lo, GLASS.lo, 0x86b0be, 0x86b0be] : [0x86b0be, 0x86b0be, 0x9cc3cf, 0x9cc3cf]) : O.screen));
      }
      k.with({ surf: 'plastic' }, () => k.quad(out(c, R), out(c + 1, R), inn(c + 1, R), inn(c, R), O.screen));
    }
    k.with({ surf: 'plastic' }, () => { for (let r = 0; r < R; r++) k.quad(out(n, r), inn(n, r), inn(n, r + 1), out(n, r + 1), O.screen); });
  });
  for (let i = from; i < k.tris.length; i++) k.tris[i].fit = true;      // no paper and no foam on the inside
}

/** Half of the cockpit's rim, front middle -> side -> rear middle: { p, col (the body's column, on the sides) }. */
function rim(shape) {
  const cab = shape.cabBase, side = shape.cols.filter((c) => c.cabS !== undefined), at = (s) => { const q = cab.at(s), x = Math.max(0, q.x - q.nx * 0.02), z = q.z - q.nz * 0.02; return { p: [x, shape.lid(x, z), z] }; };
  const s0 = side[0].cabS, s1 = side[side.length - 1].cabS, L = [];
  for (let i = 0; i < 3; i++) L.push(at(s0 * i / 3));
  for (const c of side) L.push({ p: c.pts[c.pts.length - 1], col: c });
  for (let i = 1; i <= 3; i++) L.push(at(lerp(s1, 1, i / 3)));
  return L;
}

/** Walls, floor, thick doors and the frames they leave behind when they open. */
export function tub(k, shape, O) {
  const s = shape.s, y0 = s.inside.floor, L = rim(shape), a = s.seams.find((d) => d.name === 'a').z, b = s.seams.find((d) => d.name === 'b').z;
  const inDoor = (z) => z < a - 0.007 && z > b + 0.007, lip = role('paint', 0.72), pad = 0.055;
  const bottom = (c) => c.pts[2][1];            // the door ends where the sill's dark strip begins
  // behind the seats the cockpit is only a shelf: the rear wheels are under it
  const ar = shape.arches[1] ?? { z: s.axR, R: s.r + 0.054 }, zs = ar.z + ar.R + 0.03, shelf = Math.min(...L.map((q) => q.p[1])) - 0.05, back = (i) => (L[i].p[2] + L[i + 1].p[2]) / 2 < zs || L[i].p[2] < zs;
  const D = L.filter((q) => q.col && q.p[2] !== undefined && q.col.z <= a - 0.0074 && q.col.z >= b + 0.0074), yd = bottom(D[0].col);
  k.mirror((sx) => {
    const door = sx > 0 ? 'doorL' : 'doorR';
    for (let i = 0; i + 1 < L.length; i++) {
      const p = L[i].p, q = L[i + 1].p, isDoor = D.includes(L[i]) && D.includes(L[i + 1]);
      if (Math.hypot(p[0] - q[0], p[2] - q[2]) < 1e-5) continue;
      const low = (v, y) => [v[0], y, v[2]], yf = back(i) ? shelf : y0, y1 = isDoor ? yd : yf;
      const wall = (v, w, from, to, col, surf, part) => k.with({ part, surf }, () => k.quad(low(v, from(v)), low(w, from(w)), low(w, to(w)), low(v, to(v)), col));
      const part = isDoor ? door : 'tub';
      wall(p, q, (v) => v[1], (v) => v[1] - (back(i) ? 0.03 : pad), isDoor ? lip : 0x23272c, isDoor ? 'paint' : 'plastic', part);
      wall(p, q, (v) => v[1] - (back(i) ? 0.03 : pad), () => y1, isDoor ? O.card : 0x2a2e34, 'matte', part);
      if (isDoor) wall(p, q, () => yd, () => y0, 0x24282e, 'matte', 'tub');
      k.with({ part: 'tub', surf: 'matte' }, () => {
        k.quad([p[0], yf, p[2]], [q[0], yf, q[2]], [0, yf, q[2]], [0, yf, p[2]], 0x2b3036);
        if (back(i) && !(i && back(i - 1))) k.quad([0, y0, p[2]], [p[0], y0, p[2]], [p[0], shelf, p[2]], [0, shelf, p[2]], 0x24282e);      // the wall behind the seats
      });
    }
    // the thickness of the door: its two ends and its bottom; the same faces turned round are the frame in the body
    const cap = (e, back, part, col) => {
      const P = e.col.pts, x = e.p[0], z = e.p[2];
      k.with({ part, surf: 'plastic' }, () => {
        for (let r = 2; r + 1 < P.length; r++) {
          const o0 = P[r], o1 = P[r + 1], f = [[x, o0[1], z], o0, o1, [x, o1[1], z]];
          if (o1[0] <= x + 1e-6 && o0[0] <= x + 1e-6) continue;
          k.quad(...(back ? f.reverse() : f), col);
        }
      });
    };
    const F = D[0], B = D[D.length - 1], frame = sx > 0 ? 'frameL' : 'frameR', X = door + 'X';
    cap(F, false, X, 0x3a3f47); cap(B, true, X, 0x3a3f47); cap(F, true, frame, 0x3a3f47); cap(B, false, frame, 0x3a3f47);
    for (let i = 0; i + 1 < D.length; i++) {
      const p = D[i], q = D[i + 1], op = [...p.col.pts[2]], oq = [...q.col.pts[2]], ip = [p.p[0], yd, p.p[2]], iq = [q.p[0], yd, q.p[2]];
      k.with({ part: X, surf: 'plastic' }, () => k.quad(ip, iq, oq, op, 0x3a3f47));
      k.with({ part: frame, surf: 'plastic' }, () => k.quad(op, oq, iq, ip, 0x4a5058));
    }
    // armrest and pull on the card
    k.with({ part: door, surf: 'matte' }, () => k.box(0.05, 0.035, 0.24, O.leather, F.p[0] - 0.02, yd + (F.p[1] - yd) * 0.45, (a + b) / 2 + 0.02, 0.01));
  });
}

/** Two bucket seats, dash with dials, steering wheel, tunnel with the gear lever, roll hoops. */
export function seats(k, shape, O) {
  const s = shape.s, I = s.inside, [sx, sy, sz] = I.seat, C = O.leather, D = 0x23272c, belt = s.belt, front = s.cabin.cols[0].base[1], X = s.cabin.cols[1].base[0];
  k.with({ part: 'tub', surf: 'matte' }, () => {
    k.mirror(() => {
      const w = O.seatW ?? 0.36, line = (y) => k.quad([-w * 0.25, y, 0.0592], [w * 0.25, y, 0.0592], [w * 0.25, y + 0.014, 0.0592], [-w * 0.25, y + 0.014, 0.0592], O.piping);
      k.box(w, 0.12, 0.36, C, sx, sy - 0.06, sz, 0.035);
      k.at(sx, sy + 0.17, sz - 0.21, -0.2, 0, 0, () => {
        k.box(w, 0.42, 0.11, C, 0, 0, 0, 0.04); line(0.04);
        for (const d of [-1, 1]) k.box(0.06, 0.32, 0.07, role(C, 0.8), d * (w / 2 - 0.035), -0.03, 0.055);
        k.box(w * 0.56, 0.12, 0.08, role(C, 0.88), 0, 0.27, 0.0, 0.03);
      });
      if (O.hoops) k.with({ surf: 'chrome' }, () => { const z = sz - 0.34, y = belt - 0.03, h = O.hoopH ?? 0.27, r = 0.125; k.tube([[sx - r, y, z], [sx - r * 0.8, y + h, z], [sx + r * 0.8, y + h, z], [sx + r, y, z]], 0.02, COL.chrome, 4); });
    });
    // dash: a padded roll under the windshield, a cowl and two dials before the driver
    k.box(X * 2 - 0.1, 0.13, 0.17, D, 0, belt - 0.06, front - 0.17, 0.04);
    const [wx] = I.wheelAt, zd = front - 0.249;
    k.box(0.24, 0.07, 0.07, 0x2f343b, wx, belt + 0.03, front - 0.21);
    k.with({ surf: 'lens' }, () => { for (const d of [-0.055, 0.055]) k.onto([wx + d, belt + 0.012, zd], [0, 0.25, -1], () => k.puck(ngon(0.034, 6), 0.014, 0xf1ead8)); });
    k.box(0.15, 0.13, 0.62, D, 0, I.floor + 0.065, sz + 0.08);
    k.tube([[0, I.floor + 0.12, sz + 0.2], [0, I.floor + 0.25, sz + 0.17]], 0.012, COL.chrome, 3);
    k.with({ surf: 'lens' }, () => k.box(0.045, 0.045, 0.045, O.piping, 0, I.floor + 0.265, sz + 0.167));
    steeringWheel(k, I.wheelAt, [wx, belt - 0.05, front - 0.2], O.piping);
  });
}

/** The folded soft top: two rolls of canvas along the rear edge of the cockpit. */
export function fold(k, shape, O) {
  const L = rim(shape), n = L.length, zr = L[n - 1].p[2], half = L.filter((q) => q.p[2] < zr + (O.foldReach ?? 0.2)).map((q) => q.p).filter((p, i, l) => i === 0 || Math.hypot(p[0] - l[i - 1][0], p[2] - l[i - 1][2]) > 0.03);
  const line = [...half, ...half.slice(0, -1).reverse().map((p) => [-p[0], p[1], p[2]])];
  const roll = (r, up, inw, col) => k.tube(line.map(([x, y, z]) => [x * (1 - inw), y + up, z + inw * 0.45]), r, col, 5);
  k.with({ part: 'fold', surf: 'matte' }, () => { roll(0.058, 0.012, 0.04, O.canvas); roll(0.045, 0.062, 0.12, role(O.canvas, 1.35)); });
}

/** A whole person behind the wheel, for a car without a roof: legs, torso, arms, hands on the wheel, head with a face. */
export function openBust(s) {
  const k = new Kit(), [x, y, z] = s.inside.seat, [wx, wy, wz] = s.inside.wheelAt, hy = y + 0.49, hz = z - 0.05, H = 'hair', S = 'skin';
  k.with({ surf: 'matte' }, () => {
    for (const d of [-1, 1]) k.tube([[x + d * 0.075, y + 0.045, z - 0.06], [x + d * 0.085, y + 0.075, z + 0.2], [x + d * 0.08, y - 0.04, z + 0.36]], 0.055, 0x3a4660, 6);
    k.at(x, y + 0.19, z - 0.07, -0.1, 0, 0, () => k.box(0.31, 0.34, 0.19, 'shirt', 0, 0, 0, 0.075));
    k.cyl(0.05, 0.045, 0.08, S, x, y + 0.37, hz - 0.01, 'y', 8);
    k.lathe([[0, -0.135], [0.075, -0.115], [0.122, -0.05], [0.13, 0.015], [0.112, 0.08], [0.065, 0.12], [0, 0.13]], S, x, hy, hz, 'y', 12);
    // hair: a cap that is lower at the back than at the forehead
    k.at(x, hy + 0.012, hz - 0.012, -0.34, 0, 0, () => k.lathe([[0.128, -0.02], [0.14, 0.0], [0.136, 0.05], [0.1, 0.105], [0.05, 0.135], [0, 0.142]], H, 0, 0, 0, 'y', 12));
    for (const d of [-1, 1]) {
      k.with({ surf: 'lens' }, () => k.box(0.022, 0.032, 0.012, 0x20252b, x + d * 0.046, hy + 0.0, hz + 0.122, 0.005));
      k.box(0.024, 0.045, 0.03, S, x + d * 0.13, hy - 0.01, hz, 0.008);                                               // ears
      const gx = wx + d * 0.098, gy = wy + 0.02, gz = wz + 0.012;
      k.tube([[x + d * 0.15, y + 0.29, z - 0.07], [x + d * (s.open?.elbow ?? 0.215), y + 0.17, lerp(z, wz, 0.35)], [gx + d * 0.012, gy + 0.004, gz - 0.05]], 0.045, 'shirt', 6);
      k.box(0.06, 0.055, 0.07, S, gx, gy, gz - 0.012, 0.02);
    }
    k.box(0.03, 0.028, 0.03, S, x, hy - 0.03, hz + 0.132, 0.01);
  });
  return k.finish();
}
