// The ring of a perfect turn (game/turn.js): it stands round the player while they work and faces the camera. A dark track, a cream band
// that runs clockwise from the top with a knob at its end, and a golden stretch that is broader than the track, with a dark edge and two
// posts: shape and brightness tell it from the rest, not only its colour. Up to three stars below it: perfect turns in a row.
import * as THREE from 'three';
import { TONE } from '../world/color.js';

const N = 200, R = 1.0, TAU = Math.PI * 2;
const at = (k, r) => [Math.sin(k * TAU) * r, Math.cos(k * TAU) * r];       // k 0..1 clockwise from the top
function band(r0, r1, z = 0) {
  const p = [], idx = [];
  for (let i = 0; i <= N; i++) { const a = at(i / N, r0), b = at(i / N, r1); p.push(a[0], a[1], z, b[0], b[1], z); }
  for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
}
/** Three stars side by side in one geometry: setDrawRange shows the first n. */
function stars(size, y) {
  const p = [], idx = [];
  for (const x of [0, -0.42, 0.42]) {
    const c = p.length / 3; p.push(x, y, 0);
    for (let i = 0; i < 10; i++) { const a = at(i / 10, i % 2 ? size * 0.5 : size); p.push(x + a[0], y + a[1], 0); }
    for (let i = 0; i < 10; i++) idx.push(c, c + 1 + i, c + 1 + ((i + 1) % 10));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g;
}
const mat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
const GOLD = new THREE.Color(0xffc21f), HOT = new THREE.Color(0xfff3a8), LOST = new THREE.Color(0x8d99a3), INK = 0x16242f;

export function createTurnRing() {
  const group = new THREE.Group(); group.visible = false; group.name = 'turn-ring';
  const add = (geo, m, order) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; group.add(o); return o; };
  const track = add(band(R - 0.14, R + 0.14), mat(INK, 0.78), 60);
  const edge = add(band(R - 0.26, R + 0.3), mat(INK), 61), arc = add(band(R - 0.2, R + 0.24), mat(GOLD), 62);
  const run = add(band(R - 0.075, R + 0.075), mat(TONE.cream), 63);
  const disc = new THREE.CircleGeometry(1, 24);
  const rim = add(disc, mat(INK), 64), knob = add(disc, mat(0xffffff), 65);
  rim.scale.setScalar(0.21); knob.scale.setScalar(0.15);
  const starRim = add(stars(0.27, -R - 0.46), mat(INK), 66), star = add(stars(0.19, -R - 0.46), mat(GOLD), 67);
  const all = [track, edge, arc, run, rim, knob, starRim, star], base = all.map((m) => m.material.opacity);
  let show = 0, want = 0, burst = -1, t = 0, hot = 0, isHot = false;
  const part = (m, a, b) => { const i = Math.round(a * N), j = Math.round(b * N); m.geometry.setDrawRange(i * 6, Math.max(0, j - i) * 6); };
  return {
    group,
    /** zone = { from, to, lost } (0..1 of the way round), row = perfect turns so far. */
    open(zone, row) {
      want = 1; burst = -1;
      part(arc, zone.from, zone.to); part(edge, zone.from - 0.01, zone.to + 0.01);
      const n = Math.min(3, row); star.geometry.setDrawRange(0, n * 30); starRim.geometry.setDrawRange(0, n * 30);
      star.position.x = starRim.position.x = n === 2 ? 0.21 : 0;
    },
    set(k, zone) {
      k = Math.max(0, Math.min(1, k)); part(run, 0, k);
      const [x, y] = at(k, R); for (const m of [rim, knob]) m.position.set(x, y, 0);
      isHot = !zone.lost && k >= zone.from && k <= zone.to;
      arc.material.color.copy(zone.lost ? LOST : GOLD);
    },
    close() { want = 0; },
    /** It worked: the ring jumps outwards and is gone. */
    burst() { burst = 0; want = 0; },
    get busy() { return show > 0 || want > 0 || burst >= 0; },
    /** quaternion: the camera's, so it always faces the player's eye. */
    update(dt, quaternion) {
      t += dt;
      show += Math.max(-dt / 0.12, Math.min(dt / 0.14, want - show));
      if (burst >= 0) { burst += dt / 0.32; if (burst >= 1) burst = -1; }
      const b = burst >= 0 ? burst : 0, vis = burst >= 0 ? 1 - b * b : show;
      group.visible = vis > 0.01;
      if (!group.visible) return;
      hot += ((isHot && want ? 1 : 0) - hot) * Math.min(1, dt * 24);
      if (hot > 0.01) arc.material.color.lerp(HOT, hot * (0.75 + 0.25 * Math.sin(t * 30)));
      knob.scale.setScalar(0.15 + 0.05 * hot); rim.scale.setScalar(0.21 + 0.05 * hot);
      group.scale.setScalar((0.82 + 0.18 * (burst >= 0 ? 1 : show)) * (1 + 0.55 * (1 - (1 - b) ** 3)));
      group.quaternion.copy(quaternion);
      all.forEach((m, i) => { m.material.opacity = base[i] * vis; });
    },
    dispose() { for (const m of all) { m.geometry.dispose(); m.material.dispose(); } group.removeFromParent(); },
  };
}
