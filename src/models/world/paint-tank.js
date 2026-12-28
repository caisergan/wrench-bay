// Paint tank of the Spray Bay (station API), ORIGIN, front +z: a round vessel in the paint's colour on a tray, stirred by the motor on
// its lid; canister shelf front left (partAnchor), pump and fill head front right, supply pipe back to the hall's manifold.
import * as THREE from 'three';
import { PAINT, PAINT_COLORS } from '../../config.js';
import { TONE, darker, lighter } from './color.js';
import { rectPts, ringPts } from './outline.js';
import { ground } from './shade.js';
import { createPart } from '../props.js';
import { dropPts } from './parts.js';
import { part, piece, clamp01 } from './home-kit.js';

const TK = { R: 0.44, z: -0.12, y0: 0.12, y1: 1.42, plate: { x: 0.68, y: 0.42, z: 0.40 }, head: { x: 0.68, z: -0.32 } };
const TIP = 1.08, DROP = 0.125, R90 = Math.PI / 2, PUMP = 0x4f6b7d, PAN = 0x59666f;      // DROP: how far the fill head lowers onto a canister
const LOOK = {                                                                       // body, hoops, mark on the lid
  white: [0xf6f3ec, TONE.navySoft, TONE.navy], black: [0x343a44, 0xdfe5e8, TONE.cream],
  gold: [0xe2ab26, 0xffe39a, 0xfff6d8], purple: [0x9560d8, 0xe9c04a, 0xffe08c],
};
const look = (key) => LOOK[key] ?? [PAINT_COLORS[key]?.hex ?? 0xb0b0b0, 0xe6ebee, TONE.paint];
const starPts = (r) => ringPts(5, r, { inner: r * 0.48, turn: R90 });

function draw(k, key) {
  const [c, hoop, mark] = look(key), R = TK.R, z = TK.z, star = !!PAINT_COLORS[key]?.premium, y1 = TK.y1;
  // tray with a raised rim in the paint's colour, grating
  k.box(1.78, 0.09, 1.08, [darker(PAN, 0.2), PAN], 0, 0, 0, { r: 0.04, open: 'y' });
  k.mould([[-0.86, 0.51], [0.86, 0.51], [0.86, -0.51], [-0.86, -0.51]], [[0, 0.06], [0.02, 0.06], [0.02, 0.13, 0.015], [-0.03, 0.13, 0.015], [-0.03, 0.09]], darker(c, 0.12), 0, 0, 0, { closed: true });
  for (let i = 0; i < 7; i++) k.box(0.12, 0.012, 0.9, 0x7a8790, -0.72 + i * 0.24, 0.09, 0, { r: 0, open: 'y' });
  // vessel: straight wall, round shoulder, domed lid with a clamp ring
  k.lathe([[R - 0.05, 0], [R, 0.06, 0.04], [R, y1 - 0.12]], [darker(c, 0.16), c], 0, 0.1, z, { seg: 18, fade: 0 });
  k.lathe([[R - 0.02, 0], [R - 0.13, 0.11, 0.12, 2], [0, 0.14]], c, 0, y1 + 0.02, z, { seg: 18, fade: 0, colors: (y) => (y > 0.08 ? lighter(c, 0.1) : c) });
  for (const [y, h] of [[0.42, 0.06], [1.12, 0.06]]) k.lathe([[R + 0.018, 0], [R + 0.018, h]], hoop, 0, y, z, { seg: 18, fade: 0 });
  k.lathe([[R, 0], [R + 0.03, 0.005], [R + 0.03, 0.075, 0.015], [R - 0.03, 0.08]], hoop, 0, y1 - 0.06, z, { seg: 18, fade: 0 });
  // label: a cream shield with a drop of the colour
  k.at(0, 0.6, z, 0, () => { k.extrude(rectPts(0.3, 0.38, 0.06, true), 0.03, TONE.cream, 0, 0, R - 0.02, { bevel: 0.01, fade: 0 }); k.at(0, 0.18, R + 0.015, 0, () => k.flat(dropPts(0.085).map(([a, b]) => [a, -b]), key === 'white' ? 0xb9c6cc : c, 0, 0, 0, { n: 1 }), 1, R90); });
  // lid: highlight and mark
  if (star) k.flat(starPts(0.13).map(([a, b]) => [a, -b]), mark, 0, y1 + 0.142, z + 0.24, { n: 1 });
  else { const arc = []; for (let i = 0; i <= 8; i++) { const a = 2.6 + i * 0.16; arc.push([Math.cos(a) * 0.33, -Math.sin(a) * 0.33]); } for (let i = 8; i >= 0; i--) { const a = 2.6 + i * 0.16; arc.push([Math.cos(a) * 0.275, -Math.sin(a) * 0.275]); } k.at(0, y1 + 0.126, z, 0, () => k.flat(arc, lighter(c, 0.62), 0, 0.012, 0, { n: 1 }), 1, 0); }
  // stirrer: bridge over the lid, motor (its cooling fan on top is a mesh of its own)
  k.box(2 * R + 0.1, 0.06, 0.12, TONE.steel, 0, y1 + 0.17, z, { r: 0.02 });
  for (const s of [-1, 1]) k.box(0.08, 0.2, 0.12, TONE.steelDark, s * (R + 0.02), y1 + 0.01, z, { r: 0.02, open: 'y' });
  k.cyl(0.115, 0.125, 0.17, PUMP, 0, y1 + 0.22, z, { seg: 12, r: 0.02 });
  // supply pipe from the manifold on the wall down into the lid
  const my = PAINT.decor.manifoldY, zm = PAINT.walls.minZ + 0.24 - Object.values(PAINT.stations)[0].z;
  k.tube([[0, my, zm], [0, my, z - R + 0.1, 0.1], [0, y1 + 0.08, z - R + 0.1]], 0.04, TONE.steel, 0, 0, 0, { sides: 7, caps: false });
  k.drum(0.075, 0.035, TONE.steelDark, 0, my, zm + 0.015, { axis: 'z', seg: 9, r: 0 });
  // pump, stand pipe, plate for the canister
  const px = TK.head.x;
  k.box(0.36, 0.5, 0.42, [darker(PUMP, 0.15), PUMP], px, 0.1, -0.22, { r: 0.06, open: 'y' });
  k.box(0.3, 0.02, 0.1, 0x22303b, px, 0.595, -0.08, { r: 0, open: 'y' });
  k.box(0.14, 0.14, 0.03, TONE.cream, px, 0.34, 0, { r: 0.02, open: 'z' }); k.box(0.07, 0.05, 0.02, c, px, 0.385, 0.018, { r: 0, open: 'z' });
  k.tube([[R - 0.08, 0.27, -0.15], [px - 0.16, 0.27, -0.15]], 0.045, TONE.steel, 0, 0, 0, { sides: 6, caps: false }); k.box(0.05, 0.13, 0.05, 0xd8403a, 0.465, 0.28, -0.15, { r: 0.015 });
  k.tube([[px, 0.58, TK.head.z], [px, 1.3, TK.head.z]], 0.032, TONE.steel, 0, 0, 0, { sides: 6, caps: false });
  k.box(0.1, TK.plate.y - 0.12, 0.1, TONE.steelDark, TK.plate.x, 0.1, TK.plate.z, { r: 0.02, open: 'y' }); k.cyl(0.18, 0.18, 0.03, TONE.steel, TK.plate.x, TK.plate.y - 0.03, TK.plate.z, { seg: 12, r: 0.01 });
  // shelf for the filled canisters: plate on one leg, lip at the back
  k.box(0.12, 0.35, 0.12, TONE.steelDark, -0.66, 0.09, 0.28, { r: 0.02, open: 'y' }); k.box(0.44, 0.04, 0.44, TONE.steel, -0.66, 0.41, 0.28, { r: 0.015 }); k.box(0.44, 0.08, 0.03, c, -0.66, 0.44, 0.07, { r: 0.01, open: 'y' });
}
const headGeo = () => part('ptank|head', (k) => {
  const dz = TK.plate.z - TK.head.z, top = TIP + 0.24;
  k.cyl(0.05, 0.05, 0.16, TONE.steelDark, 0, top - 0.17, 0, { seg: 9, r: 0.015, open: '' });
  k.tube([[0, top - 0.02, 0], [0, top - 0.02, dz, 0.1], [0, TIP + 0.04, dz]], 0.034, TONE.steel, 0, 0, 0, { sides: 6, bendN: 3 });
  k.cyl(0.05, 0.03, 0.07, TONE.iron, 0, TIP, dz, { seg: 9, r: 0.01, open: '' }); k.box(0.03, 0.1, 0.04, 0xd8403a, 0.055, top - 0.14, dz, { r: 0.01 });
});
const fanGeo = () => part('ptank|fan', (k) => { k.cyl(0.095, 0.095, 0.016, TONE.steelDark, 0, 0, 0, { seg: 10, r: 0 }); for (let i = 0; i < 3; i++) k.box(0.17, 0.014, 0.045, TONE.mustard, 0, 0.016, 0, { r: 0, open: 'y', ry: (i / 3) * Math.PI }); });
const glintGeo = () => part('ptank|glint', (k) => { for (const a of [0, R90]) k.at(0, 0, 0, 0, () => k.at(0, 0, 0, a, () => k.flat([[-0.15, 0], [0, 0.022], [0.15, 0], [0, -0.022]], 0xffffff, 0, a * 0.002, 0, { r: 0 })), 1, R90); });
const colorMats = new Map();
const flat = (hex) => { let m = colorMats.get(hex); if (!m) colorMats.set(hex, m = new THREE.MeshBasicMaterial({ color: hex })); return m; };
const barGeo = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0);

export function createPaintTank(colorId = 'red') {
  const key = PAINT_COLORS[colorId] ? colorId : 'red', hex = PAINT_COLORS[key].hex, premium = !!PAINT_COLORS[key].premium;
  const group = new THREE.Group(), add = (m, x, y, z) => { m.position.set(x, y, z); group.add(m); return m; };
  group.add(piece(part('ptank|' + key, (k) => draw(k, key), [ground({ h: 0.8, k: 0.18 })]), undefined, { cast: true, receive: true }));
  const fan = add(piece(fanGeo()), 0, TK.y1 + 0.39, TK.z), head = add(piece(headGeo()), TK.head.x, 0, TK.head.z);
  const bar = add(new THREE.Mesh(barGeo, flat(hex)), TK.head.x - 0.14, 0.61, -0.08);
  bar.scale.set(0.001, 0.014, 0.07); bar.visible = false;
  const can = add(createPart('spray:' + key), TK.plate.x + 0.122, TK.plate.y + 0.204, TK.plate.z);      // the canister being filled
  can.rotation.z = R90; can.visible = false;
  let glint = null;
  if (premium) { glint = add(new THREE.Mesh(glintGeo(), flat(key === 'gold' ? 0xfff6d0 : 0xffe2ff)), -0.2, 1.3, TK.z + Math.cos(-0.47) * (TK.R + 0.04)); glint.rotation.set(-0.5, -0.45, 0); glint.visible = false; }
  const partAnchor = add(new THREE.Object3D(), -0.66, 0.47, 0.28);
  let filling = false, t = Math.random() * 3, nextGlint = 1 + Math.random() * 2;
  // stations only call update() while the player is near, so setProgress places everything by itself
  function setProgress(v) {
    const k = clamp01(v);
    filling = v > 0 && v < 1;
    can.visible = bar.visible = filling;
    if (filling) bar.scale.x = Math.max(0.001, 0.28 * k); else head.position.x = TK.head.x;
    head.position.y = filling ? -DROP : 0;
  }
  function update(dt = 0.016) {
    t += dt;
    fan.rotation.y -= dt * 7;
    head.position.x = TK.head.x + (filling ? Math.sin(t * 91) * 0.0015 : 0);       // the pump hums: 1-2 mm, never a jump
    if (!glint) return;
    nextGlint -= dt;
    if (nextGlint >= 0) return;
    const u = -nextGlint / 0.4;
    if (u >= 1) { glint.visible = false; nextGlint = 2 + Math.random(); } else { glint.visible = true; glint.scale.setScalar(0.2 + Math.sin(u * Math.PI)); glint.rotation.z = u * 0.6; }
  }
  setProgress(1);
  return { group, partAnchor, setProgress, update };
}
