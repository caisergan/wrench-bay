// The Platinum Club from above, drawn and checked: every way of a car, every walkway, pad and mat of the config against the solids of the model.
//   node src/models/world/tools/vip-plan.mjs [out.svg]      prints the conflicts; exit code 1 when furniture stands in a way
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
await import('./fake-page.mjs');
const { VIP, VIP_UNLOCKS, MANAGERS, CAR } = await import('../../../config.js'), { PLACES, hallSolids, pieceSolids } = await import('../vip-places.js');
const solids = [...hallSolids().map((b) => ({ ...b, of: 'hall' })), ...Object.values(pieceSolids()).flat()];

const T = VIP.turntable, B = VIP.bays, Q = VIP.queueSlots, R = 0.35, HW = CAR.width / 2, HL = CAR.length / 2, out = [];
/** Corners rounded with radius r, a point every 10 cm: [x, z, heading]. */
function way(pts, r = 1.7) {
  const p = [];
  pts.forEach((q, i) => {
    const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return p.push(q);
    const la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]), k = Math.min(r, la * 0.49, lb * 0.49), A = q.map((v, c) => v + ((a[c] - v) / la) * k), C = q.map((v, c) => v + ((b[c] - v) / lb) * k);
    for (let t = 0; t <= 1.001; t += 0.1) p.push([0, 1].map((c) => (1 - t) ** 2 * A[c] + 2 * t * (1 - t) * q[c] + t * t * C[c]));
  });
  const o = [];
  for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.1)); for (let k = 0; k < n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, Math.atan2(b[0] - a[0], b[1] - a[1])]); }
  return o;
}
const xz = (o) => [o.x, o.z], ways = {
  ...Object.fromEntries(Q.map((s, i) => [`arrival ${i}`, way([...VIP.carEntry.map(xz), [s.x, VIP.queueLaneZ]])])),
  ...Object.fromEntries(B.map((b, i) => [`back onto the turntable ${i}`, way([[b.x, b.z], [b.x, b.z + 3.2], [T.x, T.z - 2.6], [T.x, T.z]], 2)])),
  exit: way([[T.x, T.z], ...VIP.carExit.map(xz)]),
  // the player or the host drives these freely; the usual line
  ...Object.fromEntries(B.flatMap((b, i) => Q.map((s, j) => [`slot ${j} to lift ${i}`, way([[s.x, VIP.queueLaneZ], [s.x + 0.9, VIP.queueLaneZ - 0.2], [s.x + 0.6, 3.2], [b.x, 2.2], [b.x, b.z]].filter((q, n) => n !== 1 || j === 0), 1.6)]))),
};
const spots = VIP.loungeSpots, C = VIP.redCarpet, walks = {
  'owner to the lounge': [[Q[1].x, VIP.ownerWalkZ], [C.x, VIP.ownerWalkZ], [C.x, C.zTo], [C.x, -4.1]],
  'staff lane': [[29.3, VIP.staffLaneZ], [38, VIP.staffLaneZ]],
  ...Object.fromEntries(B.map((b, i) => [`staff to lift ${i}`, [[b.x + VIP.staffSpotOffset.x, VIP.staffLaneZ], [b.x + VIP.staffSpotOffset.x, b.z + VIP.staffSpotOffset.z]]])),
  'to the cabinet': [[VIP.stations.premium.x, VIP.staffLaneZ], [VIP.stations.premium.x, VIP.stations.premium.z + VIP.stationPickupOffsetZ]],
  ...Object.fromEntries(VIP.staffIdle.map((s, i) => [`idle ${i}`, [xz(s), [s.x, s.z]]])),
  ...Object.fromEntries(B.map((b, i) => [`cash ${i}`, [[b.x + VIP.cashOffset.x, VIP.staffLaneZ], [b.x + VIP.cashOffset.x, b.z + VIP.cashOffset.z]]])),
};
const pads = [...VIP_UNLOCKS.filter((u) => u.pad).map((u) => ({ id: u.id, ...u.pad, w: 1.5, d: 1.5 })), ...B.map((b, i) => ({ id: 'work ' + i, x: b.x, z: b.z + VIP.workOffsetZ, ...VIP.workMat })), { id: 'pick-up', x: VIP.stations.premium.x, z: VIP.stations.premium.z + VIP.stationPickupOffsetZ, ...VIP.stationMat }, { id: 'manager', ...MANAGERS.vip.safe, w: 0.9, d: 0.8 }];

// ---- checks
const box = (x, z, h) => { const s = Math.sin(h), c = Math.cos(h); return [[-HW, -HL], [HW, -HL], [HW, HL], [-HW, HL]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]); };
const hits = (poly, b) => {                                                      // separating axes: a turned box against an upright one
  const Bp = [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]], ax = [[1, 0], [0, 1], ...[0, 1].map((i) => { const d = [poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; })];
  let least = Infinity; for (const [u, v] of ax) { const p = (q) => { const r = q.map(([x, z]) => x * u + z * v); return [Math.min(...r), Math.max(...r)]; }, [a0, a1] = p(poly), [b0, b1] = p(Bp); least = Math.min(least, Math.min(a1, b1) - Math.max(a0, b0)); } return least;
};
let bad = 0; const say = (own, s) => { if (own) bad++; console.log((own ? 'FURNITURE  ' : 'CONFIG     ') + s); }, cm = (v) => (v * 100).toFixed(0) + ' cm';
const worst = (list, f) => list.reduce((m, q) => { const v = f(q); return v > m.v ? { v, q } : m; }, { v: 0.005, q: null });
for (const [n, w] of Object.entries(ways)) for (const b of solids) { const m = worst(w, (q) => hits(box(...q), b)); if (m.q) say(b.id !== 'host stand' /* its place is VIP.valetStand */, `car "${n}" runs ${cm(m.v)} into ${b.id ?? b.of} [${b.minX.toFixed(2)} ${b.maxX.toFixed(2)} | ${b.minZ.toFixed(2)} ${b.maxZ.toFixed(2)}] at ${m.q[0].toFixed(1)}, ${m.q[1].toFixed(1)}`); }
for (const [n, w] of Object.entries(walks)) for (const b of solids) { const m = worst(way(w, 0), ([x, z]) => R - Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ))); if (m.q) say(true, `walk "${n}" is ${cm(m.v)} too close to ${b.id ?? b.of} at ${m.q[0].toFixed(1)}, ${m.q[1].toFixed(1)}`); }
for (const p of pads) for (const b of solids) { const d = Math.min(p.x + p.w / 2 - b.minX, b.maxX - p.x + p.w / 2, p.z + p.d / 2 - b.minZ, b.maxZ - p.z + p.d / 2); if (d > 0.005) say(true, `pad ${p.id} lies ${cm(d)} under ${b.id ?? b.of}`); }
for (const b of solids) { const d = T.r + 0.4 - Math.hypot(Math.max(b.minX - T.x, 0, T.x - b.maxX), Math.max(b.minZ - T.z, 0, T.z - b.maxZ)); if (d > 0.9 + 0.35 + 0.4 * 0) say(true, 'stands on the turntable ' + (b.id ?? b.of)); const o = VIP.polishRing.outer - Math.hypot(Math.max(b.minX - T.x, 0, T.x - b.maxX), Math.max(b.minZ - T.z, 0, T.z - b.maxZ)); if (o > 0) say(true, `${b.id ?? b.of} reaches ${cm(o)} into the polish ring`); }
// the config against itself
for (const p of pads) for (const [n, w] of Object.entries(ways)) { if (/slot/.test(n) || (/work/.test(p.id))) continue; const m = worst(w, (q) => hits(box(...q), { minX: p.x - p.w / 2, maxX: p.x + p.w / 2, minZ: p.z - p.d / 2, maxZ: p.z + p.d / 2 })); if (m.q) say(false, `pad ${p.id} lies ${cm(m.v)} under the way "${n}"`); }
Q.forEach((s, i) => { const near = Math.hypot(Math.max(Math.abs(s.x - T.x) - HL, 0), Math.max(VIP.queueLaneZ - HW - T.z, 0)); if (near < VIP.polishRing.outer) say(false, `a car in slot ${i} stands ${cm(VIP.polishRing.outer - near)} inside the polish ring: ${cm(near - R - VIP.polishRing.inner)} of room between inner edge and car for a person of ${R} m`); });
{ const l = Math.min(...ways.exit.map(([x, z]) => Math.hypot(x - VIP.valetStand.x, z - VIP.valetStand.z))); console.log(`info       the exit passes the host stand's centre at ${l.toFixed(2)} m (half a car is ${HW})`); }
console.log(bad ? `${bad} conflicts with furniture` : `furniture is clear of every way (${solids.length} solids)`);

// ---- picture
const S = 44, X0 = 26.6, Z0 = -13, W = 19, H = 28.2, X = (x) => ((x - X0) * S).toFixed(1), Z = (z) => ((z - Z0) * S).toFixed(1), rect = (b, a) => `<rect x="${X(b.minX)}" y="${Z(b.minZ)}" width="${((b.maxX - b.minX) * S).toFixed(1)}" height="${((b.maxZ - b.minZ) * S).toFixed(1)}" ${a}/>`, circ = (x, z, r, a) => `<circle cx="${X(x)}" cy="${Z(z)}" r="${(r * S).toFixed(1)}" ${a}/>`, text = (x, z, s, a = '') => `<text x="${X(x)}" y="${Z(z)}" ${a}>${s}</text>`;
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" font-family="Helvetica" font-size="15" text-anchor="middle"><rect width="100%" height="100%" fill="#e9e4d8"/>`);
const F = VIP.forecourt, V = VIP.walls; out.push(rect({ ...F }, 'fill="#d8cfbd"'), rect(V, 'fill="#c3ccd3"'), rect({ minX: 26, maxX: 46, minZ: 11.7, maxZ: 15.5 }, 'fill="#a9adb3"'));
const tint = { arrival: '#3b82c4', back: '#8e5bd1', exit: '#2a9d8f', slot: '#d9a23a' };
for (const [n, w] of Object.entries(ways)) { const c = tint[n.split(' ')[0]]; for (let i = 0; i < w.length; i += 2) out.push(`<polygon points="${box(...w[i]).map(([x, z]) => X(x) + ',' + Z(z)).join(' ')}" fill="${c}" fill-opacity="${n.startsWith('slot') ? 0.012 : 0.03}"/>`); out.push(`<polyline points="${w.map(([x, z]) => X(x) + ',' + Z(z)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.5"/>`); }
out.push(circ(T.x, T.z, VIP.polishRing.outer, 'fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="9 6"'), circ(T.x, T.z, VIP.polishRing.inner, 'fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="9 6"'), circ(T.x, T.z, 2.4, 'fill="none" stroke="#556" stroke-width="2"'), rect({ minX: C.x - C.width / 2, maxX: C.x + C.width / 2, minZ: C.zTo, maxZ: C.zFrom }, 'fill="#c0392b" fill-opacity="0.55"'));
for (const s of Q) out.push(rect({ minX: s.x - HL, maxX: s.x + HL, minZ: VIP.queueLaneZ - HW, maxZ: VIP.queueLaneZ + HW }, 'fill="none" stroke="#3b82c4" stroke-width="3"'));
for (const b of B) out.push(rect({ minX: b.x - HW, maxX: b.x + HW, minZ: b.z - HL, maxZ: b.z + HL }, 'fill="none" stroke="#d9a23a" stroke-width="3"'));
for (const p of pads) out.push(rect({ minX: p.x - p.w / 2, maxX: p.x + p.w / 2, minZ: p.z - p.d / 2, maxZ: p.z + p.d / 2 }, 'fill="#7ac27a" fill-opacity="0.6" stroke="#2f7d54"'), text(p.x, p.z, p.id.replace('vip_', '')));
for (const [, w] of Object.entries(walks)) out.push(`<polyline points="${w.map(([x, z]) => X(x) + ',' + Z(z)).join(' ')}" fill="none" stroke="#e5484d" stroke-width="3" stroke-dasharray="5 5"/>`);
for (const s of spots) out.push(circ(s.x, s.z, 0.3, 'fill="#e5484d"')); for (const s of VIP.staffIdle) out.push(circ(s.x, s.z, 0.3, 'fill="#e08a3c"')); out.push(circ(VIP.valetStand.x, VIP.valetStand.z, 0.1, 'fill="#111"'));
for (const b of solids) out.push(rect(b, `fill="#22384a" fill-opacity="${b.of === 'hall' ? 0.75 : 0.45}" stroke="#111"`)); 
for (const [n, p] of Object.entries(PLACES)) if (p.yaw !== undefined && n !== 'carpet') out.push(text(p.x, p.z + 0.12, n, 'fill="#fff" font-weight="700" stroke="#22384a" stroke-width="3" paint-order="stroke"'));
out.push('</svg>');
if (process.argv[2]) writeFileSync(process.argv[2], out.join('\n'));
process.exit(bad ? 1 : 0);
