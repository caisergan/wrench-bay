// Turntable (VIP detailing, showroom): a round deck in a steel ring, flat enough to drive over (deck at 0.06), with a ring of lamps that run round while
// setGlow(true). `platform` turns with setAngle; a car parked on it can be its child. The deck is one painted disc: nothing on it can flicker.
import * as THREE from 'three';
import { glowMat, memo } from '../voxel.js';
import { TONE, css, darker, lighter } from './color.js';
import { part, piece, LAMP } from './home-kit.js';

const R = 2.0, DECK = 0.06, OUT = 2.4, N = 32, GOLD = 0xdba63a, STEP = (Math.PI * 2) / N;
const baseGeo = () => part('turntable|base', (k) => {
  k.lathe([[OUT, 0], [OUT - 0.05, 0.036, 0.012], [R + 0.1, 0.036], [R + 0.1, 0.01], [0, 0.01]], [0x3a434d, 0x525d68], 0, 0, 0, { seg: 40, fade: 0 });
  for (let i = 0; i < 4; i++) k.at(0, 0.036, 0, (i + 0.5) * Math.PI / 2, () => k.box(0.3, 0.012, 0.13, TONE.steelMid, 0, 0, OUT - 0.115, { r: 0, open: 'y' }));       // service lids
});
const rimGeo = () => part('turntable|rim', (k) => k.lathe([[R + 0.085, -0.045], [R + 0.085, -0.008, 0.012], [R - 0.02, -0.001]], [darker(GOLD, 0.2), lighter(GOLD, 0.15)], 0, 0, 0, { seg: 40, fade: 0 }));
/** Lamps, gold and white in turns: one step round swaps them. */
const lampGeo = () => part('turntable|lamps', (k) => { for (let i = 0; i < N; i++) k.at(0, 0.034, 0, i * STEP, () => k.box(0.17, 0.026, 0.085, i % 2 ? 0xffd05e : 0xfff6d8, 0, 0, R + 0.185, { r: 0, open: 'y', fade: 0 })); }, []);
const cache = new Map();
/** Deck: brushed segments (they show the turning), two tracks for the wheels along z, a gold star at the hub. */
const deckMat = () => memo(cache, 'deck', () => {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  g.setTransform(S / (R * 2), 0, 0, S / (R * 2), S / 2, S / 2);
  disc(R * 1.1, css(0x55606b));
  for (let i = 0; i < 12; i++) { g.fillStyle = css(i % 2 ? 0x4c5661 : 0x626e7a); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 0.96, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6); g.fill(); }
  const sh = g.createRadialGradient(-0.5, -0.7, 0.1, 0, 0, R); sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(0.6, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(10,18,28,0.25)'); disc(R, sh);
  g.strokeStyle = css(GOLD); g.lineWidth = 0.07; g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.stroke();
  for (const x of [-0.62, 0.62]) { g.fillStyle = css(0x353e47); g.beginPath(); g.roundRect ? g.roundRect(x - 0.17, -1.5, 0.34, 3, 0.12) : g.rect(x - 0.17, -1.5, 0.34, 3); g.fill(); g.fillStyle = css(0x4a545e); for (let z = -1.36; z < 1.3; z += 0.23) g.fillRect(x - 0.11, z, 0.22, 0.09); }
  disc(0.4, css(GOLD)); disc(0.33, css(0x353e47)); g.fillStyle = css(lighter(GOLD, 0.2)); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 0.11 : 0.26; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: t });
});
const deckGeo = () => memo(cache, 'geo', () => new THREE.CircleGeometry(R, 40).rotateX(-Math.PI / 2));

export function createTurntable() {
  const group = new THREE.Group(), platform = new THREE.Group(), lamps = piece(lampGeo(), LAMP.off);
  platform.position.y = DECK;
  platform.add(piece(rimGeo(), undefined, { receive: true }), piece(deckGeo(), deckMat(), { receive: true }));
  group.add(piece(baseGeo(), undefined, { receive: true }), lamps, platform);
  let glow = false, t = 0;
  function setAngle(a) { platform.rotation.y = a || 0; }
  function setGlow(on) { glow = !!on; lamps.material = glow ? glowMat : LAMP.off; }
  function update(dt = 0.016) { t += dt; if (glow) lamps.rotation.y = (Math.floor(t * 5) % 2) * STEP; }
  return { group, platform, setAngle, setGlow, update };
}
