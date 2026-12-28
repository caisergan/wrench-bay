// The garage's extras: scrap bin, coffee cart, billboard, valet stand, tool cabinet. One mesh each plus hidden shadow shapes;
// all of them face +z, stand on y = 0 and keep the footprints of the old ones.
import * as THREE from 'three';
import { rectPts, ringPts } from './outline.js';
import { TONE, darker, lighter, css } from './color.js';
import { tyre } from './stuff.js';
import { awning } from './openings.js';
import { lettering, roundRect, drawTyre, FONT } from './signs.js';
import { BLUE, battery, prop } from './parts.js';

const DARK = 0x2b3037, plain = { r: 0, fade: 0 };
const loop = (w, d, r = 0.05) => [[-w / 2, d / 2, r], [w / 2, d / 2, r], [w / 2, -d / 2, r], [-w / 2, -d / 2, r]];

// ------------------------------------------------------------------ scrap bin
function scrap(k) {
  const G = 0x3f8570, D = darker(G, 0.28), y = 0.79;
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.drum(0.07, 0.07, TONE.rubber, x * 0.38, 0.07, z * 0.27, { seg: 7, r: 0 });
  k.box(0.94, 0.66, 0.74, [D, G], 0, 0.12, 0, { r: 0.05, open: 'yY', taper: 1.06, fade: 0 });
  k.mould(loop(0.96, 0.76), [[-0.045, 0, 0], [0.045, 0, 0.015], [0.045, 0.075, 0.02], [-0.045, 0.075, 0.015]], lighter(G, 0.16), 0, 0.745, 0, { shut: true, closed: true });
  k.box(0.9, 0.02, 0.7, 0x232a30, 0, 0.752, 0, { r: 0, open: 'yxXzZ', fade: 0 });
  // broad hazard chevrons on the front, ribs beside them
  k.box(0.6, 0.17, 0.02, TONE.mustard, 0, 0.45, 0.388, { r: 0.006, open: 'z', fade: 0 });
  for (const x of [-0.2, 0, 0.2]) k.extrude([[-0.085, -0.081], [-0.02, -0.081], [0.085, 0.081], [0.02, 0.081]], 0.006, TONE.navyDeep, x, 0.535, 0.398, { bevel: 0, fade: 0 });
  for (const x of [-0.38, 0.38]) k.box(0.07, 0.56, 0.03, D, x, 0.16, 0.385, { r: 0.01, open: 'zyY' });
  // the load: a bald tyre, a dead battery, a bent pipe, a gear
  k.at(-0.2, 0.86, 0.1, 0, () => tyre(k, 0, 0, 0, { r: 0.24, w: 0.17, one: true, seg: 9 }), 1, 0.16, 0.1);
  k.at(0.25, 0.79, 0.12, 0.4, () => battery(k, 0.28, 0.19, 0.21, { c: 0x6d8fae }), 1, -0.12);
  k.tube([[0.4, 0.8, -0.26], [0.1, 0.98, -0.2], [-0.12, 0.96, -0.3], [-0.38, 0.82, -0.27]], 0.035, TONE.steelDark, 0, 0, 0, { sides: 6, bend: 0.08, bendN: 1 });
  k.extrude(ringPts(7, 0.13, { inner: 0.095, round: 0 }), 0.05, 0xc77a4a, 0.22, 0.84, -0.12, { flat: true, rx: 0.35, rz: -0.2, bevel: 0.01 });
  // lid thrown open, standing on its hinges at the back rim
  k.box(0.98, 0.05, 0.42, [D, G], 0, 1.02, -0.52, { r: 0.022, rx: 1.22, fade: 0 }); for (const x of [-0.34, 0.34]) k.box(0.1, 0.07, 0.07, TONE.iron, x, 0.79, -0.455, plain);
}
const scrapCast = (k) => { k.box(0.9, 0.68, 0.7, DARK, 0, 0.1, 0, { r: 0, open: 'y' }); k.at(0, 1.02, -0.52, 0, () => k.box(0.92, 0.026, 0.36, DARK, 0, 0.012, 0, plain), 1, 1.22); k.cyl(0.2, 0.2, 0.12, DARK, -0.2, 0.8, 0.1, { seg: 7, r: 0 }); };

// ------------------------------------------------------------------ coffee cart
function cart(k) {
  const W = TONE.woodLight, C = TONE.coral;
  k.box(1.26, 0.64, 0.66, [TONE.creamDeep, TONE.cream], 0, 0.22, 0, { r: 0.05, open: 'Y', fade: 0 });
  k.box(1.29, 0.13, 0.69, C, 0, 0.3, 0, { r: 0.03, open: 'yY', fade: 0 });
  for (const x of [-0.3, 0.3]) k.box(0.44, 0.24, 0.016, TONE.paint, x, 0.52, 0.332, { r: 0.006, open: 'z', fade: 0 });
  k.box(1.42, 0.07, 0.8, [darker(W, 0.15), W], 0, 0.92, 0, { r: 0.028, fade: 0 }); k.box(1.2, 0.07, 0.6, TONE.coralDeep, 0, 0.85, 0, { r: 0, open: 'yY', fade: 0 });
  for (const s of [-1, 1]) { k.drum(0.25, 0.08, TONE.rubber, s * 0.68, 0.25, -0.1, { seg: 12, r: 0 }); k.drum(0.16, 0.02, TONE.mustard, s * 0.725, 0.25, -0.1, { seg: 9, r: 0 }); }
  k.box(0.09, 0.24, 0.09, TONE.iron, 0, 0, 0.24, { r: 0.02, open: 'yY' });
  k.tube([[-0.34, 0.6, -0.32], [-0.34, 0.66, -0.43], [0.34, 0.66, -0.43], [0.34, 0.6, -0.32]], 0.022, TONE.steelDark, 0, 0, 0, { sides: 4, bend: 0, caps: false });
  // espresso machine, a row of cups, the jar
  k.box(0.46, 0.32, 0.32, [0x93a0a9, TONE.steel], -0.28, 0.985, -0.08, { r: 0.045, open: 'y', fade: 0 }); k.box(0.5, 0.07, 0.36, C, -0.28, 1.29, -0.08, { r: 0.025, fade: 0 });
  k.box(0.34, 0.13, 0.05, TONE.iron, -0.28, 1.05, 0.085, { r: 0.012, open: 'z', fade: 0 }); k.drum(0.05, 0.03, TONE.mustard, -0.14, 1.235, 0.085, { axis: 'z', seg: 8, r: 0 });
  for (let i = 0; i < 3; i++) k.cyl(0.058, 0.044, 0.11, i === 1 ? C : TONE.paint, 0.12 + i * 0.15, 0.985, 0.2, { seg: 8, r: 0 });
  k.cyl(0.07, 0.07, 0.17, TONE.teal, 0.5, 0.985, -0.12, { seg: 8, r: 0 }); k.cyl(0.056, 0.05, 0.3, TONE.paint, 0.26, 0.985, -0.14, { seg: 8, r: 0 });
  // posts of the striped roof
  for (const s of [-1, 1]) k.box(0.06, 1.12, 0.06, W, s * 0.62, 0.985, -0.3, { r: 0.015, open: 'yY' });
}
const cartTop = (k) => {
  k.lathe([[0.17, 0], [0.17, 0.025], [0.105, 0.03], [0.165, 0.3], [0.142, 0.3], [0.136, 0.26]], TONE.paint, 0, 0, 0, { seg: 10, fade: 0.12 }); k.lathe([[0.138, 0.262], [0, 0.262]], 0x8a5836, 0, 0, 0, { seg: 10, fade: 0 });
  k.lathe([[0.136, 0.12], [0.152, 0.2]], TONE.coral, 0, 0, 0, { seg: 10, fade: 0 });
  k.tube([[0.13, 0.23, 0], [0.26, 0.22, 0], [0.24, 0.09, 0], [0.11, 0.08, 0]], 0.024, TONE.paint, 0, 0, 0, { sides: 5, bend: 0.05, bendN: 1, caps: false });
};
/** Cart, striped roof (an awning, so it is drawn in a wall frame behind the cart) and the big cup standing on it. */
function cartAll(k) {
  cart(k);
  k.at(0, 0, -0.45, 0, () => awning(k, { x: 0, y: 2.19, w: 1.5, out: 0.84, drop: 0.24, stripe: 0.3, skirt: 0.14, ribs: 0 }));
  k.at(0, 2.07, -0.1, 0.6, () => cartTop(k));
}
const cartCast = (k) => { k.box(1.1, 0.66, 0.5, DARK, 0, 0.23, 0, { r: 0, open: 'y' }); k.box(1.44, 0.03, 0.78, DARK, 0, 2.02, -0.02, { ...plain, rx: 0.28 }); for (const s of [-1, 1]) k.box(0.04, 1.1, 0.04, DARK, s * 0.62, 0.99, -0.3, { r: 0, open: 'yY' }); k.box(0.4, 0.28, 0.26, DARK, -0.28, 0.99, -0.08, { r: 0, open: 'y' }); };

// ------------------------------------------------------------------ billboard
let boardMat = null;
function boardFace() {
  if (boardMat) return boardMat;
  const c = document.createElement('canvas'), W = 768, H = 384; c.width = W; c.height = H;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const draw = () => {
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, css(lighter(TONE.navy, 0.1))); sky.addColorStop(1, css(darker(TONE.navy, 0.15))); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // sun rays behind the car, the road, the slogan band
    g.save(); g.translate(560, 214); g.fillStyle = css(TONE.mustard, 0.16);
    for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 460, (i / 14) * 6.283, ((i + 0.5) / 14) * 6.283); g.fill(); } g.restore();
    g.fillStyle = css(TONE.mustard); g.beginPath(); g.arc(560, 178, 122, 0, 7); g.fill();
    g.fillStyle = css(TONE.navyDeep); g.fillRect(0, 262, W, 34); g.fillStyle = css(TONE.coral); g.fillRect(0, 294, W, H - 294); g.fillStyle = css(TONE.mustard); g.fillRect(0, 288, W, 10);
    // a shiny coral car
    const car = (q, dy) => { g.beginPath(); g.moveTo(432, 236 + dy); g.quadraticCurveTo(424, 186 + dy, 470, 178 + dy); g.lineTo(508, 172 + dy); g.quadraticCurveTo(536, 122 + dy, 580, 122 + dy); g.lineTo(612, 122 + dy); g.quadraticCurveTo(650, 124 + dy, 668, 170 + dy); g.quadraticCurveTo(702, 176 + dy, 700, 236 + dy); g.closePath(); g.fillStyle = q; g.fill(); };
    car(css(darker(TONE.coral, 0.3)), 8); car(css(TONE.coral), 0);
    g.fillStyle = css(0xbfe6ee); for (const [a, b, d] of [[526, 578, 30], [590, 644, 0]]) { g.beginPath(); g.moveTo(a, 172); g.lineTo(a + (d ? 26 : 0), 138); g.lineTo(b - (d ? 0 : 20), 138); g.lineTo(b, 172); g.closePath(); g.fill(); }
    g.fillStyle = css(lighter(TONE.coral, 0.45)); roundRect(g, 450, 190, 96, 8, 4); g.fill();
    for (const x of [484, 648]) drawTyre(g, x, 244, 33, { rim: 0xe6ebee });
    lettering(g, 'WRENCH', 32, 92, { size: 96, maxW: 352, fill: TONE.cream, block: TONE.coral, depth: 9, align: 'left' });
    lettering(g, 'BAY', 32, 192, { size: 96, maxW: 352, fill: TONE.mustard, block: TONE.coralDeep, depth: 9, align: 'left' });
    g.fillStyle = css(TONE.paint); g.font = `700 41px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FAST FIXES  ·  HAPPY CARS', W / 2, 344);
    tex.needsUpdate = true;
  };
  draw(); document.fonts?.ready?.then?.(draw);
  return (boardMat = new THREE.MeshLambertMaterial({ map: tex }));
}
function board(k) {
  for (const s of [-1, 1]) {
    k.box(0.52, 0.16, 0.62, TONE.concrete, s, 0, -0.1, { r: 0.04, open: 'y' }); k.box(0.2, 1.75, 0.2, [TONE.navyDeep, TONE.navy], s, 0.14, -0.2, { r: 0.035, open: 'yY' });
    k.tube([[s, 0.95, -0.12], [s, 0.95, 0.34]], 0.03, TONE.iron, 0, 0, 0, { sides: 5 });
  }
  k.box(3.34, 1.76, 0.14, TONE.navyDeep, 0, 1.28, -0.045, { r: 0.05, fade: 0 });
  // coral frame round the picture, caps on top
  k.at(0, 2.16, 0.03, 0, () => k.mould(loop(3.2, 1.65, 0).map(([x, z]) => [x, z]), [[-0.05, -0.045, 0], [0.06, -0.045, 0.02], [0.06, 0.04, 0.025], [-0.05, 0.04, 0.025]], TONE.coral, 0, 0, 0, { shut: true, closed: true, rx: Math.PI / 2 }));
  // walkway with a rail, three lamps bending over the top
  k.box(3.1, 0.055, 0.42, TONE.steelDark, 0, 0.99, 0.23, { r: 0.015 }); k.tube([[-1.5, 1.03, 0.41], [-1.5, 1.27, 0.41], [1.5, 1.27, 0.41], [1.5, 1.03, 0.41]], 0.02, TONE.steel, 0, 0, 0, { sides: 4, bend: 0.05, bendN: 1, caps: false });
  for (const x of [-1.1, 0, 1.1]) {
    k.tube([[x, 2.95, -0.05], [x, 3.09, 0.02], [x, 3.07, 0.3]], 0.022, TONE.iron, 0, 0, 0, { sides: 4, bend: 0.08, bendN: 1, caps: false });
    k.lathe([[0.1, 0], [0.085, 0.05, 0.02], [0.03, 0.09], [0, 0.09]], TONE.mustard, x, 3.0, 0.33, { seg: 8, fade: 0 });
  }
}
const boardCast = (k) => { k.box(3.26, 1.66, 0.08, DARK, 0, 1.33, -0.045, plain); for (const s of [-1, 1]) k.box(0.15, 1.2, 0.15, DARK, s, 0.15, -0.2, { r: 0, open: 'yY' }); k.box(3.0, 0.03, 0.36, DARK, 0, 1.0, 0.23, plain); };

// ------------------------------------------------------------------ valet stand
function valet(k) {
  const W = TONE.woodLight;
  k.box(0.66, 0.07, 0.52, TONE.navyDeep, 0, 0, 0, { r: 0.025, open: 'y' }); k.box(0.54, 0.86, 0.38, [TONE.navy, TONE.navySoft], 0, 0.06, 0, { r: 0.045, open: 'yY', fade: 0 });
  k.box(0.57, 0.08, 0.41, TONE.coral, 0, 0.72, 0, { r: 0.02, open: 'yY', fade: 0 });
  k.at(0, 0.91, 0.04, 0, () => {                                              // slanted desk with the guest book and a bell
    k.box(0.66, 0.06, 0.52, [darker(W, 0.15), W], 0, 0, 0, { r: 0.022, fade: 0 }); k.box(0.62, 0.035, 0.035, darker(W, 0.25), 0, 0.055, 0.225, { r: 0.01, open: 'y', fade: 0 });
    for (const s of [-1, 1]) k.box(0.13, 0.02, 0.2, TONE.paint, -0.12 + s * 0.068, 0.06, 0.03, { r: 0, open: 'y', fade: 0, rz: s * 0.1 });
    k.lathe([[0.066, 0], [0.066, 0.012], [0.05, 0.04, 0.02], [0, 0.06]], TONE.mustard, 0.19, 0.06, 0.02, { seg: 9, fade: 0 });
  }, 1, 0.24);
  // key emblem on the front
  k.at(0, 0.42, 0.19, 0, () => { k.drum(0.13, 0.02, TONE.mustard, 0, 0, 0.004, { axis: 'z', seg: 11, r: 0 }); k.drum(0.042, 0.012, TONE.navyDeep, 0, 0.045, 0.015, { axis: 'z', seg: 9, r: 0 }); k.box(0.03, 0.11, 0.01, TONE.navyDeep, 0, -0.085, 0.016, { r: 0, open: 'z', fade: 0 }); k.box(0.045, 0.024, 0.01, TONE.navyDeep, 0.03, -0.08, 0.016, { r: 0, open: 'z', fade: 0 }); });
  // key board on a post behind the desk, leaning back so its keys show from above
  k.box(0.07, 1.36, 0.06, TONE.navyDeep, 0, 0.03, -0.25, { r: 0.012, open: 'yY' });
  k.at(0, 1.3, -0.19, 0, () => {
    k.box(0.6, 0.46, 0.05, [darker(W, 0.12), W], 0, 0, 0, { r: 0.02, fade: 0 }); k.box(0.64, 0.06, 0.09, TONE.coral, 0, 0.44, 0.005, { r: 0.02, fade: 0 });
    [TONE.coral, TONE.teal, TONE.mustard, 0x5aa9e6, 0x9b8fd4, 0x8fd1b0].forEach((c, i) => { const x = -0.18 + (i % 3) * 0.18, y = 0.25 - Math.floor(i / 3) * 0.19; k.box(0.035, 0.05, 0.02, TONE.steel, x, y + 0.075, 0.03, { r: 0, open: 'z', fade: 0 }); k.box(0.09, 0.09, 0.024, c, x, y, 0.034, { r: 0, open: 'z', fade: 0 }); });
  }, 1, -0.22);
}
const valetCast = (k) => { k.box(0.5, 0.9, 0.34, DARK, 0, 0, 0, { r: 0, open: 'y' }); k.at(0, 1.3, -0.19, 0, () => k.box(0.55, 0.42, 0.03, DARK, 0, 0.02, 0, plain), 1, -0.22); k.box(0.6, 0.03, 0.44, DARK, 0, 0.925, 0.04, { ...plain, rx: 0.24 }); };

// ------------------------------------------------------------------ tool cabinet in the middle of the hall
function toolbox(k) {
  const C = TONE.coral, D = darker(C, 0.2);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.drum(0.055, 0.05, TONE.rubber, x * 0.4, 0.055, z * 0.17, { seg: 6, r: 0 });
  k.box(1.0, 0.68, 0.5, [D, C], 0, 0.11, 0, { r: 0.045, open: 'yY', fade: 0 });
  for (let i = 0; i < 4; i++) { const h = [0.17, 0.15, 0.13, 0.11][i], y = [0.15, 0.335, 0.5, 0.645][i]; k.box(0.88, h, 0.03, lighter(C, 0.12), 0, y, 0.253, { r: 0.012, open: 'z', fade: 0.14 }); k.box(0.42, 0.034, 0.035, 0xdfe5e8, 0, y + h - 0.058, 0.276, { r: 0, open: 'z', fade: 0 }); }
  k.box(1.04, 0.055, 0.54, TONE.iron, 0, 0.785, 0, { r: 0.02, fade: 0 });
  // open tray on top: rim, dark mat, tools
  k.mould(loop(0.84, 0.36, 0), [[-0.02, 0, 0], [0.03, 0, 0], [0.03, 0.15, 0.015], [-0.02, 0.15, 0.015], ], C, 0, 0.836, 0.01, { shut: true, closed: true });
  k.box(0.8, 0.09, 0.32, 0x34424e, 0, 0.836, 0.01, { r: 0, open: 'yxXzZ', fade: 0 });
  // spanner, screwdriver, sockets
  const y = 0.934;
  k.at(-0.2, y, 0.02, 0.32, () => { k.box(0.3, 0.02, 0.05, 0xd5dde2, 0, 0, 0, { r: 0, open: 'y', fade: 0 }); for (const s of [-1, 1]) k.extrude(s < 0 ? ringPts(5, 0.055, {}) : [[-0.03, -0.055], [0.06, -0.055], [0.06, -0.022], [0.015, -0.022], [0.015, 0.022], [0.06, 0.022], [0.06, 0.055], [-0.03, 0.055]], 0.026, 0xd5dde2, s * 0.17, 0, 0, { flat: true, bevel: 0.004 }); });
  k.at(0.18, y, 0.07, -0.25, () => { k.box(0.13, 0.045, 0.05, TONE.mustard, -0.08, 0, 0, { r: 0.016, open: 'y', fade: 0 }); k.box(0.17, 0.02, 0.02, 0xd5dde2, 0.07, 0.01, 0, { r: 0, open: 'y', fade: 0 }); });
  for (let i = 0; i < 4; i++) k.cyl(0.032 - i * 0.003, 0.032 - i * 0.003, 0.045, i === 1 ? TONE.teal : TONE.steel, 0.12 + i * 0.078, y, -0.08, { seg: 7, r: 0, fade: 0 });
  k.tube([[0.5, 0.68, -0.18], [0.575, 0.68, -0.18], [0.575, 0.68, 0.18], [0.5, 0.68, 0.18]], 0.018, 0xdfe5e8, 0, 0, 0, { sides: 5, bend: 0.03, bendN: 1, caps: false });
}
const toolboxCast = (k) => { k.box(0.94, 0.68, 0.44, DARK, 0, 0.1, 0, { r: 0, open: 'y' }); k.box(0.78, 0.13, 0.3, DARK, 0, 0.79, 0.01, { r: 0, open: 'y' }); };

export const createScrapBin = () => prop('scrapBin', scrap, scrapCast);
export const createCoffeeCart = () => prop('coffeeCart', cartAll, cartCast);
export const createValetStand = () => prop('valetStand', valet, valetCast);
export const createToolbox = () => prop('toolbox', toolbox, toolboxCast);
let faceGeo = null;
export function createBillboard() {
  const g = prop('billboard', board, boardCast), face = new THREE.Mesh(faceGeo ??= new THREE.PlaneGeometry(3.1, 1.55), boardFace());
  face.position.set(0, 2.16, 0.045); face.receiveShadow = true; g.add(face);
  return g;
}
