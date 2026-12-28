// Sample boards of the world kit for the lab (set `props`, ids kit-*): one look at every part. Not used by the game.
import * as THREE from 'three';
import { glowMat } from '../voxel.js';
import { Sculpt, softMat } from './sculpt.js';
import { TONE } from './color.js';
import { ground, undersides, under, lamp, drift, contact } from './shade.js';
import * as W from './walls.js';
import * as R from './roofs.js';
import * as O from './openings.js';
import * as F from './fittings.js';
import * as P from './plants.js';
import * as S from './stuff.js';
import { groundMat, GROUND_KINDS } from './ground.js';
import { buildGarage } from './garage.js';
import { createLift } from './lift.js';
import { kitPart, createCashStack } from './parts.js';
import { kitStation } from './stations.js';
import { createUnlockPad, createUpgradePad, createZoneRing } from './pads.js';
import * as PT from '../props-town.js';
import * as PR from '../props-rescue.js';
import * as X from './extras.js';
import { createFloorMat } from '../mats.js';
import * as E from './effects.js';
import { dripGeo, puddleGeo } from '../leak.js';

const raised = (h) => () => { const l = createLift(); l.setHeight(h); return l.group; };

const board = (fn) => () => {
  const group = new THREE.Group(), k = new Sculpt({ shades: [ground(), undersides()] }), g = new Sculpt();
  fn(k, g, group);
  k.build(group, softMat, { still: false }); g.build(group, glowMat, { cast: false, receive: false, still: false });
  return group;
};
/** Finished pieces of the world, built exactly as the game builds them. */
export const BOARDS = {
  garage: () => buildGarage().group,
  ...Object.fromEntries(['tire', 'oil', 'battery', 'engine', 'paint'].map((t) => ['station-' + t, () => kitStation(t)])),
  ...Object.fromEntries(['tire', 'oil', 'battery', 'engine', 'paint', 'premium', 'lunch', 'spray:red', 'spray:white', 'spray:black'].map((t) => ['part-' + t.replace(':', '-'), () => kitPart(t)])), cash: createCashStack,
  'parts-all': () => { const g = new THREE.Group(); ['tire', 'oil', 'battery', 'engine', 'paint', 'premium', 'lunch', 'spray:red', 'spray:gold', 'spray:black', 'spray:white', 'spray:lime'].forEach((t, i) => { for (let y = 0; y < (i > 6 ? 1 : 3); y++) { const p = kitPart(t); p.position.set((i % 6) * 0.62 - 1.55, y * 0.26, i < 6 ? -0.35 : 0.45); g.add(p); } }); return g; },
  'pad-unlock': () => { const p = createUnlockPad(); p.setProgress(0.45); return p; }, 'pad-upgrade': createUpgradePad, 'zone-ring': () => { const g = new THREE.Group(); g.add(createZoneRing(0.9)); return g; },
  'scrap-bin': X.createScrapBin, 'coffee-cart': X.createCoffeeCart, billboard: X.createBillboard, 'valet-stand': X.createValetStand, toolbox: X.createToolbox,
  ...Object.fromEntries(['sale', 'locked', 'soon'].map((st) => ['sign-' + st, () => { const o = PT.createForSaleSign(); o.setState(st, 12); return o; }])),
  ...Object.fromEntries([[6, 6], [10, 9], [14, 12]].map(([w, d]) => [`site-${w}x${d}`, () => { const o = PT.createConstructionSite(w, d); o.setProgress(0.7); return o; }])),
  hoarding: PT.createHoardingPanel, 'boom-gate': PT.createBoomGate, 'chain-barrier': () => PT.createChainBarrier(4), 'parking-bay': PT.createParkingBay, 'drop-ring': PT.createDropRing, 'golden-wrench': PT.createGoldenWrench,
  'tip-tray': PT.createTipTray, coins: PT.createCoinStack, safe: PT.createSafe, 'crew-table': PT.createCrewTable, 'bus-stop': PT.createBusStop,
  'warning-triangle': PR.createWarningTriangle, 'tow-zone': () => { const z = PR.createTowZone(); z.setActive(true); return z; }, phone: PR.createPhone,
  // needs a browser: the icons are pictures
  ...(typeof Image === 'undefined' ? {} : { mats: () => { const g = new THREE.Group(); [['tire', 'idle'], ['oil', 'want', 0.4], ['battery', 'on', 0.7, true], ['engine', 'empty'], ['wrench', 'want', 0, false, 'lift'], ['spray', 'on', 0, true]].forEach(([icon, st, ring, tick, kind], i) => { const m = createFloorMat(kind ? 1.5 : 1.3, kind ? 1 : 0.95, { icon, kind: kind ?? 'station', tint: '#2a9d8f' }); m.set(st, ring, tick); m.group.position.set((i % 3) * 1.7 - 1.7, 0.012, i < 3 ? -0.6 : 0.7); g.add(m.group); }); return g; } }),
  // every small prop in one picture (a look at the family; needs a browser for the prints)
  'props-sheet': () => {
    const g = new THREE.Group(), put = (o, x, z, ry = 0) => { const q = o.group ?? o; q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); };
    ['battery', 'engine', 'paint'].forEach((t, i) => put(kitStation(t), i * 2.7 - 6.6, -4)); put(X.createScrapBin(), 1.0, -4); put(X.createToolbox(), 2.6, -4); put(X.createValetStand(), 4.0, -4); put(X.createCoffeeCart(), 5.5, -4);
    const S = (st, x) => { const o = PT.createForSaleSign(); o.setState(st, 12); put(o, x, -1.1); }; S('sale', -7); S('locked', -4.9); S('soon', -2.8); put(PT.createSafe(), -1.1, -1.1); put(PT.createTipTray(), 0, -1.1); put(PT.createCrewTable(), 1.5, -1.1); put(PT.createGoldenWrench(), 3.0, -1.1); put(PT.createBusStop(), 5.4, -1.1);
    put(PT.createHoardingPanel(), -6.4, 1.7); put(PT.createBoomGate(), -1.6, 1.7); put(X.createBillboard(), 4.4, 1.9);
    put(PT.createChainBarrier(4), -5.6, 4.2); const u = createUnlockPad(); u.setProgress(0.45); put(u, -2.2, 4.2); put(createUpgradePad(), -0.2, 4.2); put(PR.createWarningTriangle(), 1.2, 4.2); put(PT.createDropRing(), 3.1, 4.4); put(PT.createParkingBay(), 6.2, 4.6);
    return g;
  },
  // all effects side by side, again and again: poof, dust, foam, splash in front, confetti, sparkle, sparks, mist behind
  fx: () => {
    const group = new THREE.Group(), cam = new THREE.Object3D(), at = (x, z, y = 0.3) => ({ x, y, z }); let t = 9, q = 0; cam.rotation.x = -1.03;
    [dripGeo, puddleGeo].forEach((g, i) => { const m = new THREE.Mesh(g, softMat); m.position.set(i * 0.9 - 0.4, 0.01, 2.4); m.scale.setScalar(i ? 0.5 : 0.11); group.add(m); });
    return { group, update(dt) {
      t += dt; q += dt;
      if (t > 1.6) { t = 0; E.poof(group, at(-2.4, 0.9), 0xf6c453); E.dust(group, at(-0.8, 0.9, 0.1)); E.foam(group, at(0.8, 0.9)); E.splash(group, at(2.4, 0.9, 0)); E.confetti(group, at(-2.4, -1)); E.sparkle(group, at(-0.8, -1)); E.sparks(group, at(0.8, -1)); }
      if (q > 0.04 && t < 0.8) { q = 0; E.mist(group, at(2.0, -1, 0.8), 0x2a9d8f, { x: 1, y: 0, z: 0 }); }
      E.tick(dt, cam);
    } };
  },
  lift: raised(0), 'lift-up': raised(1),
  'kit-walls': board((k) => {
    const H = 2.6, all = [(o) => W.plasterWall(k, { ...o, c: TONE.plaster }), (o) => W.brickWall(k, o), (o) => W.ribbedWall(k, o), (o) => W.boardWall(k, { ...o, c: 0x6fa8a0 }), (o) => W.battenWall(k, o), (o) => W.tileWall(k, o)];
    all.forEach((f, i) => k.at((i % 3) * 3.3 - 3.3, 0, i < 3 ? -1.8 : 1.8, 0, () => {
      const p = [[-1.45, 0], [1.45, 0]];
      W.core(k, { x0: -1.45, x1: 1.45, y1: H, t: 0.24, c: TONE.navy }); f({ x0: -1.45, x1: 1.45, y0: 0, y1: H });
      W.coping(k, p, i % 2 ? TONE.cream : TONE.coral, { y: H, t: 0.24 });
      if (i % 2) W.plinth(k, p); else W.band(k, p, i ? TONE.mustard : TONE.teal, { y: 0.95 });
      if (i === 0) { W.quoins(k, { x: -1.45, y1: H }); W.quoins(k, { x: 1.45, dir: -1, y1: H, c: TONE.cream }); }
      if (i === 2) for (const x of [-1.2, 1.2]) W.pilaster(k, { x, y1: H, cap: TONE.coral });
      if (i === 3) W.cornice(k, p, TONE.cream, { y: H - 0.26 });
    }));
  }),
  'kit-roofs': board((k) => {
    const base = (x, z, w, d, h, c) => k.box(w, h, d, c, x, 0, z, { r: 0.04, open: 'yY' });
    base(-3.6, 0, 3, 3.4, 1.9, TONE.plaster); k.at(-3.6, 0, 0, 0, () => { R.flatRoof(k, { w: 3, d: 3.4, y: 1.55 }); R.skylight(k, { x: -0.5, y: 1.56, z: -0.6 }); R.acUnit(k, { x: 0.7, y: 1.56, z: 0.7 }); R.roofVent(k, { x: 0.8, y: 1.56, z: -1 }); R.whirlyVent(k, { x: -0.9, y: 1.56, z: 0.9 }); });
    base(0, 0, 2.8, 3.2, 1.6, TONE.cream); k.at(0, 0, 0, 0, () => { R.tileRoof(k, { w: 2.8, d: 3.2, y: 1.6, rise: 1, gable: TONE.cream }); R.chimney(k, { x: 0.8, y: 2.0, z: -0.6 }); });
    base(3.6, 0, 2.8, 3.2, 1.6, 0xa9c8e8); k.at(3.6, 0, 0, 0, () => R.seamRoof(k, { w: 2.8, d: 3.2, y: 1.6 }));
  }),
  'kit-openings': board((k) => {
    const H = 3; W.core(k, { x0: -5, x1: 5, y1: H, t: 0.24, c: TONE.plaster });
    k.shaded(under({ y: 2.55, h: 0.9, minX: 0.8, maxX: 4.6 }), () => { W.plasterWall(k, { x0: -5, x1: 5, y1: H }); O.shopfront(k, { x0: 1, x1: 4.4, h: 2.3, bays: 3 }); });
    O.windowSet(k, { x: -4.1, y: 1.2, w: 1, h: 1.2, rows: 2, shutters: TONE.teal, box: TONE.coral, plants: (q, x, y, z, w) => P.flowers(q, x, y, z, w - 0.1, 0.12, { n: 10 }) });
    O.doorSet(k, { x: -2.4, light: TONE.warm }); O.rollerDoor(k, { x: -0.7, w: 1.9, h: 2.2, raised: 0.2 });
    O.awning(k, { x: 2.7, y: 2.6, w: 3.8 }); W.coping(k, [[-5, 0], [5, 0]], TONE.coral, { y: H, t: 0.24 });
  }),
  'kit-fittings': board((k, g) => {
    const H = 2.8, L = { x: -3, y: 1.95, z: 0.6, r: 2.1 }; W.core(k, { x0: -4.4, x1: 4.4, y1: H, t: 0.24, c: TONE.navy });
    k.shaded(lamp(L), () => W.ribbedWall(k, { x0: -4.4, x1: 4.4, y1: H, ys: [0, 0.3, 0.7, 1.1, 1.5, 1.9, 2.3, H] }));
    F.domeLamp(k, g, { x: -3, y: 2.1 }); F.bulkheadLamp(k, g, { x: -1.6, y: 1.9 }); F.downpipe(k, { x: 4.1, y1: H }); F.gutter(k, { x0: -4.4, x1: 4.4, y: H });
    F.pipeRun(k, [[-0.9, 0.3], [-0.9, 2.3], [1.2, 2.3], [1.2, 1.6]], { clamps: [[-0.9, 1], [0.1, 2.3]] }); S.hoseReel(k, { x: 2.2, y: 1.7 }); S.extinguisher(k, { x: 3.4 });
    k.at(0, H + 0.1, -0.1, 0, () => { g.push(0, H + 0.1, -0.1); F.signBoard(k, g, { w: 4, h: 1.2, bulbs: 34 }); g.pop(); }); F.wrench(k, 1, 0.1, TONE.mustard, 0, 0.9, 0.08);
    F.globeLamp(k, g, { x: 3.6, y: H, z: -0.1 });
  }),
  'kit-stuff': board((k) => {
    S.tyreStack(k, -3.4, -0.8, 4, { rims: true }); S.tyreStack(k, -2.6, -0.8, 3); S.tyre(k, -3, 0.33, 0.2, { axis: 'z', r: 0.33, rim: TONE.steel }); S.tyre(k, -2.2, 0.33, 0.2, { axis: 'z', r: 0.33, rim: TONE.mustard });
    S.oilDrum(k, -1.6, -0.8, { band: TONE.cream }); S.oilDrum(k, -0.95, -0.7, { c: TONE.coral }); S.compressor(k, -1.2, 0.5);
    S.shelfUnit(k, 0.4, -1.1); S.toolChest(k, 2, -1.1); S.workBench(k, 3.9, -1.1); S.crate(k, 0.1, 0, 0.6, { ry: 0.2 }); S.carton(k, 0.85, 0, 0.6, 0.5, 0.4, 0.4, { ry: -0.2, label: TONE.cream }); S.pallet(k, 2, 0.7); S.cone(k, 3.2, 0.7); S.cone(k, 3.7, 0.5);
  }),
  'kit-plants': board((k) => {
    for (let i = 0; i < 4; i++) P.tree(k, i * 2 - 4.4, -1.6, { s: 0.8 + (i % 3) * 0.12, seed: i * 77 + 3, blossom: i === 2 ? 0xf2a0c4 : null });
    P.pine(k, 3.6, -1.6); P.pine(k, 4.6, -1.2, { s: 0.75, seed: 9 });
    for (let i = 0; i < 4; i++) P.bush(k, i * 1.1 - 4.4, 0.3, { seed: i * 13 + 1, flower: [null, TONE.coral, TONE.mustard, 0xfff6e6][i] });
    P.hedge(k, 0.2, 3.4, 0.1, 0.6, { flower: 0xfff6e6 }); P.planter(k, -4.2, 1.6); P.planter(k, -3.2, 1.6, { plant: 'flowers', c: TONE.coral }); P.planter(k, -1.6, 1.6, { w: 1.6, d: 0.5, c: TONE.cream }); P.planter(k, 0.4, 1.6, { w: 1.4, d: 0.5, plant: 'flowers', c: TONE.navy }); P.planter(k, 2.2, 1.6, { plant: 'tree', w: 0.7 }); P.tuft(k, 3.4, 1.6); P.tuft(k, 3.9, 1.4, { s: 1.4 });
  }),
  'kit-ground': board((k, g, group) => {
    GROUND_KINDS.forEach((kind, i) => { const q = new Sculpt({ shades: [drift({ k: 0.06 }), contact({ x: i * 2.4 - 4.8, z: 0, rx: 0.9, k: 0.3 })] }); q.sheet(2.3, 4.6, 0xffffff, i * 2.4 - 4.8, 0.01, 0, { nx: 4, nz: 8 }); q.build(group, groundMat(kind), { cast: false, still: false }); });
    P.bush(k, 0, 0, {});
  }),
};
