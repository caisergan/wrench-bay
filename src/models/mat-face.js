// The printed face of a floor mat (mats.js), drawn on a 2D canvas: rubber body, a rim in the state colour, the icon
// chip, the "one more part" ring and the "got it" tick. No three.js, so docs/pickup-redesign can draw it flat too.
import { ICON } from '../ui/icons.js';

export const COL = {
  bodyHi: '#3b5a6a', bodyLo: '#2d4654', panel: 'rgba(255,255,255,.045)', stud: 'rgba(255,255,255,.055)',
  idle: '#6f8c9b', want: '#f6c453', on: '#5fd38d', empty: '#4f6573',
  chipLo: '#f3e6cd', navy: '#2f4858', tick: '#3fb36b',
};

const imgs = {};
/** The game's SVG icon as an <img> (cached). tint: CSS colour for icons painted with var(--c) (the spray can). */
export function iconImage(name, tint) {
  const key = name + '|' + (tint || '');
  if (imgs[key]) return imgs[key];
  let svg = (ICON[name] || '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ');
  if (tint) svg = svg.replace(/var\(--c,[^)]*\)/g, tint);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  imgs[key] = img;
  return img;
}

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/**
 * Paint a mat face filling the canvas (W x H px; the mesh's rounded corners trim the outside).
 * kind: 'station' | 'lift'. icon: ICON name (tint: its var(--c) colour). state: idle | want | on | empty.
 * prog: 0..1 extra-part ring. check: green tick. round: also clip to the mat's rounded outline (the flat gallery
 * has no mesh to do it). Returns false while the icon image is still loading (draw again on its load event).
 */
export function paintMatFace(c, W, H, { kind = 'station', icon, tint, state = 'idle', prog = 0, check = false, round = false }) {
  const img = iconImage(icon, tint);
  c.clearRect(0, 0, W, H);
  c.save();
  if (round) { rrect(c, 0, 0, W, H, 32); c.clip(); }
  // body: rubber lit from above, a panel let into it, broad soft studs (never finer than 3 cm: that would shimmer)
  const grad = (y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  c.fillStyle = grad(0, H, COL.bodyHi, COL.bodyLo); c.fillRect(0, 0, W, H);
  c.fillStyle = COL.panel; rrect(c, 20, 20, W - 40, H - 40, 14); c.fill();
  c.fillStyle = COL.stud;
  for (let y = 36; y < H - 26; y += 20) for (let x = 36 + ((y - 36) % 40 ? 10 : 0); x < W - 26; x += 20) { c.beginPath(); c.arc(x, y, 4, 0, Math.PI * 2); c.fill(); }
  // rim in the state colour, with a dark seat under it
  const rim = COL[state] || COL.idle;
  c.lineWidth = 13; c.strokeStyle = 'rgba(16,30,40,.35)'; rrect(c, 10, 12, W - 20, H - 21, 21); c.stroke();
  c.lineWidth = 11; c.strokeStyle = rim; rrect(c, 9, 9, W - 18, H - 18, 22); c.stroke();
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.28)'; rrect(c, 7, 7, W - 14, H - 14, 23); c.stroke();
  const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.31;
  // lift mat: chevrons pointing at the car (up the screen)
  if (kind === 'lift') {
    c.strokeStyle = rim; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const sx of [-1, 1]) for (const dy of [-12, 12]) {
      const x = cx + sx * (R + 42);
      c.beginPath(); c.moveTo(x - 16, cy + dy + 9); c.lineTo(x, cy + dy - 7); c.lineTo(x + 16, cy + dy + 9); c.stroke();
    }
  }
  // icon chip
  c.globalAlpha = state === 'empty' ? 0.5 : 1;
  c.fillStyle = 'rgba(16,30,40,.32)'; c.beginPath(); c.arc(cx, cy + 5, R + 3, 0, Math.PI * 2); c.fill();
  c.fillStyle = grad(cy - R, cy + R, '#fffdf6', COL.chipLo); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  c.lineWidth = 5; c.strokeStyle = COL.navy; c.stroke();
  if (img.complete && img.naturalWidth) c.drawImage(img, cx - R * 0.72, cy - R * 0.72, R * 1.44, R * 1.44);
  c.globalAlpha = 1;
  // extra-part ring: "stand still to take one more"
  if (prog > 0.01) {
    c.lineWidth = 12; c.lineCap = 'round'; c.strokeStyle = COL.want;
    c.beginPath(); c.arc(cx, cy, R + 13, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); c.stroke();
  }
  // tick: "you now hold what the lifts need from this shelf"
  if (check) {
    const bx = cx + R * 0.78, by = cy - R * 0.78;
    c.fillStyle = COL.tick; c.beginPath(); c.arc(bx, by, 21, 0, Math.PI * 2); c.fill();
    c.lineWidth = 4; c.strokeStyle = COL.navy; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(bx - 9, by + 1); c.lineTo(bx - 2, by + 8); c.lineTo(bx + 10, by - 7); c.stroke();
  }
  c.restore();
  return img.complete;
}
