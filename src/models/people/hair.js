// Hair and beards. The base of every style is one shell over the skull: 16 columns that run from the crown down to a
// hairline of their own, with a thick rounded edge. Styles differ in hairline, volume and what is added to the shell.
import { B } from './skeleton.js';
import { HEAD_SEG as N } from './head.js';
import { lerp, shade } from './util.js';

// hairlines: skull level (1 crown .. -1 chin) at 0, 22.5 ... 180 degrees from the face, for the left and the right half
const LINES = {
  short: [[0.5, 0.45, 0.36, -0.02, 0.2, -0.2, -0.56, -0.66, -0.68]],
  part: [[0.42, 0.34, 0.3, 0.0, 0.2, -0.2, -0.56, -0.66, -0.68], [0.5, 0.56, 0.5, 0.05, 0.2, -0.2, -0.56, -0.66, -0.68]],
  long: [[0.44, 0.36, 0.12, -0.42, -0.6, -0.72, -0.78, -0.8, -0.8], [0.52, 0.5, 0.3, -0.36, -0.6, -0.72, -0.78, -0.8, -0.8]],
  bob: [[0.3, 0.29, 0.2, -0.5, -0.66, -0.74, -0.78, -0.78, -0.78]],
  back: [[0.6, 0.56, 0.44, 0.16, 0.22, -0.12, -0.42, -0.56, -0.6]],
  spiky: [[0.52, 0.46, 0.4, 0.05, 0.22, -0.12, -0.5, -0.6, -0.62]],
  curly: [[0.46, 0.4, 0.26, -0.12, -0.1, -0.34, -0.52, -0.6, -0.62]],
  fringe: [[0.3, 0.3, 0.26, -0.06, 0.18, -0.2, -0.6, -0.7, -0.72]],
};
const STYLE_LINE = { short: 'short', part: 'part', long: 'long', bob: 'bob', bun: 'back', pony: 'back', spiky: 'spiky', curly: 'curly', fringe: 'fringe' };
const col = (j) => (j <= N / 2 ? [0, j] : [1, N - j]);      // column -> [side, index in the hairline]
const lineAt = (def, j) => { const [s, i] = col(j); return (def[s] || def[0])[i]; };

/** hatLevel: null, or the skull level where a hat starts (the hair above it is left out). */
export function addHair(H, style, hex, hatLevel = null) {
  if (style === 'bald' || !style) return;
  const m = H.m, k = H.k, hat = hatLevel != null, def = LINES[STYLE_LINE[style] || 'short'];
  const curly = style === 'curly';
  // volume in metres: by row (crown .. edge) and column
  const vol = (j, u) => {
    const [side, i] = col(j), front = Math.max(0, 1 - i / 3);
    let o = lerp(0.024, 0.036, Math.sin(Math.min(1, u) * Math.PI * 0.8));
    if (style === 'short') o += 0.014 * front * u;
    if (style === 'part') o += (side === 0 ? 0.022 : 0.006) * front * Math.min(1, u * 1.6);
    if (style === 'long' || style === 'bob') o += 0.012 * (1 - u) * Math.min(1, i / 3);
    if (curly) o += 0.034 + ((j + Math.round(u * 5)) % 2 ? 0.013 : -0.007);
    if (hat) o = Math.min(o, curly ? 0.05 : 0.034);
    return o * k;
  };
  const U = hat ? [1, 0.45, 0] : [1, 0.93, 0.72, 0.38, 0];
  const top = hat ? hatLevel + 0.1 : 1;
  const rows = U.map((u) => Array.from({ length: N }, (_, j) => {
    if (!hat && u === 1) return [0, H.cy + (0.227 + (curly ? 0.075 : 0.034)) * k, 0];
    const line = Math.min(top - 0.01, lineAt(def, j)), t = line + (top - line) * u;
    return H.at(Math.PI * 2 * j / N, t, vol(j, u));
  }));
  rows.push(Array.from({ length: N }, (_, j) => { const line = Math.min(top - 0.005, lineAt(def, j)); return H.at(Math.PI * 2 * j / N, line + 0.05, -0.006 * k); }));
  m.grid(rows, { wrap: true, col: hex, skin: H.bone, hard: [rows.length - 2] });

  const at = (x, y, z) => [x * k, H.cy + y * k, z * k];
  if (style === 'long') {                                   // falls behind the shoulders; its ends follow the chest a little
    const R = [[0.02, 0.215, 0.1, -0.12], [-0.12, 0.226, 0.092, -0.13], [-0.26, 0.21, 0.078, -0.145], [-0.36, 0.17, 0.06, -0.15]];
    const rr = R.map(([y, w, d, z]) => Array.from({ length: 10 }, (_, j) => { const t = Math.PI * 2 * j / 10; return at(Math.sin(t) * w, y, z + Math.cos(t) * d); }));
    rr.push(Array.from({ length: 10 }, () => at(0, -0.4, -0.15)));
    m.grid(rr, { wrap: true, col: hex, skin: (p) => { const q = Math.max(0, Math.min(0.55, (H.cy - 0.2 * k - p[1]) / (0.25 * k))); return [H.bone, 1 - q, B.chest, q]; } });
  } else if (style === 'bob') {
    for (const s of [1, -1]) m.blob(at(s * 0.205, -0.13, -0.02), 0.052 * k, 0.085 * k, 0.12 * k, hex, H.bone, { seg: 6, rings: 3 });
  } else if (style === 'bun') {
    if (!hat) m.blob(at(0, 0.262, -0.09), 0.09 * k, 0.082 * k, 0.09 * k, hex, H.bone, { seg: 8, rings: 5, shadow: true });
    else m.blob(at(0, -0.02, -0.262), 0.075 * k, 0.07 * k, 0.065 * k, hex, H.bone, { seg: 8, rings: 4, shadow: true });
    if (!hat) m.blob(at(0, 0.2, -0.082), 0.064 * k, 0.022 * k, 0.064 * k, shade(hex, 0.6), H.bone, { seg: 8, rings: 2 });
  } else if (style === 'pony') {
    const y = hat ? 0.02 : 0.12;
    m.tube([at(0, y, -0.2), at(0, y + 0.035, -0.27), at(0, y - 0.05, -0.33), at(0, y - 0.19, -0.325), at(0, y - 0.3, -0.28)], [0.03 * k, 0.05 * k, 0.062 * k, 0.05 * k, 0], hex, H.bone, { seg: 7, up: [1, 0, 0] });
    m.blob(at(0, y + 0.018, -0.24), 0.042 * k, 0.042 * k, 0.024 * k, 0xf26b5b, H.bone, { seg: 7, rings: 2 });
  } else if (style === 'spiky' && !hat) {
    for (const [x, z, h, lx, lz] of [[-0.12, 0.06, 0.1, -0.05, 0.03], [0, 0.11, 0.12, 0.01, 0.05], [0.12, 0.05, 0.1, 0.05, 0.02], [-0.06, -0.06, 0.12, -0.03, -0.05], [0.07, -0.07, 0.12, 0.03, -0.06], [0, 0.0, 0.14, 0, 0]]) {
      const y = 0.262 - (x * x + z * z) * 1.7;
      m.tube([at(x, y - 0.045, z), at(x + lx * 0.4, y + h * 0.35, z + lz * 0.4), at(x + lx, y + h * 0.78, z + lz)], [0.066 * k, 0.04 * k, 0], hex, H.bone, { seg: 5, up: [0.1, 0, 1] });
    }
  } else if (curly && !hat) {
    for (const [a, t, r] of [[0.35, 0.62, 0.062], [-0.45, 0.66, 0.066], [1.2, 0.52, 0.066], [-1.25, 0.5, 0.062], [2.3, 0.45, 0.07], [-2.3, 0.48, 0.07]]) {
      const c = H.at(a, t, 0.045 * k);
      m.blob(c, r * k, r * k, r * k, hex, H.bone, { seg: 6, rings: 4 });
    }
  }
}

/** Beards: 'full' (jaw to jaw), 'goatee', 'stache'. */
export function addBeard(H, style, hex) {
  const m = H.m, k = H.k;
  if (style !== 'stache' && style !== 'goatee') {
    // a shell over the jaw between the sideburns; its upper edge leaves the mouth free
    const A = [-1.5, -1.15, -0.8, -0.45, -0.18, 0, 0.18, 0.45, 0.8, 1.15, 1.5];
    const up = [0.1, -0.12, -0.32, -0.4, -0.58, -0.6, -0.58, -0.4, -0.32, -0.12, 0.1];
    const row = (u, o) => A.map((a, j) => H.at(a, lerp(up[j], -0.97, u), o * k));
    m.grid([row(0, -0.004), row(0, 0.013), row(0.45, 0.024), row(0.8, 0.024), row(1, 0.012), row(1, -0.01)], { col: hex, skin: H.bone, inside: [0, H.cy, 0], hard: [1], shadow: false });
  }
  if (style === 'goatee') m.blob(H.face(0, -0.172, 0.004), 0.045 * k, 0.045 * k, 0.026 * k, hex, H.bone, { seg: 7, rings: 3 });
  if (style !== 'none') for (const s of [1, -1]) {           // moustache: two drops under the nose
    const c = H.face(s * 0.03, -0.078, 0.004);
    m.blob(c, 0.036 * k, 0.014 * k, 0.014 * k, hex, H.bone, { seg: 6, rings: 3, rot: [0, 0, s * -0.28] });
  }
}
