// The real game in Node (tools/gameplay-check/lib) with the real sound code on top: src/audio/index.js, player.js and bank.js as they are, only the
// browser's audio is a stand-in that makes nothing. So a minute of any place is played in seconds, without a browser and without a noise.
//   const { boot } = await import('./lib/node-game.mjs'); const G = await boot(save); G.step(60); G.sound.log
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FIX = {
  '/src/audio/bank.js': (s) => s.replace("from './bank.json';", "from './bank.json' with { type: 'json' };").replace(/import\.meta\.glob\(.*\);/, '{};'),
  '/src/audio/index.js': (s) => s.replace(/const TEST = .*;/, 'const TEST = true;').replaceAll('performance.now()', 'globalThis.__now()').replace(/setInterval\(watch, 150\);/, ''),
};
/** The interface as the gameplay check has it, but it passes every sound on. */
const UI = 'data:text/javascript,' + encodeURIComponent(`import { ui as stub, log, initUI } from ${JSON.stringify(new URL('../../gameplay-check/lib/stub-ui.mjs', import.meta.url).href)}; stub.sfx = (n, o) => { log.sfx[n] = (log.sfx[n] || 0) + 1; globalThis.__sfx?.(n, o); }; export const ui = stub; export { log, initUI };`);

let now = 0;
globalThis.__now = () => now * 1000;
const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}, linearRampToValueAtTime() {} });
const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), pan: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
class Silent { constructor() { this.state = 'running'; this.destination = {}; } get currentTime() { return now; } resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } }
for (const k of ['Gain', 'WaveShaper', 'DynamicsCompressor', 'BiquadFilter', 'StereoPanner', 'BufferSource', 'MediaStreamDestination']) Silent.prototype['create' + k] = node;

// (before the check's own stand-ins are set up: the later one is asked first)
registerHooks({
  resolve(spec, ctx, next) { const r = next(spec, ctx); return r.url.endsWith('/src/ui/index.js') ? { ...r, url: UI, format: 'module', shortCircuit: true } : /\/src\/audio\/index\.js$/.test(r.url) ? { ...r, url: r.url + '?real', format: 'module', shortCircuit: true } : r; },
  load(url, ctx, next) { const k = Object.keys(FIX).find((f) => url.replace('?real', '').endsWith(f)); return k ? { format: 'module', shortCircuit: true, source: FIX[k](readFileSync(fileURLToPath(url.replace('?real', '')), 'utf8')) } : next(url, ctx); },
});

export async function boot(save, opts) {
  const { bootGame, REPO } = await import('../../gameplay-check/lib/world.mjs');
  globalThis.AudioContext = Silent;
  const G = await bootGame(save, opts), { audio } = await import(new URL(`file://${REPO}/src/audio/index.js`).href);
  audio.unlock(); const S = window.__sound, bank = S.player.bank; bank.done = true; bank.get = (id) => (bank.data[id] ? { length: 1 } : null);
  globalThis.__sfx = (n, o) => audio.play(n, o);

  // the sound's clock runs with the game's, and the camera (what is near enough to be heard) goes with the player
  G.engine.updaters.unshift((dt) => { now += dt; const pl = G.ctx.player, p = pl.driving ? pl.car.pos : pl.pos, k = 1 - Math.exp(-6 * dt), c = G.engine.camTarget; c.x += (p.x - c.x) * k; c.z += (p.z - c.z) * k; });
  return Object.assign(G, { audio, sound: S });
}
