// Taxi and police car: the everyday saloon (../cars/types/sedan.js) in the town's liveries. The police car is the very one the
// garage services in the express job (service.js), so the town has one police.
import { role } from '../cars/kit-mesh.js';
import * as F from '../cars/kit-parts.js';
import sedan from '../cars/types/sedan.js';
import { police as patrol } from '../cars/types/service.js';
const { COL } = F, skin = (t) => !t.lay && t.surf === 'paint';

/** What the traffic needs of a customer's car: its outside, a driver, lamps drawn with the body. */
const drives = (spec, o) => ({
  ...spec, door: null, inside: null, alwaysDriven: true, wx: 0.595, wxf: 0.592,
  build(k, shape) {
    shape.buildWall(k, this.wall).buildCabin(k, this.cab).buildCowl(k);
    shape.buildPanel(k, this.hood, { part: 'hood', nx: 6, nz: 3 }).buildPanel(k, this.trunk, { nx: 6, nz: 2 });
  },
  ...o, lit: { brake: spec.lamps.brake, reverse: spec.lamps.reverse, ...o.lit },
});

const YELLOW = 0xf6c02f, INK = 0x22262c;
export const taxi = drives(sedan, {
  id: 'taxi', hub: 0xe8e2d2, rim: 'steel', palette: { paint: YELLOW },
  details(k, shape, on) {
    sedan.details.call(this, k, shape, Object.create(on, { ribbon: { value: () => on } }));      // without the chrome strips: the band takes their place
    // chequered band along the doors
    const w = 0.13, h = 0.058, y = 0.445;
    for (const dir of ['left', 'right']) {
      on.decal(k, dir, [[-0.52, y], [0.52, y], [0.52, y + 2 * h], [-0.52, y + 2 * h]], { col: COL.white, off: 0.0045, filter: skin });
      for (let i = 0; i < 8; i++) { const z = -0.52 + i * w, v = y + (i % 2) * h; on.decal(k, dir, [[z, v], [z + w, v], [z + w, v + h], [z, v + h]], { col: INK, off: 0.009, filter: skin }); }
    }
    // the sign on the roof, always lit: it says "taxi" from above with a black and white band round its foot
    const ry = shape.roof(0, -0.2), z = -0.2;
    k.with({ surf: 'plastic' }, () => k.box(0.6, 0.05, 0.27, INK, 0, ry + 0.01, z));
    k.with({ surf: 'glow' }, () => k.at(0, ry + 0.032, z, 0, 0, 0, () => {
      const X = 0.26, Z = 0.1, x = 0.225, d = 0.055, H = 0.125, col = 0xffe9a3;
      k.quad([X, 0, Z], [X, 0, -Z], [x, H, -d], [x, H, d], role(col, 0.86)); k.quad([-X, 0, -Z], [-X, 0, Z], [-x, H, d], [-x, H, -d], role(col, 0.86));
      k.quad([-X, 0, Z], [X, 0, Z], [x, H, d], [-x, H, d], col); k.quad([X, 0, -Z], [-X, 0, -Z], [-x, H, -d], [x, H, -d], col);
      k.quad([-x, H, d], [x, H, d], [x, H, -d], [-x, H, -d], role(col, 1.0, 0.4));
    }));
    for (const s of [1, -1]) k.with({ surf: 'matte' }, () => { for (let i = 0; i < 4; i++) { const u = -0.165 + i * 0.11, a = s * (u - 0.036), b = s * (u + 0.036), zz = (y2) => z + s * (0.1 - 0.045 * y2 / 0.125 + 0.005); k.quad([a, ry + 0.072, zz(0.04)], [b, ry + 0.072, zz(0.04)], [b, ry + 0.122, zz(0.09)], [a, ry + 0.122, zz(0.09)], INK); } });
  },
});

export const police = drives(patrol, {
  id: 'police', mixes: [[], ['barA'], ['barB']], palette: patrol.palette({ color: patrol.color }),
  lit: { barA: (k) => F.beaconLit(k, patrol.beacon, 1), barB: (k) => F.beaconLit(k, patrol.beacon, -1) },
  extra(rig) {
    let on = true, t = 0;
    const show = (a, b) => { rig.lamps({ barA: a, barB: b }); };
    return { setSiren(v) { on = !!v; t = 0; if (!on) show(false, false); }, update(dt) { if (!on) return; t += dt; const p = t % 0.8 < 0.4; show(p, !p); } };
  },
});
