// Dev tool, Perf tab: what the view on screen costs on THIS device, as one line to read off or copy (the same numbers as the table of
// tools/perf/views.mjs). measure(s) watches s seconds of normal play; compare(s) does it with the savings off, then on (perf.savings).
import * as THREE from 'three';
import { renderer, scene, camera, camTarget } from '../core/engine.js';
import { perf, perfStats } from '../core/perf.js';
import { heat } from './thermal.js';

export const lines = [];            // newest first: { text }
let busy = '';
export const measuring = () => busy;

/** Draw calls and triangles of the picture and of the shadow pass (draws the scene twice). */
function count() {
  const i = renderer.info, m = renderer.shadowMap, auto = i.autoReset, au = m.autoUpdate;
  i.autoReset = false; m.autoUpdate = true; i.reset(); renderer.render(scene, camera); const all = [i.render.calls, i.render.triangles];
  m.autoUpdate = false; m.needsUpdate = false; i.reset(); renderer.render(scene, camera); const pic = [i.render.calls, i.render.triangles];
  i.autoReset = auto; m.autoUpdate = au;
  return { calls: pic[0], tris: pic[1], sCalls: all[0] - pic[0], sTris: all[1] - pic[1] };
}
/** Memory of the pictures on the materials, with their smaller copies (MB). What was never on screen is not on the card yet, but counts here. */
function pictures() {
  const seen = new Set(); let n = 0;
  scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const t of [m.map, ...Object.values(m.uniforms || {}).map((u) => u?.value)]) if (t?.isTexture && t.image?.width && !seen.has(t.source)) { seen.add(t.source); n += t.image.width * t.image.height * (t.image.depth || 1) * 4 * (t.generateMipmaps ? 4 / 3 : 1); } });
  return n / 1048576;
}
const at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0;
function watch(sec) {
  return new Promise((ok) => {
    const ms = [], gaps = [], t0 = performance.now(); let n = perfStats.drawn, last = 0;
    const tick = (now) => {
      if (perfStats.drawn !== n) { n = perfStats.drawn; ms.push(perfStats.ms); if (last) gaps.push(now - last); last = now; }
      if (now - t0 < sec * 1000) requestAnimationFrame(tick); else ok({ ms, gaps, sec: (now - t0) / 1000 });
    };
    requestAnimationFrame(tick);
  });
}
async function one(sec) {
  await watch(0.7);                                         // (what a switch changes is compiled and settled first)
  const w = await watch(sec), c = count(), k = (n) => (n / 1000).toFixed(0) + 'k', b = renderer.getDrawingBufferSize(new THREE.Vector2());
  return `[${camTarget.x.toFixed(0)}, ${camTarget.z.toFixed(0)}] calls ${c.calls}+${c.sCalls} · tris ${k(c.tris)}+${k(c.sTris)} · js ${at(w.ms, 0.5).toFixed(1)} ms (99% ${at(w.ms, 0.99).toFixed(1)}, worst ${Math.max(0, ...w.ms).toFixed(0)})`
    + ` · ${(w.ms.length / w.sec).toFixed(0)} fps (late ${at(w.gaps, 0.99).toFixed(0)} ms) · ${renderer.info.programs.length} prog · tex ${pictures().toFixed(0)} MB · ${b.x}x${b.y}${heat.thermal ? ' · ' + heat.thermal : ''}`;
}
const keep = (text) => { lines.unshift({ text }); lines.length = Math.min(lines.length, 8); console.info('[perf] ' + text); };
export async function measure(sec = 8) {
  if (busy) return; busy = `Measuring ${sec} s: play on`;
  try { keep((perf.savings ? '' : 'savings OFF ') + await one(sec)); } finally { busy = ''; }
}
export async function compare(sec = 6) {
  if (busy) return; const was = perf.savings; busy = `Comparing ${sec * 2} s: stand still`;
  try { perf.savings = false; const off = await one(sec); perf.savings = true; const on = await one(sec); keep('ON  ' + on); keep('OFF ' + off); } finally { perf.savings = was; busy = ''; }
}
export const copyText = () => lines.map((l) => l.text).join('\n');
