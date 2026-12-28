// The doors of a spray booth (approved by the user: hinges, tracks and motion stay as they are).
// South: bi-fold, hinged on the post centre line, folding OUT of the booth (+z) in front of the posts; leaf A turns by theta about the post,
// leaf B by -theta about A's free edge, so B's free edge runs along the track. Open = a narrow V (84 deg: the leaves never lie in one plane).
// North: telescopic sliding doors outside the posts, two leaves per side in two planes; the centre leaf travels twice as far as the side leaf
// and both park beside the booth. All x are |x| from the booth's centre line, z from z0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PAINT } from '../../config.js';
import { TONE } from './color.js';
import { rectPts } from './outline.js';
import { part } from './home-kit.js';

export const DOOR_Y0 = 0.03, DOOR_Y1 = 2.21;
export const FOLD = { T: 0.05, plane: 0.085, open: 1.466, w: () => (PAINT.boothHalfW - 0.003) / 2 };
export const SLIDE = { T: 0.045, planes: [-0.08, -0.14], edge: [1.8, 0.9], width: [0.95, 0.897], travel: [0.875, 1.75] };

/** One leaf: outer edge at x = 0, inner edge at x = w. White frame with round corners, grey kick panel, glass (geometry of its own). */
function leaf(key, w, T, { hinges = false, pull = false } = {}) {
  const H = DOOR_Y1 - DOOR_Y0, st = 0.075, iw = w - 0.008 - st * 2, cx = w / 2;
  const frame = part('booth|leaf|' + key, (k) => {
    const hole = rectPts(iw, H - 0.42 - 0.085, 0.05).map(([a, b, r]) => [a, b + (H + 0.42 - 0.085) / 2, r]).reverse();
    for (const back of [0, Math.PI]) k.at(cx, DOOR_Y0, 0, back, () => {                                       // two halves, so both faces are rounded
      k.extrude(rectPts(w - 0.008, H, 0.035, true), T / 2, TONE.paint, 0, 0, 0, { bevel: 0.01, n: 1, holes: [hole], fade: 0.06 });
      k.box(iw, 0.24, 0.012, 0xa9b9c1, 0, 0.09, T / 2, { r: 0, open: 'z', fade: 0 });
      if (pull) k.box(0.035, 0.5, 0.045, TONE.steelDark, (back ? -1 : 1) * (w / 2 - 0.045), 0.8, T / 2 + 0.018, { r: 0, open: 'z' });
    });
    if (hinges) for (const x of [0, w]) for (const y of [0.32, 1.1, 1.88]) k.cyl(0.034, 0.034, 0.15, TONE.steelDark, x, y, 0, { seg: 7, r: 0, open: '' });
  });
  const glass = part('booth|pane|' + key, (k) => k.box(iw + 0.02, H - 0.42 - 0.06, 0.012, 0xffffff, cx, DOOR_Y0 + 0.42 - 0.012, 0, { r: 0 }));
  return { frame, glass };
}
/** Several rigid parts posed on the CPU into ONE mesh (one draw call instead of one per part). Rotation and translation only. */
function poseRig(parts, sphere) {
  const geom = mergeGeometries(parts.map((g) => g.clone())), pos = geom.attributes.position, nor = geom.attributes.normal;
  let n = 0; const offs = parts.map((g) => { const o = n; n += g.attributes.position.count; return o * 3; });
  pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage); geom.boundingSphere = sphere;
  return {
    geom,
    pose(i, m) {
      const sp = parts[i].attributes.position.array, sn = parts[i].attributes.normal.array, o = offs[i], e = m.elements, P = pos.array, N = nor.array;
      for (let k = 0; k < sp.length; k += 3) {
        const x = sp[k], y = sp[k + 1], z = sp[k + 2], a = sn[k], b = sn[k + 1], c = sn[k + 2];
        for (let q = 0; q < 3; q++) { P[o + k + q] = e[q] * x + e[q + 4] * y + e[q + 8] * z + e[q + 12]; N[o + k + q] = e[q] * a + e[q + 4] * b + e[q + 8] * c; }
      }
    },
    commit() { pos.needsUpdate = true; nor.needsUpdate = true; },
  };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _1 = new THREE.Vector3(1, 1, 1);
const leafAt = (x, z, ry) => _m.compose(_p.set(x, 0, z), _q.setFromAxisAngle(_y, ry), _1);

/** All eight leaves as two geometries. pose(south, north): closed fractions 0 (open) .. 1 (shut). */
export function boothDoors({ hw, z0, z1 }) {
  const fw = FOLD.w(), A = leaf('a', fw, FOLD.T, { hinges: true }), B = leaf('b', fw, FOLD.T, { pull: true }), S = leaf('s', SLIDE.width[0], SLIDE.T), C = leaf('c', SLIDE.width[1], SLIDE.T, { pull: true });
  const leaves = [A, B, A, B, S, C, S, C], sphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, (z0 + z1) / 2), 4.9);
  const rigs = [poseRig(leaves.map((l) => l.frame), sphere), poseRig(leaves.map((l) => l.glass), sphere)];
  function pose(cs, cn) {
    const th = FOLD.open * (1 - cs), c = Math.cos(th), sn = Math.sin(th), zs = z1 + FOLD.plane, k = 1 - cn;
    for (const r of rigs) {
      for (const s of [-1, 1]) {
        const i = s < 0 ? 0 : 2;
        r.pose(i, leafAt(s * hw, zs, s < 0 ? -th : Math.PI + th));
        r.pose(i + 1, leafAt(s * hw - s * fw * c, zs + fw * sn, s < 0 ? th : Math.PI - th));
        for (let j = 0; j < 2; j++) r.pose(4 + i + j, leafAt(s * (SLIDE.edge[j] + SLIDE.travel[j] * k), z0 + SLIDE.planes[j], s < 0 ? 0 : Math.PI));
      }
      r.commit();
    }
  }
  return { frame: rigs[0].geom, glass: rigs[1].geom, pose };
}
