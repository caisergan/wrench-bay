// Paint feed rack, ORIGIN = rack centre on the floor. Stands against the outside of a booth's glass wall (+x = the wall, -x = the loading
// side). Four cradles: a feed head lowers onto each canister, the header pipe carries the paint through the glass to the gun inside.
// Cradle i sits at z = (i - (n - 1) / 2) * pitch (i = 0 at -z, the booth's north end: sprayed first).
import * as THREE from 'three';
import { TONE } from './color.js';
import { ground } from './shade.js';
import { part, piece, LAMP } from './home-kit.js';

const F = { n: 4, pitch: 0.32, x: -0.05, base: 0.1, top: 0.64, lift: 0.12, header: 1.02, hx: 0.11, len: 1.42, d: 0.46, wall: 0.285 }, R90 = Math.PI / 2;
const at = (i) => (i - (F.n - 1) / 2) * F.pitch, RED = 0xd8403a;
const rackGeo = () => part('pfeed|rack', (k) => {
  const hl = F.len / 2, bx = F.d / 2 - 0.045, hy = F.header, zw = -hl + 0.04;
  k.box(F.d, 0.075, F.len, [TONE.navy, TONE.navySoft], 0, 0, 0, { r: 0.03, open: 'y' });
  k.box(F.d - 0.1, 0.012, F.len - 0.1, 0x8796a0, 0.02, 0.075, 0, { r: 0, open: 'y' });
  for (let i = 0; i < F.n; i++) {                                                        // a dish per canister and a clip that holds it
    const z = at(i);
    k.lathe([[0.135, 0], [0.135, 0.028, 0.01], [0.112, 0.028], [0.112, 0.016], [0, 0.016]], TONE.steel, F.x, F.base - 0.02, z, { seg: 12, fade: 0 });
    for (const s of [-1, 1]) k.box(0.27, 0.035, 0.022, TONE.steel, (bx + F.x - 0.09) / 2, 0.33, z + s * 0.142, { r: 0 });
  }
  for (const s of [-1, 1]) { k.box(0.06, hy + 0.06, 0.06, TONE.paint, bx, 0.05, s * (hl - 0.05), { r: 0.02, open: 'y' }); k.box(bx - F.hx + 0.04, 0.05, 0.05, TONE.paint, (bx + F.hx) / 2, hy - 0.025, s * (hl - 0.05), { r: 0 }); }
  k.box(0.04, 0.05, F.len - 0.14, TONE.steelDark, bx, 0.32, 0, { r: 0 });
  // header: along the wall, at the north end through a plate in the glass; inside the gun's hose hangs in a loop
  k.tube([[F.hx, hy, hl - 0.06], [F.hx, hy, zw, 0.08], [F.wall + 0.1, hy, zw]], 0.042, TONE.steel, 0, 0, 0, { sides: 7 });
  for (let i = 0; i < F.n; i++) k.cyl(0.055, 0.055, 0.11, TONE.steelDark, F.hx, hy - 0.055, at(i), { seg: 8, r: 0 });
  for (const x of [F.wall - 0.018, F.wall + 0.042]) k.box(0.02, 0.2, 0.2, TONE.steelDark, x, hy - 0.1, zw + 0.01, { r: 0 });
  k.tube([[F.wall + 0.08, hy, zw], [F.wall + 0.12, hy - 0.5, zw + 0.02, 0.07], [F.wall + 0.12, hy - 0.5, zw + 0.17, 0.07], [F.wall + 0.12, hy - 0.12, zw + 0.17]], 0.02, RED, 0, 0, 0, { sides: 5 });
  // regulator with its gauge on the south post
  k.box(0.09, 0.2, 0.12, 0x4f6b7d, bx - 0.075, 0.66, hl - 0.055, { r: 0.025 }); k.drum(0.055, 0.03, TONE.cream, bx - 0.12, 0.85, hl - 0.05, { seg: 10, r: 0.008 }); k.box(0.06, 0.04, 0.04, RED, bx - 0.135, 0.71, hl - 0.05, { r: 0 });
}, [ground({ h: 0.5, k: 0.15 })]);
/** Feed head: collar on the canister's valve, arm over to the header, guide rod in the header's sleeve. Origin = cradle axis, head's underside. */
const headGeo = () => part('pfeed|head', (k) => {
  const ay = F.header + 0.08 - F.top, ax = F.hx - F.x;
  k.cyl(0.055, 0.05, 0.055, 0x4f6b7d, 0, 0, 0, { seg: 9, r: 0.012, open: '' }); k.box(0.08, 0.022, 0.03, RED, -0.06, 0.022, 0, { r: 0 });
  k.tube([[0, 0.05, 0], [0, ay, 0, 0.05], [ax, ay, 0, 0.05], [ax, ay - 0.2, 0]], 0.02, TONE.steel, 0, 0, 0, { sides: 5, bendN: 1 });
});
const lampGeo = new THREE.BoxGeometry(0.05, 0.03, 0.09).translate(0, 0.015, 0);

/** { group, slotAnchor(i), slotCount, setSlot(i, 'empty' | 'loaded' | 'feeding'), settle(), update(dt) }: a canister in slotAnchor(i) stands in cradle i. */
export function createPaintFeed() {
  const group = new THREE.Group(), slots = [];
  group.add(piece(rackGeo(), undefined, { cast: true, receive: true }));
  for (let i = 0; i < F.n; i++) {
    const z = at(i), head = piece(headGeo()), lamp = new THREE.Mesh(lampGeo, LAMP.off), anchor = new THREE.Object3D();
    head.position.set(F.x, F.top + F.lift, z); lamp.position.set(-F.d / 2 + 0.035, 0.073, z);
    anchor.position.set(F.x + 0.122, F.base + 0.204, z); anchor.rotation.z = R90;
    group.add(head, lamp, anchor); slots.push({ head, lamp, anchor, state: 'empty', y: F.lift });
  }
  group.userData.obstacles = [{ minX: -F.d / 2, maxX: F.d / 2 + 0.02, minZ: -F.len / 2, maxZ: F.len / 2 }];
  let t = 0;
  const target = (s) => (s.state === 'empty' ? F.lift : 0);
  const place = (s) => { s.head.position.y = F.top + s.y + (s.state === 'feeding' ? Math.sin(t * 91) * 0.0015 : 0); };
  function setSlot(i, st) {
    const s = slots[i];
    if (!s || s.state === st) return;
    s.state = st;
    s.lamp.material = st === 'loaded' ? LAMP.green : st === 'feeding' ? LAMP.amber : LAMP.off;
  }
  /** Settle every head at once (the booth was off screen). */
  function settle() { for (const s of slots) { s.y = target(s); place(s); } }
  function update(dt = 0.016) {
    t += dt;
    for (const s of slots) {
      const to = target(s);
      if (s.y !== to) s.y = to > s.y ? Math.min(to, s.y + (dt / 0.25) * F.lift) : Math.max(to, s.y - (dt / 0.18) * F.lift);
      if (s.state === 'feeding') s.lamp.material = Math.floor(t * 4) % 2 ? LAMP.amber : LAMP.amberDim;
      place(s);
    }
  }
  return { group, slotAnchor: (i) => slots[i]?.anchor ?? null, slotCount: F.n, setSlot, settle, update };
}
